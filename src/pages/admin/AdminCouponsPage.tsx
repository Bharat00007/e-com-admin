import React, { useState, useEffect } from 'react';
import { adminService, AdminCoupon } from '../../services/adminService';
import { formatCurrency } from '../../utils/money';
import { CircularLoader } from '../../components/ui/CircularLoader';
import { Plus, CheckCircle2, XCircle, X, RefreshCw } from 'lucide-react';

export const AdminCouponsPage: React.FC = () => {
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [editingCoupon, setEditingCoupon] = useState<AdminCoupon | null>(null);

  // Form Fields
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [minOrderValue, setMinOrderValue] = useState<number>(0);
  const [maxDiscountCap, setMaxDiscountCap] = useState<number | ''>('');
  const [usageLimit, setUsageLimit] = useState<number | ''>('');
  const [isActive, setIsActive] = useState(true);

  const fetchCoupons = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.listCoupons();
      setCoupons(data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load coupons.';
      setError(msg);
      setCoupons([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCoupons();
  }, []);

  const handleOpenAdd = () => {
    setEditingCoupon(null);
    setCode('');
    setDescription('');
    setDiscountType('PERCENTAGE');
    setDiscountValue(10);
    setMinOrderValue(0);
    setMaxDiscountCap('');
    setUsageLimit('');
    setIsActive(true);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setActionLoading(true);
    try {
      if (editingCoupon) {
        await adminService.updateCoupon(editingCoupon.id, {
          description: description.trim() || null,
          discountType,
          discountValue: Number(discountValue),
          minOrderValue: Number(minOrderValue),
          maxDiscountCap: maxDiscountCap ? Number(maxDiscountCap) : null,
          usageLimit: usageLimit ? Number(usageLimit) : null,
          isActive,
        });
      } else {
        await adminService.createCoupon({
          code: code.trim().toUpperCase(),
          description: description.trim() || undefined,
          discountType,
          discountValue: Number(discountValue),
          minOrderValue: Number(minOrderValue),
          maxDiscountCap: maxDiscountCap ? Number(maxDiscountCap) : undefined,
          usageLimit: usageLimit ? Number(usageLimit) : undefined,
          isActive,
        });
      }
      setModalOpen(false);
      setFeedback({ type: 'success', message: `Coupon "${code.toUpperCase()}" saved successfully!` });
      void fetchCoupons();
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Unknown error saving coupon');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleActive = async (c: AdminCoupon) => {
    setActionLoading(true);
    try {
      await adminService.updateCoupon(c.id, { isActive: !c.isActive });
      setFeedback({ type: 'success', message: `Coupon "${c.code}" ${!c.isActive ? 'activated' : 'deactivated'}.` });
      void fetchCoupons();
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: `Failed to toggle coupon: ${err instanceof Error ? err.message : 'Unknown error'}` });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#104332] tracking-tight">
            Discounts & Promotional Coupons
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Manage discount codes, percentage vouchers, minimum cart thresholds, and usage caps.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchCoupons}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#104332] hover:bg-[#0D2D23] rounded-xl shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X className="w-4 h-4 text-stone-400" />
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Coupons Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-stone-50/70 border-b border-stone-200 text-stone-500 font-semibold tracking-wider uppercase text-[10px]">
              <th className="py-3 px-4 sm:px-6">Code</th>
              <th className="py-3 px-4">Discount</th>
              <th className="py-3 px-4">Min Order</th>
              <th className="py-3 px-4">Max Cap</th>
              <th className="py-3 px-4">Usage Limit</th>
              <th className="py-3 px-4">Times Used</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 sm:px-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-stone-400">
                  <CircularLoader size="sm" color="primary" />
                  <span className="block mt-2">Loading coupons...</span>
                </td>
              </tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-stone-400">
                  No coupons configured yet. Click "Create Coupon" to create your first discount code.
                </td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c.id} className="hover:bg-stone-50/60 transition-colors">
                  <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-stone-900 text-sm">
                    {c.code}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-emerald-800">
                    {c.discountType === 'PERCENTAGE'
                      ? `${c.discountValue}% OFF`
                      : `${formatCurrency(c.discountValue)} OFF`}
                  </td>
                  <td className="py-3.5 px-4 text-stone-700">
                    {c.minOrderValue > 0 ? formatCurrency(c.minOrderValue) : 'None'}
                  </td>
                  <td className="py-3.5 px-4 text-stone-700">
                    {c.maxDiscountCap ? formatCurrency(c.maxDiscountCap) : 'No Cap'}
                  </td>
                  <td className="py-3.5 px-4 text-stone-700">
                    {c.usageLimit ? `${c.usageLimit} uses` : 'Unlimited'}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-stone-900">{c.usedCount}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {c.isActive ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 bg-stone-100 px-2.5 py-0.5 rounded-full border border-stone-200">
                        <XCircle className="w-3 h-3 text-stone-400" />
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(c)}
                      disabled={actionLoading}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                        c.isActive
                          ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {c.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-[#104332] text-white flex items-center justify-between">
              <h3 className="font-serif font-bold text-base">Create Discount Coupon</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-stone-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              {modalError && (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-xs">
                  {modalError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-stone-700">Coupon Code *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. WELCOME15, DIWALI20"
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-sm font-mono font-bold uppercase focus:ring-[#2E7D32]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. 15% off for new customers on first order"
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700">Discount Type</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'PERCENTAGE' | 'FIXED')}
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs bg-white"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700">
                    Value {discountType === 'PERCENTAGE' ? '(%)' : '(₹)'} *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700">Min Order Value (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={minOrderValue}
                    onChange={(e) => setMinOrderValue(Number(e.target.value))}
                    placeholder="0"
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700">Max Discount Cap (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={maxDiscountCap}
                    onChange={(e) =>
                      setMaxDiscountCap(e.target.value ? Number(e.target.value) : '')
                    }
                    placeholder="Unlimited"
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700">Usage Limit</label>
                <input
                  type="number"
                  min="1"
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value ? Number(e.target.value) : '')}
                  placeholder="Unlimited total redemptions"
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="pt-4 border-t border-stone-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 border border-stone-300 rounded-lg hover:bg-stone-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-1.5 bg-[#104332] text-white rounded-lg font-semibold hover:bg-[#0A241C]"
                >
                  {actionLoading ? 'Creating...' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
