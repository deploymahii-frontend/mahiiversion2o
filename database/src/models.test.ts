import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import {
  BookingApprovalMode,
  BusinessCategory,
  DietaryType,
  DineInRequestStatus,
  FulfillmentType,
  OrderStatus,
  ShopVerificationStatus,
  UserRole,
} from '@mahii/shared';
import {
  AddressModel,
  DailyMenuModel,
  DeliveryAssignmentModel,
  DeliveryPartnerModel,
  DineInRequestModel,
  DineInSessionModel,
  HotelAnalyticsEventModel,
  HotelBookingModel,
  HotelSettingsModel,
  HotelTableModel,
  MomentModel,
  OrderModel,
  ProductModel,
  ReviewModel,
  ShopModel,
  UserModel,
} from './models';

describe('@mahii/database Mongoose schema validation', () => {
  it('defaults User role to customer and enforces valid enum', () => {
    const validUser = new UserModel({
      fullName: 'Test Customer',
      email: 'cust@example.in',
    });
    expect(validUser.role).toBe(UserRole.CUSTOMER);
    expect(validUser.validateSync()).toBeUndefined();

    const invalidUser = new UserModel({
      fullName: 'Invalid Role',
      role: 'superuser_invalid',
    });
    expect(invalidUser.validateSync()?.errors.role).toBeDefined();
  });

  it('defaults Shop verificationStatus to pending_review and isHotelActive to false', () => {
    const shop = new ShopModel({
      ownerUserId: new mongoose.Types.ObjectId(),
      name: 'Kolhapur Royal Dining Hotel',
      slug: 'kolhapur-royal-dining-hotel',
      category: BusinessCategory.HOTEL,
      phone: '+917757096119',
      address: {
        line1: 'Tarabai Park',
        area: 'Tarabai Park',
        city: 'Kolhapur',
        state: 'Maharashtra',
        pincode: '416003',
      },
    });
    expect(shop.verificationStatus).toBe(ShopVerificationStatus.PENDING_REVIEW);
    expect(shop.isHotelActive).toBe(false);
    expect(shop.validateSync()).toBeUndefined();
  });

  it('requires integer paise values on Product prices', () => {
    const validProduct = new ProductModel({
      shopId: new mongoose.Types.ObjectId(),
      name: 'Kolhapuri Misal',
      categoryName: 'Breakfast',
      dietaryType: DietaryType.VEG,
      pricePaise: 9500,
    });
    expect(validProduct.validateSync()).toBeUndefined();

    const floatPriceProduct = new ProductModel({
      shopId: new mongoose.Types.ObjectId(),
      name: 'Kolhapuri Misal',
      categoryName: 'Breakfast',
      dietaryType: DietaryType.VEG,
      pricePaise: 95.5,
    });
    expect(floatPriceProduct.validateSync()?.errors.pricePaise).toBeDefined();
  });

  it('validates HotelSettings approval mode and HotelTable integer capacity', () => {
    const settings = new HotelSettingsModel({
      shopId: new mongoose.Types.ObjectId(),
      totalCapacity: 40,
    });
    expect(settings.approvalMode).toBe(BookingApprovalMode.MANUAL);
    expect(settings.validateSync()).toBeUndefined();

    const table = new HotelTableModel({
      shopId: new mongoose.Types.ObjectId(),
      tableNumber: 't01',
      capacity: 4,
      tableType: 'family',
    });
    expect(table.tableNumber).toBe('T01');
    expect(table.validateSync()).toBeUndefined();
  });

  it('validates HotelBooking, DineInSession, and integer-paise Order models', () => {
    const shopId = new mongoose.Types.ObjectId();
    const customerId = new mongoose.Types.ObjectId();
    const tableId = new mongoose.Types.ObjectId();

    const booking = new HotelBookingModel({
      bookingRef: 'MHI-2026-100001',
      shopId,
      customerId,
      customerName: 'Rahul Sharma',
      customerPhone: '+919876543210',
      bookingDate: '2026-12-12',
      timeSlot: '07:00 PM',
      guestCount: 4,
    });
    expect(booking.validateSync()).toBeUndefined();

    const session = new DineInSessionModel({
      shopId,
      bookingId: booking._id,
      customerId,
      tableId,
      tableNumber: 'T01',
      customerName: 'Rahul Sharma',
      guestCount: 4,
      qrToken: 'qr-test-123',
    });
    expect(session.status).toBe('active');
    expect(session.validateSync()).toBeUndefined();

    const order = new OrderModel({
      orderNumber: 'ORD-2026-100001',
      orderType: FulfillmentType.DINE_IN,
      shopId,
      customerId,
      customerName: 'Rahul Sharma',
      dineInSessionId: session._id,
      tableId,
      tableNumber: 'T01',
      items: [
        {
          productId: new mongoose.Types.ObjectId(),
          nameSnapshot: 'Kolhapuri Thali',
          dietaryType: DietaryType.VEG,
          unitPricePaise: 18000,
          quantity: 2,
          lineTotalPaise: 36000,
        },
      ],
      subtotalPaise: 36000,
      taxPaise: 0,
      totalPaise: 36000,
      orderStatus: OrderStatus.NEW,
    });
    expect(order.validateSync()).toBeUndefined();

    const review = new ReviewModel({
      shopId,
      customerId,
      bookingId: booking._id,
      customerName: 'Rahul Sharma',
      overallRating: 5,
      foodRating: 5,
      serviceRating: 4,
      cleanlinessRating: 5,
      ambienceRating: 5,
      comment: 'Great Kolhapuri thali!',
    });
    expect(review.validateSync()).toBeUndefined();

    const analytics = new HotelAnalyticsEventModel({
      shopId,
      eventType: 'profile_view',
      visitorHash: 'abc123hash',
      windowBucket: '2026-12-11-16',
      dateBucket: '2026-12-11',
      deviceCategory: 'mobile',
    });
    expect(analytics.validateSync()).toBeUndefined();

    const dailyMenu = new DailyMenuModel({
      shopId,
      menuDate: '2026-12-12',
      mealSlot: 'lunch',
      title: 'Gharghuti Veg Thali',
      items: ['3 Chapatis', 'Paneer Sabzi', 'Dal Rice'],
      pricePaise: 12000,
      availablePlates: 40,
    });
    expect(dailyMenu.validateSync()).toBeUndefined();

    const addr = new AddressModel({
      userId: customerId,
      label: 'Home',
      recipientName: 'Rahul Sharma',
      phone: '+919876543210',
      line1: 'KIT Road, Flat 4',
      area: 'Gokul Shirgaon',
      city: 'Kolhapur',
      pincode: '416234',
    });
    expect(addr.validateSync()).toBeUndefined();

    const dp = new DeliveryPartnerModel({
      userId: new mongoose.Types.ObjectId(),
      city: 'Kolhapur',
      vehicleType: 'scooter',
    });
    expect(dp.validateSync()).toBeUndefined();

    const assign = new DeliveryAssignmentModel({
      orderId: order._id,
      shopId,
      deliveryPartnerId: dp.userId,
      assignedByAdminId: new mongoose.Types.ObjectId(),
      pickupLabel: 'Annapurna Mess',
      dropLabel: 'Gokul Shirgaon, Kolhapur',
      customerPhone: '+919876543210',
      deliveryFeePaise: 2500,
      earningPaise: 2500,
    });
    expect(assign.validateSync()).toBeUndefined();

    const dineInReq = new DineInRequestModel({
      requestRef: 'TBL-2026-100001',
      trackingToken: 'trk-secret-123',
      shopId,
      customerName: 'Sneha Kulkarni',
      tableNumber: 't05',
      items: [
        {
          productId: new mongoose.Types.ObjectId(),
          nameSnapshot: 'Paneer Tikka',
          dietaryType: DietaryType.VEG,
          unitPricePaise: 22000,
          quantity: 2,
          lineTotalPaise: 44000,
        },
      ],
      totalDishCount: 2,
      totalPaise: 44000,
      specialRequirements: 'Less spicy, 2 extra bowls',
    });
    expect(dineInReq.tableNumber).toBe('T05');
    expect(dineInReq.status).toBe(DineInRequestStatus.PENDING_APPROVAL);
    expect(dineInReq.validateSync()).toBeUndefined();

    const moment = new MomentModel({
      authorUserId: customerId,
      authorName: 'Sneha Kulkarni',
      authorCity: 'Kolhapur',
      imageUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      caption: 'Authentic Kolhapuri Misal at breakfast!',
      locationTag: 'Kolhapur Hub',
    });
    expect(moment.likesCount).toBe(0);
    expect(moment.commentsCount).toBe(0);
    expect(moment.validateSync()).toBeUndefined();
  });
});
