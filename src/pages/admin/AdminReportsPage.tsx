import React, { useState, useEffect } from 'react';
import { adminService, SalesReportData } from '../../services/adminService';
import { formatCurrency } from '../../utils/money';
import { CircularLoader } from '../../components/ui/CircularLoader';
import {
  Download,
  FileSpreadsheet,
  RefreshCw,
  X,
} from 'lucide-react';

export const AdminReportsPage: React.FC = () => {
  const [reportData, setReportData] = useState<SalesReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<'today' | '7days' | '30days' | 'all'>('30days');
  const [exporting, setExporting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const getDateParams = () => {
    const now = new Date();
    if (dateRange === 'today') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return { dateFrom: today.toISOString() };
    }
    if (dateRange === '7days') {
      const past7 = new Date();
      past7.setDate(now.getDate() - 7);
      return { dateFrom: past7.toISOString() };
    }
    if (dateRange === '30days') {
      const past30 = new Date();
      past30.setDate(now.getDate() - 30);
      return { dateFrom: past30.toISOString() };
    }
    return {};
  };

  const fetchReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = getDateParams();
      const res = await adminService.getSalesReport(params);
      setReportData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchReport();
  }, [dateRange]);

  const handleExport = async (type: 'orders' | 'inventory' | 'customers') => {
    setExporting(type);
    try {
      await adminService.exportCsv(type);
      setFeedback({ type: 'success', message: `${type.toUpperCase()} CSV report downloaded successfully!` });
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: `Export failed: ${err instanceof Error ? err.message : 'Unknown error'}` });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#104332] tracking-tight">
            Financial Reports & CSV Exports
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Download accounting-ready CSV exports and review itemized order sales.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchReport}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Recalculate</span>
          </button>
        </div>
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

      {/* CSV Export Hub */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
        <h3 className="font-serif font-bold text-base text-stone-900 flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-[#2E7D32]" />
          <span>Quick CSV Exports</span>
        </h3>
        <p className="text-xs text-stone-500">
          Export authoritative production database records directly into CSV spreadsheets for accounting or inventory audits.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleExport('orders')}
            disabled={exporting !== null}
            className="p-3.5 rounded-xl border border-stone-200 hover:border-[#2E7D32] hover:bg-emerald-50/40 text-left transition-all flex items-center justify-between group cursor-pointer"
          >
            <div>
              <div className="font-semibold text-xs text-stone-900 group-hover:text-[#104332]">
                Export Orders CSV
              </div>
              <div className="text-[10px] text-stone-500 mt-0.5">
                All order records, totals, customer data, and status
              </div>
            </div>
            <Download className="w-4 h-4 text-stone-400 group-hover:text-[#2E7D32]" />
          </button>

          <button
            type="button"
            onClick={() => handleExport('inventory')}
            disabled={exporting !== null}
            className="p-3.5 rounded-xl border border-stone-200 hover:border-[#2E7D32] hover:bg-emerald-50/40 text-left transition-all flex items-center justify-between group cursor-pointer"
          >
            <div>
              <div className="font-semibold text-xs text-stone-900 group-hover:text-[#104332]">
                Export Inventory CSV
              </div>
              <div className="text-[10px] text-stone-500 mt-0.5">
                Current SKUs, stock on-hand, prices, and status
              </div>
            </div>
            <Download className="w-4 h-4 text-stone-400 group-hover:text-[#2E7D32]" />
          </button>

          <button
            type="button"
            onClick={() => handleExport('customers')}
            disabled={exporting !== null}
            className="p-3.5 rounded-xl border border-stone-200 hover:border-[#2E7D32] hover:bg-emerald-50/40 text-left transition-all flex items-center justify-between group cursor-pointer"
          >
            <div>
              <div className="font-semibold text-xs text-stone-900 group-hover:text-[#104332]">
                Export Customers CSV
              </div>
              <div className="text-[10px] text-stone-500 mt-0.5">
                Customer directory, contact info, and registration dates
              </div>
            </div>
            <Download className="w-4 h-4 text-stone-400 group-hover:text-[#2E7D32]" />
          </button>
        </div>
      </div>

      {/* Date Filter selector */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-stone-500">Date Range:</span>
        <div className="inline-flex rounded-lg border border-stone-200 bg-white p-1 text-xs font-semibold text-stone-700 shadow-xs">
          {(['today', '7days', '30days', 'all'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setDateRange(r)}
              className={`px-3 py-1 rounded-md transition-colors ${
                dateRange === r
                  ? 'bg-[#104332] text-white shadow-xs'
                  : 'hover:text-stone-900 text-stone-500'
              }`}
            >
              {r === 'today'
                ? 'Today'
                : r === '7days'
                ? 'Last 7 Days'
                : r === '30days'
                ? 'Last 30 Days'
                : 'All Time'}
            </button>
          ))}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-stone-400">Total Orders</span>
          <div className="text-2xl font-bold font-serif text-stone-900 mt-1">
            {reportData?.orderCount || 0}
          </div>
          <span className="text-[11px] text-stone-500">Completed & active orders</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-stone-400">Gross Sales</span>
          <div className="text-2xl font-bold font-serif text-stone-900 mt-1">
            {formatCurrency(reportData?.totalGross || 0)}
          </div>
          <span className="text-[11px] text-stone-500">Before shipping & discounts</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-stone-400">Shipping Collected</span>
          <div className="text-2xl font-bold font-serif text-stone-900 mt-1">
            {formatCurrency(reportData?.totalShipping || 0)}
          </div>
          <span className="text-[11px] text-stone-500">Delivery fees</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-stone-400">Net Sales Value</span>
          <div className="text-2xl font-bold font-serif text-[#104332] mt-1">
            {formatCurrency(reportData?.totalNet || 0)}
          </div>
          <span className="text-[11px] text-stone-500">Net invoice total</span>
        </div>
      </div>

      {/* Itemized Order List */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex items-center justify-between">
          <h3 className="font-serif font-bold text-base text-stone-900">
            Order Breakdown ({reportData?.orders?.length || 0})
          </h3>
        </div>

        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-stone-50/70 border-b border-stone-200 text-stone-500 font-semibold uppercase text-[10px]">
              <th className="py-3 px-4 sm:px-6">Order Number</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Subtotal</th>
              <th className="py-3 px-4">Shipping</th>
              <th className="py-3 px-4">Discount</th>
              <th className="py-3 px-4">Total Amount</th>
              <th className="py-3 px-4">Payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-stone-400">
                  <CircularLoader size="sm" color="primary" />
                  <span className="block mt-2">Computing sales report...</span>
                </td>
              </tr>
            ) : reportData?.orders?.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-stone-400">
                  No orders found in this date window.
                </td>
              </tr>
            ) : (
              reportData?.orders?.map((o) => (
                <tr key={o.id} className="hover:bg-stone-50/60">
                  <td className="py-3 px-4 sm:px-6 font-mono font-semibold text-stone-900">
                    #{o.orderNumber}
                  </td>
                  <td className="py-3 px-4 text-stone-500">
                    {new Date(o.createdAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-stone-800">{formatCurrency(o.subtotalAmount)}</td>
                  <td className="py-3 px-4 text-stone-800">{formatCurrency(o.shippingCharge)}</td>
                  <td className="py-3 px-4 text-rose-600">
                    {o.couponDiscount > 0 ? `-${formatCurrency(o.couponDiscount)}` : '—'}
                  </td>
                  <td className="py-3 px-4 font-bold text-stone-900">
                    {formatCurrency(o.totalAmount)}
                  </td>
                  <td className="py-3 px-4 font-medium uppercase text-stone-600">
                    {o.paymentMethod} ({o.paymentStatus})
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
