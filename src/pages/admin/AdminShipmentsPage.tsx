import React, { useEffect, useMemo, useState } from 'react';
import {
  adminService,
  AdminOrder,
  normalizePaginatedResponse,
} from '../../services/adminService';
import { CircularLoader } from '../../components/ui/CircularLoader';
import {
  formatWeightGramsKg,
  getSimpleShippingStatus,
  ShippingProgressTracker,
  toFriendlyShippingError,
  TONE_CLASSES,
  validateOrderForEkartBooking,
} from '../../components/admin/ShippingHelpers';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileDown,
  MapPin,
  Package,
  PackageCheck,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Truck,
  X,
  XCircle,
} from 'lucide-react';

type WorkflowTab = 'new_orders' | 'review_ship' | 'tracking' | 'settings';
type TrackingFilter = 'all' | 'booked' | 'in_transit' | 'delivered' | 'exceptions';

interface ExtendedShipment {
  id: string;
  carrier: string;
  serviceType?: string;
  trackingNumber?: string | null;
  awbNumber?: string | null;
  ekartTrackingId?: string | null;
  carrierTrackingUrl?: string | null;
  status: string;
  paymentMode?: string | null;
  codAmount?: number;
  weightGrams?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  manifestNumber?: string | null;
  manifestUrl?: string | null;
  pickupScheduledDate?: string | null;
  pickupConfirmedAt?: string | null;
  estimatedDelivery?: string | null;
  ndrStatus?: string | null;
  deliveryAttempts?: number;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  statusSource?: string | null;
  lastSyncedAt?: string | null;
  lastError?: string | null;
  events?: Array<{
    id: string;
    status: string;
    rawStatus?: string | null;
    description: string;
    location?: string | null;
    ndrStatus?: string | null;
    eventTime: string;
    source: string;
  }>;
  attempts?: Array<{
    id: string;
    action: string;
    success: boolean;
    httpStatus?: number | null;
    errorMessage?: string | null;
    createdAt: string;
  }>;
}

