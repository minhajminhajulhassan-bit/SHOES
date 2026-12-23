import type {
  CategoryItem,
  ContactSubmission,
  Coupon,
  CustomerSummary,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  PublicUser,
  Review,
  SalesReport,
  SiteContent,
  WhatsAppLogEntry,
  WhatsAppPublicSettings,
} from '../types.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getHealth: () =>
    request<{
      ok: boolean;
      adminConfigured: boolean;
      paymentIntegrations: { cod: boolean; jazzcashConfigured: boolean; easypaisaConfigured: boolean };
    }>('/api/health'),

  getProducts: () => request<{ products: Product[] }>('/api/products'),
  getCategories: () => request<{ categories: CategoryItem[] }>('/api/categories'),
  getSiteContent: () => request<{ siteContent: SiteContent }>('/api/site-content'),
  getReviews: (productId: string) => request<{ reviews: Review[] }>(`/api/products/${productId}/reviews`),
  addReview: (productId: string, payload: { author: string; rating: number; comment: string }) =>
    request<{ review: Review; product: Product }>(`/api/products/${productId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  validateCoupon: (code: string) =>
    request<{ code: string; type: 'percent' | 'flat'; value: number; label: string }>('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  register: (payload: { name: string; email: string; phone?: string; password: string }) =>
    request<{ user: PublicUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ user: PublicUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminBootstrap: (payload: { email: string; password: string }) =>
    request<{ user: PublicUser; token: string }>('/api/admin/bootstrap', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (payload: { password: string }) =>
    request<{ user: PublicUser; token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createOrder: (payload: {
    idempotencyKey?: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    city: string;
    postalCode: string;
    paymentMethod: PaymentMethod;
    walletNumber?: string;
    paymentVerificationCode?: string;
    couponCode?: string;
    items: { productId: string; quantity: number; size: number; color: string }[];
  }) =>
    request<{ order: Order; deduplicated?: boolean }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyOrders: () => request<{ orders: Order[] }>('/api/my-orders'),

  subscribeNewsletter: (email: string) =>
    request<{ message: string }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  submitContact: (payload: { name: string; email: string; subject: string; message: string }) =>
    request<{ message: string }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin endpoints
  getAdminOverview: () =>
    request<{
      report: SalesReport;
      orders: Order[];
      customers: CustomerSummary[];
      coupons: Coupon[];
      reviews: Review[];
      newsletter: NewsletterSubscriber[];
      contacts: ContactSubmission[];
      siteContent: SiteContent;
    }>('/api/admin/overview'),

  uploadAdminImage: (dataUrl: string) =>
    request<{ url: string }>('/api/admin/upload', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    }),

  createProduct: (payload: Partial<Product>) =>
    request<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProduct: (id: string, payload: Partial<Product>) =>
    request<{ product: Product }>(`/api/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteProduct: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/products/${id}`, {
      method: 'DELETE',
    }),

  createCategory: (payload: Partial<CategoryItem>) =>
    request<{ category: CategoryItem }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCategory: (id: string, payload: Partial<CategoryItem>) =>
    request<{ category: CategoryItem }>(`/api/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteCategory: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/categories/${id}`, {
      method: 'DELETE',
    }),

  updateOrderStatus: (id: string, status: OrderStatus) =>
    request<{ order: Order }>(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  updateOrder: (id: string, payload: Partial<Order>) =>
    request<{ order: Order }>(`/api/admin/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteOrder: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/orders/${id}`, {
      method: 'DELETE',
    }),

  updateCustomer: (id: string, payload: { name: string; email: string; phone?: string }) =>
    request<{ customer: { id: string; name: string; email: string; phone?: string } }>(
      `/api/admin/customers/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    ),

  deleteCustomer: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/customers/${id}`, {
      method: 'DELETE',
    }),

  getCoupons: () => request<{ coupons: Coupon[] }>('/api/admin/coupons'),

  createCoupon: (payload: Coupon) =>
    request<{ coupon: Coupon }>('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCoupon: (code: string, payload: Partial<Coupon>) =>
    request<{ coupon: Coupon }>(`/api/admin/coupons/${encodeURIComponent(code)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteCoupon: (code: string) =>
    request<{ deleted: boolean }>(`/api/admin/coupons/${encodeURIComponent(code)}`, {
      method: 'DELETE',
    }),

  getAllReviews: () => request<{ reviews: Review[] }>('/api/admin/reviews'),

  updateReview: (id: string, payload: Partial<Review>) =>
    request<{ review: Review }>(`/api/admin/reviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteReview: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/reviews/${id}`, {
      method: 'DELETE',
    }),

  getInbox: () =>
    request<{ newsletter: NewsletterSubscriber[]; contacts: ContactSubmission[] }>('/api/admin/inbox'),

  deleteSubscriber: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/newsletter/${id}`, {
      method: 'DELETE',
    }),

  deleteContact: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/contacts/${id}`, {
      method: 'DELETE',
    }),

  updateSiteContent: (payload: SiteContent) =>
    request<{ siteContent: SiteContent }>('/api/admin/site-content', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Admin WhatsApp Settings & Logs
  getWhatsAppSettings: () =>
    request<{ settings: WhatsAppPublicSettings; logs: WhatsAppLogEntry[] }>(
      '/api/admin/whatsapp/settings'
    ),

  updateWhatsAppSettings: (payload: {
    enabled: boolean;
    businessPhoneNumber: string;
    phoneNumberId: string;
    businessAccountId: string;
    accessToken?: string;
    messagingMode: 'auto' | 'text' | 'template';
    templateName: string;
    templateLanguage: string;
  }) =>
    request<{ settings: WhatsAppPublicSettings }>('/api/admin/whatsapp/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  testWhatsAppIntegration: () =>
    request<{
      ok: boolean;
      messageId?: string;
      mode: 'text' | 'template';
      recipient: string;
      preview: string;
      error?: string;
      logs: WhatsAppLogEntry[];
    }>('/api/admin/whatsapp/test', {
      method: 'POST',
    }),

  retryOrderWhatsApp: (orderId: string) =>
    request<{
      result: { status: string; messageId?: string; error?: string };
      order: Order;
      logs: WhatsAppLogEntry[];
    }>(`/api/admin/orders/${orderId}/whatsapp-retry`, {
      method: 'POST',
    }),
};
