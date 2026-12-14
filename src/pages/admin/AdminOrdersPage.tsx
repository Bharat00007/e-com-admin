import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { adminService, AdminOrder, normalizePaginatedResponse } from '../../services/adminService';
import { getSimpleShippingStatus, TONE_CLASSES } from '../../components/admin/ShippingHelpers';
import { formatCurrency } from '../../utils/money';
import { CircularLoader } from '../../components/ui/CircularLoader';
import {
  ShoppingBag,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Package,
  Truck,
  XCircle,
  Eye,
  RefreshCw,
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  IndianRupee,
  MapPin,
} from 'lucide-react';

const ALLOWED_NEXT_STATUSES: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PACKED', 'CANCELLED'],
  PACKED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: ['REFUNDED'],
  CANCELLED: [],
  REFUNDED: [],
};

export const AdminOrdersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const highlightOrderId = searchParams.get('highlight');
  const initialStatus = searchParams.get('status') || 'ALL';

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Selected Order for Details Drawer
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  // Status transition form state inside modal
  const [targetStatus, setTargetStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [carrier, setCarrier] = useState('Delhivery Express');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [paymentStatusInput, setPaymentStatusInput] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Auditable COD Collection Modal State
  const [codModalOpen, setCodModalOpen] = useState(false);
  const [codAmount, setCodAmount] = useState<number>(0);
  const [codReference, setCodReference] = useState('');
  const [codNotes, setCodNotes] = useState('');
  const [codError, setCodError] = useState<string | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listOrders({
        search: search.trim() || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        paymentStatus: paymentFilter !== 'ALL' ? paymentFilter : undefined,
        paymentMethod: paymentMethodFilter !== 'ALL' ? paymentMethodFilter : undefined,
        page,
        limit: 20,
      });

      const normalized = normalizePaginatedResponse<AdminOrder>(res, 20);
      setOrders(normalized.items);
      setTotalPages(normalized.pagination.totalPages);
      setTotalCount(normalized.pagination.totalItems);

      // If highlightOrderId is present in URL, open it
      if (highlightOrderId && (!selectedOrder || selectedOrder.id !== highlightOrderId)) {
        const found = normalized.items.find((o) => o.id === highlightOrderId || o.orderNumber === highlightOrderId);
        if (found) {
          handleOpenDetails(found);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch orders.';
      setError(msg);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchOrders();
  }, [page, statusFilter, paymentFilter, paymentMethodFilter]);

  const handleOpenDetails = (order: AdminOrder) => {
    setSelectedOrder(order);
    const nextAllowed = ALLOWED_NEXT_STATUSES[order.status] || [];
    setTargetStatus(nextAllowed[0] || order.status);
    setStatusNote('');
    setCarrier(order.shipment?.carrier || 'Delhivery Express');
    setTrackingNumber(order.shipment?.trackingNumber || '');
    setPaymentStatusInput(order.paymentStatus);
    setFeedback(null);
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setUpdating(true);
    setFeedback(null);

    try {
      const updated = await adminService.updateOrderStatus(selectedOrder.id, {
        status: targetStatus,
        note: statusNote.trim() || undefined,
        carrier: carrier.trim() || undefined,
        trackingNumber: trackingNumber.trim() || undefined,
        paymentStatus: paymentStatusInput || undefined,
      });

      setSelectedOrder(updated);
      setFeedback({
        type: 'success',
        message: `Order #${updated.orderNumber} successfully updated to ${updated.status}! Customer tracking updated.`,
      });
      void fetchOrders();
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update order status.',
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleOpenCodModal = () => {
    if (!selectedOrder) return;
    const alreadyCaptured = (selectedOrder.payments || [])
      .filter((p) => p.status === 'CAPTURED')
      .reduce((sum, p) => sum + p.amount, 0);
    const outstanding = Math.max(0, selectedOrder.totalAmount - alreadyCaptured);
    setCodAmount(outstanding);
    setCodReference('');
    setCodNotes('');
    setCodError(null);
    setCodModalOpen(true);
  };

  const handleRecordCodCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    if (!codAmount || codAmount <= 0) {
      setCodError('Please enter a valid collection amount in rupees.');
      return;
    }

    setUpdating(true);
    setCodError(null);
    try {
      const updated = await adminService.collectCodPayment(selectedOrder.id, {
        amountCollected: Number(codAmount),
        providerReference: codReference.trim() || undefined,
        notes: codNotes.trim() || undefined,
      });

      setSelectedOrder(updated);
      setCodModalOpen(false);
      setFeedback({
        type: 'success',
        message: `COD collection of ₹${codAmount} recorded successfully! Payment status updated to ${updated.paymentStatus}.`,
      });
      void fetchOrders();
    } catch (err: unknown) {
      setCodError(err instanceof Error ? err.message : 'Failed to record COD collection.');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const s = status.toUpperCase();
    if (s === 'DELIVERED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          Delivered
        </span>
      );
    }
    if (s === 'SHIPPED' || s === 'OUT_FOR_DELIVERY') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
          <Truck className="w-3 h-3 text-sky-600" />
          {s === 'SHIPPED' ? 'Shipped' : 'Out for Delivery'}
        </span>
      );
    }
    if (s === 'PENDING') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" />
          Pending
        </span>
      );
    }
    if (s === 'CONFIRMED' || s === 'PACKED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
          <Package className="w-3 h-3 text-purple-600" />
          {s === 'CONFIRMED' ? 'Confirmed' : 'Packed'}
        </span>
      );
    }
    if (s === 'CANCELLED' || s === 'REFUNDED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3 h-3 text-rose-600" />
          {s === 'CANCELLED' ? 'Cancelled' : 'Refunded'}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-200">
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#104332] tracking-tight">
            Order Management & Fulfillment
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            View orders placed on storefront, track carrier shipments, advance order status, and reconcile COD collections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchOrders}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync Orders</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            void fetchOrders();
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order number (e.g. SNIFF-...), customer name, email, or mobile..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-1.5 bg-[#104332] text-white text-xs font-semibold rounded-lg hover:bg-[#0A241C]"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100 text-xs text-stone-600">
          <div className="flex items-center gap-1.5 mr-2">
            <Filter className="w-3.5 h-3.5 text-stone-400" />
            <span className="font-semibold text-stone-700">Filters:</span>
          </div>

          {/* Status */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1 rounded-md border border-stone-200 text-xs bg-white text-stone-700 focus:outline-none focus:ring-1 focus:ring-[#2E7D32]"
          >
            <option value="ALL">Order Status: All</option>
            <option value="PENDING">Pending (Needs Action)</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PACKED">Packed (Manifested)</option>
            <option value="SHIPPED">Shipped (In Transit)</option>
            <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          {/* Payment Status */}
          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1 rounded-md border border-stone-200 text-xs bg-white text-stone-700 focus:outline-none focus:ring-1 focus:ring-[#2E7D32]"
          >
            <option value="ALL">Payment: All</option>
            <option value="CAPTURED">Captured / Paid</option>
            <option value="PENDING">Pending / Unpaid</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </select>

          {/* Payment Method */}
          <select
            value={paymentMethodFilter}
            onChange={(e) => {
              setPaymentMethodFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1 rounded-md border border-stone-200 text-xs bg-white text-stone-700 focus:outline-none focus:ring-1 focus:ring-[#2E7D32]"
          >
            <option value="ALL">Method: All</option>
            <option value="COD">Cash on Delivery (COD)</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Debit / Credit Card</option>
            <option value="NETBANKING">Net Banking</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-stone-50/70 border-b border-stone-200 text-stone-500 font-semibold tracking-wider uppercase text-[10px]">
                <th className="py-3 px-4 sm:px-6">Order #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4">Order Status</th>
                <th className="py-3 px-4 sm:px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-stone-400">
                    <CircularLoader size="sm" color="primary" />
                    <span className="block mt-2 font-medium">Loading orders from database...</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 max-w-md mx-auto">
                      <p className="text-sm font-medium text-rose-600">{error}</p>
                      <button
                        type="button"
                        onClick={() => void fetchOrders()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-stone-400">
                    No orders found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6 font-semibold text-stone-900 font-mono">
                      #{o.orderNumber}
                    </td>
                    <td className="py-3.5 px-4 text-stone-600 whitespace-nowrap">
                      {new Date(o.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-stone-900">{o.customerNameSnapshot}</div>
                      <div className="text-[11px] text-stone-400">{o.customerPhoneSnapshot}</div>
                    </td>
                    <td className="py-3.5 px-4 text-stone-600">
                      {o.items.length} item{o.items.length > 1 ? 's' : ''}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-stone-900 whitespace-nowrap">
                      {formatCurrency(o.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 font-medium uppercase text-stone-700">
                      {o.paymentMethod}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                          o.paymentStatus === 'CAPTURED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{getStatusBadge(o.status)}</td>
                    <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(o)}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-stone-100 hover:bg-[#104332] hover:text-white text-stone-700 font-semibold text-xs rounded-lg transition-colors border border-stone-200 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Manage</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
            <div>
              Page <span className="font-semibold">{page}</span> of{' '}
              <span className="font-semibold">{totalPages}</span> ({totalCount} total orders)
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="p-1.5 border border-stone-200 rounded-md bg-white hover:bg-stone-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="p-1.5 border border-stone-200 rounded-md bg-white hover:bg-stone-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Order Details Slide-Over / Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 bg-[#104332] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-serif font-bold text-base">
                    Order #{selectedOrder.orderNumber}
                  </h3>
                  <span className="text-[11px] text-emerald-300">
                    Placed on {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-stone-300 hover:text-white p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs text-stone-800">
              {/* Feedback Alert inside Modal */}
              {feedback && (
                <div
                  className={`p-3.5 rounded-xl border flex items-center gap-2.5 ${
                    feedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span className="font-medium">{feedback.message}</span>
                </div>
              )}

              {/* Status Stepper & Transition Controls */}
              <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-stone-500 tracking-wider">
                      Current Status
                    </span>
                    <div className="mt-0.5">{getStatusBadge(selectedOrder.status)}</div>
                  </div>

                  {/* COD Confirm Collection Action */}
                  {selectedOrder.paymentMethod === 'COD' && selectedOrder.paymentStatus !== 'CAPTURED' && (
                    <button
                      type="button"
                      onClick={handleOpenCodModal}
                      disabled={updating}
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      <span>Record COD Collection</span>
                    </button>
                  )}
                </div>

                {/* Transition Form */}
                <form onSubmit={handleUpdateStatus} className="pt-3 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-[10px] font-semibold text-stone-600">
                      Next Allowed State
                    </label>
                    <select
                      value={targetStatus}
                      onChange={(e) => setTargetStatus(e.target.value)}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-semibold text-stone-800 focus:ring-[#2E7D32]"
                    >
                      <option value={selectedOrder.status}>Keep current ({selectedOrder.status})</option>
                      {(ALLOWED_NEXT_STATUSES[selectedOrder.status] || []).map((s) => (
                        <option key={s} value={s}>
                          Advance to {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-stone-600">Carrier</label>
                    <input
                      type="text"
                      value={carrier}
                      onChange={(e) => setCarrier(e.target.value)}
                      placeholder="Delhivery Express"
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-stone-600">
                      Tracking / AWB #
                    </label>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="e.g. DEL-98765432"
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono text-xs"
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={updating}
                      className="w-full py-1.5 px-3 bg-[#104332] text-white font-semibold rounded-lg hover:bg-[#0A241C] disabled:opacity-50 transition-colors shadow-xs"
                    >
                      {updating ? 'Saving...' : 'Update Status'}
                    </button>
                  </div>

                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Optional internal note or fulfillment details..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                </form>
              </div>

              {/* Customer & Delivery Address Snapshot */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-white rounded-xl border border-stone-200 space-y-1.5">
                  <h4 className="font-bold text-stone-900 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D32]" />
                    <span>Customer Snapshot</span>
                  </h4>
                  <div className="font-semibold text-sm text-stone-900">
                    {selectedOrder.customerNameSnapshot}
                  </div>
                  <div className="text-stone-600">{selectedOrder.customerEmailSnapshot}</div>
                  <div className="text-stone-600">{selectedOrder.customerPhoneSnapshot}</div>
                </div>

                <div className="p-4 bg-white rounded-xl border border-stone-200 space-y-1.5">
                  <h4 className="font-bold text-stone-900 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#2E7D32]" />
                    <span>Shipping Address Snapshot</span>
                  </h4>
                  <div className="text-stone-800">
                    {selectedOrder.shippingAddressSnapshot.recipientName}
                  </div>
                  <div className="text-stone-600">
                    {selectedOrder.shippingAddressSnapshot.addressLine1},{' '}
                    {selectedOrder.shippingAddressSnapshot.addressLine2}
                  </div>
                  <div className="text-stone-600">
                    {selectedOrder.shippingAddressSnapshot.city},{' '}
                    {selectedOrder.shippingAddressSnapshot.state} —{' '}
                    <span className="font-mono font-semibold">
                      {selectedOrder.shippingAddressSnapshot.pincode}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Items Table */}
              <div>
                <h4 className="font-bold text-stone-900 uppercase text-[10px] tracking-wider mb-2">
                  Purchased Items ({selectedOrder.items.length})
                </h4>
                <div className="border border-stone-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                        <th className="py-2.5 px-4">Item</th>
                        <th className="py-2.5 px-4">SKU</th>
                        <th className="py-2.5 px-4">Price</th>
                        <th className="py-2.5 px-4">Qty</th>
                        <th className="py-2.5 px-4 text-right">Line Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {selectedOrder.items.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2.5 px-4">
                            <span className="font-semibold text-stone-900 block">{item.productName}</span>
                            <span className="text-[11px] text-stone-400">Pack: {item.packSizeLabel}</span>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-stone-600">{item.sku}</td>
                          <td className="py-2.5 px-4">{formatCurrency(item.unitPrice)}</td>
                          <td className="py-2.5 px-4 font-bold">{item.quantity}</td>
                          <td className="py-2.5 px-4 text-right font-semibold">
                            {formatCurrency(item.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex justify-between items-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-stone-500 block">
                    Payment Method
                  </span>
                  <span className="font-bold uppercase text-stone-800">
                    {selectedOrder.paymentMethod}
                  </span>
                  <span
                    className={`ml-2 px-2 py-0.5 rounded text-[10px] font-semibold ${
                      selectedOrder.paymentStatus === 'CAPTURED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : selectedOrder.paymentStatus === 'FAILED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {selectedOrder.paymentStatus}
                  </span>
                  {selectedOrder.payments && selectedOrder.payments.length > 0 && (() => {
                    const latestPay = selectedOrder.payments[0];
                    const failReason =
                      latestPay.rawPayload && typeof latestPay.rawPayload.failureReason === 'string'
                        ? latestPay.rawPayload.failureReason
                        : null;
                    return (
                      <div className="mt-2 space-y-0.5 text-[11px] text-stone-600">
                        {latestPay.gatewayOrderId && (
                          <div>
                            Razorpay Order: <span className="font-mono text-stone-800">{latestPay.gatewayOrderId}</span>
                          </div>
                        )}
                        {latestPay.transactionId && (
                          <div>
                            Razorpay Payment: <span className="font-mono text-stone-800">{latestPay.transactionId}</span>
                          </div>
                        )}
                        {latestPay.paidAt && (
                          <div>
                            Paid At: <span className="text-stone-800">{new Date(latestPay.paidAt).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        {failReason && (
                          <div className="text-rose-700 font-medium">
                            Failure Reason: {failReason}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="text-right space-y-1">
                  <div className="text-stone-500 text-[11px]">
                    Subtotal: {formatCurrency(selectedOrder.subtotalAmount)}
                  </div>
                  {selectedOrder.couponDiscount > 0 && (
                    <div className="text-rose-600 text-[11px]">
                      Discount: -{formatCurrency(selectedOrder.couponDiscount)}
                    </div>
                  )}
                  <div className="text-stone-500 text-[11px]">
                    Shipping: {formatCurrency(selectedOrder.shippingCharge)}
                  </div>
                  <div className="text-base font-bold font-serif text-[#104332] pt-1 border-t border-stone-200">
                    Total: {formatCurrency(selectedOrder.totalAmount)}
                  </div>
                </div>
              </div>

              {/* Cancellation & Refund Management */}
              {(selectedOrder.status === 'CANCELLED' ||
                selectedOrder.status === 'REFUNDED' ||
                selectedOrder.shipment?.status === 'CANCELLED' ||
                (selectedOrder.refunds && selectedOrder.refunds.length > 0)) && (() => {
                const latestRefund = selectedOrder.refunds?.[0];
                const isPrepaidCaptured =
                  selectedOrder.paymentMethod !== 'COD' && selectedOrder.paymentStatus === 'CAPTURED';
                const hasActiveOrDoneRefund =
                  latestRefund && ['INITIATED', 'PROCESSING', 'COMPLETED'].includes(latestRefund.status);

                return (
                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-bold text-stone-900 uppercase text-[10px] tracking-wider">
                        Cancellation &amp; Refund
                      </h4>
                      <span className="text-[11px] font-semibold text-stone-700">
                        Order: {selectedOrder.status} &bull; Shipment: {selectedOrder.shipment?.status || 'NONE'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px]">
                      <div>
                        <span className="text-stone-400 block">Order / Shipment #</span>
                        <span className="font-semibold text-stone-800">
                          #{selectedOrder.orderNumber} / {selectedOrder.shipment?.trackingNumber || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-400 block">Payment Method &amp; Paid</span>
                        <span className="font-semibold text-stone-800">
                          {selectedOrder.paymentMethod} &bull; {formatCurrency(selectedOrder.totalAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-400 block">Refund Status</span>
                        <span className="font-semibold text-stone-900">
                          {latestRefund
                            ? latestRefund.status
                            : selectedOrder.paymentMethod === 'COD'
                              ? 'Not applicable (COD)'
                              : isPrepaidCaptured
                                ? 'Not initiated yet'
                                : 'No captured payment'}
                        </span>
                      </div>
                      {latestRefund && (
                        <>
                          <div>
                            <span className="text-stone-400 block">Refund Amount</span>
                            <span className="font-semibold text-stone-800">{formatCurrency(latestRefund.amount)}</span>
                          </div>
                          <div>
                            <span className="text-stone-400 block">Razorpay Refund Ref</span>
                            <span className="font-mono text-stone-800">{latestRefund.razorpayRefundId || 'Pending'}</span>
                          </div>
                          <div>
                            <span className="text-stone-400 block">Initiated / Last Sync</span>
                            <span className="text-stone-700">
                              {new Date(latestRefund.initiatedAt).toLocaleDateString('en-IN')}
                              {latestRefund.lastSyncedAt ? ` · ${new Date(latestRefund.lastSyncedAt).toLocaleTimeString('en-IN')}` : ''}
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    {latestRefund?.failureReason && (
                      <p className="text-[11px] text-rose-700 font-medium">
                        Refund Error: {latestRefund.failureReason}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {selectedOrder.status !== 'CANCELLED' && selectedOrder.status !== 'REFUNDED' && (
                        <button
                          type="button"
                          disabled={updating}
                          onClick={async () => {
                            setUpdating(true);
                            setFeedback(null);
                            try {
                              await adminService.cancelOrderAndRefund(selectedOrder.id, {
                                reason: 'Cancelled by admin after Ekart cancellation',
                                initiateRefund: true,
                              });
                              setFeedback({ type: 'success', message: 'Order cancelled and refund workflow processed.' });
                              await fetchOrders();
                              const refreshed = await adminService.getOrder(selectedOrder.id);
                              setSelectedOrder(refreshed);
                            } catch (err) {
                              setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Cancellation failed' });
                            } finally {
                              setUpdating(false);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 disabled:opacity-50"
                        >
                          {isPrepaidCaptured ? 'Cancel Order & Initiate Refund' : 'Cancel Order'}
                        </button>
                      )}

                      {selectedOrder.status === 'CANCELLED' && isPrepaidCaptured && !hasActiveOrDoneRefund && (
                        <button
                          type="button"
                          disabled={updating}
                          onClick={async () => {
                            setUpdating(true);
                            setFeedback(null);
                            try {
                              await adminService.initiateOrderRefund(selectedOrder.id, 'Refund initiated by admin');
                              setFeedback({ type: 'success', message: 'Razorpay refund initiated.' });
                              await fetchOrders();
                              const refreshed = await adminService.getOrder(selectedOrder.id);
                              setSelectedOrder(refreshed);
                            } catch (err) {
                              setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Refund initiation failed' });
                            } finally {
                              setUpdating(false);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#113C2E] text-white text-xs font-semibold hover:bg-[#1a5441] disabled:opacity-50"
                        >
                          {latestRefund?.status === 'FAILED' ? 'Retry Razorpay Refund' : 'Initiate Razorpay Refund'}
                        </button>
                      )}

                      {latestRefund && ['INITIATED', 'PROCESSING'].includes(latestRefund.status) && (
                        <button
                          type="button"
                          disabled={updating}
                          onClick={async () => {
                            setUpdating(true);
                            setFeedback(null);
                            try {
                              await adminService.syncOrderRefundStatus(selectedOrder.id);
                              setFeedback({ type: 'success', message: 'Refund status refreshed from Razorpay.' });
                              await fetchOrders();
                              const refreshed = await adminService.getOrder(selectedOrder.id);
                              setSelectedOrder(refreshed);
                            } catch (err) {
                              setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Refresh failed' });
                            } finally {
                              setUpdating(false);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50"
                        >
                          Refresh Refund Status
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Prepare for Shipping (Simplified Store Owner Workflow) */}
              {['PENDING', 'CONFIRMED', 'PACKED'].includes(selectedOrder.status) && (
                <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-[#113C2E] text-xs">Prepare for Shipping</h4>
                      <p className="text-[11px] text-stone-600">
                        {selectedOrder.status === 'PACKED'
                          ? 'This order is Ready to Ship. Review details and confirm Ekart booking in Shipments.'
                          : 'Confirm the customer address and items above, then mark Ready to Ship.'}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        TONE_CLASSES[getSimpleShippingStatus(selectedOrder.status, selectedOrder.shipment).tone]
                      }`}
                    >
                      {getSimpleShippingStatus(selectedOrder.status, selectedOrder.shipment).label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {selectedOrder.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={async () => {
                          setUpdating(true);
                          setFeedback(null);
                          try {
                            await adminService.updateOrderStatus(selectedOrder.id, {
                              status: 'PACKED',
                              note: 'Marked Ready to Ship from Order Details',
                            });
                            setFeedback({ type: 'success', message: 'Order marked Ready to Ship.' });
                            await fetchOrders();
                            const refreshed = await adminService.getOrder(selectedOrder.id);
                            setSelectedOrder(refreshed);
                          } catch (err) {
                            setFeedback({
                              type: 'error',
                              message: err instanceof Error ? err.message : 'Failed to mark Ready to Ship',
                            });
                          } finally {
                            setUpdating(false);
                          }
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#113C2E] text-white text-xs font-semibold hover:bg-[#1a5441] disabled:opacity-50"
                      >
                        {updating ? 'Updating...' : 'Mark Ready to Ship'}
                      </button>
                    )}
                    <Link
                      to="/admin/shipments"
                      className="px-3.5 py-2 rounded-lg border border-emerald-300 bg-white text-xs font-semibold text-[#113C2E] hover:bg-emerald-50"
                    >
                      Open Shipping Workflow &rarr;
                    </Link>
                  </div>
                </div>
              )}

              {/* Shipment & Tracking Details */}
              {selectedOrder.shipment && (
                <div className="p-4 bg-white rounded-xl border border-stone-200 space-y-2">
                  <h4 className="font-bold text-stone-900 uppercase text-[10px] tracking-wider flex items-center justify-between">
                    <span>Carrier Shipment Details</span>
                    <span className="text-emerald-700 font-semibold">{selectedOrder.shipment.status}</span>
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <span className="text-[10px] text-stone-400 block">Carrier</span>
                      <span className="font-semibold text-stone-800">{selectedOrder.shipment.carrier}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 block">Tracking Number</span>
                      <span className="font-mono font-semibold text-stone-800">
                        {selectedOrder.shipment.trackingNumber || 'Not assigned'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 block">Tracking Link</span>
                      {selectedOrder.shipment.carrierTrackingUrl ? (
                        <a
                          href={selectedOrder.shipment.carrierTrackingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#2E7D32] hover:underline flex items-center gap-1 font-semibold"
                        >
                          <span>Track Package</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-stone-400">N/A</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Status History Timeline */}
              {selectedOrder.history && selectedOrder.history.length > 0 && (
                <div>
                  <h4 className="font-bold text-stone-900 uppercase text-[10px] tracking-wider mb-2">
                    Status History & Audit Timeline
                  </h4>
                  <div className="space-y-2 border-l-2 border-[#2E7D32] pl-3 ml-2">
                    {selectedOrder.history.map((h) => (
                      <div key={h.id} className="text-[11px] space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-stone-900">{h.status}</span>
                          <span className="text-stone-400 text-[10px]">
                            {new Date(h.createdAt).toLocaleString('en-IN')}
                          </span>
                        </div>
                        {h.note && <div className="text-stone-600 italic">{h.note}</div>}
                        {h.updatedBy && <div className="text-stone-400 text-[10px]">By {h.updatedBy}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-stone-50 border-t border-stone-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 border border-stone-300 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auditable COD Collection Modal */}
      {codModalOpen && selectedOrder && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <IndianRupee className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-base">Record COD Collection</h3>
                  <p className="text-[11px] text-stone-500">Order #{selectedOrder.orderNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCodModalOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {codError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{codError}</span>
              </div>
            )}

            <form onSubmit={handleRecordCodCollection} className="space-y-4">
              <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl space-y-1 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Order Grand Total:</span>
                  <span className="font-bold text-stone-900">{formatCurrency(selectedOrder.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Already Captured:</span>
                  <span className="font-semibold text-emerald-700">
                    {formatCurrency(
                      (selectedOrder.payments || [])
                        .filter((p) => p.status === 'CAPTURED')
                        .reduce((s, p) => s + p.amount, 0)
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-stone-800 font-bold border-t border-stone-200 pt-1">
                  <span>Outstanding Liability:</span>
                  <span className="text-[#104332]">
                    {formatCurrency(
                      Math.max(
                        0,
                        selectedOrder.totalAmount -
                          (selectedOrder.payments || [])
                            .filter((p) => p.status === 'CAPTURED')
                            .reduce((s, p) => s + p.amount, 0)
                      )
                    )}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Collection Amount (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={selectedOrder.totalAmount}
                  value={codAmount}
                  onChange={(e) => setCodAmount(Number(e.target.value))}
                  className="w-full text-sm font-semibold px-3 py-2 border border-stone-300 rounded-xl focus:ring-1 focus:ring-[#104332]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Courier / Deposit Reference
                </label>
                <input
                  type="text"
                  placeholder="e.g. DEL-COD-558291 or Bank Dep #491"
                  value={codReference}
                  onChange={(e) => setCodReference(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-stone-300 rounded-xl focus:ring-1 focus:ring-[#104332]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Audit Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Cash handed over by delivery agent"
                  value={codNotes}
                  onChange={(e) => setCodNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-stone-300 rounded-xl focus:ring-1 focus:ring-[#104332]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setCodModalOpen(false)}
                  className="px-4 py-2 border border-stone-300 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5"
                >
                  {updating ? 'Recording...' : 'Record Confirmed Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
