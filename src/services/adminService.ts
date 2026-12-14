import { apiRequest, API_BASE_URL, refreshAdminSession } from './apiClient';

export interface AdminUser {
    id: string;
    fullName: string;
    email: string;
    role: 'SUPER_ADMIN' | 'CATALOG_MANAGER' | 'ORDER_MANAGER' | 'SUPPORT_AGENT';
    permissions: string[];
}

export interface DashboardSummary {
    orders: {
        total: number;
        today: number;
        pending: number;
        processing: number;
        shipped: number;
        delivered: number;
        cancelled: number;
    };
    products: {
        total: number;
        active: number;
        draft: number;
        archived: number;
        lowStock: number;
        outOfStock: number;
    };
    customers: {
        total: number;
    };
    revenue: {
        totalOrderValue: number;
        collectedRevenue: number;
        pendingCodRevenue: number;
        collectedCodRevenue: number;
    };
}

export interface SalesTrendItem {
    date: string;
    orders: number;
    revenue: number;
}

export interface TopProductItem {
    name: string;
    unitsSold: number;
    totalRevenue: number;
}

export interface DashboardAnalytics {
    salesTrend: SalesTrendItem[];
    topProducts: TopProductItem[];
    categories: Array<{ id: string; name: string; slug: string; productCount: number }>;
}

export interface RecentOrderItem {
    id: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    totalAmount: number;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    createdAt: string;
    itemCount: number;
}

export interface AdminProductVariant {
    id: string;
    sku: string;
    packSizeLabel: string;
    volumeMl?: number | null;
    weightGrams?: number | null;
    shippingWeightGrams?: number | null;
    packagingWeightGrams?: number;
    weightStatus?: 'ESTIMATED' | 'VERIFIED';
    weightUpdatedAt?: string | null;
    price: number;
    salePrice?: number | null;
    stockQuantity: number;
    isAvailable: boolean;
    isDefault: boolean;
}

export interface AdminProductImage {
    id: string;
    url: string;
    altText?: string | null;
    sortOrder: number;
    isPrimary: boolean;
}

export interface AdminCategory {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    imageUrl?: string | null;
    sortOrder: number;
    isActive: boolean;
    _count?: { products: number };
}

export interface AdminProduct {
    id: string;
    slug: string;
    name: string;
    shortName: string;
    kicker: string;
    subtitle: string;
    description: string;
    categoryId: string;
    category: AdminCategory;
    petCategory: 'CATS' | 'DOGS' | 'BOTH';
    badge?: string | null;
    secondaryBadge?: string | null;
    features: string[];
    isFeatured: boolean;
    isBestseller: boolean;
    status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
    createdAt: string;
    updatedAt: string;
    variants: AdminProductVariant[];
    images: AdminProductImage[];
    _count?: { reviews: number };
}

export interface InventoryItem extends AdminProductVariant {
    product: {
        id: string;
        name: string;
        slug: string;
        status: string;
        category: { id: string; name: string };
        images: Array<{ url: string }>;
    };
}

export interface InventoryAdjustmentLog {
    id: string;
    adminId: string;
    action: string;
    entityType: string;
    entityId?: string | null;
    metadata?: {
        productName?: string;
        sku?: string;
        adjustmentType?: string;
        quantityChange?: number;
        previousQuantity?: number;
        newQuantity?: number;
        reason?: string;
        reference?: string | null;
        note?: string | null;
        adminEmail?: string;
    } | null;
    createdAt: string;
    admin: {
        fullName: string;
        email: string;
        role: string;
    };
}