type DeliveryOrderRow = AdminOrder & {
  shipment?: ExtendedShipment | null;
  shippingAddressSnapshot?: {
    recipientName?: string;
    phone?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
};

function formatAddress(addr?: DeliveryOrderRow['shippingAddressSnapshot']): string {
  if (!addr) return 'Address not provided';
  const parts = [addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.pincode].filter(
    (p) => typeof p === 'string' && p.trim().length > 0
  );
  return parts.length > 0 ? parts.join(', ') : 'Address not provided';
}

export const AdminShipmentsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<WorkflowTab>('new_orders');
  const [trackingFilter, setTrackingFilter] = useState<TrackingFilter>('all');

  const [newOrders, setNewOrders] = useState<DeliveryOrderRow[]>([]);
  const [reviewOrders, setReviewOrders] = useState<DeliveryOrderRow[]>([]);
  const [trackingOrders, setTrackingOrders] = useState<DeliveryOrderRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'info'; text: string } | null>(null);
  const [search, setSearch] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [testingConn, setTestingConn] = useState(false);

  const [overview, setOverview] = useState<Awaited<
    ReturnType<typeof adminService.getDeliveryOverview>
  > | null>(null);

  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    enabled: true,
    pickupAlias: 'Primary Warehouse',
    returnAlias: 'Primary Warehouse',
    sellerName: 'The Sniff Co.',
    sellerAddress: '',
    sellerGstTin: '',
    defaultServiceType: 'SURFACE' as 'SURFACE' | 'EXPRESS',
    outerPackagingWeightGrams: 0,
    defaultLengthCm: 20,
    defaultWidthCm: 15,
    defaultHeightCm: 10,
    autoSyncEnabled: true,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Per-order package dimension/service overrides on Review & Ship (weight is strictly backend-calculated)
  const [pkgOverrides, setPkgOverrides] = useState<
    Record<string, { lengthCm: number; widthCm: number; heightCm: number; serviceType: 'SURFACE' | 'EXPRESS' }>
  >({});

  // Modals
  const [prepareOrder, setPrepareOrder] = useState<DeliveryOrderRow | null>(null);
  const [confirmBookOrder, setConfirmBookOrder] = useState<DeliveryOrderRow | null>(null);
  const [detailOrder, setDetailOrder] = useState<DeliveryOrderRow | null>(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [pickupOrder, setPickupOrder] = useState<DeliveryOrderRow | null>(null);
  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });

  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 5000);
  };

  const loadOverview = async () => {
    const res = await adminService.getDeliveryOverview();
    setOverview(res);
    setSettingsForm({
      enabled: res.config.enabled,
      pickupAlias: res.config.pickupAlias,
      returnAlias: res.config.returnAlias,
      sellerName: res.config.sellerName,
      sellerAddress: res.config.sellerAddress,
      sellerGstTin: res.config.sellerGstTin,
      defaultServiceType: res.config.defaultServiceType === 'EXPRESS' ? 'EXPRESS' : 'SURFACE',
      outerPackagingWeightGrams: res.config.outerPackagingWeightGrams ?? 0,
      defaultLengthCm: res.config.defaultLengthCm,
      defaultWidthCm: res.config.defaultWidthCm,
      defaultHeightCm: res.config.defaultHeightCm,
      autoSyncEnabled: res.config.autoSyncEnabled,
    });
  };

  const loadAllStages = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ordersRes, reviewRes, trackedRes] = await Promise.all([
        adminService.listOrders({ limit: 50, search: search.trim() || undefined }),
        adminService.listDeliveryShipments({ tab: 'awaiting_approval', search: search.trim() || undefined, limit: 50 }),
        adminService.listDeliveryShipments({
          tab: trackingFilter === 'all' ? 'all' : trackingFilter,
          search: search.trim() || undefined,
          limit: 50,
        }),
        loadOverview(),
      ]);

      const allOrdersNorm = normalizePaginatedResponse<DeliveryOrderRow>(ordersRes);
      setNewOrders(
        allOrdersNorm.items.filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED')
      );

      const reviewNorm = normalizePaginatedResponse<DeliveryOrderRow>(reviewRes);
      setReviewOrders(reviewNorm.items);

      const trackedNorm = normalizePaginatedResponse<DeliveryOrderRow>(trackedRes);
      // Exclude unbooked PENDING/CONFIRMED orders from Shipped & Tracking unless they have a genuine Ekart ID or active shipment
      setTrackingOrders(
        trackedNorm.items.filter(
          (o) =>
            Boolean(o.shipment?.ekartTrackingId) ||
            ['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(o.status) ||
            ['MANIFESTED', 'PICKUP_SCHEDULED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'NDR', 'RTO_INITIATED', 'RTO_DELIVERED', 'FAILED', 'CANCELLED'].includes(
              o.shipment?.status || ''
            )
        )
      );
    } catch (err) {
      setError(toFriendlyShippingError(err instanceof Error ? err.message : 'Failed to load shipping data'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAllStages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackingFilter]);

  const getPkg = (orderId: string) =>
    pkgOverrides[orderId] || {
      lengthCm: overview?.config.defaultLengthCm ?? 20,
      widthCm: overview?.config.defaultWidthCm ?? 15,
      heightCm: overview?.config.defaultHeightCm ?? 10,
      serviceType: (overview?.config.defaultServiceType === 'EXPRESS' ? 'EXPRESS' : 'SURFACE') as 'SURFACE' | 'EXPRESS',
    };

  const handleMarkReadyToShip = async (order: DeliveryOrderRow) => {
    if (actionBusyId) return;
    setActionBusyId(order.id);
    setError(null);
    try {
      if (order.status === 'PENDING') {
        await adminService.updateOrderStatus(order.id, {
          status: 'CONFIRMED',
          note: 'Order confirmed during shipping preparation',
        });
      }
      await adminService.updateOrderStatus(order.id, {
        status: 'PACKED',
        note: 'Marked Ready to Ship by store owner',
      });
      setPrepareOrder(null);
      showToast(`Order #${order.orderNumber} is now Ready to Ship. Review & book it in Step 2.`);
      await loadAllStages();
      setActiveTab('review_ship');
    } catch (err) {
      setError(toFriendlyShippingError(err instanceof Error ? err.message : 'Could not mark order Ready to Ship'));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmBookEkart = async (order: DeliveryOrderRow) => {
    if (actionBusyId) return;
    setActionBusyId(order.id);
    setError(null);
    try {
      const pkg = getPkg(order.id);
      const booked = (await adminService.bookEkartShipment(order.id, pkg)) as ExtendedShipment;
      setConfirmBookOrder(null);
      showToast(
        `Shipment booked with Ekart! Tracking ID: ${booked.ekartTrackingId || booked.trackingNumber || 'Assigned'}`
      );
      await loadAllStages();
      setActiveTab('tracking');
    } catch (err) {
      setConfirmBookOrder(null);
      setError(toFriendlyShippingError(err instanceof Error ? err.message : 'Ekart booking failed'));
      await loadAllStages();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSchedulePickup = async () => {
    if (!pickupOrder || actionBusyId) return;
    setActionBusyId(pickupOrder.id);
    setError(null);
    try {
      await adminService.scheduleEkartPickup(pickupOrder.id, pickupDate);
      setPickupOrder(null);
      showToast(`Pickup scheduled for ${pickupDate}`);
      await loadAllStages();
    } catch (err) {
      setError(toFriendlyShippingError(err instanceof Error ? err.message : 'Failed to schedule pickup'));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSyncOrder = async (orderId: string) => {
    if (actionBusyId) return;
    setActionBusyId(orderId);
    setError(null);
    try {
      await adminService.syncEkartTracking(orderId);
      showToast('Tracking updated from Ekart.');
      await loadAllStages();
    } catch (err) {
      setError(toFriendlyShippingError(err instanceof Error ? err.message : 'Could not refresh tracking'));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSyncAll = async () => {
    if (syncingAll) return;
    setSyncingAll(true);
    setError(null);
    try {
      const res = await adminService.syncAllActiveEkartShipments();
      showToast(`Checked ${res.checked} active shipments (${res.synced} updated).`, 'info');
      await loadAllStages();
    } catch (err) {
      setError(toFriendlyShippingError(err instanceof Error ? err.message : 'Sync failed'));
    } finally {
      setSyncingAll(false);
    }
  };

  const handleTestConnection = async () => {
    if (testingConn) return;
    setTestingConn(true);
    setError(null);
    try {
      const res = await adminService.testEkartConnection();
      if (res.ok) {
        showToast(res.message);
      } else {
        setError(toFriendlyShippingError(res.message));
      }
      await loadOverview();
    } catch (err) {
      setError(toFriendlyShippingError(err instanceof Error ? err.message : 'Connection check failed'));
    } finally {
      setTestingConn(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSettings) return;
    setSavingSettings(true);
    setError(null);
    try {
      await adminService.updateDeliverySettings(settingsForm);
      showToast('Shipping & warehouse settings saved.');
      await loadOverview();
    } catch (err) {
      setError(toFriendlyShippingError(err instanceof Error ? err.message : 'Could not save settings'));
    } finally {
      setSavingSettings(false);
    }
  };

  const ekartReady = Boolean(overview?.ekart.configured && overview?.config.enabled);

  const stepCounts = useMemo(
    () => ({
      newOrders: newOrders.length,
      reviewShip: reviewOrders.length,
      tracking: trackingOrders.length,
    }),
    [newOrders.length, reviewOrders.length, trackingOrders.length]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#113C2E]">Shipping &amp; Delivery</h1>
          <p className="text-xs text-stone-500 mt-1">
            Simple 3-step order fulfillment with Ekart: New Order &rarr; Prepare &rarr; Review &amp; Book.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testingConn}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>{testingConn ? 'Checking...' : 'Check Ekart Connection'}</span>
          </button>
          <button
            type="button"
            onClick={handleSyncAll}
            disabled={syncingAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#113C2E] text-white text-xs font-medium hover:bg-[#1a5441] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
            <span>{syncingAll ? 'Refreshing...' : 'Refresh Tracking'}</span>
          </button>
        </div>
      </div>

      {/* Ekart Status Summary Bar */}
      <div className="rounded-xl bg-[#113C2E] text-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm">Delivery Partner: Ekart</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                  overview?.ekart.configured
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                }`}
              >
                {overview?.ekart.configured ? 'Connected' : 'Setup Needed'}
              </span>
            </div>
            <p className="text-xs text-emerald-100/80 mt-0.5">
              Pickup Warehouse: <strong className="text-white">{overview?.config.pickupAlias || 'Not set'}</strong> &bull; No shipment is ever booked without your final confirmation.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white shrink-0 self-start md:self-auto"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Warehouse Settings</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{toast.text}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="text-rose-700 hover:text-rose-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3-Step Workflow Navigation + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('new_orders')}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border text-left transition-colors flex items-center gap-2 ${
              activeTab === 'new_orders'
                ? 'bg-[#113C2E] text-white border-[#113C2E]'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-black/15 flex items-center justify-center text-[11px]">1</span>
            <span>New Orders</span>
            <span className="ml-auto px-1.5 py-0.5 rounded-full text-[10px] bg-black/10">{stepCounts.newOrders}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('review_ship')}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border text-left transition-colors flex items-center gap-2 ${
              activeTab === 'review_ship'
                ? 'bg-[#113C2E] text-white border-[#113C2E]'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-black/15 flex items-center justify-center text-[11px]">2</span>
            <span>Ready to Ship</span>
            <span className="ml-auto px-1.5 py-0.5 rounded-full text-[10px] bg-black/10">{stepCounts.reviewShip}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tracking')}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border text-left transition-colors flex items-center gap-2 ${
              activeTab === 'tracking'
                ? 'bg-[#113C2E] text-white border-[#113C2E]'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-black/15 flex items-center justify-center text-[11px]">3</span>
            <span>Shipped &amp; Tracking</span>
            <span className="ml-auto px-1.5 py-0.5 rounded-full text-[10px] bg-black/10">{stepCounts.tracking}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border text-left transition-colors flex items-center gap-2 ${
              activeTab === 'settings'
                ? 'bg-[#113C2E] text-white border-[#113C2E]'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>

        {activeTab !== 'settings' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadAllStages();
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order #, customer, AWB..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
            >
              Search
            </button>
          </form>
        )}
      </div>

      {/* STEP 1: NEW ORDERS */}
      {activeTab === 'new_orders' && (
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-stone-800">Step 1: New &amp; Preparing Orders</h2>
              <p className="text-xs text-stone-500">
                Open an order to check items, confirm package size, and mark it Ready to Ship.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <CircularLoader size="md" />
            </div>
          ) : newOrders.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-500">
              No new orders waiting to be prepared.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {newOrders.map((order) => {
                const itemCount = (order.items || []).reduce((sum, i) => sum + i.quantity, 0);
                const statusInfo = getSimpleShippingStatus(order.status, order.shipment);
                return (
                  <div
                    key={order.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-stone-50/70"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-stone-900">#{order.orderNumber}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${TONE_CLASSES[statusInfo.tone]}`}>
                          {statusInfo.label}
                        </span>
                        <span className="text-xs text-stone-400">
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="text-xs text-stone-700 font-medium">
                        {order.shippingAddressSnapshot?.recipientName || order.customerNameSnapshot} &bull;{' '}
                        <span className="text-stone-500 font-normal">
                          {formatAddress(order.shippingAddressSnapshot)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                        <span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
                        <span>&bull;</span>
                        <span>
                          Payment: <strong className="text-stone-700">{order.paymentMethod}</strong> ({order.paymentStatus})
                        </span>
                        <span>&bull;</span>
                        <span className="font-semibold text-stone-900">&#8377;{order.totalAmount}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPrepareOrder(order)}
                        className="px-4 py-2 rounded-lg bg-[#113C2E] text-white text-xs font-semibold hover:bg-[#1a5441]"
                      >
                        View Order
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* STEP 2: REVIEW & SHIP (PACKED ORDERS) */}
      {activeTab === 'review_ship' && (
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white rounded-xl border border-stone-200 py-12 flex justify-center">
              <CircularLoader size="md" />
            </div>
          ) : reviewOrders.length === 0 ? (
            <div className="bg-white rounded-xl border border-stone-200 py-12 text-center space-y-2 px-4">
              <PackageCheck className="w-8 h-8 text-stone-300 mx-auto" />
              <p className="text-sm font-medium text-stone-700">No orders are waiting to be shipped</p>
              <p className="text-xs text-stone-500">
                Go to <strong>1. New Orders</strong>, open an order, and mark it <strong>Ready to Ship</strong> first.
              </p>
            </div>
          ) : (
            reviewOrders.map((order) => {
              const pkg = getPkg(order.id);
              const validation = validateOrderForEkartBooking(
                order,
                ekartReady,
                overview?.config.pickupAlias,
                overview?.config.sellerAddress,
                overview?.config.sellerGstTin
              );
              const busy = actionBusyId === order.id;

              return (
                <div key={order.id} className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-stone-900">Order #{order.orderNumber}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        Ready to Ship
                      </span>
                      <span className="text-xs text-stone-500">
                        {order.paymentMethod} &bull; &#8377;{order.totalAmount}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      Delivery Partner: Ekart
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    {/* Customer & Address */}
                    <div className="rounded-lg bg-stone-50 p-3.5 space-y-1.5">
                      <div className="font-semibold text-stone-800">Deliver To</div>
                      <div className="text-stone-900 font-medium">
                        {order.shippingAddressSnapshot?.recipientName || order.customerNameSnapshot}
                      </div>
                      <div className="text-stone-600">{formatAddress(order.shippingAddressSnapshot)}</div>
                      <div className="text-stone-700">
                        Phone: {order.shippingAddressSnapshot?.phone || order.customerPhoneSnapshot || 'Missing'}
                      </div>
                    </div>

                    {/* Items & Pickup */}
                    <div className="rounded-lg bg-stone-50 p-3.5 space-y-2">
                      <div className="font-semibold text-stone-800">Order Items &amp; Pickup</div>
                      <ul className="space-y-1 text-stone-700">
                        {(order.items || []).map((item) => (
                          <li key={item.id}>
                            {item.productName} ({item.packSizeLabel}) &times; <strong>{item.quantity}</strong>
                          </li>
                        ))}
                      </ul>
                      <div className="pt-2 border-t border-stone-200 text-stone-600">
                        <span className="font-medium text-stone-800">Pickup Warehouse:</span>{' '}
                        {overview?.config.pickupAlias || 'Not configured'}
                      </div>
                    </div>

                    {/* Package Details */}
                    <div className="rounded-lg bg-stone-50 p-3.5 space-y-2">
                      <div className="font-semibold text-stone-800">Package Details</div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="block">
                          <span className="text-[11px] text-stone-500">Calculated Weight</span>
                          <div className={`mt-0.5 px-2 py-1.5 rounded border text-xs font-semibold ${
                            order.calculatedWeight?.valid
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : 'border-rose-200 bg-rose-50 text-rose-800'
                          }`}>
                            {order.calculatedWeight?.valid
                              ? `${formatWeightGramsKg(order.calculatedWeight.finalShipmentWeightGrams)}${order.calculatedWeight.hasEstimatedWeights ? ' (Estimated)' : ''}`
                              : 'Missing Weight'}
                          </div>
                        </div>
                        <label className="block">
                          <span className="text-[11px] text-stone-500">Service</span>
                          <select
                            value={pkg.serviceType}
                            onChange={(e) =>
                              setPkgOverrides((prev) => ({
                                ...prev,
                                [order.id]: { ...pkg, serviceType: e.target.value as 'SURFACE' | 'EXPRESS' },
                              }))
                            }
                            className="mt-0.5 w-full px-2 py-1 rounded border border-stone-300 bg-white text-xs"
                          >
                            <option value="SURFACE">Standard (Surface)</option>
                            <option value="EXPRESS">Express</option>
                          </select>
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <label className="block">
                          <span className="text-[10px] text-stone-500">L (cm)</span>
                          <input
                            type="number"
                            min={1}
                            value={pkg.lengthCm}
                            onChange={(e) =>
                              setPkgOverrides((prev) => ({
                                ...prev,
                                [order.id]: { ...pkg, lengthCm: Number(e.target.value) || 20 },
                              }))
                            }
                            className="w-full px-2 py-1 rounded border border-stone-300 bg-white text-xs"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[10px] text-stone-500">W (cm)</span>
                          <input
                            type="number"
                            min={1}
                            value={pkg.widthCm}
                            onChange={(e) =>
                              setPkgOverrides((prev) => ({
                                ...prev,
                                [order.id]: { ...pkg, widthCm: Number(e.target.value) || 15 },
                              }))
                            }
                            className="w-full px-2 py-1 rounded border border-stone-300 bg-white text-xs"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[10px] text-stone-500">H (cm)</span>
                          <input
                            type="number"
                            min={1}
                            value={pkg.heightCm}
                            onChange={(e) =>
                              setPkgOverrides((prev) => ({
                                ...prev,
                                [order.id]: { ...pkg, heightCm: Number(e.target.value) || 10 },
                              }))
                            }
                            className="w-full px-2 py-1 rounded border border-stone-300 bg-white text-xs"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Pre-booking Validation Checklist */}
                  <div className="rounded-lg border border-stone-200 p-3 bg-white">
                    <div className="text-xs font-semibold text-stone-700 mb-2">Pre-Shipment Checklist</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {validation.checks.map((c) => (
                        <div key={c.label} className="flex items-start gap-1.5 text-xs">
                          {c.valid ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <span className={c.valid ? 'text-stone-700' : 'text-rose-700 font-medium'}>
                              {c.label}
                            </span>
                            {!c.valid && c.hint && <p className="text-[11px] text-rose-600">{c.hint}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Single Clear Primary Action */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <p className="text-[11px] text-stone-500">
                      You will be asked to review a final wallet-charge confirmation before booking.
                    </p>
                    <button
                      type="button"
                      disabled={!validation.allValid || busy}
                      onClick={() => setConfirmBookOrder(order)}
                      className="px-5 py-2.5 rounded-lg bg-[#113C2E] text-white text-xs font-semibold hover:bg-[#1a5441] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {busy ? 'Booking...' : 'Confirm & Book Shipment'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* STEP 3: SHIPPED & TRACKING */}
      {activeTab === 'tracking' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'All Shipments' },
                { id: 'booked', label: 'Booked / Pickup' },
                { id: 'in_transit', label: 'In Transit' },
                { id: 'delivered', label: 'Delivered' },
                { id: 'exceptions', label: 'Delivery Failed / Return' },
              ] as Array<{ id: TrackingFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTrackingFilter(f.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  trackingFilter === f.id
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            {loading ? (
              <div className="py-12 flex justify-center">
                <CircularLoader size="md" />
              </div>
            ) : trackingOrders.length === 0 ? (
              <div className="py-12 text-center text-xs text-stone-500">
                No shipments found in this view.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {trackingOrders.map((order) => {
                  const s = order.shipment;
                  const info = getSimpleShippingStatus(order.status, s);
                  return (
                    <div key={order.id} className="p-4 space-y-3 hover:bg-stone-50/60">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm text-stone-900">#{order.orderNumber}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${TONE_CLASSES[info.tone]}`}>
                              {info.label}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-stone-100 text-stone-700 border border-stone-200">
                              Order: {order.status}
                            </span>
                            {info.isGenuinelyBooked ? (
                              <span className="text-xs font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                Ekart AWB: {s?.awbNumber || s?.ekartTrackingId}
                              </span>
                            ) : (
                              <span className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                Not booked on Ekart portal
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-stone-600">
                            {order.shippingAddressSnapshot?.recipientName || order.customerNameSnapshot} &bull;{' '}
                            {order.shippingAddressSnapshot?.city || ''}{' '}
                            {order.shippingAddressSnapshot?.pincode || ''} &bull; {order.paymentMethod} (&#8377;{order.totalAmount})
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
                            <span>
                              Source:{' '}
                              <strong className="text-stone-700">
                                {s?.statusSource === 'EKART_WEBHOOK'
                                  ? 'Ekart Webhook'
                                  : s?.statusSource === 'EKART_POLL'
                                    ? 'Ekart Sync'
                                    : s?.statusSource === 'ADMIN'
                                      ? 'Admin Action'
                                      : 'Local'}
                              </strong>
                            </span>
                            <span>
                              Last Sync:{' '}
                              <strong className={s?.lastError ? 'text-rose-700' : 'text-stone-700'}>
                                {s?.lastError
                                  ? 'Unable to Verify'
                                  : s?.lastSyncedAt
                                    ? new Date(s.lastSyncedAt).toLocaleString('en-IN')
                                    : info.isGenuinelyBooked
                                      ? 'Sync Pending'
                                      : 'Not synced'}
                              </strong>
                            </span>
                            {s?.cancelledAt && (
                              <span className="text-rose-700 font-medium">
                                Cancelled: {new Date(s.cancelledAt).toLocaleString('en-IN')}
                              </span>
                            )}
                            {s?.lastError && (
                              <span className="text-rose-700 font-medium">
                                Error: {s.lastError}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {info.isGenuinelyBooked && s?.carrierTrackingUrl && (
                            <a
                              href={s.carrierTrackingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Track Shipment</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setDetailOrder(order);
                              setShowDiagnostics(false);
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#113C2E] text-white text-xs font-semibold hover:bg-[#1a5441]"
                          >
                            View Details
                          </button>
                        </div>
                      </div>

                      <ShippingProgressTracker info={info} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SETTINGS TAB */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white rounded-xl border border-stone-200 p-5 max-w-3xl space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-stone-900">Warehouse &amp; Package Defaults</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              These details are used automatically when you prepare an order for Ekart pickup.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="block">
              <span className="font-medium text-stone-700">Store / Seller Name</span>
              <input
                type="text"
                value={settingsForm.sellerName}
                onChange={(e) => setSettingsForm({ ...settingsForm, sellerName: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-stone-300"
              />
            </label>
            <label className="block">
              <span className="font-medium text-stone-700">Seller GSTIN</span>
              <input
                type="text"
                value={settingsForm.sellerGstTin}
                onChange={(e) => setSettingsForm({ ...settingsForm, sellerGstTin: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-stone-300"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-medium text-stone-700">Dispatch Address</span>
              <input
                type="text"
                value={settingsForm.sellerAddress}
                onChange={(e) => setSettingsForm({ ...settingsForm, sellerAddress: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-stone-300"
              />
            </label>
            <label className="block">
              <span className="font-medium text-stone-700">Ekart Pickup Warehouse Name</span>
              <input
                type="text"
                value={settingsForm.pickupAlias}
                onChange={(e) => setSettingsForm({ ...settingsForm, pickupAlias: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-stone-300"
              />
            </label>
            <label className="block">
              <span className="font-medium text-stone-700">Return Warehouse Name</span>
              <input
                type="text"
                value={settingsForm.returnAlias}
                onChange={(e) => setSettingsForm({ ...settingsForm, returnAlias: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-stone-300"
              />
            </label>
            <label className="block">
              <span className="font-medium text-stone-700">Outer Shipment Box Weight (grams)</span>
              <input
                type="number"
                min={0}
                value={settingsForm.outerPackagingWeightGrams}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, outerPackagingWeightGrams: Math.max(0, Number(e.target.value) || 0) })
                }
                className="mt-1 w-full px-3 py-2 rounded-lg border border-stone-300"
              />
            </label>
            <label className="block">
              <span className="font-medium text-stone-700">Default Delivery Speed</span>
              <select
                value={settingsForm.defaultServiceType}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    defaultServiceType: e.target.value as 'SURFACE' | 'EXPRESS',
                  })
                }
                className="mt-1 w-full px-3 py-2 rounded-lg border border-stone-300"
              >
                <option value="SURFACE">Standard (Surface)</option>
                <option value="EXPRESS">Express</option>
              </select>
            </label>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 text-xs text-stone-700">
              <input
                type="checkbox"
                checked={settingsForm.enabled}
                onChange={(e) => setSettingsForm({ ...settingsForm, enabled: e.target.checked })}
              />
              <span>Enable Ekart Delivery</span>
            </label>
            <button
              type="submit"
              disabled={savingSettings}
              className="px-4 py-2 rounded-lg bg-[#113C2E] text-white text-xs font-semibold hover:bg-[#1a5441] disabled:opacity-50"
            >
              {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}

      {/* MODAL: STEP 2 PREPARE FOR SHIPPING */}
      {prepareOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-stone-900">Prepare for Shipping</h3>
                <p className="text-xs text-stone-500">Order #{prepareOrder.orderNumber}</p>
              </div>
              <button type="button" onClick={() => setPrepareOrder(null)} className="text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-stone-50 p-3.5 space-y-1">
                <div className="font-semibold text-stone-800 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Customer &amp; Delivery Address</span>
                </div>
                <div className="font-medium text-stone-900">
                  {prepareOrder.shippingAddressSnapshot?.recipientName || prepareOrder.customerNameSnapshot}
                </div>
                <div className="text-stone-600">{formatAddress(prepareOrder.shippingAddressSnapshot)}</div>
                <div className="text-stone-700">
                  Phone: {prepareOrder.shippingAddressSnapshot?.phone || prepareOrder.customerPhoneSnapshot || 'Not provided'}
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 p-3.5 space-y-1.5">
                <div className="font-semibold text-stone-800 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Ordered Products</span>
                </div>
                <ul className="space-y-1 text-stone-700">
                  {(prepareOrder.items || []).map((i) => (
                    <li key={i.id} className="flex justify-between">
                      <span>{i.productName} ({i.packSizeLabel})</span>
                      <strong>&times;{i.quantity}</strong>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-stone-50 p-3.5 grid grid-cols-2 gap-2">
                <div>
                  <div className="text-stone-500">Calculated Shipment Weight</div>
                  <div className={`font-semibold ${prepareOrder.calculatedWeight?.valid ? 'text-stone-900' : 'text-rose-700'}`}>
                    {prepareOrder.calculatedWeight?.valid
                      ? `${formatWeightGramsKg(prepareOrder.calculatedWeight.finalShipmentWeightGrams)}${prepareOrder.calculatedWeight.hasEstimatedWeights ? ' (Estimated)' : ''}`
                      : 'Missing product shipping weight'}
                  </div>
                </div>
                <div>
                  <div className="text-stone-500">Package Dimensions</div>
                  <div className="font-semibold text-stone-900">
                    {overview?.config.defaultLengthCm ?? 20} &times; {overview?.config.defaultWidthCm ?? 15} &times;{' '}
                    {overview?.config.defaultHeightCm ?? 10} cm
                  </div>
                </div>
                <div className="col-span-2 pt-1 border-t border-stone-200">
                  <div className="text-stone-500">Pickup Warehouse</div>
                  <div className="font-semibold text-stone-900">{overview?.config.pickupAlias || 'Primary Warehouse'}</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setPrepareOrder(null)}
                className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={actionBusyId === prepareOrder.id}
                onClick={() => handleMarkReadyToShip(prepareOrder)}
                className="px-4 py-2 rounded-lg bg-[#113C2E] text-white text-xs font-semibold hover:bg-[#1a5441] disabled:opacity-50"
              >
                {actionBusyId === prepareOrder.id ? 'Updating...' : 'Mark Ready to Ship'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: FINAL BOOKING CONFIRMATION (WALLET SAFETY GATE) */}
      {confirmBookOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">Confirm Ekart Shipment Booking</h3>
                <p className="text-xs text-stone-600 mt-1">
                  Booking this shipment will send a real request to Ekart and{' '}
                  <strong>may deduct shipping charges from your Ekart wallet</strong>.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-stone-50 p-3.5 text-xs space-y-1.5">
              <div><strong>Order:</strong> #{confirmBookOrder.orderNumber}</div>
              <div>
                <strong>Customer:</strong>{' '}
                {confirmBookOrder.shippingAddressSnapshot?.recipientName || confirmBookOrder.customerNameSnapshot}
              </div>
              <div><strong>Pickup:</strong> {overview?.config.pickupAlias}</div>
              <div>
                <strong>Payment:</strong> {confirmBookOrder.paymentMethod} (&#8377;{confirmBookOrder.totalAmount})
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmBookOrder(null)}
                className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusyId === confirmBookOrder.id}
                onClick={() => handleConfirmBookEkart(confirmBookOrder)}
                className="px-4 py-2 rounded-lg bg-[#113C2E] text-white text-xs font-semibold hover:bg-[#1a5441] disabled:opacity-50"
              >
                {actionBusyId === confirmBookOrder.id ? 'Booking...' : 'Confirm & Book Shipment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SHIPMENT DETAILS & DEVELOPER DIAGNOSTICS */}
      {detailOrder && (() => {
        const s = detailOrder.shipment;
        const info = getSimpleShippingStatus(detailOrder.status, s);
        const latestEvent = s?.events?.[0];

        return (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-stone-900">Shipment Details &mdash; #{detailOrder.orderNumber}</h3>
                  <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${TONE_CLASSES[info.tone]}`}>
                    {info.label}
                  </span>
                </div>
                <button type="button" onClick={() => setDetailOrder(null)} className="text-stone-400 hover:text-stone-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <ShippingProgressTracker info={info} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-stone-50 p-3.5 space-y-1">
                  <div className="text-stone-500">Delivery Partner &amp; Order Status</div>
                  <div className="font-semibold text-stone-900">
                    {info.isGenuinelyBooked ? (s?.carrier || 'Ekart Logistics') : 'Not yet booked with Ekart'} &bull; Order: {detailOrder.status}
                  </div>
                  <div className="text-stone-500 pt-1">Ekart Tracking / AWB</div>
                  <div className="font-mono font-semibold text-stone-900">
                    {info.isGenuinelyBooked ? (s?.awbNumber || s?.ekartTrackingId) : 'Not generated'}
                  </div>
                  <div className="text-stone-500 pt-1">Status Source &amp; Last Sync</div>
                  <div className="font-medium text-stone-800">
                    {s?.statusSource === 'EKART_WEBHOOK'
                      ? 'Ekart Webhook'
                      : s?.statusSource === 'EKART_POLL'
                        ? 'Ekart Sync'
                        : s?.statusSource === 'ADMIN'
                          ? 'Admin Action'
                          : 'Local'} &bull;{' '}
                    {s?.lastError
                      ? 'Unable to Verify'
                      : s?.lastSyncedAt
                        ? new Date(s.lastSyncedAt).toLocaleString('en-IN')
                        : info.isGenuinelyBooked
                          ? 'Sync Pending'
                          : 'Not synced'}
                  </div>
                </div>

                <div className="rounded-xl bg-stone-50 p-3.5 space-y-1">
                  <div className="text-stone-500">Pickup / Cancellation Status</div>
                  <div className="font-semibold text-stone-900">
                    {s?.status === 'CANCELLED'
                      ? `Cancelled${s.cancelledAt ? ` on ${new Date(s.cancelledAt).toLocaleString('en-IN')}` : ''}`
                      : s?.pickupConfirmedAt
                        ? `Picked up on ${new Date(s.pickupConfirmedAt).toLocaleDateString('en-IN')}`
                        : s?.pickupScheduledDate
                          ? `Scheduled for ${new Date(s.pickupScheduledDate).toLocaleDateString('en-IN')}`
                          : 'Not scheduled'}
                  </div>
                  <div className="text-stone-500 pt-1">Latest Tracking Update</div>
                  <div className="font-medium text-stone-800">
                    {latestEvent ? latestEvent.description : 'No updates yet'}
                  </div>
                  {s?.lastError && (
                    <div className="pt-1 text-rose-700 font-medium">
                      Sync Error: {s.lastError}
                    </div>
                  )}
                </div>
              </div>

              {/* Store-owner actions (only when genuinely booked & active) */}
              {info.isGenuinelyBooked && s?.status !== 'CANCELLED' && (
                <div className="flex flex-wrap items-center gap-2">
                  {s?.carrierTrackingUrl && (
                    <a
                      href={s.carrierTrackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#113C2E] text-white text-xs font-semibold hover:bg-[#1a5441]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Track Shipment</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => adminService.downloadEkartLabelPdf(detailOrder.id, detailOrder.orderNumber)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Shipping Label</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickupOrder(detailOrder)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Schedule Pickup</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionBusyId === detailOrder.id}
                    onClick={() => handleSyncOrder(detailOrder.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Tracking</span>
                  </button>
                </div>
              )}

              {/* Tracking History */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-stone-800">Tracking History</div>
                {!s?.events || s.events.length === 0 ? (
                  <p className="text-xs text-stone-500 bg-stone-50 rounded-lg p-3">
                    No tracking events recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {s.events.map((ev) => (
                      <div key={ev.id} className="rounded-lg border border-stone-200 p-2.5 text-xs flex justify-between gap-3">
                        <div>
                          <div className="font-medium text-stone-900">{ev.description}</div>
                          {ev.location && <div className="text-[11px] text-stone-500">{ev.location}</div>}
                        </div>
                        <div className="text-[11px] text-stone-400 shrink-0">
                          {new Date(ev.eventTime).toLocaleString('en-IN')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Hidden Developer / Technical Diagnostics */}
              <div className="border-t border-stone-200 pt-3">
                <button
                  type="button"
                  onClick={() => setShowDiagnostics((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-800"
                >
                  {showDiagnostics ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  <span>Developer &amp; Technical Diagnostics</span>
                </button>
                {showDiagnostics && (
                  <div className="mt-2 rounded-xl bg-stone-900 text-stone-200 p-3 text-[11px] font-mono space-y-1.5 overflow-x-auto">
                    <div>Order ID: {detailOrder.id}</div>
                    <div>Shipment ID: {s?.id || 'none'}</div>
                    <div>Raw Shipment Status: {s?.status || 'none'}</div>
                    <div>ekartTrackingId: {s?.ekartTrackingId || 'null (not booked with Ekart)'}</div>
                    <div>Last Error: {s?.lastError || 'none'}</div>
                    <div>Booking Attempts: {s?.attempts?.length ?? 0}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL: SCHEDULE PICKUP */}
      {pickupOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-stone-900">Schedule Ekart Pickup</h3>
            <p className="text-xs text-stone-600">Choose a dispatch date for Order #{pickupOrder.orderNumber}.</p>
            <input
              type="date"
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPickupOrder(null)}
                className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusyId === pickupOrder.id}
                onClick={handleSchedulePickup}
                className="px-4 py-2 rounded-lg bg-[#113C2E] text-white text-xs font-semibold"
              >
                {actionBusyId === pickupOrder.id ? 'Scheduling...' : 'Confirm Pickup Date'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
