import React, { useState, useEffect } from 'react';
import {
  adminService,
  InventoryItem,
  InventoryAdjustmentLog,
} from '../../services/adminService';
import { formatCurrency } from '../../utils/money';
import { CircularLoader } from '../../components/ui/CircularLoader';
import {
  Boxes,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Plus,
  Minus,
  Equal,
  History,
  Search,
  RefreshCw,
  X,
  ShieldCheck,
} from 'lucide-react';

export const AdminInventoryPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'audit'>('inventory');
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<InventoryAdjustmentLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [outOfStockFilter, setOutOfStockFilter] = useState(false);

  // Stock Adjustment Dialog
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<InventoryItem | null>(null);
  const [adjustmentType, setAdjustmentType] = useState<'SET' | 'INCREMENT' | 'DECREMENT'>('INCREMENT');
  const [adjustQuantity, setAdjustQuantity] = useState<number>(10);
  const [adjustReason, setAdjustReason] = useState<
    'RESTOCK' | 'DAMAGE' | 'RETURN' | 'COUNT_CORRECTION' | 'ORDER_FULFILLMENT' | 'OTHER'
  >('RESTOCK');
  const [adjustReference, setAdjustReference] = useState('');
  const [adjustNote, setAdjustNote] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchInventory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.listInventory({
        search: search.trim() || undefined,
        lowStockOnly: lowStockFilter,
        outOfStockOnly: outOfStockFilter,
      });
      setInventory(data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load inventory.';
      setError(msg);
      setInventory([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const logs = await adminService.getAdjustmentHistory();
      setAuditLogs(logs || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load audit history.';
      setError(msg);
      setAuditLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'inventory') {
      void fetchInventory();
    } else {
      void fetchAuditLogs();
    }
  }, [activeTab, lowStockFilter, outOfStockFilter]);

  const handleOpenAdjust = (v: InventoryItem) => {
    setSelectedVariant(v);
    setAdjustmentType('INCREMENT');
    setAdjustQuantity(10);
    setAdjustReason('RESTOCK');
    setAdjustReference('');
    setAdjustNote('');
    setAdjustModalOpen(true);
  };

  const calculatePreview = () => {
    if (!selectedVariant) return 0;
    const current = selectedVariant.stockQuantity;
    if (adjustmentType === 'SET') return Math.max(0, adjustQuantity);
    if (adjustmentType === 'INCREMENT') return current + adjustQuantity;
    if (adjustmentType === 'DECREMENT') return Math.max(0, current - adjustQuantity);
    return current;
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVariant) return;

    if (adjustmentType === 'DECREMENT' && adjustQuantity > selectedVariant.stockQuantity) {
      setModalError(`Cannot decrement by ${adjustQuantity}. Current stock is only ${selectedVariant.stockQuantity} units.`);
      return;
    }

    setAdjusting(true);
    setModalError(null);
    try {
      const res = await adminService.adjustStock({
        variantId: selectedVariant.id,
        adjustmentType,
        quantity: adjustQuantity,
        reason: adjustReason,
        reference: adjustReference.trim() || undefined,
        note: adjustNote.trim() || undefined,
      });

      setFeedback({
        type: 'success',
        message: `Stock updated for ${selectedVariant.product.name} (${selectedVariant.packSizeLabel}): ${res.previousQuantity} → ${res.newQuantity} units. Audit trail logged.`,
      });
      setAdjustModalOpen(false);
      void fetchInventory();
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setAdjusting(false);
    }
  };

  const totalStockUnits = inventory.reduce((sum, v) => sum + v.stockQuantity, 0);
  const lowStockCount = inventory.filter((v) => v.stockQuantity > 0 && v.stockQuantity <= 5).length;
  const outOfStockCount = inventory.filter((v) => v.stockQuantity === 0).length;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#104332] tracking-tight">
            Inventory & Stock Audit
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Monitor real-time on-hand inventory, adjust product stock levels, and audit all warehouse changes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (activeTab === 'inventory' ? fetchInventory() : fetchAuditLogs())}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Units In Stock
            </span>
            <div className="text-2xl font-bold font-serif text-[#104332] mt-1">
              {totalStockUnits.toLocaleString()} units
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#2E7D32] flex items-center justify-center">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Low Stock Variants
            </span>
            <div className="text-2xl font-bold font-serif text-amber-600 mt-1">
              {lowStockCount} items
            </div>
            <p className="text-[10px] text-stone-400 mt-0.5">&le; 5 units remaining</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Out of Stock
            </span>
            <div className="text-2xl font-bold font-serif text-rose-600 mt-1">
              {outOfStockCount} items
            </div>
            <p className="text-[10px] text-stone-400 mt-0.5">Purchases unavailable</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-stone-200">
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`py-2.5 px-4 font-semibold text-xs border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'inventory'
              ? 'border-[#2E7D32] text-[#104332]'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Stock Levels ({inventory.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`py-2.5 px-4 font-semibold text-xs border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'audit'
              ? 'border-[#2E7D32] text-[#104332]'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Adjustment Audit Trail</span>
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X className="w-4 h-4 text-stone-400" />
          </button>
        </div>
      )}

      {/* Feedback banner */}
      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedback.message}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4 text-stone-400" />
          </button>
        </div>
      )}

      {activeTab === 'inventory' ? (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchInventory()}
                placeholder="Search by product name, variant label, or SKU..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-stone-200 text-xs focus:ring-[#2E7D32]"
              />
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowStockFilter}
                  onChange={(e) => {
                    setLowStockFilter(e.target.checked);
                    if (e.target.checked) setOutOfStockFilter(false);
                  }}
                  className="rounded text-[#2E7D32]"
                />
                <span className="font-medium text-amber-800">Low Stock (&le; 5)</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={outOfStockFilter}
                  onChange={(e) => {
                    setOutOfStockFilter(e.target.checked);
                    if (e.target.checked) setLowStockFilter(false);
                  }}
                  className="rounded text-[#2E7D32]"
                />
                <span className="font-medium text-rose-800">Out of Stock (0)</span>
              </label>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-stone-50/70 border-b border-stone-200 text-stone-500 font-semibold tracking-wider uppercase text-[10px]">
                  <th className="py-3 px-4 sm:px-6">Product / Variant</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Unit Price</th>
                  <th className="py-3 px-4">Stock Quantity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 sm:px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-stone-400">
                      <CircularLoader size="sm" color="primary" />
                      <span className="block mt-2">Loading stock records...</span>
                    </td>
                  </tr>
                ) : inventory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-stone-400">
                      No inventory records found.
                    </td>
                  </tr>
                ) : (
                  inventory.map((v) => {
                    const img = v.product?.images?.[0]?.url;
                    return (
                      <tr key={v.id} className="hover:bg-stone-50/60 transition-colors">
                        <td className="py-3 px-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 overflow-hidden shrink-0 flex items-center justify-center">
                              {img ? (
                                <img src={img} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <Boxes className="w-4 h-4 text-stone-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-stone-900 block truncate max-w-xs">
                                {v.product.name}
                              </span>
                              <span className="text-stone-500 text-[11px] font-medium block">
                                Pack: {v.packSizeLabel} {v.isDefault ? '(Default)' : ''}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-stone-600">{v.sku}</td>
                        <td className="py-3 px-4 text-stone-600">{v.product.category?.name}</td>
                        <td className="py-3 px-4 font-semibold text-stone-800">
                          {formatCurrency(v.price)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-sm font-bold ${
                              v.stockQuantity === 0
                                ? 'text-rose-600'
                                : v.stockQuantity <= 5
                                ? 'text-amber-600'
                                : 'text-stone-900'
                            }`}
                          >
                            {v.stockQuantity}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {v.stockQuantity === 0 ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                              <XCircle className="w-3 h-3 text-rose-600" />
                              Out of Stock
                            </span>
                          ) : v.stockQuantity <= 5 ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              Low Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              In Stock
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 sm:px-6 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenAdjust(v)}
                            className="px-3 py-1 bg-stone-100 hover:bg-[#104332] hover:text-white text-stone-700 font-semibold text-xs rounded-lg transition-colors border border-stone-200"
                          >
                            Adjust Stock
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Audit Trail Tab */
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-stone-100 bg-stone-50/50 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-stone-700">
                Stock Adjustment Audit Log
              </h3>
              <p className="text-[11px] text-stone-500">Immutable record of every warehouse adjustment.</p>
            </div>
            <span className="text-xs text-stone-400 font-medium">{auditLogs.length} events logged</span>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-stone-50/70 border-b border-stone-200 text-stone-500 font-semibold tracking-wider uppercase text-[10px]">
                <th className="py-3 px-4 sm:px-6">Timestamp</th>
                <th className="py-3 px-4">Product / SKU</th>
                <th className="py-3 px-4">Change</th>
                <th className="py-3 px-4">Quantity</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Reference / Note</th>
                <th className="py-3 px-4 sm:px-6">Adjusted By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    <CircularLoader size="sm" color="primary" />
                    <span className="block mt-2">Loading audit trail...</span>
                  </td>
                </tr>
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    No adjustment history recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => {
                  const m = log.metadata || {};
                  return (
                    <tr key={log.id} className="hover:bg-stone-50/60 transition-colors">
                      <td className="py-3 px-4 sm:px-6 text-stone-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-stone-800 block">
                          {m.productName || 'Product'}
                        </span>
                        <span className="font-mono text-[10px] text-stone-400">SKU: {m.sku}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-stone-700">
                          {m.previousQuantity} &rarr; {m.newQuantity}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-bold ${
                            (m.quantityChange ?? 0) > 0
                              ? 'text-emerald-600'
                              : (m.quantityChange ?? 0) < 0
                              ? 'text-rose-600'
                              : 'text-stone-700'
                          }`}
                        >
                          {(m.quantityChange ?? 0) > 0 ? `+${m.quantityChange}` : m.quantityChange}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-stone-100 text-stone-700">
                          {m.reason}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-stone-500 text-[11px]">
                        {m.reference ? <span className="font-semibold">Ref: {m.reference}</span> : null}
                        {m.note ? <span className="block italic">{m.note}</span> : '—'}
                      </td>
                      <td className="py-3 px-4 sm:px-6 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D32]" />
                          <span className="font-semibold text-stone-800">
                            {log.admin?.fullName || 'Admin'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Stock Adjustment Dialog */}
      {adjustModalOpen && selectedVariant && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-[#104332] text-white flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-base">Adjust Stock Level</h3>
                <p className="text-[11px] text-emerald-300 mt-0.5">
                  {selectedVariant.product.name} ({selectedVariant.packSizeLabel})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustModalOpen(false)}
                className="text-stone-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdjustment} className="p-6 space-y-4 text-xs">
              {modalError && (
                <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 text-xs">
                  {modalError}
                </div>
              )}
              {/* Type of change */}
              <div>
                <label className="block font-semibold text-stone-700 mb-2">Adjustment Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustmentType('INCREMENT')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      adjustmentType === 'INCREMENT'
                        ? 'bg-[#104332] text-white border-[#104332]'
                        : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add (+)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustmentType('DECREMENT')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      adjustmentType === 'DECREMENT'
                        ? 'bg-rose-700 text-white border-rose-700'
                        : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>Subtract (-)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustmentType('SET')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      adjustmentType === 'SET'
                        ? 'bg-stone-800 text-white border-stone-800'
                        : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <Equal className="w-3.5 h-3.5" />
                    <span>Set Exact (=)</span>
                  </button>
                </div>
              </div>

              {/* Quantity */}
              <div>
                <label className="block font-semibold text-stone-700">Quantity Units *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={adjustQuantity}
                  onChange={(e) => setAdjustQuantity(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-sm font-bold focus:ring-[#2E7D32]"
                />
              </div>

              {/* Live Preview calculation */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-stone-500 block">Current Stock</span>
                  <span className="font-bold text-stone-800 text-sm">{selectedVariant.stockQuantity}</span>
                </div>
                <div className="text-stone-400 font-bold text-base">&rarr;</div>
                <div className="text-right">
                  <span className="text-[11px] text-stone-500 block">New On-Hand Stock</span>
                  <span
                    className={`font-bold text-sm ${
                      calculatePreview() === 0
                        ? 'text-rose-600'
                        : calculatePreview() <= 5
                        ? 'text-amber-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {calculatePreview()} units
                  </span>
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block font-semibold text-stone-700">Reason for Adjustment *</label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value as typeof adjustReason)}
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs bg-white focus:ring-[#2E7D32]"
                >
                  <option value="RESTOCK">Restock / Inward Shipment</option>
                  <option value="DAMAGE">Damaged / Expired Goods</option>
                  <option value="RETURN">Customer Return Restock</option>
                  <option value="COUNT_CORRECTION">Cycle Count Correction</option>
                  <option value="ORDER_FULFILLMENT">Manual Order Allocation</option>
                  <option value="OTHER">Other Internal Note</option>
                </select>
              </div>

              {/* PO Reference */}
              <div>
                <label className="block font-semibold text-stone-700">
                  Supplier / PO Reference (optional)
                </label>
                <input
                  type="text"
                  value={adjustReference}
                  onChange={(e) => setAdjustReference(e.target.value)}
                  placeholder="e.g. PO-2026-1142 or Invoice #98"
                  className="mt-1 w-full px-3 py-1.5 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              {/* Internal Note */}
              <div>
                <label className="block font-semibold text-stone-700">Internal Note</label>
                <textarea
                  rows={2}
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="Additional context for inventory logs..."
                  className="mt-1 w-full px-3 py-1.5 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="pt-4 border-t border-stone-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(false)}
                  className="px-3.5 py-2 border border-stone-300 rounded-xl hover:bg-stone-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="px-4 py-2 bg-[#104332] text-white rounded-xl font-semibold hover:bg-[#0A241C] disabled:opacity-50 flex items-center gap-2"
                >
                  {adjusting ? 'Saving to Database...' : 'Confirm Stock Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