export interface AdminOrder {
    id: string;
    orderNumber: string;
    createdAt: string;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    subtotalAmount: number;
    shippingCharge: number;
    couponDiscount: number;
    totalAmount: number;
    customerNameSnapshot: string;
    customerEmailSnapshot: string;
    customerPhoneSnapshot: string;
    shippingAddressSnapshot: {
        recipientName: string;
        phone: string;
        addressLine1: string;
        addressLine2: string;
        city: string;
        state: string;
        pincode: string;
    };
    items: Array<{
        id: string;
        variantId: string;
        productName: string;
        packSizeLabel: string;
        sku: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
        netWeightGrams?: number | null;
        shippingWeightGrams?: number | null;
        packagingWeightGrams?: number;
        lineShippingWeightGrams?: number | null;
    }>;
    totalWeightGrams?: number | null;
    calculatedWeight?: {
        valid: boolean;
        weightStatus?: 'ESTIMATED' | 'VERIFIED';
        hasEstimatedWeights?: boolean;
        totalNetWeightGrams: number;
        totalItemsShippingWeightGrams: number;
        outerPackagingWeightGrams: number;
        finalShipmentWeightGrams: number | null;
        finalShipmentWeightKg: number | null;
        missingWeightItems: Array<{ sku: string; productName: string; packSizeLabel: string; reason: string }>;
        itemBreakdown: Array<{
            sku: string;
            productName: string;
            packSizeLabel: string;
            quantity: number;
            netWeightGrams: number | null;
            shippingWeightGrams: number | null;
            packagingWeightGrams: number;
            lineShippingWeightGrams: number | null;
        }>;
    };
    shipment?: {
        carrier: string;
        trackingNumber?: string | null;
        carrierTrackingUrl?: string | null;
        status: string;
        estimatedDelivery?: string | null;
        shippedAt?: string | null;
        deliveredAt?: string | null;
    } | null;
    payments?: Array<{
        id: string;
        provider: string;
        status: string;
        amount: number;
        currency?: string;
        gatewayOrderId?: string | null;
        transactionId?: string | null;
        paidAt?: string | null;
        rawPayload?: Record<string, unknown> | null;
    }>;
    refunds?: Array<{
        id: string;
        razorpayRefundId?: string | null;
        razorpayPaymentId: string;
        amount: number;
        status: 'INITIATED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
        reason?: string | null;
        failureReason?: string | null;
        initiatedAt: string;
        completedAt?: string | null;
        lastSyncedAt?: string | null;
    }>;
    history?: Array<{
        id: string;
        status: string;
        note?: string | null;
        updatedBy?: string | null;
        carrier?: string | null;
        trackingNumber?: string | null;
        carrierTrackingUrl?: string | null;
        createdAt: string;
    }>;
    customer?: {
        id: string;
        fullName: string;
        email?: string | null;
        phone?: string | null;
    } | null;
}

export interface AdminCustomer {
    id: string;
    fullName: string;
    email?: string | null;
    phone?: string | null;
    status: string;
    emailVerified?: boolean;
    createdAt: string;
    updatedAt?: string;
    lastActivityAt?: string | null;
    orderCount: number;
    subscriptionCount: number;
    totalSpend: number;
}

export interface AdminCustomerDetail extends AdminCustomer {
    marketingConsent: boolean;
    activeSessionCount: number;
    addresses: Array<{
        id: string;
        label: string;
        recipientName: string;
        phone: string;
        addressLine1: string;
        addressLine2: string;
        city: string;
        state: string;
        pincode: string;
        isDefault: boolean;
    }>;
    orders: Array<{
        id: string;
        orderNumber: string;
        totalAmount: number;
        status: string;
        paymentStatus: string;
        paymentMethod: string;
        createdAt: string;
    }>;
    sessions: Array<{
        id: string;
        userAgent?: string | null;
        lastActivityAt: string;
        expiresAt: string;
        revokedAt?: string | null;
        createdAt: string;
    }>;
}

export interface AdminCoupon {
    id: string;
    code: string;
    description?: string | null;
    discountType: 'PERCENTAGE' | 'FIXED';
    discountValue: number;
    minOrderValue: number;
    maxDiscountCap?: number | null;
    usageLimit?: number | null;
    usedCount: number;
    isActive: boolean;
    createdAt: string;
}

export interface AdminNotification {
    id: string;
    type: string;
    title: string;
    message: string;
    severity: 'info' | 'warning' | 'error';
    createdAt: string;
    link?: string;
}

