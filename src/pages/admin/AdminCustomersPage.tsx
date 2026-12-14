import React, { useState, useEffect, useCallback } from 'react';
import {
  adminService,
  AdminCustomer,
  AdminCustomerDetail,
  normalizePaginatedResponse,
} from '../../services/adminService';
import { formatCurrency } from '../../utils/money';
import { CircularLoader } from '../../components/ui/CircularLoader';
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  Clock,
  Activity,
  ShoppingBag,
  MapPin,
} from 'lucide-react';

type StatusFilter = 'ALL' | 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED';
type SortOption = 'newest' | 'oldest' | 'name_asc' | 'name_desc' | 'orders_desc' | 'spend_desc';

const STATUS_BADGES: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING_VERIFICATION: 'bg-amber-50 text-amber-700 border-amber-200',
  SUSPENDED: 'bg-rose-50 text-rose-700 border-rose-200',
  DELETED: 'bg-stone-100 text-stone-600 border-stone-200',
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Active',
  PENDING_VERIFICATION: 'Pending Verification',
  SUSPENDED: 'Blocked / Suspended',
  DELETED: 'Deleted',
};

export const AdminCustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Selected user details modal
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customerDetails, setCustomerDetails] = useState<AdminCustomerDetail | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  // Confirmation modal for status change (activate / suspend / block)
  const [pendingAction, setPendingAction] = useState<{
    user: { id: string; fullName: string; email?: string | null; status: string };
    nextStatus: 'ACTIVE' | 'SUSPENDED';
  } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listCustomers({
        search: search.trim() || undefined,
        status: statusFilter,
        sort: sortBy,
        page,
        limit: 20,
      });
      const normalized = normalizePaginatedResponse<AdminCustomer>(res, 20);
      setCustomers(normalized.items);
      setTotalPages(normalized.pagination.totalPages);
      setTotalCount(normalized.pagination.totalItems);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch registered users.';
      setError(msg);
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sortBy, page]);

  useEffect(() => {
    void fetchCustomers();
  }, [page, statusFilter, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    void fetchCustomers();
  };

  const handleOpenDetails = async (id: string) => {
    setSelectedCustomerId(id);
    setLoadingDetails(true);
    setDetailsError(null);
    try {
      const details = await adminService.getCustomer(id);
      setCustomerDetails(details);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load user profile.';
      setDetailsError(msg);
    } finally {
      setLoadingDetails(false);
    }
  };

  const openConfirmModal = (
    user: { id: string; fullName: string; email?: string | null; status: string },
    nextStatus: 'ACTIVE' | 'SUSPENDED'
  ) => {
    setPendingAction({ user, nextStatus });
    setActionReason('');
    setStatusUpdateError(null);
  };

  const handleConfirmStatusUpdate = async () => {
    if (!pendingAction) return;
    setUpdatingStatus(true);
    setStatusUpdateError(null);
    try {
      const updated = await adminService.updateCustomerStatus(
        pendingAction.user.id,
        pendingAction.nextStatus,
        actionReason.trim() || undefined
      );
      setCustomers((prev) =>
        prev.map((c) => (c.id === updated.id ? { ...c, status: updated.status } : c))
      );
      if (customerDetails && customerDetails.id === updated.id) {
        await handleOpenDetails(updated.id);
      }
      setActionSuccess(
        `${pendingAction.user.fullName} has been ${
          pendingAction.nextStatus === 'ACTIVE' ? 'activated' : 'suspended/blocked'
        }.`
      );
      setPendingAction(null);
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update user account status.';
      setStatusUpdateError(msg);
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#104332] tracking-tight">
            User Management
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            View and manage all registered users, account status, order history, and session activity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchCustomers()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {actionSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{actionSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search, Filter & Sort Controls */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name, email, or mobile..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 bg-white text-stone-700 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_VERIFICATION">Pending Verification</option>
              <option value="SUSPENDED">Blocked / Suspended</option>
            </select>

            <select
              aria-label="Sort users"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 bg-white text-stone-700 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name_asc">Name (A–Z)</option>
              <option value="name_desc">Name (Z–A)</option>
              <option value="orders_desc">Most Orders</option>
              <option value="spend_desc">Highest Spend</option>
            </select>

            <button
              type="submit"
              className="px-4 py-1.5 bg-[#104332] hover:bg-[#0B2E22] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50/80 border-b border-stone-100 text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Phone</th>
                <th className="py-3.5 px-4">Registered</th>
                <th className="py-3.5 px-4 text-center">Orders</th>
                <th className="py-3.5 px-4 text-right">Total Spend</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading && customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <CircularLoader size="md" label="Loading registered users..." />
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-stone-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No registered users found matching your filters.
                  </td>
                </tr>
              ) : (
                customers.map((user) => {
                  const isSuspended = user.status === 'SUSPENDED';
                  return (
                    <tr key={user.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => void handleOpenDetails(user.id)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-semibold text-stone-900 group-hover:text-[#104332] transition-colors">
                            {user.fullName}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                            <span>{user.email || '—'}</span>
                            {user.emailVerified && (
                              <span
                                title="Email Verified"
                                className="inline-flex items-center text-emerald-600"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-stone-600">
                        {user.phone || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-[11px] text-stone-500 whitespace-nowrap">
                        {new Date(user.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-stone-100 text-stone-700">
                          {user.orderCount}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-stone-900 tabular-nums">
                        {formatCurrency(user.totalSpend)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border ${
                            STATUS_BADGES[user.status] || 'bg-stone-100 text-stone-700 border-stone-200'
                          }`}
                        >
                          {STATUS_LABELS[user.status] || user.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleOpenDetails(user.id)}
                            className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            View
                          </button>
                          {isSuspended ? (
                            <button
                              type="button"
                              onClick={() => openConfirmModal(user, 'ACTIVE')}
                              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Activate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openConfirmModal(user, 'SUSPENDED')}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Block
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalCount > 0 && (
          <div className="px-4 py-3 bg-stone-50/70 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
            <span>
              Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount} users)
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detailed User View Modal */}
      {selectedCustomerId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl border border-stone-200">
            <div className="p-5 border-b border-stone-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-lg font-serif font-bold text-[#104332]">User Profile &amp; Activity</h2>
                <p className="text-[11px] text-stone-500 font-mono">{selectedCustomerId}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomerId(null);
                  setCustomerDetails(null);
                }}
                className="p-1 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingDetails ? (
              <div className="p-12 text-center text-xs text-stone-500">
                <CircularLoader size="md" label="Loading user profile..." />
              </div>
            ) : detailsError ? (
              <div className="p-6 text-xs text-rose-700 bg-rose-50 m-6 rounded-xl border border-rose-200">
                {detailsError}
              </div>
            ) : customerDetails ? (
              <div className="p-6 space-y-6 text-xs">
                {/* Profile Header & Status Action */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 p-4 rounded-xl bg-stone-50 border border-stone-200">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-stone-900">
                        {customerDetails.fullName}
                      </h3>
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border ${
                          STATUS_BADGES[customerDetails.status] ||
                          'bg-stone-100 text-stone-700 border-stone-200'
                        }`}
                      >
                        {STATUS_LABELS[customerDetails.status] || customerDetails.status}
                      </span>
                      {customerDetails.emailVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Email Verified
                        </span>
                      )}
                    </div>
                    <p className="text-stone-600">{customerDetails.email || 'No email'}</p>
                    <p className="text-stone-500 font-mono">{customerDetails.phone || 'No phone'}</p>
                    <p className="text-[11px] text-stone-400">
                      Registered:{' '}
                      {new Date(customerDetails.createdAt).toLocaleString('en-IN')} · Marketing
                      Consent: {customerDetails.marketingConsent ? 'Yes' : 'No'}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {customerDetails.status === 'SUSPENDED' ? (
                      <button
                        type="button"
                        onClick={() => openConfirmModal(customerDetails, 'ACTIVE')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#104332] hover:bg-[#0B2E22] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Activate User</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openConfirmModal(customerDetails, 'SUSPENDED')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        <span>Block / Suspend User</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Summary Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl border border-stone-200 bg-white">
                    <p className="text-[10px] font-bold uppercase text-stone-400">Total Orders</p>
                    <p className="text-lg font-bold text-stone-900 mt-0.5">
                      {customerDetails.orderCount}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl border border-stone-200 bg-white">
                    <p className="text-[10px] font-bold uppercase text-stone-400">Total Spend</p>
                    <p className="text-lg font-bold text-[#104332] mt-0.5">
                      {formatCurrency(customerDetails.totalSpend)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl border border-stone-200 bg-white">
                    <p className="text-[10px] font-bold uppercase text-stone-400">Active Sessions</p>
                    <p className="text-lg font-bold text-stone-900 mt-0.5">
                      {customerDetails.activeSessionCount}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl border border-stone-200 bg-white">
                    <p className="text-[10px] font-bold uppercase text-stone-400">Last Activity</p>
                    <p className="text-xs font-semibold text-stone-800 mt-1">
                      {customerDetails.lastActivityAt
                        ? new Date(customerDetails.lastActivityAt).toLocaleDateString('en-IN')
                        : 'No sessions'}
                    </p>
                  </div>
                </div>

                {/* Order History */}
                <div>
                  <h4 className="font-semibold text-stone-900 mb-2 flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4 text-[#104332]" />
                    <span>Order History ({customerDetails.orders?.length || 0})</span>
                  </h4>
                  {customerDetails.orders?.length > 0 ? (
                    <div className="border border-stone-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-stone-50 text-[10px] font-bold text-stone-500 uppercase">
                            <th className="py-2 px-3">Order #</th>
                            <th className="py-2 px-3">Date</th>
                            <th className="py-2 px-3">Payment</th>
                            <th className="py-2 px-3">Status</th>
                            <th className="py-2 px-3 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {customerDetails.orders.map((o) => (
                            <tr key={o.id}>
                              <td className="py-2 px-3 font-mono font-semibold">{o.orderNumber}</td>
                              <td className="py-2 px-3 text-stone-500">
                                {new Date(o.createdAt).toLocaleDateString('en-IN')}
                              </td>
                              <td className="py-2 px-3 text-stone-600">
                                {o.paymentMethod} · {o.paymentStatus}
                              </td>
                              <td className="py-2 px-3">
                                <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[10px] font-semibold">
                                  {o.status}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-right font-semibold">
                                {formatCurrency(o.totalAmount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-stone-400 italic">No orders placed yet.</p>
                  )}
                </div>

                {/* Account Activity (Recent Sessions) */}
                <div>
                  <h4 className="font-semibold text-stone-900 mb-2 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-[#104332]" />
                    <span>Account Activity ({customerDetails.sessions?.length || 0} recent sessions)</span>
                  </h4>
                  {customerDetails.sessions?.length > 0 ? (
                    <div className="space-y-2">
                      {customerDetails.sessions.map((s) => {
                        const isRevoked = Boolean(s.revokedAt);
                        const isExpired = new Date(s.expiresAt) <= new Date();
                        const stateLabel = isRevoked ? 'Revoked' : isExpired ? 'Expired' : 'Active';
                        return (
                          <div
                            key={s.id}
                            className="p-3 rounded-lg bg-stone-50 border border-stone-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium text-stone-800 truncate">
                                {s.userAgent || 'Browser / API Session'}
                              </p>
                              <p className="text-[10px] text-stone-500 flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3" />
                                Signed in: {new Date(s.createdAt).toLocaleString('en-IN')} · Last
                                activity: {new Date(s.lastActivityAt).toLocaleString('en-IN')}
                              </p>
                            </div>
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                                stateLabel === 'Active'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : stateLabel === 'Revoked'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-stone-200 text-stone-600'
                              }`}
                            >
                              {stateLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-stone-400 italic">No recorded session activity.</p>
                  )}
                </div>

                {/* Saved Addresses */}
                <div>
                  <h4 className="font-semibold text-stone-900 mb-2 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#104332]" />
                    <span>Saved Addresses ({customerDetails.addresses?.length || 0})</span>
                  </h4>
                  {customerDetails.addresses?.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {customerDetails.addresses.map((addr) => (
                        <div key={addr.id} className="p-3 rounded-lg bg-stone-50 border border-stone-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-stone-800">{addr.label}</span>
                            {addr.isDefault && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-semibold">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-stone-600">{addr.recipientName}</p>
                          <p className="text-stone-500">
                            {addr.addressLine1}, {addr.addressLine2}
                          </p>
                          <p className="text-stone-500">
                            {addr.city}, {addr.state} - {addr.pincode}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-stone-400 italic">No saved addresses.</p>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Account Status Change */}
      {pendingAction && (
        <div className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  pendingAction.nextStatus === 'SUSPENDED'
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {pendingAction.nextStatus === 'SUSPENDED' ? (
                  <ShieldAlert className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  {pendingAction.nextStatus === 'SUSPENDED'
                    ? 'Confirm Block / Suspend User'
                    : 'Confirm Activate User'}
                </h3>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  {pendingAction.nextStatus === 'SUSPENDED' ? (
                    <>
                      Are you sure you want to block <strong>{pendingAction.user.fullName}</strong>?
                      Their active storefront sessions will be revoked immediately and they will not
                      be able to sign in.
                    </>
                  ) : (
                    <>
                      Are you sure you want to reactivate{' '}
                      <strong>{pendingAction.user.fullName}</strong>? They will be able to sign in
                      and place orders again.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Reason / Audit Note (optional)
              </label>
              <input
                type="text"
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="e.g. Policy violation or customer request"
                maxLength={300}
                className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
              />
            </div>

            {statusUpdateError && (
              <p className="text-xs text-rose-600 font-medium">{statusUpdateError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => void handleConfirmStatusUpdate()}
                className={`px-4 py-2 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                  pendingAction.nextStatus === 'SUSPENDED'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#104332] hover:bg-[#0B2E22]'
                }`}
              >
                {updatingStatus ? (
                  <CircularLoader size="xs" color="white" inlineText="Updating..." label="Updating user status" />
                ) : pendingAction.nextStatus === 'SUSPENDED' ? (
                  'Confirm Block'
                ) : (
                  'Confirm Activate'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
