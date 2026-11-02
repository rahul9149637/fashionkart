import type { NextFunction, Request, Response } from 'express';
import { z, type ZodType } from 'zod';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+]?[\d\s-]{7,20}$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const PINCODE_PATTERN = /^\d{6}$/;
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{8,100}$/;

export const productCategories = ['Men', 'Women', 'Footwear', 'Ethnic Wear', 'Casual Wear', 'Sneakers', 'Accessories'] as const;
export const productGenders = ['Men', 'Women', 'Kids', 'Unisex'] as const;
export const orderStatuses = ['CREATED', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED', 'REFUNDED'] as const;
export const paymentMethods = ['RAZORPAY_UPI', 'RAZORPAY_CARD', 'RAZORPAY_NETBANKING', 'COD'] as const;
export const fitFeedbackValues = ['Runs Small', 'True to Size', 'Runs Large'] as const;
export const eventTypes = [
  'VIEW_PRODUCT',
  'ADD_TO_CART',
  'REMOVE_FROM_CART',
  'SEARCH',
  'APPLY_COUPON',
  'CHECKOUT_INITIATED',
  'ORDER_PLACED',
  'AI_CHAT',
] as const;

const cartLineSchema = z.object({
  productId: z.string().min(1).max(100),
  variantId: z.string().min(1).max(100),
  quantity: z.number().int().min(1).max(99),
});

const addressSchema = z.object({
  id: z.string().min(1).max(100),
  recipientName: z.string().trim().min(1).max(100),
  phoneNumber: z.string().trim().min(7).max(20),
  streetAddress: z.string().trim().min(1).max(300),
  landmark: z.string().trim().max(120).optional(),
  city: z.string().trim().min(1).max(80),
  state: z.string().trim().min(1).max(80),
  postalCode: z.string().regex(PINCODE_PATTERN, 'Postal code must be 6 digits.'),
  isDefault: z.boolean(),
  type: z.enum(['Home', 'Work']),
});

const variantSchema = z.object({
  id: z.string().min(1).max(100),
  sku: z.string().min(1).max(100),
  size: z.string().min(1).max(20),
  colorHex: z.string().regex(HEX_COLOR_PATTERN, 'colorHex must be a 6-digit hex color.'),
  colorName: z.string().trim().min(1).max(60),
  additionalPrice: z.number().finite().min(0).max(1_000_000),
  stockQuantity: z.number().int().min(0).max(1_000_000),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().regex(PHONE_PATTERN, 'A valid phone number is required.'),
  email: z.string().trim().max(254).regex(EMAIL_PATTERN, 'A valid email address is required.'),
  password: z.string().min(8).max(128),
});

export const loginSchema = z
  .object({
    email: z.string().trim().max(254).regex(EMAIL_PATTERN, 'A valid email address is required.').optional(),
    phone: z.string().trim().regex(PHONE_PATTERN, 'A valid phone number is required.').optional(),
    password: z.string().min(1).max(128),
  })
  .refine(value => Boolean(value.email || value.phone), {
    message: 'Email or phone is required.',
    path: ['email'],
  });

export const productSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().min(1).max(220),
  brand: z.string().trim().min(1).max(100),
  category: z.enum(productCategories),
  gender: z.enum(productGenders),
  description: z.string().max(5000),
  basePrice: z.number().finite().positive().max(10_000_000),
  discountPercent: z.number().finite().min(0).max(90),
  images: z.array(z.string().min(1).max(2048)).min(1).max(20),
  variants: z.array(variantSchema).min(1).max(50),
  specifications: z.record(z.string().max(100), z.string().max(500)),
  isDealOfTheDay: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  rating: z.number().finite().min(0).max(5).optional(),
  ratingCount: z.number().int().min(0).max(10_000_000).optional(),
  sizeType: z.enum(['apparel', 'footwear']),
});

export const stockUpdateSchema = z.object({
  variantId: z.string().min(1).max(100),
  newStock: z.number().int().min(0).max(1_000_000),
});

export const pricingUpdateSchema = z
  .object({
    basePrice: z.number().finite().positive().max(10_000_000).optional(),
    discountPercent: z.number().finite().min(0).max(90).optional(),
  })
  .refine(value => value.basePrice !== undefined || value.discountPercent !== undefined, {
    message: 'Provide basePrice or discountPercent.',
  });

export const couponValidationSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotal: z.number().finite().min(0).max(10_000_000),
});

export const pincodeSchema = z.object({
  pincode: z.string().trim().regex(PINCODE_PATTERN, 'Pincode must be 6 digits.'),
});

export const createPaymentOrderSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(100),
  couponCode: z.string().trim().max(40).optional(),
  receiptId: z.string().trim().max(40).optional(),
  shippingAddress: addressSchema.optional(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});

export const returnOrderSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1).max(200),
  razorpay_payment_id: z.string().min(1).max(200),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i, 'razorpay_signature must be a valid HMAC signature.'),
});

export const webhookEventSchema = z
  .object({
    event: z.string().min(1).max(100),
    payload: z
      .object({
        payment: z
          .object({
            entity: z
              .object({
                id: z.string().min(1).max(200),
                order_id: z.string().min(1).max(200),
              })
              .partial(),
          })
          .optional(),
      })
      .optional(),
  })
  .passthrough();

export const orderSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(100),
  shippingAddress: addressSchema,
  paymentMethod: z.enum(paymentMethods),
  couponCode: z.string().trim().max(40).optional(),
  razorpayPaymentId: z.string().max(200).optional(),
  razorpayOrderId: z.string().max(200).optional(),
  estimatedDelivery: z.string().max(40).optional(),
  trackingNumber: z.string().max(120).optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum(orderStatuses),
});

export const aiStylistSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  sessionId: z.string().regex(SESSION_ID_PATTERN, 'Invalid sessionId.').optional(),
});

export const aiSemanticSearchSchema = z.object({
  query: z.string().trim().min(1).max(200),
});

export const eventSchema = z.object({
  eventType: z.enum(eventTypes),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export const reviewSchema = z.object({
  productId: z.string().min(1).max(100),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).default(''),
  fitFeedback: z.enum(fitFeedbackValues).default('True to Size'),
});

export const flipkartSyncSchema = z.object({
  categoryId: z.string().trim().min(1).max(50).default('clo/ash'),
  page: z.number().int().min(1).max(10).default(1),
  maxProducts: z.number().int().min(1).max(40).default(20),
});

export const flipkartSyncAllSchema = z.object({
  maxPerCategory: z.number().int().min(1).max(40).default(10),
});

export function validateBody<T>(schema: ZodType<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const issue = result.error.issues[0];
      const path = issue?.path.join('.');
      const message = issue?.message || 'Invalid request payload.';
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: path ? `${path}: ${message}` : message,
        },
      });
    }
    req.body = result.data;
    return next();
  };
}
