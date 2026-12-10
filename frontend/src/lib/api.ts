import { DEFAULT_API_URL } from '@/lib/config';

const API_URL = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL;

interface FetchOptions extends RequestInit {
  token?: string;
}

// Token refresh helper
let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

async function syncAuthTokens(token: string, refreshToken: string) {
  // Dynamic import avoids circular dependency with auth-store → api
  const { useAuthStore } = await import('@/store/auth-store');
  useAuthStore.setState({ token, refreshToken });
}

async function clearAuthSession() {
  const { useAuthStore } = await import('@/store/auth-store');
  useAuthStore.getState().logout();
}

async function tryRefreshToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  try {
    const authData = localStorage.getItem('bretunetech-auth');
    if (!authData) return null;
    const parsed = JSON.parse(authData);
    const refreshToken = parsed?.state?.refreshToken;
    if (!refreshToken) return null;

    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) return null;
    const data = await res.json();

    // Keep Zustand + persist storage in sync (localStorage-only updates get overwritten)
    await syncAuthTokens(data.token, data.refreshToken);

    return data.token as string;
  } catch {
    return null;
  }
}

async function fetchApi<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const { token, headers: customHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache',
    ...((customHeaders as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${API_URL}${endpoint}`;
  let res = await fetch(url, {
    headers,
    cache: 'no-store',
    ...rest,
  });

  // Auto-refresh on 401 when a bearer token was sent
  if (res.status === 401 && token) {
    if (!isRefreshing) {
      isRefreshing = true;
      refreshPromise = tryRefreshToken().finally(() => {
        isRefreshing = false;
        refreshPromise = null;
      });
    }
    const newToken = await refreshPromise;

    if (newToken) {
      headers['Authorization'] = `Bearer ${newToken}`;
      res = await fetch(`${API_URL}${endpoint}`, {
        headers,
        cache: 'no-store',
        ...rest,
      });
    } else {
      // Refresh failed — clear ghost "logged in" UI state
      await clearAuthSession();
    }
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    // Format validation errors if present
    let message: string;
    if (error.errors && Object.keys(error.errors).length > 0) {
      const details = Object.entries(error.errors)
        .map(([field, messages]) => `${field}: ${(messages as string[]).join(', ')}`)
        .join('; ');
      message = `${error.error} (${details})`;
    } else {
      message = error.error || error.message || `HTTP ${res.status}`;
    }
    // Attach the HTTP status so callers can distinguish a real auth failure (401)
    // from transient errors (429/5xx) and avoid wiping a valid session.
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  // Some DELETE/204 responses have an empty body
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

/** Shared refresh-aware fetch for modules that cannot import fetchApi circularly by name. */
export async function fetchApiForWishlist<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  return fetchApi<T>(endpoint, options);
}

// Auth
export const authApi = {
  register: (data: { email: string; password: string; firstName: string; lastName: string; phone?: string }) =>
    fetchApi<{ requiresVerification: boolean; email: string }>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  resendOtp: (email: string) =>
    fetchApi<{ message: string }>('/auth/resend-otp', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyOtp: (data: { email: string; otp: string }) =>
    fetchApi<{ user: any; token: string; refreshToken: string }>('/auth/verify-otp', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    fetchApi<{ user: any; token: string; refreshToken: string }>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: (token: string) =>
    fetchApi<any>('/auth/me', { token }),
  updateProfile: (token: string, data: any) =>
    fetchApi<any>('/auth/me', { method: 'PUT', token, body: JSON.stringify(data) }),
  changePassword: (token: string, data: { currentPassword: string; newPassword: string }) =>
    fetchApi<any>('/auth/change-password', { method: 'POST', token, body: JSON.stringify(data) }),
  forgotPassword: (email: string) =>
    fetchApi<{ message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (data: { token: string; newPassword: string }) =>
    fetchApi<{ message: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify(data) }),
  createAdmin: (token: string, data: any) =>
    fetchApi<any>('/auth/admin', { method: 'POST', token, body: JSON.stringify(data) }),
  getAdminUsers: (token: string) =>
    fetchApi<any[]>('/auth/admin', { token }),
  deleteAdminUser: (token: string, id: string) =>
    fetchApi<any>(`/auth/admin/${id}`, { method: 'DELETE', token }),
  updateAdminUser: (token: string, id: string, data: any) =>
    fetchApi<any>(`/auth/admin/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  getPermissions: (token: string) =>
    fetchApi<any[]>('/permissions', { token }),
  getPermissionsByCategory: (token: string) =>
    fetchApi<Record<string, any[]>>('/permissions/by-category', { token }),
  getRolePermissions: (token: string, role: string) =>
    fetchApi<any[]>(`/permissions/role/${role}`, { token }),
  assignPermission: (token: string, data: any) =>
    fetchApi<any>('/permissions/assign', { method: 'POST', token, body: JSON.stringify(data) }),
  removePermission: (token: string, data: any) =>
    fetchApi<any>('/permissions/remove', { method: 'POST', token, body: JSON.stringify(data) }),
};

// Custom Roles
export const customRolesApi = {
  getCustomRoles: (token: string) =>
    fetchApi<any[]>('/custom-roles', { token }),
  getCustomRole: (token: string, id: string) =>
    fetchApi<any>(`/custom-roles/${id}`, { token }),
  createCustomRole: (token: string, data: any) =>
    fetchApi<any>('/custom-roles', { method: 'POST', token, body: JSON.stringify(data) }),
  updateCustomRole: (token: string, id: string, data: any) =>
    fetchApi<any>(`/custom-roles/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  deleteCustomRole: (token: string, id: string) =>
    fetchApi<any>(`/custom-roles/${id}`, { method: 'DELETE', token }),
  getCustomRolePermissions: (token: string, id: string) =>
    fetchApi<any[]>(`/custom-roles/${id}/permissions`, { token }),
  assignPermissionToCustomRole: (token: string, data: any) =>
    fetchApi<any>('/custom-roles/assign-permission', { method: 'POST', token, body: JSON.stringify(data) }),
  removePermissionFromCustomRole: (token: string, data: any) =>
    fetchApi<any>('/custom-roles/remove-permission', { method: 'POST', token, body: JSON.stringify(data) }),
  assignCustomRoleToUser: (token: string, userId: string, customRoleId: string) =>
    fetchApi<any>(`/custom-roles/assign-to-user/${userId}`, { method: 'POST', token, body: JSON.stringify({ customRoleId }) }),
  removeCustomRoleFromUser: (token: string, userId: string) =>
    fetchApi<any>(`/custom-roles/remove-from-user/${userId}`, { method: 'POST', token }),
};

// Products
export const productsApi = {
  /** Storefront listing: published products, public fields only. */
  list: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<{ products: any[]; pagination: any }>(`/products${query}`);
  },
  /** Admin catalogue listing incl. drafts, cost and supplier fields. */
  adminList: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<{ products: any[]; pagination: any }>(`/products/admin${query}`, { token });
  },
  getBySlug: (slug: string) => fetchApi<any>(`/products/${slug}`),
  getRelated: (slug: string, limit = 8) =>
    fetchApi<{ products: any[] }>(`/products/${slug}/related?limit=${limit}`),
  getById: (token: string, id: string) => fetchApi<any>(`/products/admin/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/products', { method: 'POST', token, body: JSON.stringify(data) }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/products/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/products/${id}`, { method: 'DELETE', token }),
  bulkStatus: (token: string, ids: string[], status: 'PUBLISHED' | 'DRAFT') =>
    fetchApi<any>('/products/bulk/status', { method: 'PATCH', token, body: JSON.stringify({ ids, status }) }),
  deleteByCategory: (token: string, categorySlug: string) =>
    fetchApi<any>(`/products/bulk/category/${categorySlug}`, { method: 'DELETE', token }),
  export: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetch(`${process.env.NEXT_PUBLIC_API_URL || '/api'}/products/export${query}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    }).then((res) => {
      if (!res.ok) throw new Error('Export failed');
      return res.blob();
    });
  },
};

// Brands
export const brandsApi = {
  list: () => fetchApi<any[]>('/brands'),
  create: (token: string, data: any) =>
    fetchApi<any>('/brands', { method: 'POST', token, body: JSON.stringify(data) }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/brands/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/brands/${id}`, { method: 'DELETE', token }),
  getProducts: (token: string, id: string) =>
    fetchApi<any[]>(`/brands/${id}/products`, { token }),
};

// Categories
export const categoriesApi = {
  list: (all = false) => fetchApi<any[]>(`/categories${all ? '?all=true' : ''}`),
  getBySlug: (slug: string) => fetchApi<any>(`/categories/${slug}`),
  create: (token: string, data: any) =>
    fetchApi<any>('/categories', { method: 'POST', token, body: JSON.stringify(data) }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/categories/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/categories/${id}`, { method: 'DELETE', token }),
  bulkDelete: (token: string, ids: string[]) =>
    fetchApi<any>('/categories/bulk-delete', { method: 'POST', token, body: JSON.stringify({ ids }) }),
  bulkImport: (token: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetchApi<any>('/categories/bulk-import', { method: 'POST', token, body: formData as any });
  },
};

// Bundles
export const bundlesApi = {
  list: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<any[]>(`/bundles${query}`);
  },
  getBySlug: (slug: string) => fetchApi<any>(`/bundles/${slug}`),
  create: (token: string, data: any) =>
    fetchApi<any>('/bundles', { method: 'POST', token, body: JSON.stringify(data) }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/bundles/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
};

// Cart
export const cartApi = {
  get: (token: string) => fetchApi<any>('/cart', { token }),
  addItem: (token: string, data: { productId?: string; bundleId?: string; quantity?: number; warehouseLocation?: string }) =>
    fetchApi<any>('/cart/items', { method: 'POST', token, body: JSON.stringify(data) }),
  updateItem: (token: string, itemId: string, quantity: number) =>
    fetchApi<any>(`/cart/items/${itemId}`, { method: 'PUT', token, body: JSON.stringify({ quantity }) }),
  removeItem: (token: string, itemId: string) =>
    fetchApi<any>(`/cart/items/${itemId}`, { method: 'DELETE', token }),
  clear: (token: string) =>
    fetchApi<any>('/cart', { method: 'DELETE', token }),
};

// Orders
export const ordersApi = {
  create: (token: string, data: { addressId?: string; paymentMethod?: string; notes?: string; idempotencyKey?: string }) =>
    fetchApi<any>('/orders', { method: 'POST', token, body: JSON.stringify(data) }),
  list: (token: string) => fetchApi<any[]>('/orders', { token }),
  getById: (token: string, id: string) => fetchApi<any>(`/orders/${id}`, { token }),
  getWhatsApp: (token: string, id: string) => fetchApi<any>(`/orders/${id}/whatsapp`, { token }),
};

// Addresses
export const addressesApi = {
  list: (token: string) => fetchApi<any[]>('/addresses', { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/addresses', { method: 'POST', token, body: JSON.stringify(data) }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/addresses/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/addresses/${id}`, { method: 'DELETE', token }),
};

// Admin
export const adminApi = {
  getStats: (token: string) => fetchApi<any>('/admin/stats', { token }),
  getOrders: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<{ orders: any[]; pagination: any }>(`/admin/orders${query}`, { token });
  },
  getOrderById: (token: string, id: string) =>
    fetchApi<any>(`/admin/orders/${id}`, { token }),
  getShippingSettings: (token: string) => fetchApi<{ standardFee: number; freeShippingThreshold: number; enableFreeShipping: boolean }>('/admin/shipping', { token }),
  updateShippingSettings: (token: string, settings: { standardFee: number; freeShippingThreshold: number; enableFreeShipping: boolean }) => 
    fetchApi<any>('/admin/shipping', { token, method: 'PUT', body: JSON.stringify(settings) }),
  getBusinessSettings: (token: string) => fetchApi<any>('/admin/business', { token }),
  updateBusinessSettings: (token: string, settings: any) => 
    fetchApi<any>('/admin/business', { token, method: 'PUT', body: JSON.stringify(settings) }),
  getCustomers: (token: string) => fetchApi<any[]>('/admin/customers', { token }),
  getCustomer: (token: string, id: string) => fetchApi<any>(`/admin/customers/${id}`, { token }),
  deleteCustomer: (token: string, id: string) =>
    fetchApi<any>(`/admin/customers/${id}`, { method: 'DELETE', token }),
  updateCustomer: (token: string, id: string, body: { firstName: string; lastName: string; email: string; phone?: string | null }) =>
    fetchApi<any>(`/admin/customers/${id}`, { method: 'PUT', token, body: JSON.stringify(body) }),
  updateOrderStatus: (token: string, id: string, status: string) =>
    fetchApi<any>(`/admin/orders/${id}/status`, { method: 'PUT', token, body: JSON.stringify({ status }) }),
  deleteOrder: (token: string, id: string) =>
    fetchApi<any>(`/admin/orders/${id}`, { method: 'DELETE', token }),
  getInventory: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<any[]>(`/admin/inventory${query}`, { token });
  },
  getBestSellers: (token: string) => fetchApi<any[]>('/admin/analytics/best-sellers', { token }),
  getEnquiries: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<{ enquiries: any[]; pagination: any }>(`/admin/enquiries${query}`, { token });
  },
  updateEnquiry: (token: string, id: string, data: { status?: string; notes?: string }) =>
    fetchApi<any>(`/admin/enquiries/${id}`, { method: 'PATCH', token, body: JSON.stringify(data) }),
  replyEnquiry: (token: string, id: string, data: { subject: string; message: string }) =>
    fetchApi<any>(`/admin/enquiries/${id}/reply`, { method: 'POST', token, body: JSON.stringify(data) }),
  upsertSetting: (token: string, data: { key: string; value: string; group?: string; description?: string; isPublic?: boolean }) =>
    fetchApi<any>('/settings', { token, method: 'POST', body: JSON.stringify(data) }),
  getSetting: (token: string, key: string) =>
    fetchApi<any>(`/settings/${key}`, { token }),
  catalogueCleanupDryRun: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<{
      totals: { total: number; KEEP: number; REVIEW: number; REMOVE: number; alreadyArchived: number };
      products: any[];
      brands: string[];
      categories: string[];
    }>(`/admin/catalogue-cleanup/dry-run${query}`, { token });
  },
  catalogueCleanupBatches: (token: string) =>
    fetchApi<{ batches: any[] }>('/admin/catalogue-cleanup/batches', { token }),
  catalogueCleanupArchive: (token: string, productIds: string[], confirmText: 'ARCHIVE') =>
    fetchApi<{ batchId: string; archived: number; products: any[] }>(
      '/admin/catalogue-cleanup/archive',
      { token, method: 'POST', body: JSON.stringify({ productIds, confirmText }) },
    ),
  catalogueCleanupRestore: (token: string, batchId: string, confirmText: 'RESTORE') =>
    fetchApi<{ batchId: string; restored: number }>(
      '/admin/catalogue-cleanup/restore',
      { token, method: 'POST', body: JSON.stringify({ batchId, confirmText }) },
    ),
  catalogueCleanupDeletePermanent: (token: string, batchId: string, confirmText: 'DELETE PERMANENT') =>
    fetchApi<{ batchId: string; deleted: number; alreadyGone: number }>(
      '/admin/catalogue-cleanup/delete-permanent',
      { token, method: 'POST', body: JSON.stringify({ batchId, confirmText }) },
    ),
  catalogueCleanupExportUrl: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return `${API_URL}/admin/catalogue-cleanup/export.csv${query}`;
  },
  priceAdjustPreview: (token: string, percent: number) =>
    fetchApi<{
      percent: number;
      total: number;
      direction: 'increase' | 'decrease';
      sample: Array<{
        id: string;
        sku: string | null;
        name: string;
        sellingPrice: number;
        newSelling: number;
        originalPrice: number | null;
        newOriginal: number | null;
      }>;
    }>('/admin/prices/preview', { token, method: 'POST', body: JSON.stringify({ percent }) }),
  priceAdjustApply: (token: string, percent: number, confirmText: 'ADJUST PRICES') =>
    fetchApi<{
      percent: number;
      updated: number;
      backupFile: string;
      direction: 'increase' | 'decrease';
    }>('/admin/prices/apply', { token, method: 'POST', body: JSON.stringify({ percent, confirmText }) }),
  priceAdjustBackups: (token: string) =>
    fetchApi<{
      backups: Array<{
        fileName: string;
        size: number;
        modifiedAt: string;
        percent: number | null;
        productCount: number | null;
      }>;
    }>('/admin/prices/backups', { token }),
  priceAdjustRestore: (token: string, fileName: string, confirmText: 'RESTORE PRICES') =>
    fetchApi<{ restored: number; backupFile: string }>(
      '/admin/prices/restore',
      { token, method: 'POST', body: JSON.stringify({ fileName, confirmText }) },
    ),
};

