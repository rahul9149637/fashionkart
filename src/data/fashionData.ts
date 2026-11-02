export interface ProductVariant {
  id: string;
  sku: string;
  size: string; // Apparel: XS, S, M, L, XL, XXL. Footwear: UK 6, 7, 8, 9, 10
  colorHex: string;
  colorName: string;
  additionalPrice: number;
  stockQuantity: number;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  brand: string;
  category: 'Men' | 'Women' | 'Footwear' | 'Ethnic Wear' | 'Casual Wear' | 'Sneakers' | 'Accessories';
  gender: 'Men' | 'Women' | 'Kids' | 'Unisex';
  description: string;
  basePrice: number; // MRP
  discountPercent: number; // e.g. 45%
  images: string[];
  variants: ProductVariant[];
  specifications: Record<string, string>;
  isDealOfTheDay?: boolean;
  isNewArrival?: boolean;
  isFeatured?: boolean;
  rating: number;
  ratingCount: number;
  sizeType: 'apparel' | 'footwear';
}

export interface Coupon {
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount?: number;
  description: string;
}

export interface Address {
  id: string;
  recipientName: string;
  phoneNumber: string;
  streetAddress: string;
  landmark?: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
  type: 'Home' | 'Work';
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId: string;
  productTitle: string;
  brand: string;
  image: string;
  size: string;
  colorName: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
}

export interface Order {
  id: string;
  userId?: string;
  orderNumber: string;
  createdAt: string;
  shippingAddress: Address;
  items: OrderItem[];
  subtotalAmount: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCode?: string;
  paymentMethod: 'RAZORPAY_UPI' | 'RAZORPAY_CARD' | 'RAZORPAY_NETBANKING' | 'COD';
  paymentStatus: 'PAID' | 'PENDING' | 'FAILED';
  orderStatus: 'CREATED' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED' | 'RETURN_REQUESTED' | 'RETURNED' | 'REFUNDED';
  razorpayPaymentId?: string;
  razorpayOrderId?: string;
  refundId?: string;
  refundAmount?: number;
  refundStatus?: string;
  invoiceNumber?: string;
  cancelReason?: string;
  returnReason?: string;
  estimatedDelivery?: string;
  trackingNumber?: string;
}

// Image helper â€” maps old local paths to production-ready Unsplash URLs
const IMG = {
  sneaker:   'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
  sneaker2:  'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&q=80',
  ethnic:    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
  ethnic2:   'https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=800&q=80',
  denim:     'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=800&q=80',
  denim2:    'https://images.unsplash.com/photo-1548126032-079a0fb0099d?w=800&q=80',
  sandals:   'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=800&q=80',
  sandals2:  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80',
  hero:      'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1200&q=80',
  hero2:     'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=1200&q=80',
  kurta:     'https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=800&q=80',
  kurta2:    'https://images.unsplash.com/photo-1622219970926-23f98ab9e26e?w=800&q=80',
  festive:   'https://images.unsplash.com/photo-1621184455862-c163dfb30e0f?w=800&q=80',
  festive2:  'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=800&q=80',
};

