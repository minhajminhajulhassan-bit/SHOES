import type {
  CategoryItem,
  CustomerSummary,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  PublicUser,
  Review,
  SalesReport,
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
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    city: string;
    postalCode: string;
    paymentMethod: PaymentMethod;
    walletNumber?: string;
    couponCode?: string;
    items: { productId: string; quantity: number; size: number; color: string }[];
  }) =>
    request<{ order: Order }>('/api/orders', {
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
    request<{ report: SalesReport; orders: Order[]; customers: CustomerSummary[] }>('/api/admin/overview'),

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

  deleteCategory: (id: string) =>
    request<{ deleted: boolean }>(`/api/admin/categories/${id}`, {
      method: 'DELETE',
    }),

  updateOrderStatus: (id: string, status: OrderStatus) =>
    request<{ order: Order }>(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