// Analytics
export const analyticsApi = {
  getSummary: (token: string) => fetchApi<any>('/analytics/summary', { token }),
  getTopPages: (token: string, days?: number) => fetchApi<any[]>(`/analytics/top-pages?days=${days || 7}`, { token }),
  getTopProducts: (token: string, days?: number) => fetchApi<any[]>(`/analytics/top-products?days=${days || 7}`, { token }),
  getTrafficSources: (token: string, days?: number) => fetchApi<any[]>(`/analytics/traffic-sources?days=${days || 7}`, { token }),
  getDeviceBreakdown: (token: string, days?: number) => fetchApi<any[]>(`/analytics/device-breakdown?days=${days || 7}`, { token }),
  getVisitorsOverTime: (token: string, days?: number) => fetchApi<any[]>(`/analytics/visitors-over-time?days=${days || 30}`, { token }),
  getBrowsers: (token: string, days?: number) => fetchApi<any[]>(`/analytics/browsers?days=${days || 7}`, { token }),
  getProductAnalytics: (token: string, productId: string) => fetchApi<any>(`/analytics/product/${productId}`, { token }),
  getCustomerSummary: (token: string) => fetchApi<any>('/analytics/customers/summary', { token }),
  getRecentCustomers: (token: string, limit?: number) => fetchApi<any[]>(`/analytics/customers/recent?limit=${limit || 10}`, { token }),
  // Detailed endpoints
  getVisitorsList: (token: string, days?: number) => fetchApi<any[]>(`/analytics/visitors-list?days=${days || 1}`, { token }),
  getHourlyVisitors: (token: string) => fetchApi<any[]>('/analytics/hourly', { token }),
  getDetailedPageViews: (token: string, days?: number) => fetchApi<any[]>(`/analytics/detailed-page-views?days=${days || 7}`, { token }),
  getDetailedProductViews: (token: string, days?: number) => fetchApi<any[]>(`/analytics/detailed-product-views?days=${days || 7}`, { token }),
  getUniqueVisitorsDetail: (token: string, days?: number) => fetchApi<any[]>(`/analytics/unique-visitors-detail?days=${days || 7}`, { token }),
  getNewVsReturning: (token: string, days?: number) => fetchApi<any>(`/analytics/new-vs-returning?days=${days || 7}`, { token }),
  getWeeklyBreakdown: (token: string) => fetchApi<any>('/analytics/weekly-breakdown', { token }),
  getLiveVisitors: (token: string) => fetchApi<any>('/analytics/live', { token }),
  getNewCustomersDetailed: (token: string, days?: number) => fetchApi<any[]>(`/analytics/customers/new-detailed?days=${days || 1}`, { token }),
  getCustomerRegistrations: (token: string, days?: number) => fetchApi<any[]>(`/analytics/customers/registrations?days=${days || 30}`, { token }),
};