// Initial Seed Products â€” images use permanent Unsplash CDN URLs (work on all environments)
export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-sneakers-1',
    title: 'Puma Smashic Unisex Streetwear Sneakers',
    slug: 'puma-smashic-streetwear-sneakers',
    brand: 'Puma India',
    category: 'Sneakers',
    gender: 'Unisex',
    description: 'The Puma Smashic blends classic tennis court heritage with modern street aesthetics. Features a premium synthetic leather upper, cushioned SoftFoam+ comfort sockliner, and durable rubber cupsole built for Indian urban pavements.',
    basePrice: 4299,
    discountPercent: 45,
    images: [IMG.sneaker, IMG.sneaker2],
    sizeType: 'footwear',
    rating: 4.6,
    ratingCount: 1420,
    isDealOfTheDay: true,
    isFeatured: true,
    specifications: {
      'Upper Material': 'Premium Synthetic Leather',
      'Sole Material': 'Non-marking Vulcanized Rubber',
      'Insole': 'SoftFoam+ Dual-Density Cushioning',
      'Toe Shape': 'Round Toe',
      'Country of Origin': 'India',
    },
    variants: [
      { id: 'var-snk-uk6', sku: 'PUM-SM-WHT-UK6', size: 'UK 6', colorHex: '#1E293B', colorName: 'Navy / White', additionalPrice: 0, stockQuantity: 12 },
      { id: 'var-snk-uk7', sku: 'PUM-SM-WHT-UK7', size: 'UK 7', colorHex: '#1E293B', colorName: 'Navy / White', additionalPrice: 0, stockQuantity: 24 },
      { id: 'var-snk-uk8', sku: 'PUM-SM-WHT-UK8', size: 'UK 8', colorHex: '#1E293B', colorName: 'Navy / White', additionalPrice: 0, stockQuantity: 30 },
      { id: 'var-snk-uk9', sku: 'PUM-SM-WHT-UK9', size: 'UK 9', colorHex: '#1E293B', colorName: 'Navy / White', additionalPrice: 0, stockQuantity: 18 },
      { id: 'var-snk-uk10', sku: 'PUM-SM-WHT-UK10', size: 'UK 10', colorHex: '#1E293B', colorName: 'Navy / White', additionalPrice: 0, stockQuantity: 6 },
    ],
  },
  {
    id: 'prod-ethnic-1',
    title: 'Pure Cotton Handcrafted Anarkali Kurta Set',
    slug: 'pure-cotton-handcrafted-anarkali-kurta-set',
    brand: 'FabIndia',
    category: 'Ethnic Wear',
    gender: 'Women',
    description: 'Breathe elegance in this authentic hand block-printed flared Anarkali kurta crafted from 100% fine organic Indian cotton. Features delicate gotta patti work along the yoke, matching flared hemline, and a sheer organza dupatta.',
    basePrice: 3499,
    discountPercent: 35,
    images: [IMG.ethnic, IMG.ethnic2],
    sizeType: 'apparel',
    rating: 4.8,
    ratingCount: 890,
    isNewArrival: true,
    isFeatured: true,
    specifications: {
      'Fabric': '100% Breathable Organic Cotton',
      'Weave': 'Handcrafted Sanganeri Block Print',
      'Sleeve Length': 'Three-Quarter Regular Sleeves',
      'Neckline': 'Round Neck with Slit Detail',
      'Wash Care': 'Dry clean first wash, gentle machine wash later',
    },
    variants: [
      { id: 'var-eth-xs', sku: 'FAB-AK-PNK-XS', size: 'XS', colorHex: '#FBCFE8', colorName: 'Blush Rose & Ivory', additionalPrice: 0, stockQuantity: 8 },
      { id: 'var-eth-s',  sku: 'FAB-AK-PNK-S',  size: 'S',  colorHex: '#FBCFE8', colorName: 'Blush Rose & Ivory', additionalPrice: 0, stockQuantity: 15 },
      { id: 'var-eth-m',  sku: 'FAB-AK-PNK-M',  size: 'M',  colorHex: '#FBCFE8', colorName: 'Blush Rose & Ivory', additionalPrice: 0, stockQuantity: 28 },
      { id: 'var-eth-l',  sku: 'FAB-AK-PNK-L',  size: 'L',  colorHex: '#FBCFE8', colorName: 'Blush Rose & Ivory', additionalPrice: 0, stockQuantity: 19 },
      { id: 'var-eth-xl', sku: 'FAB-AK-PNK-XL', size: 'XL', colorHex: '#FBCFE8', colorName: 'Blush Rose & Ivory', additionalPrice: 0, stockQuantity: 10 },
      { id: 'var-eth-xxl',sku: 'FAB-AK-PNK-XXL',size: 'XXL',colorHex: '#FBCFE8', colorName: 'Blush Rose & Ivory', additionalPrice: 0, stockQuantity: 4 },
    ],
  },
  {
    id: 'prod-denim-1',
    title: "Levi's Trucker Raw Indigo Denim Jacket",
    slug: 'levis-trucker-raw-indigo-denim-jacket',
    brand: "Levi's",
    category: 'Casual Wear',
    gender: 'Men',
    description: "The iconic Levi's Trucker silhouette updated with premium dark indigo wash heavyweight denim. Features contrast amber topstitching, shank button closure, chest flap pockets, and adjustable waist tabs for a tailored fit.",
    basePrice: 4999,
    discountPercent: 30,
    images: [IMG.denim, IMG.denim2],
    sizeType: 'apparel',
    rating: 4.7,
    ratingCount: 1120,
    isDealOfTheDay: true,
    isFeatured: true,
    specifications: {
      'Composition': '99% Cotton, 1% Elastane',
      'Fit': 'Regular Fit Trucker',
      'Closure': 'Metal Shank Buttons',
      'Pockets': '2 Flap Chest Pockets, 2 Welt Hand Pockets',
      'Country of Origin': 'India',
    },
    variants: [
      { id: 'var-dnm-s',  sku: 'LEV-TRK-IND-S',  size: 'S',  colorHex: '#1E3A8A', colorName: 'Dark Indigo', additionalPrice: 0, stockQuantity: 14 },
      { id: 'var-dnm-m',  sku: 'LEV-TRK-IND-M',  size: 'M',  colorHex: '#1E3A8A', colorName: 'Dark Indigo', additionalPrice: 0, stockQuantity: 22 },
      { id: 'var-dnm-l',  sku: 'LEV-TRK-IND-L',  size: 'L',  colorHex: '#1E3A8A', colorName: 'Dark Indigo', additionalPrice: 0, stockQuantity: 35 },
      { id: 'var-dnm-xl', sku: 'LEV-TRK-IND-XL', size: 'XL', colorHex: '#1E3A8A', colorName: 'Dark Indigo', additionalPrice: 0, stockQuantity: 18 },
      { id: 'var-dnm-xxl',sku: 'LEV-TRK-IND-XXL',size: 'XXL',colorHex: '#1E3A8A', colorName: 'Dark Indigo', additionalPrice: 0, stockQuantity: 5 },
    ],
  },
  {
    id: 'prod-sandals-1',
    title: 'Woodland Handcrafted Tan Leather Fisherman Sandals',
    slug: 'woodland-handcrafted-tan-leather-sandals',
    brand: 'Woodland',
    category: 'Footwear',
    gender: 'Men',
    description: 'Built for rugged everyday endurance. Made from genuine vegetable-tanned oiled nubuck leather with breathable interwoven strap construction, adjustable brass buckle, and an anti-slip grooved rubber sole.',
    basePrice: 3295,
    discountPercent: 40,
    images: [IMG.sandals, IMG.sandals2],
    sizeType: 'footwear',
    rating: 4.5,
    ratingCount: 640,
    isNewArrival: true,
    isFeatured: true,
    specifications: {
      'Material': '100% Genuine Full-Grain Leather',
      'Sole': 'Heavy Duty High Traction Rubber',
      'Fastening': 'Adjustable Rust-Proof Buckle',
      'Occasion': 'Outdoor & Casual Lifestyle',
      'Country of Origin': 'India',
    },
    variants: [
      { id: 'var-snd-uk6', sku: 'WDL-FSH-TAN-UK6', size: 'UK 6', colorHex: '#B45309', colorName: 'Rustic Tan', additionalPrice: 0, stockQuantity: 8 },
      { id: 'var-snd-uk7', sku: 'WDL-FSH-TAN-UK7', size: 'UK 7', colorHex: '#B45309', colorName: 'Rustic Tan', additionalPrice: 0, stockQuantity: 15 },
      { id: 'var-snd-uk8', sku: 'WDL-FSH-TAN-UK8', size: 'UK 8', colorHex: '#B45309', colorName: 'Rustic Tan', additionalPrice: 0, stockQuantity: 20 },
      { id: 'var-snd-uk9', sku: 'WDL-FSH-TAN-UK9', size: 'UK 9', colorHex: '#B45309', colorName: 'Rustic Tan', additionalPrice: 0, stockQuantity: 12 },
      { id: 'var-snd-uk10',sku: 'WDL-FSH-TAN-UK10',size: 'UK 10',colorHex: '#B45309', colorName: 'Rustic Tan', additionalPrice: 0, stockQuantity: 7 },
    ],
  },
  {
    id: 'prod-festive-1',
    title: 'Vastra Heritage Royal Silk Blend Festive Kurta & Pyjama Set',
    slug: 'vastra-heritage-royal-silk-blend-festive-kurta',
    brand: 'Vastra Heritage',
    category: 'Ethnic Wear',
    gender: 'Men',
    description: 'Celebrate Indian festivities with regal sophistication. Tailored in a rich Chanderi silk-blend fabric with intricate thread embroidery on the Mandarin collar and placket. Includes churidar pants.',
    basePrice: 3999,
    discountPercent: 50,
    images: [IMG.festive, IMG.festive2],
    sizeType: 'apparel',
    rating: 4.6,
    ratingCount: 512,
    isDealOfTheDay: true,
    isFeatured: true,
    specifications: {
      'Top Fabric': 'Chanderi Silk Blend',
      'Bottom Fabric': 'Pure Dupion Silk Blend',
      'Length': 'Knee Length Straight Cut',
      'Occasion': 'Wedding, Diwali, Festive Celebrations',
      'Country of Origin': 'India',
    },
    variants: [
      { id: 'var-vst-s', sku: 'VST-SLK-GLD-S', size: 'S',  colorHex: '#F59E0B', colorName: 'Antique Gold & Cream', additionalPrice: 0, stockQuantity: 10 },
      { id: 'var-vst-m', sku: 'VST-SLK-GLD-M', size: 'M',  colorHex: '#F59E0B', colorName: 'Antique Gold & Cream', additionalPrice: 0, stockQuantity: 18 },
      { id: 'var-vst-l', sku: 'VST-SLK-GLD-L', size: 'L',  colorHex: '#F59E0B', colorName: 'Antique Gold & Cream', additionalPrice: 0, stockQuantity: 14 },
      { id: 'var-vst-xl',sku: 'VST-SLK-GLD-XL',size: 'XL', colorHex: '#F59E0B', colorName: 'Antique Gold & Cream', additionalPrice: 0, stockQuantity: 8 },
    ],
  },
];

