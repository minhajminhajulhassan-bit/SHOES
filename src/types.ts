export type Audience = 'Men' | 'Women' | 'Kids' | 'Unisex';

export interface ColorOption {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  sku?: string;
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
  sku?: string;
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

export type WhatsAppDeliveryStatus = 'pending' | 'sent' | 'failed' | 'skipped';

export interface WhatsAppOrderNotification {
  status: WhatsAppDeliveryStatus;
  messageId?: string;
  mode?: 'text' | 'template';
  attempts: number;
  lastAttemptAt?: string;
  error?: string;
}

export interface WhatsAppLogEntry {
  id: string;
  orderId?: string;
  orderNumber?: string;
  type: 'order' | 'test';
  recipient: string;
  mode: 'text' | 'template';
  status: WhatsAppDeliveryStatus;
  messageId?: string;
  error?: string;
  preview: string;
  createdAt: string;
}

export interface WhatsAppPublicSettings {
  enabled: boolean;
  businessPhoneNumber: string;
  phoneNumberId: string;
  businessAccountId: string;
  hasAccessToken: boolean;
  accessTokenMasked: string;
  messagingMode: 'auto' | 'text' | 'template';
  templateName: string;
  templateLanguage: string;
  envConfigured: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  idempotencyKey?: string;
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
  whatsappNotification?: WhatsAppOrderNotification;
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
  isRegistered?: boolean;
}

export interface Coupon {
  code: string;
  type: 'percent' | 'flat';
  value: number;
  label: string;
  active: boolean;
}

export interface SiteStat {
  value: string;
  label: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  quote: string;
  pair: string;
}

export interface GalleryItem {
  id: string;
  image: string;
  handle: string;
  caption: string;
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

export interface SiteContent {
  brandTagline: string;
  heroEyebrow: string;
  heroTitlePrefix: string;
  heroTitleAccent: string;
  heroSubtitle: string;
  bannerEyebrow: string;
  bannerTitle: string;
  bannerDescription: string;
  bannerCode: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutDescription: string;
  aboutImage: string;
  aboutStats: SiteStat[];
  instagramHandle: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  footerTagline: string;
  testimonials: TestimonialItem[];
  gallery: GalleryItem[];
  faqs: FaqItem[];
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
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