// Bookings (public + admin)
export const bookingsApi = {
  create: (data: any) =>
    fetchApi<any>('/bookings', { method: 'POST', body: JSON.stringify(data) }),
  list: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<{ bookings: any[]; pagination: any }>(`/bookings${query}`, { token });
  },
  getById: (token: string, id: string) =>
    fetchApi<any>(`/bookings/${id}`, { token }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/bookings/${id}`, { method: 'PATCH', token, body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/bookings/${id}`, { method: 'DELETE', token }),
  reply: (token: string, id: string, data: { subject: string; message: string }) =>
    fetchApi<any>(`/bookings/${id}/reply`, { method: 'POST', token, body: JSON.stringify(data) }),
};

// Invoices (admin)
export const invoicesApi = {
  list: (token: string) => fetchApi<any[]>('/admin/invoices', { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/admin/invoices', { method: 'POST', token, body: JSON.stringify(data) }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/admin/invoices/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/admin/invoices/${id}`, { method: 'DELETE', token }),
};

// Product Import (admin)
export const importApi = {
  getSettings: (token: string) => fetchApi<any>('/import/settings', { token }),
  updateSettings: (token: string, data: { globalMarkup: number }) =>
    fetchApi<any>('/import/settings', { method: 'PATCH', token, body: JSON.stringify(data) }),
  importSingle: (token: string, data: {
    name: string;
    description: string;
    category: string;
    supplierName?: string;
    supplierSku?: string;
    costPrice: number;
    markupPercentage?: number;
    imageUrl?: string;
    condition?: 'NEW' | 'REFURBISHED';
    stockQuantity?: number;
    tags?: string[];
  }) => fetchApi<any>('/import/single', { method: 'POST', token, body: JSON.stringify(data) }),
  previewCsv: async (token: string, file: File, globalMarkup?: number) => {
    const formData = new FormData();
    formData.append('file', file);
    if (typeof globalMarkup === 'number') {
      formData.append('globalMarkup', String(globalMarkup));
    }

    const res = await fetch(`${API_URL}/import/csv/preview`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${res.status}`);
    }

    return res.json();
  },
  importCsv: async (
    token: string,
    file: File,
    settings?: { globalMarkup?: number; skipDuplicates?: boolean; uploadImages?: boolean }
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    if (settings?.globalMarkup !== undefined) {
      formData.append('globalMarkup', String(settings.globalMarkup));
    }
    if (settings?.skipDuplicates !== undefined) {
      formData.append('skipDuplicates', String(settings.skipDuplicates));
    }
    if (settings?.uploadImages !== undefined) {
      formData.append('uploadImages', String(settings.uploadImages));
    }

    const res = await fetch(`${API_URL}/import/csv`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${res.status}`);
    }

    return res.json();
  },
  previewCsvMapped: async (token: string, file: File, columnMap: Record<string, string>, globalMarkup?: number) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('columnMap', JSON.stringify(columnMap));
    if (typeof globalMarkup === 'number') formData.append('globalMarkup', String(globalMarkup));

    const res = await fetch(`${API_URL}/import/csv/preview-mapped`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${res.status}`);
    }
    return res.json();
  },
  importCsvMapped: async (
    token: string,
    file: File,
    columnMap: Record<string, string>,
    settings?: { globalMarkup?: number; skipDuplicates?: boolean; uploadImages?: boolean; addVatToCost?: boolean; vatRate?: number; defaultCategory?: string; defaultSupplierName?: string }
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('columnMap', JSON.stringify(columnMap));
    if (settings?.globalMarkup !== undefined) formData.append('globalMarkup', String(settings.globalMarkup));
    if (settings?.skipDuplicates !== undefined) formData.append('skipDuplicates', String(settings.skipDuplicates));
    if (settings?.uploadImages !== undefined) formData.append('uploadImages', String(settings.uploadImages));
    if (settings?.addVatToCost !== undefined) formData.append('addVatToCost', String(settings.addVatToCost));
    if (settings?.vatRate !== undefined) formData.append('vatRate', String(settings.vatRate));
    if (settings?.defaultCategory) formData.append('defaultCategory', settings.defaultCategory);
    if (settings?.defaultSupplierName) formData.append('defaultSupplierName', settings.defaultSupplierName);

    const res = await fetch(`${API_URL}/import/csv/mapped`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${res.status}`);
    }
    return res.json();
  },
  importRows: async (
    token: string,
    rows: any[],
    settings?: {
      globalMarkup?: number;
      skipDuplicates?: boolean;
      uploadImages?: boolean;
      addVatToCost?: boolean;
      vatRate?: number;
      fileName?: string;
    }
  ) => {
    const res = await fetch(`${API_URL}/import/rows`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows, ...settings }),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${res.status}`);
    }
    return res.json();
  },
  getImportJobs: (token: string) => fetchApi<any[]>('/import/jobs', { token }),
  getImportJob: (token: string, id: string) => fetchApi<any>(`/import/jobs/${id}`, { token }),
  downloadTemplate: async (token: string) => {
    const res = await fetch(`${API_URL}/import/template`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${res.status}`);
    }

    return res.blob();
  },
};