export const INITIAL_COUPONS: Coupon[] = [
  {
    code: 'FASHION200',
    discountType: 'FIXED',
    discountValue: 200,
    minOrderValue: 999,
    description: 'Flat â‚¹200 off on fashion orders above â‚¹999',
  },
  {
    code: 'SUMMER20',
    discountType: 'PERCENTAGE',
    discountValue: 20,
    minOrderValue: 1499,
    maxDiscountAmount: 600,
    description: '20% off up to â‚¹600 on carts above â‚¹1,499',
  },
  {
    code: 'FIRSTKART',
    discountType: 'PERCENTAGE',
    discountValue: 15,
    minOrderValue: 799,
    maxDiscountAmount: 400,
    description: 'Welcome offer: 15% off up to â‚¹400 on your first order',
  },
];

export const INITIAL_ADDRESSES: Address[] = [
  {
    id: 'addr-1',
    recipientName: 'Rahul Sharma',
    phoneNumber: '+91 98112 23344',
    streetAddress: 'Flat 402, Green Glen Layout, Bellandur Outer Ring Road',
    landmark: 'Opposite Central Mall',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560103',
    isDefault: true,
    type: 'Home',
  },
  {
    id: 'addr-2',
    recipientName: 'Rahul Sharma (Office)',
    phoneNumber: '+91 98112 23344',
    streetAddress: 'Ecospace Business Park, Block 3B, 4th Floor',
    landmark: 'Near Sarjapur Junction',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560103',
    isDefault: false,
    type: 'Work',
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord-101',
    orderNumber: 'FK-20261015-8942',
    createdAt: '2026-10-15T10:30:00Z',
    shippingAddress: INITIAL_ADDRESSES[0],
    items: [
      {
        id: 'ord-item-1',
        productId: 'prod-sneakers-1',
        variantId: 'var-snk-uk8',
        productTitle: 'Puma Smashic Unisex Streetwear Sneakers',
        brand: 'Puma India',
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
        size: 'UK 8',
        colorName: 'Navy / White',
        unitPrice: 2364,
        quantity: 1,
        totalPrice: 2364,
      },
    ],
    subtotalAmount: 2364,
    discountAmount: 200,
    shippingFee: 0,
    totalAmount: 2164,
    couponCode: 'FASHION200',
    paymentMethod: 'RAZORPAY_UPI',
    paymentStatus: 'PAID',
    orderStatus: 'SHIPPED',
    razorpayPaymentId: 'pay_Nz9K4Qz8v2a1',
    razorpayOrderId: 'order_Nz9J19842',
    estimatedDelivery: 'Oct 21, 2026',
    trackingNumber: 'DELHIVERY_IN_98412894',
  },
];

