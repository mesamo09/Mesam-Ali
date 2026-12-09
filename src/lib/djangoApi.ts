import {
  Category,
  CommissionLedger,
  CourierProviderSlug,
  CourierWebhookEventLog,
  CustomerUser,
  DeliveryAssignment,
  DeliveryMode,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  RiderProfile,
  SellerOrder,
  SellerPayout,
  SellerProfile,
  ShippingAddress,
  SubOrderStatus,
} from '../types';

export interface BootstrapResponse {
  categories: Category[];
  allCategories?: Category[];
  products: Product[];
  totalProductsCount?: number;
  brands?: string[];
  sellers: SellerProfile[];
  orders: Order[];
  sellerOrders: SellerOrder[];
  commissionLedgers: CommissionLedger[];
  sellerPayouts: SellerPayout[];
  user: CustomerUser | null;
  adminClaimed: boolean;
  envPasscodeConfigured: boolean;
}

export interface PaginatedProductsParams {
  q?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  sellerId?: string;
  featured?: boolean;
  inStock?: boolean;
  minPrice?: number | string;
  maxPrice?: number | string;
  make?: string;
  model?: string;
  year?: number | string;
  sort?: string;
  page?: number;
  pageSize?: number;
  includeUnapproved?: boolean;
}

export interface PaginatedProductsResponse {
  items: Product[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  facets?: {
    brands: string[];
    categoryCounts: Record<string, number>;
  };
}

export interface BulkImportValidationError {
  row: number;
  field: string;
  message: string;
}

export interface BulkImportResponse {
  success: boolean;
  valid: boolean;
  validateOnly?: boolean;
  totalRows?: number;
  toCreate?: number;
  toUpdate?: number;
  createdCount?: number;
  updatedCount?: number;
  importedIds?: string[];
  errors: BulkImportValidationError[];
  preview?: {
    action: 'create' | 'update';
    sku: string;
    name: string;
    category: string;
    subcategory: string;
    price: number;
    stock: number;
    variationsCount: number;
    compatCount: number;
  }[];
  error?: string;
}

export interface ContactInquiryPayload {
  name: string;
  email: string;
  phone?: string;
  vehicleInfo?: string;
  subject: string;
  message: string;
}

// In-memory auth token avoids persisting bearer credentials in browser localStorage
let inMemoryToken: string | null = null;

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

const API_BASE = (import.meta.env.VITE_DJANGO_API_URL || '').trim().replace(/\/+$/, '');

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T }> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const targetUrl = path.startsWith('http') ? path : `${API_BASE}${path}`;

  try {
    const res = await fetch(targetUrl, {
      ...options,
      headers,
    });
    const text = await res.text();
    let parsed: any = {};
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { error: text || 'Unexpected server response.' };
    }
    return { ok: res.ok, status: res.status, data: parsed as T };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: { error: err?.message || 'Unable to reach Django backend.' } as T,
    };
  }
}