export const notificationsApi = {
  getNotifications: (token: string, options?: { unreadOnly?: boolean; limit?: number }) => {
    const params = new URLSearchParams();
    if (options?.unreadOnly) params.set('unreadOnly', 'true');
    if (options?.limit) params.set('limit', String(options.limit));
    const queryString = params.toString();
    return fetchApi<any[]>(`/notifications${queryString ? `?${queryString}` : ''}`, { token });
  },
  getUnreadCount: (token: string) => fetchApi<{ count: number }>('/notifications/unread-count', { token }),
  getAdminReadState: (token: string) => fetchApi<{ sourceKeys: string[] }>('/notifications/admin-read-state', { token }),
  markAdminRead: (token: string, sourceKeys: string[]) => fetchApi<{ success: boolean; updated: number }>('/notifications/admin-read-state', { method: 'POST', token, body: JSON.stringify({ sourceKeys }) }),
  markAsRead: (token: string, id: string) => fetchApi<any>(`/notifications/${id}/read`, { method: 'PATCH', token }),
  markAllAsRead: (token: string) => fetchApi<any>('/notifications/read-all', { method: 'PATCH', token }),
  deleteNotification: (token: string, id: string) => fetchApi<any>(`/notifications/${id}`, { method: 'DELETE', token }),
  clearAll: (token: string) => fetchApi<any>('/notifications', { method: 'DELETE', token }),
};

