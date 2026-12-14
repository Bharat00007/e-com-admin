import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  adminService,
  DashboardSummary,
  DashboardAnalytics,
  RecentOrderItem,
} from '../../services/adminService';
import { formatCurrency } from '../../utils/money';
import { CircularLoader } from '../../components/ui/CircularLoader';
import {
  TrendingUp,
  ShoppingBag,
  Package,
  AlertTriangle,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  IndianRupee,
  RefreshCw,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrderItem[]>([]);
  const [period, setPeriod] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async (isManualRefresh = false, selectedPeriod = period) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [sumData, analData, ordersData] = await Promise.all([
        adminService.getDashboardSummary(selectedPeriod),
        adminService.getDashboardAnalytics(selectedPeriod),
        adminService.getRecentOrders(),
      ]);
      setSummary(sumData);
      setAnalytics(analData);
      setRecentOrders(ordersData || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load dashboard metrics from backend.';
      setError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void fetchDashboardData(false, period);
  }, []);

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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <CircularLoader size="lg" color="primary" />
        <p className="mt-4 text-sm font-medium text-stone-600">Gathering store analytics from PostgreSQL...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-2xl mx-auto my-8 bg-rose-50 border border-rose-200 rounded-2xl text-center">
        <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-rose-900">Failed to load Dashboard data</h3>
        <p className="mt-1 text-sm text-rose-700">{error}</p>
        <button
          type="button"
          onClick={() => fetchDashboardData(false)}
          className="mt-4 px-4 py-2 bg-[#104332] text-white text-xs font-semibold rounded-lg hover:bg-[#0A241C] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Title & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#104332] tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Real-time business performance, order processing, and inventory status.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={period}
            onChange={(e) => {
              const newPeriod = e.target.value;
              setPeriod(newPeriod);
              void fetchDashboardData(true, newPeriod);
            }}
            className="text-xs bg-white border border-stone-200 text-stone-700 font-medium rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#104332] shadow-xs cursor-pointer"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="this_month">This Month</option>
          </select>
          <button
            type="button"
            onClick={() => fetchDashboardData(true, period)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 transition-colors shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#2E7D32]' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Sync Data'}</span>
          </button>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#104332] rounded-lg hover:bg-[#0A241C] transition-colors shadow-xs"
          >
            <span>Manage Products</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Revenue & Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Realized / Collected Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Collected Revenue
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold font-serif text-[#104332]">
              {formatCurrency(summary?.revenue.collectedRevenue || 0)}
            </span>
            <p className="text-[11px] text-stone-500 mt-1">
              Confirmed online captures + collected COD
            </p>
          </div>
        </div>

        {/* Total Order Value */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Order Value
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold font-serif text-stone-900">
              {formatCurrency(summary?.revenue.totalOrderValue || 0)}
            </span>
            <p className="text-[11px] text-stone-500 mt-1">
              Gross value across all non-cancelled orders
            </p>
          </div>
        </div>

        {/* Pending COD Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Pending COD Collections
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold font-serif text-amber-900">
              {formatCurrency(summary?.revenue.pendingCodRevenue || 0)}
            </span>
            <p className="text-[11px] text-stone-500 mt-1">
              Uncollected COD in transit / fulfillment
            </p>
          </div>
        </div>

        {/* Total Orders Placed */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Orders
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-serif text-stone-900">
              {summary?.orders.total || 0}
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              +{summary?.orders.today || 0} today
            </span>
          </div>
          <p className="text-[11px] text-stone-500 mt-1">
            {summary?.orders.delivered || 0} completed deliveries
          </p>
        </div>
      </div>

      {/* Operational Order Funnel & Inventory KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Pending Orders */}
        <Link
          to="/admin/orders?status=PENDING"
          className="bg-white p-4 rounded-xl border border-stone-200/80 hover:border-amber-300 hover:shadow-xs transition-all group"
        >
          <div className="text-[11px] font-semibold text-stone-500 group-hover:text-amber-700">
            Pending Orders
          </div>
          <div className="text-xl font-bold text-amber-600 mt-1">
            {summary?.orders.pending || 0}
          </div>
          <div className="text-[10px] text-stone-400 mt-0.5">Needs action</div>
        </Link>

        {/* Processing Orders */}
        <Link
          to="/admin/orders?status=PROCESSING"
          className="bg-white p-4 rounded-xl border border-stone-200/80 hover:border-purple-300 hover:shadow-xs transition-all group"
        >
          <div className="text-[11px] font-semibold text-stone-500 group-hover:text-purple-700">
            In Fulfillment
          </div>
          <div className="text-xl font-bold text-purple-700 mt-1">
            {summary?.orders.processing || 0}
          </div>
          <div className="text-[10px] text-stone-400 mt-0.5">Confirmed & packed</div>
        </Link>

        {/* Shipped Orders */}
        <Link
          to="/admin/orders?status=SHIPPED"
          className="bg-white p-4 rounded-xl border border-stone-200/80 hover:border-sky-300 hover:shadow-xs transition-all group"
        >
          <div className="text-[11px] font-semibold text-stone-500 group-hover:text-sky-700">
            In Transit
          </div>
          <div className="text-xl font-bold text-sky-700 mt-1">
            {summary?.orders.shipped || 0}
          </div>
          <div className="text-[10px] text-stone-400 mt-0.5">With courier</div>
        </Link>

        {/* Active Products */}
        <Link
          to="/admin/products?status=ACTIVE"
          className="bg-white p-4 rounded-xl border border-stone-200/80 hover:border-emerald-300 hover:shadow-xs transition-all group"
        >
          <div className="text-[11px] font-semibold text-stone-500 group-hover:text-emerald-700">
            Active Catalog
          </div>
          <div className="text-xl font-bold text-[#104332] mt-1">
            {summary?.products.active || 0}
          </div>
          <div className="text-[10px] text-stone-400 mt-0.5">
            of {summary?.products.total || 0} total
          </div>
        </Link>

        {/* Low Stock Alert */}
        <Link
          to="/admin/inventory?lowStockOnly=true"
          className={`p-4 rounded-xl border transition-all group ${
            (summary?.products.lowStock || 0) > 0
              ? 'bg-amber-50/50 border-amber-200 hover:border-amber-400'
              : 'bg-white border-stone-200/80'
          }`}
        >
          <div className="text-[11px] font-semibold text-amber-800">
            Low Stock Alerts
          </div>
          <div className="text-xl font-bold text-amber-700 mt-1">
            {summary?.products.lowStock || 0}
          </div>
          <div className="text-[10px] text-amber-600 mt-0.5">&le; 5 units remaining</div>
        </Link>

        {/* Out of Stock */}
        <Link
          to="/admin/inventory?outOfStockOnly=true"
          className={`p-4 rounded-xl border transition-all group ${
            (summary?.products.outOfStock || 0) > 0
              ? 'bg-rose-50/50 border-rose-200 hover:border-rose-400'
              : 'bg-white border-stone-200/80'
          }`}
        >
          <div className="text-[11px] font-semibold text-rose-800">
            Out of Stock
          </div>
          <div className="text-xl font-bold text-rose-700 mt-1">
            {summary?.products.outOfStock || 0}
          </div>
          <div className="text-[10px] text-rose-600 mt-0.5">0 units available</div>
        </Link>
      </div>

      {/* Visual Analytics & Top Sellers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 30-Day Sales Trend Bar Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-stone-100">
            <div>
              <h3 className="font-serif font-bold text-base text-stone-900">
                30-Day Order Activity
              </h3>
              <p className="text-xs text-stone-500">Daily order volume and trend</p>
            </div>
            <span className="text-xs font-semibold text-[#2E7D32] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
              Last 30 Days
            </span>
          </div>

          {/* Visual Bar representation */}
          <div className="mt-6">
            {analytics?.salesTrend && analytics.salesTrend.length > 0 ? (
              <div className="h-48 flex items-end gap-1.5 pt-6 pb-2 border-b border-stone-100">
                {(() => {
                  const maxOrders = Math.max(
                    1,
                    ...analytics.salesTrend.map((d) => d.orders)
                  );
                  return analytics.salesTrend.map((day, idx) => {
                    const heightPercent = Math.max(
                      6,
                      Math.round((day.orders / maxOrders) * 100)
                    );
                    const formattedDay = new Date(day.date).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    });
                    return (
                      <div
                        key={day.date}
                        className="flex-1 flex flex-col items-center group relative h-full justify-end"
                      >
                        {/* Tooltip */}
                        <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-stone-900 text-white text-[10px] py-1 px-2 rounded-md pointer-events-none whitespace-nowrap z-20 shadow-md">
                          <div>{formattedDay}</div>
                          <div>{day.orders} order(s)</div>
                          <div>{formatCurrency(day.revenue)}</div>
                        </div>
                        {/* Bar */}
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full rounded-t-xs transition-all ${
                            day.orders > 0
                              ? 'bg-[#2E7D32] group-hover:bg-[#104332]'
                              : 'bg-stone-100'
                          }`}
                        />
                        {/* Label every 5 days */}
                        {idx % 5 === 0 && (
                          <span className="text-[9px] text-stone-400 mt-1 absolute -bottom-5">
                            {new Date(day.date).getDate()}
                          </span>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-xs text-stone-400">
                No recent order data recorded in the last 30 days.
              </div>
            )}
            <div className="flex items-center justify-between text-xs text-stone-400 pt-6">
              <span>30 days ago</span>
              <span>Today</span>
            </div>
          </div>
        </div>

        {/* Top Products Box */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-stone-100">
            <div>
              <h3 className="font-serif font-bold text-base text-stone-900">
                Top Selling Products
              </h3>
              <p className="text-xs text-stone-500">By units ordered</p>
            </div>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-[#2E7D32] hover:underline"
            >
              All products &rarr;
            </Link>
          </div>

          <div className="mt-4 flex-1 divide-y divide-stone-100 overflow-y-auto">
            {analytics?.topProducts && analytics.topProducts.length > 0 ? (
              analytics.topProducts.map((p, idx) => (
                <div key={p.name} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <span className="w-6 h-6 rounded-full bg-stone-100 text-stone-600 font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-stone-800 truncate block">
                      {p.name}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-stone-900 block">
                      {p.unitsSold} units
                    </span>
                    <span className="text-[11px] text-stone-500 block">
                      {formatCurrency(p.totalRevenue)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 text-center text-xs text-stone-400">
                No product purchases recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders Section */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h3 className="font-serif font-bold text-base text-stone-900">
              Recent Orders
            </h3>
            <p className="text-xs text-stone-500">Latest customer orders from storefront</p>
          </div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E7D32] hover:text-[#1B5E20] transition-colors"
          >
            <span>View All Orders</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-stone-50/70 border-b border-stone-200 text-stone-500 font-semibold tracking-wider uppercase text-[10px]">
                <th className="py-3 px-4 sm:px-6">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 sm:px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-stone-400 text-xs">
                    No orders placed yet. As customers check out on the storefront, orders will appear here automatically.
                  </td>
                </tr>
              ) : (
                recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6 font-semibold text-stone-900">
                      #{order.orderNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-stone-800">{order.customerName}</div>
                      <div className="text-stone-400 text-[11px] truncate max-w-[150px]">
                        {order.customerEmail}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-stone-600 whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-stone-600">
                      {order.itemCount} item{order.itemCount > 1 ? 's' : ''}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-stone-900 whitespace-nowrap">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium uppercase text-[10px] text-stone-600">
                          {order.paymentMethod}
                        </span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            order.paymentStatus === 'CAPTURED'
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                          }`}
                          title={order.paymentStatus}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getStatusBadge(order.status)}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                      <Link
                        to={`/admin/orders?highlight=${order.id}`}
                        className="text-xs font-semibold text-[#2E7D32] hover:text-[#104332] hover:underline"
                      >
                        Manage &rarr;
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