export interface SalesReportData {
    orderCount: number;
    totalGross: number;
    totalShipping: number;
    totalDiscounts: number;
    totalNet: number;
    orders: Array<{
        id: string;
        orderNumber: string;
        totalAmount: number;
        subtotalAmount: number;
        shippingCharge: number;
        couponDiscount: number;
        paymentMethod: string;
        paymentStatus: string;
        createdAt: string;
    }>;
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface PaginatedResponse<T> {
    data: T[];
    items: T[];
    meta: PaginationMeta;
    pagination: PaginationMeta;
}

export function normalizePaginatedResponse<T>(
    raw: unknown,
    fallbackLimit = 20
): PaginatedResponse<T> {
    if (!raw || typeof raw !== 'object') {
        const meta: PaginationMeta = {
            page: 1,
            limit: fallbackLimit,
            total: 0,
            totalItems: 0,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
        };
        return { data: [], items: [], meta, pagination: meta };
    }

    const obj = raw as Record<string, any>;
    const rawItems: T[] = Array.isArray(obj.items)
        ? obj.items
        : Array.isArray(obj.data)
            ? obj.data
            : Array.isArray(raw)
                ? (raw as T[])
                : [];

    const rawMeta = (obj.meta || obj.pagination || {}) as Record<string, unknown>;
    const page = Math.max(1, Number(rawMeta.page) || 1);
    const limit = Math.max(1, Number(rawMeta.limit) || fallbackLimit);
    const totalItems = Math.max(0, Number(rawMeta.totalItems ?? rawMeta.total ?? rawItems.length) || 0);
    const totalPages = Math.max(1, Number(rawMeta.totalPages) || Math.ceil(totalItems / limit) || 1);
    const hasNextPage = Boolean(rawMeta.hasNextPage ?? (page < totalPages));
    const hasPreviousPage = Boolean(rawMeta.hasPreviousPage ?? (page > 1));

    const meta: PaginationMeta = {
        page,
        limit,
        total: totalItems,
        totalItems,
        totalPages,
        hasNextPage,
        hasPreviousPage,
    };

    return {
        data: rawItems,
        items: rawItems,
        meta,
        pagination: meta,
    };
}

export const adminService = {
    // Auth
    login: (credentials: { email?: string; identifier?: string; password: string }) =>
        apiRequest<{
            token: string;
            refreshToken?: string;
            admin: AdminUser;
        }>('/auth/admin/login', {
            method: 'POST',
            body: JSON.stringify(credentials),
        }),

    getMe: () => apiRequest<AdminUser>('/admin/me'),

    // Dashboard
    getDashboardSummary: (period?: string) =>
        apiRequest<DashboardSummary>(`/admin/dashboard/summary${period ? `?period=${encodeURIComponent(period)}` : ''}`),
    getDashboardAnalytics: (period?: string) =>
        apiRequest<DashboardAnalytics>(`/admin/dashboard/analytics${period ? `?period=${encodeURIComponent(period)}` : ''}`),
    getRecentOrders: () => apiRequest<RecentOrderItem[]>('/admin/dashboard/recent-orders'),

    // Products
    listProducts: (params: Record<string, string | number | undefined> = {}) => {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== '') query.set(k, String(v));
        });
        return apiRequest<PaginatedResponse<AdminProduct>>(`/admin/products?${query.toString()}`);
    },

    getProduct: (id: string) => apiRequest<AdminProduct>(`/admin/products/${id}`),

    createProduct: (data: Record<string, unknown>) =>
        apiRequest<AdminProduct>('/admin/products', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    updateProduct: (id: string, data: Record<string, unknown>) =>
        apiRequest<AdminProduct>(`/admin/products/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        }),

    publishProduct: (id: string) =>
        apiRequest<AdminProduct>(`/admin/products/${id}/publish`, { method: 'POST' }),

    unpublishProduct: (id: string) =>
        apiRequest<AdminProduct>(`/admin/products/${id}/unpublish`, { method: 'POST' }),

    archiveProduct: (id: string) =>
        apiRequest<AdminProduct>(`/admin/products/${id}/archive`, { method: 'POST' }),

    deleteProduct: (id: string) =>
        apiRequest<AdminProduct>(`/admin/products/${id}`, { method: 'DELETE' }),

    uploadProductImage: async (productId: string, file: File) => {
        const formData = new FormData();
        formData.append('image', file);
        let token = typeof window !== 'undefined' ? localStorage.getItem('sniff_co_admin_token') : null;

        let res = await fetch(`${API_BASE_URL}/admin/products/${productId}/images`, {
            method: 'POST',
            headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: formData,
            credentials: 'include',
        });

        if (res.status === 401) {
            const newToken = await refreshAdminSession();
            if (newToken) {
                token = newToken;
                res = await fetch(`${API_BASE_URL}/admin/products/${productId}/images`, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${newToken}`,
                    },
                    body: formData,
                    credentials: 'include',
                });
            }
        }

        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
            throw new Error(json?.error?.message || 'Failed to upload product image');
        }
        return json.data as AdminProductImage;
    },

    updateProductImage: (
        productId: string,
        imageId: string,
        data: { altText?: string; isPrimary?: boolean; url?: string }
    ) =>
        apiRequest<AdminProductImage>(`/admin/products/${productId}/images/${imageId}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),

    reorderProductImages: (
        productId: string,
        imageOrders: Array<{ id: string; sortOrder: number; isPrimary?: boolean }>
    ) =>
        apiRequest<AdminProductImage[]>(`/admin/products/${productId}/images/reorder`, {
            method: 'PUT',
            body: JSON.stringify({ imageOrders }),
        }),

    presignUpload: (data: {
        filename: string;
        mimeType: string;
        category?: string;
        identifier?: string;
    }) =>
        apiRequest<{
            uploadUrl: string;
            objectKey: string;
            publicUrl: string;
            expiresIn: number;
            requiredHeaders: Record<string, string>;
            provider: string;
        }>('/admin/media/presign-upload', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    confirmImageUpload: (
        productId: string,
        data: { objectKey: string; publicUrl?: string; altText?: string; isPrimary?: boolean }
    ) =>
        apiRequest<AdminProductImage>(`/admin/products/${productId}/images/confirm`, {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    deleteProductImage: (productId: string, imageId: string) =>
        apiRequest<{ message: string }>(`/admin/products/${productId}/images/${imageId}`, {
            method: 'DELETE',
        }),

    // Categories
    listCategories: () => apiRequest<AdminCategory[]>('/admin/categories'),

    createCategory: (data: { name: string; slug: string; description?: string; sortOrder?: number; isActive?: boolean }) =>
        apiRequest<AdminCategory>('/admin/categories', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    updateCategory: (id: string, data: Partial<AdminCategory>) =>
        apiRequest<AdminCategory>(`/admin/categories/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        }),

    deleteCategory: (id: string) =>
        apiRequest<{ message: string; data?: AdminCategory }>(`/admin/categories/${id}`, {
            method: 'DELETE',
        }),

    // Inventory
    listInventory: (params: { search?: string; lowStockOnly?: boolean; outOfStockOnly?: boolean } = {}) => {
        const query = new URLSearchParams();
        if (params.search) query.set('search', params.search);
        if (params.lowStockOnly) query.set('lowStockOnly', 'true');
        if (params.outOfStockOnly) query.set('outOfStockOnly', 'true');
        return apiRequest<InventoryItem[]>(`/admin/inventory?${query.toString()}`);
    },

    adjustStock: (data: {
        variantId: string;
        adjustmentType: 'SET' | 'INCREMENT' | 'DECREMENT';
        quantity: number;
        reason: string;
        reference?: string;
        note?: string;
    }) =>
        apiRequest<{
            variant: AdminProductVariant;
            previousQuantity: number;
            newQuantity: number;
            adjustedBy: string;
        }>('/admin/inventory/adjustments', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    getAdjustmentHistory: () => apiRequest<InventoryAdjustmentLog[]>('/admin/inventory/adjustments'),

    // Orders
    listOrders: (params: Record<string, string | number | undefined> = {}) => {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== '') query.set(k, String(v));
        });
        return apiRequest<PaginatedResponse<AdminOrder>>(`/admin/orders?${query.toString()}`);
    },

    getOrder: (id: string) => apiRequest<AdminOrder>(`/admin/orders/${id}`),

    updateOrderStatus: (
        id: string,
        data: {
            status: string;
            note?: string;
            carrier?: string;
            trackingNumber?: string;
            carrierTrackingUrl?: string;
            estimatedDelivery?: string;
            paymentStatus?: string;
        }
    ) =>
        apiRequest<AdminOrder>(`/admin/orders/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        }),

    collectCodPayment: (
        id: string,
        data: {
            amountCollected?: number;
            providerReference?: string;
            notes?: string;
        } = {}
    ) =>
        apiRequest<AdminOrder>(`/admin/orders/${id}/collect-cod`, {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    // Users / Customers
    listCustomers: (
        params: { search?: string; status?: string; sort?: string; page?: number; limit?: number } = {}
    ) => {
        const query = new URLSearchParams();
        if (params.search) query.set('search', params.search);
        if (params.status && params.status !== 'ALL') query.set('status', params.status);
        if (params.sort) query.set('sort', params.sort);
        if (params.page) query.set('page', String(params.page));
        if (params.limit) query.set('limit', String(params.limit));
        return apiRequest<PaginatedResponse<AdminCustomer>>(`/admin/customers?${query.toString()}`);
    },

    getCustomer: (id: string) => apiRequest<AdminCustomerDetail>(`/admin/customers/${id}`),

    updateCustomerStatus: (id: string, status: 'ACTIVE' | 'SUSPENDED', reason?: string) =>
        apiRequest<AdminCustomer>(`/admin/customers/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, ...(reason ? { reason } : {}) }),
        }),

    // Coupons
    listCoupons: () => apiRequest<AdminCoupon[]>('/admin/coupons'),

    createCoupon: (data: Record<string, unknown>) =>
        apiRequest<AdminCoupon>('/admin/coupons', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    updateCoupon: (id: string, data: Record<string, unknown>) =>
        apiRequest<AdminCoupon>(`/admin/coupons/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        }),

    deleteCoupon: (id: string) =>
        apiRequest<{ message: string }>(`/admin/coupons/${id}`, {
            method: 'DELETE',
        }),

    // Notifications
    listNotifications: () => apiRequest<AdminNotification[]>('/admin/notifications'),

    // Reports
    getSalesReport: (params: { dateFrom?: string; dateTo?: string } = {}) => {
        const query = new URLSearchParams();
        if (params.dateFrom) query.set('dateFrom', params.dateFrom);
        if (params.dateTo) query.set('dateTo', params.dateTo);
        return apiRequest<SalesReportData>(`/admin/reports/sales?${query.toString()}`);
    },

    exportCsv: async (type: 'orders' | 'inventory' | 'customers') => {
        const token = localStorage.getItem('sniff_co_admin_token');
        const res = await fetch(`/api/v1/admin/reports/export/${type}`, {
            headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            credentials: 'include',
        });

        if (!res.ok) throw new Error(`Export failed (${res.status})`);
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${type}-export-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    },

    // Delivery & Ekart Management
    getDeliveryOverview: () =>
        apiRequest<{
            stats: {
                awaitingApprovalCount: number;
                pickupScheduledCount: number;
                inTransitCount: number;
                deliveredCount: number;
                exceptionCount: number;
                failedBookingCount: number;
            };
            ekart: {
                configured: boolean;
                baseUrl: string;
                clientIdSet: boolean;
                pickupAlias: string;
                sellerName: string;
                hasWebhookSecret: boolean;
            };
            config: {
                id: string;
                provider: string;
                enabled: boolean;
                pickupAlias: string;
                returnAlias: string;
                sellerName: string;
                sellerAddress: string;
                sellerGstTin: string;
                defaultServiceType: 'SURFACE' | 'EXPRESS';
                defaultWeightGrams: number;
                outerPackagingWeightGrams?: number;
                defaultLengthCm: number;
                defaultWidthCm: number;
                defaultHeightCm: number;
                autoSyncEnabled: boolean;
                lastConnectionStatus: string | null;
                lastConnectionChecked: string | null;
                lastConnectionError: string | null;
            };
        }>('/admin/delivery/overview'),

    updateDeliverySettings: (data: {
        enabled?: boolean;
        pickupAlias?: string;
        returnAlias?: string;
        sellerName?: string;
        sellerAddress?: string;
        sellerGstTin?: string;
        defaultServiceType?: 'SURFACE' | 'EXPRESS';
        defaultWeightGrams?: number;
        outerPackagingWeightGrams?: number;
        defaultLengthCm?: number;
        defaultWidthCm?: number;
        defaultHeightCm?: number;
        autoSyncEnabled?: boolean;
    }) =>
        apiRequest('/admin/delivery/settings', {
            method: 'PATCH',
            body: JSON.stringify(data),
        }),

    testEkartConnection: () =>
        apiRequest<{ ok: boolean; message: string; addressesCount?: number }>(
            '/admin/delivery/test-connection',
            { method: 'POST' }
        ),

    listDeliveryShipments: (
        params: { tab?: string; search?: string; page?: number; limit?: number } = {}
    ) => {
        const query = new URLSearchParams();
        if (params.tab) query.set('tab', params.tab);
        if (params.search) query.set('search', params.search);
        if (params.page) query.set('page', String(params.page));
        if (params.limit) query.set('limit', String(params.limit));
        return apiRequest<PaginatedResponse<AdminOrder>>(`/admin/delivery/shipments?${query.toString()}`);
    },

    bookEkartShipment: (
        orderId: string,
        data: {
            serviceType?: 'SURFACE' | 'EXPRESS';
            lengthCm?: number;
            widthCm?: number;
            heightCm?: number;
            preferredDispatchDate?: string;
            delayedDispatch?: boolean;
        }
    ) =>
        apiRequest(`/admin/delivery/orders/${orderId}/book-ekart`, {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    scheduleEkartPickup: (orderId: string, dispatchDate: string) =>
        apiRequest(`/admin/delivery/orders/${orderId}/schedule-pickup`, {
            method: 'POST',
            body: JSON.stringify({ dispatchDate }),
        }),

    downloadEkartLabelPdf: async (orderId: string, orderNumber: string) => {
        const token = localStorage.getItem('sniff_co_admin_token');
        const res = await fetch(`${API_BASE_URL}/admin/delivery/orders/${orderId}/label`, {
            headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            credentials: 'include',
        });
        if (!res.ok) {
            const err = await res.json().catch(() => null);
            throw new Error(err?.error?.message || `Label download failed (${res.status})`);
        }
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ekart-label-${orderNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    },

    generateEkartManifest: (orderId: string) =>
        apiRequest(`/admin/delivery/orders/${orderId}/manifest`, { method: 'POST' }),

    syncEkartTracking: (orderId: string) =>
        apiRequest(`/admin/delivery/orders/${orderId}/sync-tracking`, { method: 'POST' }),

    cancelEkartShipment: (orderId: string, reason?: string) =>
        apiRequest(`/admin/delivery/orders/${orderId}/cancel`, {
            method: 'POST',
            body: JSON.stringify({ reason }),
        }),

    submitEkartNdr: (
        orderId: string,
        data: {
            action: 'Re-Attempt' | 'RTO';
            date?: number;
            phone?: string;
            address?: string;
            instructions?: string;
        }
    ) =>
        apiRequest(`/admin/delivery/orders/${orderId}/ndr`, {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    syncAllActiveEkartShipments: () =>
        apiRequest<{ checked: number; synced: number; failed: number }>('/admin/delivery/sync-active', {
            method: 'POST',
        }),

    cancelOrderAndRefund: (orderId: string, data: { reason?: string; initiateRefund?: boolean }) =>
        apiRequest<{ order: AdminOrder; refund: unknown }>(`/admin/orders/${orderId}/cancel`, {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    initiateOrderRefund: (orderId: string, reason?: string) =>
        apiRequest(`/admin/orders/${orderId}/refund`, {
            method: 'POST',
            body: JSON.stringify({ reason }),
        }),

    syncOrderRefundStatus: (orderId: string) =>
        apiRequest(`/admin/orders/${orderId}/refund/sync`, {
            method: 'POST',
        }),
};