// Suppliers
export const suppliersApi = {
  list: (token: string, active?: boolean) => {
    const query = active !== undefined ? `?active=${active}` : '';
    return fetchApi<any[]>(`/suppliers${query}`, { token });
  },
  getById: (token: string, id: string) => fetchApi<any>(`/suppliers/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/suppliers', { method: 'POST', token, body: JSON.stringify(data) }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/suppliers/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/suppliers/${id}`, { method: 'DELETE', token }),
};

// Returns
export const returnsApi = {
  // Customer
  create: (token: string, data: any) =>
    fetchApi<any>('/returns', { method: 'POST', token, body: JSON.stringify(data) }),
  list: (token: string) => fetchApi<any[]>('/returns', { token }),
  getById: (token: string, id: string) => fetchApi<any>(`/returns/${id}`, { token }),
  // Admin
  adminList: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<any[]>(`/returns/admin/all${query}`, { token });
  },
  adminGetById: (token: string, id: string) => fetchApi<any>(`/returns/admin/${id}`, { token }),
  adminUpdateStatus: (token: string, id: string, data: { status: string; note?: string; adminNote?: string; customerVisibleNote?: string }) =>
    fetchApi<any>(`/returns/admin/${id}/status`, { method: 'PUT', token, body: JSON.stringify(data) }),
  adminAddNote: (token: string, id: string, data: { adminNote?: string; customerVisibleNote?: string }) =>
    fetchApi<any>(`/returns/admin/${id}/note`, { method: 'PUT', token, body: JSON.stringify(data) }),
};

