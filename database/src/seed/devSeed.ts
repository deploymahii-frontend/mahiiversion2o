import 'dotenv/config';
import {
  BusinessCategory,
  DietaryType,
  FulfillmentType,
  ShopVerificationStatus,
  UserRole,
} from '@mahii/shared';
import { connectDatabase, disconnectDatabase } from '../connection';
import { ProductModel, ShopModel, UserModel } from '../models';

async function runDevSeed(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed script in production!');
  }

  const connected = await connectDatabase();
  if (!connected) {
    console.error('[Seed] Cannot seed without a valid MONGODB_URI.');
    process.exitCode = 1;
    return;
  }

  try {
    const partnerEmail = 'partner.demo@mahii.in';
    let partner = await UserModel.findOne({ email: partnerEmail });
    if (!partner) {
      partner = await UserModel.create({
        fullName: 'Annapurna Partner Demo',
        email: partnerEmail,
        phone: '+919800000001',
        role: UserRole.BUSINESS_PARTNER,
        city: 'Pune',
        isEmailVerified: true,
      });
    }

    let shop = await ShopModel.findOne({ slug: 'annapurna-gharghuti-mess' });
    if (!shop) {
      shop = await ShopModel.create({
        ownerUserId: partner._id,
        name: 'Annapurna Gharghuti Mess',
        slug: 'annapurna-gharghuti-mess',
        category: BusinessCategory.MESS,
        description: 'Development sample homestyle Maharashtrian mess & tiffin kitchen.',
        phone: '+919800000001',
        address: {
          line1: 'Lane 3, Paud Road',
          area: 'Kothrud',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411038',
        },
        geo: { type: 'Point', coordinates: [73.8077, 18.5074] },
        fulfillmentModes: [FulfillmentType.DELIVERY, FulfillmentType.DINE_IN],
        verificationStatus: ShopVerificationStatus.APPROVED,
        isOpenNow: true,
      });
    }

    const existingProduct = await ProductModel.findOne({
      shopId: shop._id,
      name: 'Maharashtrian Gharghuti Thali',
    });
    if (!existingProduct) {
      await ProductModel.create({
        shopId: shop._id,
        name: 'Maharashtrian Gharghuti Thali',
        description: '3 chapatis, paneer bhaji, varan dal, rice, salad & gulab jamun.',
        categoryName: 'Daily Thali',
        dietaryType: DietaryType.VEG,
        pricePaise: 13000,
        prepTimeMinutes: 20,
      });
    }

    console.info('[Seed] Development sample shop & menu seeded successfully.');
  } finally {
    await disconnectDatabase();
  }
}

runDevSeed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
