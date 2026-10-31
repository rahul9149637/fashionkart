export interface ProductVariant {
  id: string;
  size: string;
  colorName: string;
  additionalPrice: number;
  stockQuantity: number;
}

export interface Product {
  id: string;
  title: string;
  brand: string;
  category: string;
  gender: string;
  description: string;
  basePrice: number;
  discountPercent: number;
  images: string[];
  variants: ProductVariant[];
  rating: number;
  ratingCount: number;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface Address {
  id: string;
  recipientName: string;
  phoneNumber: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
  type: 'Home' | 'Work';
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  items: Array<{
    productId: string;
    productTitle: string;
    size: string;
    quantity: number;
    totalPrice: number;
  }>;
  totalAmount: number;
  paymentStatus: 'PAID' | 'PENDING' | 'FAILED';
  orderStatus: string;
  estimatedDelivery?: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'CUSTOMER' | 'MERCHANT' | 'ADMIN';
}