// SEO
export const seoApi = {
  getProductScores: (token: string) => fetchApi<any>('/seo/products/score', { token }),
  generateAll: (token: string, overwrite: boolean = false) => fetchApi<any>('/seo/generate-all', { method: 'POST', token, body: JSON.stringify({ overwrite }) }),
  assignBrands: (token: string) => fetchApi<any>('/seo/assign-brands', { method: 'POST', token, body: JSON.stringify({}) }),
  getHealth: (token: string) => fetchApi<any>('/seo/health', { token }),
  getProductSeo: (productId: string) => fetchApi<any>(`/seo/product/${productId}`),
  extractSpecs: (token: string, opts: { onlyWithoutSpecs: boolean; replace: boolean; removeFromAdditionalInfo: boolean }) =>
    fetchApi<any>('/seo/extract-specs', { method: 'POST', token, body: JSON.stringify(opts) }),
  scanSupplierWording: (token: string) => fetchApi<any>('/seo/cleanup/scan', { token }),
  cleanSupplierWording: (token: string, opts: { onlyAffected: boolean; previewOnly: boolean }) =>
    fetchApi<any>('/seo/cleanup/execute', { method: 'POST', token, body: JSON.stringify(opts) }),
  createCleanupBackup: (token: string) => fetchApi<any>('/seo/cleanup/backup', { method: 'POST', token }),
  // New SEO Center endpoints
  getDashboardStats: (token: string) => fetchApi<any>('/seo/dashboard-stats', { token }),
  getProductEditor: (token: string, id: string) => fetchApi<any>(`/seo/product/${id}/editor`, { token }),
  updateProductSeo: (token: string, id: string, data: any) => fetchApi<any>(`/seo/product/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  regenerateProductSeo: (token: string, id: string, overwrite: boolean = false) => fetchApi<any>(`/seo/product/${id}/regenerate`, { method: 'POST', token, body: JSON.stringify({ overwrite }) }),
  getCategories: (token: string) => fetchApi<any[]>('/seo/categories', { token }),
  updateCategory: (token: string, id: string, data: any) => fetchApi<any>(`/seo/category/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  getPages: (token: string) => fetchApi<any[]>('/seo/pages', { token }),
  updatePage: (token: string, slug: string, data: any) => fetchApi<any>(`/seo/pages/${slug}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  runAudit: (token: string) => fetchApi<any>('/seo/audit', { token }),
  getSettings: (token: string) => fetchApi<any>('/seo/settings', { token }),
  updateSettings: (token: string, data: any) => fetchApi<any>('/seo/settings', { method: 'PUT', token, body: JSON.stringify(data) }),
  generateSchemas: (token: string, overwrite: boolean = false) => fetchApi<any>('/seo/generate-schemas', { method: 'POST', token, body: JSON.stringify({ overwrite }) }),
  optimizeSlugs: (token: string, dryRun: boolean = true) => fetchApi<any>('/seo/optimize-slugs', { method: 'POST', token, body: JSON.stringify({ dryRun }) }),
};

// Google Indexing / Search Console
export const googleIndexingApi = {
  getDashboard: (token: string) => fetchApi<any>('/seo/google-indexing/dashboard', { token }),
  getImportantPages: (token: string) => fetchApi<any>('/seo/google-indexing/important-pages', { token }),
  inspectUrl: (token: string, url: string, pageType: string = 'page', notes?: string) =>
    fetchApi<any>('/seo/google-indexing/inspect', { method: 'POST', token, body: JSON.stringify({ url, pageType, notes }) }),
  inspectBatch: (token: string, urls: { url: string; pageType: string }[], notes?: string) =>
    fetchApi<any>('/seo/google-indexing/inspect-batch', { method: 'POST', token, body: JSON.stringify({ urls, notes }) }),
  getPriorityProducts: (token: string, limit: number = 20) =>
    fetchApi<any>(`/seo/google-indexing/priority-products?limit=${limit}`, { token }),
  getFollowUps: (token: string) => fetchApi<any>('/seo/google-indexing/follow-ups', { token }),
  updateNotes: (token: string, url: string, notes: string) =>
    fetchApi<any>('/seo/google-indexing/notes', { method: 'PUT', token, body: JSON.stringify({ url, notes }) }),
  dismissFollowUp: (token: string, url: string) =>
    fetchApi<any>('/seo/google-indexing/dismiss-follow-up', { method: 'POST', token, body: JSON.stringify({ url }) }),
  getHealthReport: (token: string) => fetchApi<any>('/seo/google-indexing/health-report', { token }),
  getChecklist: (token: string) => fetchApi<any>('/seo/google-indexing/checklist', { token }),
  updateChecklist: (token: string, data: Record<string, boolean>) =>
    fetchApi<any>('/seo/google-indexing/checklist', { method: 'PUT', token, body: JSON.stringify(data) }),
  generateAltText: (token: string) => fetchApi<any>('/seo/google-indexing/generate-alt-text', { method: 'POST', token }),
  buildRelatedLinks: (token: string) => fetchApi<any>('/seo/google-indexing/build-related-links', { method: 'POST', token }),
  generateSchemas: (token: string) => fetchApi<any>('/seo/google-indexing/generate-schemas', { method: 'POST', token }),
  refreshSitemap: (token: string) => fetchApi<any>('/seo/google-indexing/refresh-sitemap', { method: 'POST', token }),
};

// Public (no auth required)
export const publicApi = {
  getShippingSettings: () => fetchApi<{ standardFee: number; freeShippingThreshold: number; enableFreeShipping: boolean }>('/shipping-settings'),
  getAnnouncements: () => fetchApi<Array<{ icon: string; text: string }>>('/announcements'),
  getPaymentMethods: () => fetchApi<{ eft: boolean; payfast: boolean; ozow: boolean }>('/payments/methods'),
};
