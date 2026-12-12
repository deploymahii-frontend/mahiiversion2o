import crypto from 'node:crypto';
import { Router } from 'express';
import { BusinessCategory, ShopVerificationStatus } from '@mahii/shared';
import {
  DailyMenuModel,
  HotelAnalyticsEventModel,
  HotelSettingsModel,
  HotelTableModel,
  isDatabaseConnected,
  type IShop,
  ProductModel,
  ReviewModel,
  ShopModel,
} from '@mahii/database';
import { sendError, sendSuccess } from '../../utils/response';
import { computeSlotAvailability } from '../bookings/availability.service';

export const shopsRouter = Router();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/v1/shops
 * Public discovery endpoint returning ONLY approved, active businesses from MongoDB.
 * Never invents fake shops or sample data.
 */
shopsRouter.get('/', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Database unavailable; no shops loaded', {
        shops: [],
        products: [],
      });
      return;
    }

    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const categoryGroup =
      typeof req.query.categoryGroup === 'string' ? req.query.categoryGroup.trim() : '';
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const openNow = req.query.openNow === 'true';

    const filter: Record<string, unknown> = {
      verificationStatus: ShopVerificationStatus.APPROVED,
      deletedAt: null,
    };

    if (category && Object.values(BusinessCategory).includes(category as BusinessCategory)) {
      filter.category = category;
      if (category === BusinessCategory.HOTEL) {
        filter.isHotelActive = true;
      }
    } else if (categoryGroup === 'mess_tiffin') {
      filter.category = { $in: [BusinessCategory.MESS, BusinessCategory.TIFFIN] };
    } else if (categoryGroup === 'other_shops') {
      filter.category = {
        $in: [
          BusinessCategory.RESTAURANT,
          BusinessCategory.BAKERY,
          BusinessCategory.SWEETS,
          BusinessCategory.CAFE,
          BusinessCategory.STREET_FOOD,
          BusinessCategory.CLOUD_KITCHEN,
        ],
      };
    }

    if (city) {
      filter['address.city'] = new RegExp(`^${escapeRegex(city)}$`, 'i');
    }

    if (openNow) {
      filter.isOpenNow = true;
    }

    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { 'address.area': rx }, { cuisineTypes: rx }, { description: rx }];
    }

    const shops = await ShopModel.find(filter).sort({ isFeatured: -1, createdAt: -1 }).limit(30).lean();

    const shopIds = shops.map((s) => s._id);
    const products =
      shopIds.length > 0
        ? await ProductModel.find({
            shopId: { $in: shopIds },
            isAvailable: true,
            deletedAt: null,
          })
            .sort({ createdAt: -1 })
            .limit(40)
            .lean()
        : [];

    sendSuccess(res, 200, 'Approved shops fetched', {
      shops,
      products,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/shops/:slug
 * Public shop / hotel details, hotel seating summary, and active menu.
 */
shopsRouter.get('/:slug', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database connection is currently unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const shop = await ShopModel.findOne({
      slug: req.params.slug.toLowerCase(),
      verificationStatus: ShopVerificationStatus.APPROVED,
      deletedAt: null,
    }).lean<IShop>();

    if (!shop) {
      sendError(res, 404, 'Approved business not found', 'SHOP_NOT_FOUND');
      return;
    }

    if (shop.category === BusinessCategory.HOTEL && !shop.isHotelActive) {
      sendError(res, 404, 'Hotel profile setup is not yet active', 'HOTEL_NOT_ACTIVE');
      return;
    }

    const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
      new Date()
    );

    const [products, hotelSettings, tables, reviews, dailyMenus] = await Promise.all([
      ProductModel.find({ shopId: shop._id, deletedAt: null }).sort({ categoryName: 1, name: 1 }).lean(),
      HotelSettingsModel.findOne({ shopId: shop._id }).lean(),
      HotelTableModel.find({ shopId: shop._id, isAvailable: true }).sort({ tableNumber: 1 }).lean(),
      ReviewModel.find({ shopId: shop._id, isHidden: false }).sort({ createdAt: -1 }).limit(20).lean(),
      DailyMenuModel.find({
        shopId: shop._id,
        menuDate: { $gte: todayIST },
        isActive: true,
      })
        .sort({ menuDate: 1, mealSlot: 1 })
        .limit(12)
        .lean(),
    ]);

    sendSuccess(res, 200, 'Shop details fetched', {
      shop,
      products,
      hotelSettings,
      tables,
      reviews,
      dailyMenus,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/shops/:slug/view
 * Deduplicated privacy-conscious page-view tracking per visitor hash & hour window.
 */
shopsRouter.post('/:slug/view', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Skipped', { recorded: false });
      return;
    }

    const shop = await ShopModel.findOne({
      slug: req.params.slug.toLowerCase(),
      verificationStatus: ShopVerificationStatus.APPROVED,
      deletedAt: null,
    }).lean<IShop>();

    if (!shop) {
      sendSuccess(res, 200, 'Shop not found', { recorded: false });
      return;
    }

    const ua = String(req.headers['user-agent'] ?? 'unknown');
    const ip = String(req.ip ?? '0.0.0.0');
    const visitorHash = crypto.createHash('sha256').update(`${ip}|${ua}`).digest('hex').slice(0, 24);

    const now = new Date();
    const dateBucket = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
    const hourStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      hour12: false,
    }).format(now);
    const windowBucket = `${dateBucket}-${hourStr}`;

    const deviceCategory = /mobile|android|iphone/i.test(ua)
      ? 'mobile'
      : /ipad|tablet/i.test(ua)
        ? 'tablet'
        : 'desktop';

    const alreadyInWindow = await HotelAnalyticsEventModel.findOne({
      shopId: shop._id,
      eventType: 'profile_view',
      visitorHash,
      windowBucket,
    }).lean();

    if (alreadyInWindow) {
      sendSuccess(res, 200, 'View already recorded in current window', { recorded: false });
      return;
    }

    await HotelAnalyticsEventModel.create({
      shopId: shop._id,
      eventType: 'profile_view',
      visitorHash,
      windowBucket,
      dateBucket,
      deviceCategory,
    });

    sendSuccess(res, 201, 'Profile view recorded', { recorded: true });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/shops/:slug/availability?date=YYYY-MM-DD&timeSlot=07:00%20PM&guests=4
 * Real-time table & seat availability for the selected date, time slot, and guest count.
 */
shopsRouter.get('/:slug/availability', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const shop = await ShopModel.findOne({
      slug: req.params.slug.toLowerCase(),
      verificationStatus: ShopVerificationStatus.APPROVED,
      deletedAt: null,
    }).lean<IShop>();

    if (!shop) {
      sendError(res, 404, 'Hotel not found', 'SHOP_NOT_FOUND');
      return;
    }

    const date =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const timeSlot = typeof req.query.timeSlot === 'string' && req.query.timeSlot.trim()
      ? req.query.timeSlot.trim()
      : '07:00 PM';
    const guestCount = Math.max(1, Math.min(50, Number(req.query.guests) || 2));

    const availability = await computeSlotAvailability(shop._id, date, timeSlot, guestCount);

    sendSuccess(res, 200, 'Live seat availability calculated', {
      date,
      timeSlot,
      guestCount,
      ...availability,
    });
  } catch (error) {
    next(error);
  }
});