// Indian Size Charts Definition
export const APPAREL_SIZE_CHART = [
  { size: 'XS', chestInches: '34-36', chestCm: '86-91', waistInches: '28-30', shoulderCm: '42' },
  { size: 'S', chestInches: '36-38', chestCm: '91-96', waistInches: '30-32', shoulderCm: '44' },
  { size: 'M', chestInches: '38-40', chestCm: '96-101', waistInches: '32-34', shoulderCm: '46' },
  { size: 'L', chestInches: '40-42', chestCm: '101-106', waistInches: '34-36', shoulderCm: '48' },
  { size: 'XL', chestInches: '42-44', chestCm: '106-111', waistInches: '36-38', shoulderCm: '50' },
  { size: 'XXL', chestInches: '44-46', chestCm: '111-116', waistInches: '38-40', shoulderCm: '52' },
];

export const FOOTWEAR_SIZE_CHART = [
  { indianUkSize: 'UK 6', euSize: '40', usSize: '7', footLengthCm: '25.0', footLengthInches: '9.8' },
  { indianUkSize: 'UK 7', euSize: '41', usSize: '8', footLengthCm: '25.7', footLengthInches: '10.1' },
  { indianUkSize: 'UK 8', euSize: '42', usSize: '9', footLengthCm: '26.4', footLengthInches: '10.4' },
  { indianUkSize: 'UK 9', euSize: '43', usSize: '10', footLengthCm: '27.1', footLengthInches: '10.7' },
  { indianUkSize: 'UK 10', euSize: '44', usSize: '11', footLengthCm: '27.8', footLengthInches: '10.9' },
  { indianUkSize: 'UK 11', euSize: '45', usSize: '12', footLengthCm: '28.5', footLengthInches: '11.2' },
];