export const djangoApi = {
  health: () => apiRequest<{ ok: boolean; framework: string; categories: number; products: number }>('/api/health/'),
  bootstrap: () => apiRequest<BootstrapResponse>('/api/bootstrap/'),

  login: (payload: { email: string; password: string }) =>
    apiRequest<{ success: boolean; token?: string; user?: CustomerUser; error?: string }>('/api/auth/login/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: { email: string; password: string; fullName: string; phone?: string }) =>
    apiRequest<{ success: boolean; token?: string; user?: CustomerUser; message?: string; error?: string }>(
      '/api/auth/register/',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  logout: () =>
    apiRequest<{ success: boolean }>('/api/auth/logout/', {
      method: 'POST',
    }),

  resetPassword: (email: string) =>
    apiRequest<{ success: boolean; message?: string; error?: string }>('/api/auth/reset-password/', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  claimAdmin: (payload: { email: string; password: string; fullName?: string }) =>
    apiRequest<{ success: boolean; token?: string; user?: CustomerUser; error?: string }>('/api/auth/admin-claim/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProfile: (updated: Partial<CustomerUser>) =>
    apiRequest<{ success: boolean; user?: CustomerUser; error?: string }>('/api/profile/', {
      method: 'PATCH',
      body: JSON.stringify(updated),
    }),

  createOrder: (payload: {
    items: { productId: string; variationId?: string | null; quantity: number }[];
    shippingAddress: ShippingAddress;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    paymentDetails?: { transactionReference?: string; senderAccount?: string; notes?: string };
  }) =>
    apiRequest<{ success?: boolean; order?: Order; error?: string }>('/api/orders/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listCategories: () =>
    apiRequest<{ categories: Category[]; allCategories: Category[]; error?: string }>('/api/categories/'),

  listProducts: (params: PaginatedProductsParams = {}) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.category && params.category !== 'all') sp.set('category', params.category);
    if (params.subcategory && params.subcategory !== 'all') sp.set('subcategory', params.subcategory);
    if (params.brand && params.brand !== 'all') sp.set('brand', params.brand);
    if (params.sellerId && params.sellerId !== 'all') sp.set('sellerId', params.sellerId);
    if (params.featured) sp.set('featured', 'true');
    if (params.inStock) sp.set('inStock', 'true');
    if (params.minPrice !== undefined && params.minPrice !== '') sp.set('minPrice', String(params.minPrice));
    if (params.maxPrice !== undefined && params.maxPrice !== '') sp.set('maxPrice', String(params.maxPrice));
    if (params.make) sp.set('make', params.make);
    if (params.model) sp.set('model', params.model);
    if (params.year) sp.set('year', String(params.year));
    if (params.sort) sp.set('sort', params.sort);
    if (params.page) sp.set('page', String(params.page));
    if (params.pageSize) sp.set('pageSize', String(params.pageSize));
    if (params.includeUnapproved) sp.set('includeUnapproved', 'true');
    const qs = sp.toString();
    return apiRequest<PaginatedProductsResponse>(`/api/products/${qs ? `?${qs}` : ''}`);
  },

  exportCatalog: async (options: {
    format: 'csv' | 'xlsx';
    template?: boolean;
    sellerId?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const token = getAuthToken();
    const sp = new URLSearchParams({ format: options.format });
    if (options.template) sp.set('template', 'true');
    if (options.sellerId) sp.set('sellerId', options.sellerId);
    const targetUrl = `${API_BASE}/api/catalog/export/?${sp.toString()}`;
    try {
      const res = await fetch(targetUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const text = await res.text();
        let err = 'Export failed.';
        try {
          err = JSON.parse(text).error || err;
        } catch {
          if (text) err = text;
        }
        return { ok: false, error: err };
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mesam-catalog-${options.template ? 'template' : 'export'}.${options.format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return { ok: true };
    } catch (e: any) {
      return { ok: false, error: e?.message || 'Network error downloading catalog.' };
    }
  },

  importCatalogFile: async (
    file: File,
    options: { validateOnly: boolean; mode?: 'upsert' | 'create_only' }
  ): Promise<{ ok: boolean; status: number; data: BulkImportResponse }> => {
    const token = getAuthToken();
    const form = new FormData();
    form.append('file', file);
    form.append('validateOnly', options.validateOnly ? 'true' : 'false');
    form.append('mode', options.mode || 'upsert');
    try {
      const res = await fetch(`${API_BASE}/api/catalog/import/`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const text = await res.text();
      let parsed: any = {};
      try {
        parsed = text ? JSON.parse(text) : {};
      } catch {
        parsed = { success: false, valid: false, errors: [{ row: 0, field: 'file', message: text || 'Invalid response.' }] };
      }
      return { ok: res.ok, status: res.status, data: parsed as BulkImportResponse };
    } catch (e: any) {
      return {
        ok: false,
        status: 0,
        data: {
          success: false,
          valid: false,
          errors: [{ row: 0, field: 'network', message: e?.message || 'Unable to reach server.' }],
        },
      };
    }
  },

  trackOrder: (orderId: string) =>
    apiRequest<{ order?: Order; error?: string }>(`/api/orders/track/?orderId=${encodeURIComponent(orderId)}`),

  submitPaymentProof: (orderId: string, payload: { transactionReference: string; senderAccount?: string; notes?: string }) =>
    apiRequest<{ success: boolean; message?: string; order?: Order; error?: string }>(
      `/api/orders/${encodeURIComponent(orderId)}/payment-proof/`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  applySeller: (payload: Omit<SellerProfile, 'id' | 'status' | 'rating' | 'totalCompletedOrders' | 'createdAt'>) =>
    apiRequest<{ success: boolean; message?: string; seller?: SellerProfile; error?: string }>('/api/sellers/apply/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateSubOrderStatus: (subOrderId: string, payload: { status: SubOrderStatus; courierName?: string; trackingNumber?: string }) =>
    apiRequest<{ success: boolean; sellerOrder?: SellerOrder; error?: string }>(
      `/api/seller-orders/${encodeURIComponent(subOrderId)}/status/`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  adminVerifyPayment: (orderId: string, payload: { isApproved: boolean; adminNotes?: string }) =>
    apiRequest<{ success: boolean; order?: Order; error?: string }>(
      `/api/admin/orders/${encodeURIComponent(orderId)}/verify-payment/`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  adminUpdateOrderStatus: (orderId: string, payload: { status: OrderStatus; note?: string }) =>
    apiRequest<{ success: boolean; order?: Order; error?: string }>(
      `/api/admin/orders/${encodeURIComponent(orderId)}/status/`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  adminSellerKyc: (sellerId: string, payload: { status: 'approved' | 'rejected' | 'suspended'; reason?: string }) =>
    apiRequest<{ success: boolean; seller?: SellerProfile; error?: string }>(
      `/api/admin/sellers/${encodeURIComponent(sellerId)}/kyc/`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  adminRecordPayout: (payload: { sellerId: string; amount: number; ibftReference: string; notes?: string }) =>
    apiRequest<{ success: boolean; payout?: SellerPayout; error?: string }>('/api/admin/payouts/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminMatureEscrow: () =>
    apiRequest<{ success: boolean; maturedCount?: number; error?: string }>('/api/admin/escrow/mature/', {
      method: 'POST',
    }),

  adminCreateProduct: (product: Omit<Product, 'id'>) =>
    apiRequest<{ success: boolean; product?: Product; error?: string }>('/api/admin/products/', {
      method: 'POST',
      body: JSON.stringify(product),
    }),

  adminEditProduct: (productId: string, updatedFields: Partial<Product>) =>
    apiRequest<{ success: boolean; product?: Product; error?: string }>(
      `/api/admin/products/${encodeURIComponent(productId)}/`,
      {
        method: 'PATCH',
        body: JSON.stringify(updatedFields),
      }
    ),

  adminDeleteProduct: (productId: string) =>
    apiRequest<{ success: boolean; error?: string }>(`/api/admin/products/${encodeURIComponent(productId)}/`, {
      method: 'DELETE',
    }),

  adminCreateCategory: (payload: { name: string; description: string; parentId?: string | null }) =>
    apiRequest<{ success: boolean; category?: Category; error?: string }>('/api/admin/categories/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminResetDemo: () =>
    apiRequest<{ success: boolean }>('/api/admin/reset-demo/', {
      method: 'POST',
    }),

  submitContact: (payload: ContactInquiryPayload) =>
    apiRequest<{ success: boolean; message?: string; inquiry?: any; error?: string }>('/api/contact/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOrderTracking: (orderId: string) =>
    apiRequest<{
      orderId?: string;
      status?: string;
      trackingNumber?: string;
      estimatedDelivery?: string;
      destination?: { city: string; address: string };
      assignments?: DeliveryAssignment[];
      serverTime?: string;
      error?: string;
    }>(`/api/orders/${encodeURIComponent(orderId)}/tracking/`),

  getRiderAssignments: () =>
    apiRequest<{ rider?: RiderProfile | null; assignments?: DeliveryAssignment[]; error?: string }>(
      '/api/rider/assignments/'
    ),

  startRiderDelivery: (assignmentId: string) =>
    apiRequest<{ success?: boolean; assignment?: DeliveryAssignment; error?: string }>(
      `/api/rider/assignments/${encodeURIComponent(assignmentId)}/start/`,
      { method: 'POST', body: JSON.stringify({}) }
    ),

  completeRiderDelivery: (assignmentId: string, note?: string) =>
    apiRequest<{ success?: boolean; assignment?: DeliveryAssignment; error?: string }>(
      `/api/rider/assignments/${encodeURIComponent(assignmentId)}/complete/`,
      { method: 'POST', body: JSON.stringify({ note: note || '' }) }
    ),

  sendRiderLocation: (
    assignmentId: string,
    payload: {
      latitude: number;
      longitude: number;
      accuracyMeters?: number | null;
      speedMps?: number | null;
      headingDeg?: number | null;
      clientTimestamp?: string;
      sequence?: number;
    }
  ) =>
    apiRequest<{ success?: boolean; error?: string }>(
      `/api/rider/assignments/${encodeURIComponent(assignmentId)}/location/`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  adminListRiders: () =>
    apiRequest<{ riders?: RiderProfile[]; error?: string }>('/api/admin/riders/'),

  adminCreateRider: (payload: {
    name: string;
    email: string;
    password?: string;
    phone?: string;
    vehicleType: 'bike' | 'car' | 'van';
    vehiclePlate?: string;
    city: string;
    isVerified?: boolean;
    isAvailable?: boolean;
  }) =>
    apiRequest<{ success?: boolean; rider?: RiderProfile; error?: string }>('/api/admin/riders/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminUpdateRider: (
    riderId: string,
    payload: Partial<{
      phone: string;
      vehicleType: 'bike' | 'car' | 'van';
      vehiclePlate: string;
      city: string;
      isVerified: boolean;
      isAvailable: boolean;
    }>
  ) =>
    apiRequest<{ success?: boolean; rider?: RiderProfile; error?: string }>(
      `/api/admin/riders/${encodeURIComponent(riderId)}/`,
      { method: 'PATCH', body: JSON.stringify(payload) }
    ),

  adminListDeliveries: () =>
    apiRequest<{
      assignments?: DeliveryAssignment[];
      riders?: RiderProfile[];
      webhookEvents?: CourierWebhookEventLog[];
      error?: string;
    }>('/api/admin/deliveries/'),

  adminAssignDelivery: (payload: {
    orderId: string;
    sellerOrderId?: string | null;
    deliveryMode: DeliveryMode;
    riderId?: string;
    providerSlug?: CourierProviderSlug;
    courierName?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    destinationLat?: number | null;
    destinationLng?: number | null;
    destinationLabel?: string;
    note?: string;
  }) =>
    apiRequest<{ success?: boolean; assignment?: DeliveryAssignment; error?: string }>(
      '/api/admin/deliveries/assign/',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  adminSyncCourier: (assignmentId: string) =>
    apiRequest<{ success?: boolean; assignment?: DeliveryAssignment; error?: string }>(
      `/api/admin/deliveries/${encodeURIComponent(assignmentId)}/sync-courier/`,
      { method: 'POST', body: JSON.stringify({}) }
    ),
};
