export type Audience = 'Men' | 'Women' | 'Kids' | 'Unisex';

export interface ColorOption {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  audience: Audience;
  originalPrice: number;
  price: number;
  rating: number;
  reviewCount: number;
  description: string;
  specs: string[];
  sizes: number[];
  colors: ColorOption[];
  images: string[];
  stock: number;
  popularity: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isTrending: boolean;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  filterType: 'category' | 'audience';
  filterValue: string;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  brand: string;
  image: string;
  size: number;
  color: string;
  price: number;
  quantity: number;
}

export type PaymentMethod = 'COD' | 'JazzCash' | 'Easypaisa';
export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentStatus: 'Pending' | 'Paid' | 'COD Due';
  status: OrderStatus;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  createdAt: string;
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

export interface SalesReport {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  totalProducts: number;
  totalCustomers: number;
  revenueByCategory: { category: string; revenue: number; units: number }[];
  revenueByPayment: { method: string; revenue: number; count: number }[];
  ordersByStatus: { status: OrderStatus; count: number }[];
}

export type ActivePage = 'home' | 'shop' | 'product' | 'checkout' | 'admin' | 'orders';
