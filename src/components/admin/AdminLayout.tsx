import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Layers,
  Boxes,
  ShoppingBag,
  Truck,
  Users,
  Tag,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { adminService, AdminNotification } from '../../services/adminService';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const { admin, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  const navItems = [
    { label: 'Dashboard', path: '/admin', icon: LayoutDashboard, exact: true },
    { label: 'Products', path: '/admin/products', icon: Package },
    { label: 'Categories', path: '/admin/categories', icon: Layers },
    { label: 'Inventory', path: '/admin/inventory', icon: Boxes },
    { label: 'Orders', path: '/admin/orders', icon: ShoppingBag },
    { label: 'Shipments', path: '/admin/shipments', icon: Truck },
    { label: 'Users', path: '/admin/users', icon: Users },
    { label: 'Coupons', path: '/admin/coupons', icon: Tag },
    { label: 'Reports', path: '/admin/reports', icon: BarChart3 },
    { label: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  const fetchNotifications = async () => {
    try {
      setLoadingNotifications(true);
      const data = await adminService.listNotifications();
      setNotifications(data || []);
    } catch {
      // Quiet fail on network hiccup
    } finally {
      setLoadingNotifications(false);
    }
  };

  useEffect(() => {
    void fetchNotifications();
  }, [location.pathname]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname]);

  const isActive = (item: (typeof navItems)[0]) => {
    if (item.exact) {
      return location.pathname === item.path || location.pathname === `${item.path}/`;
    }
    return location.pathname.startsWith(item.path);
  };

  // Derive breadcrumbs
  const getBreadcrumbs = () => {
    const parts = location.pathname.split('/').filter(Boolean);
    const crumbs = [{ label: 'Admin', path: '/admin' }];
    if (parts.length > 1) {
      const currentSection = parts[1];
      const match = navItems.find((n) => n.path.endsWith(currentSection));
      if (match) {
        crumbs.push({ label: match.label, path: match.path });
      }
      if (parts.length > 2) {
        crumbs.push({ label: parts.slice(2).join(' / '), path: location.pathname });
      }
    }
    return crumbs;
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F5] flex flex-col antialiased text-stone-800 font-sans">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Container */}
      <div className="flex flex-1 min-h-screen">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0D2D23] text-stone-100 flex flex-col shadow-xl transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Brand header */}
          <div className="h-16 px-6 flex items-center justify-between border-b border-emerald-900/60 bg-[#0A241C]">
            <Link to="/admin" className="flex items-center gap-2.5">
              <img
                src="/brand-emblem.jpg"
                alt="The Sniff Co."
                className="w-9 h-9 rounded-full object-cover shrink-0 border border-emerald-500/30"
              />
              <div>
                <span
                  style={{ fontFamily: "'Poppins', sans-serif" }}
                  className="text-sm tracking-wider text-white uppercase block leading-tight whitespace-nowrap"
                >
                  <span className="font-medium">THE </span>
                  <span className="font-black">SNIFF</span>
                  <span className="font-medium"> CO.</span>
                </span>
                <span className="text-[10px] tracking-widest uppercase font-semibold text-emerald-400/90 block">
                  Admin Portal
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-stone-400 hover:text-white rounded-md hover:bg-white/10"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav links */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider uppercase text-emerald-400/70">
              Management
            </div>
            {navItems.map((item) => {
              const active = isActive(item);
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? 'bg-[#2E7D32] text-white shadow-sm font-semibold'
                      : 'text-stone-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-stone-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Sidebar Footer User info */}
          <div className="p-3.5 border-t border-emerald-900/60 bg-[#092018]">
            <div className="flex items-center justify-between p-2 rounded-lg bg-black/20">
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-white truncate block">
                    {admin?.fullName || 'Administrator'}
                  </span>
                </div>
                <span className="text-[11px] text-stone-400 truncate block">
                  {admin?.email || 'admin@thesniff.co'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 text-stone-400 hover:text-rose-400 hover:bg-white/10 rounded-md transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header */}
          <header className="h-16 bg-white border-b border-stone-200/80 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 lg:px-8 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                aria-label="Open sidebar"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Breadcrumb navigation */}
              <nav aria-label="Breadcrumb" className="hidden sm:flex items-center space-x-1.5 text-xs text-stone-500">
                {getBreadcrumbs().map((crumb, idx, arr) => (
                  <React.Fragment key={crumb.path}>
                    {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />}
                    {idx === arr.length - 1 ? (
                      <span className="font-semibold text-[#104332] capitalize">{crumb.label}</span>
                    ) : (
                      <Link to={crumb.path} className="hover:text-stone-800 transition-colors capitalize">
                        {crumb.label}
                      </Link>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            </div>

            {/* Right Header Actions */}
            <div className="flex items-center gap-2.5 sm:gap-4">
              {/* Storefront Link */}
              <a
                href={import.meta.env.VITE_STOREFRONT_URL || 'http://localhost:5173'}
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#104332] bg-stone-100 hover:bg-stone-200/70 px-3 py-1.5 rounded-full transition-colors border border-stone-200"
              >
                <span>View Storefront</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              {/* Notifications bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="relative p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {notifications.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white" />
                  )}
                </button>

                {/* Notifications dropdown popover */}
                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-stone-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-4 py-2 border-b border-stone-100 flex items-center justify-between">
                      <h4 className="text-xs font-bold tracking-wider uppercase text-stone-700">
                        Notifications ({notifications.length})
                      </h4>
                      <button
                        type="button"
                        onClick={fetchNotifications}
                        className="text-[11px] text-[#2E7D32] hover:underline font-medium"
                      >
                        Refresh
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                      {loadingNotifications ? (
                        <div className="p-4 text-center text-xs text-stone-500">Loading alerts...</div>
                      ) : notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-stone-500">No active alerts. All systems normal.</div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 hover:bg-stone-50 transition-colors flex gap-3 text-xs ${
                              n.severity === 'error'
                                ? 'bg-rose-50/40'
                                : n.severity === 'warning'
                                ? 'bg-amber-50/40'
                                : ''
                            }`}
                          >
                            <div className="shrink-0 mt-0.5">
                              {n.severity === 'error' ? (
                                <AlertTriangle className="w-4 h-4 text-rose-500" />
                              ) : n.severity === 'warning' ? (
                                <AlertTriangle className="w-4 h-4 text-amber-500" />
                              ) : (
                                <Info className="w-4 h-4 text-sky-500" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-stone-800">{n.title}</p>
                              <p className="text-stone-600 mt-0.5 text-[11px]">{n.message}</p>
                              {n.link && (
                                <Link
                                  to={n.link}
                                  onClick={() => setNotificationsOpen(false)}
                                  className="text-[11px] font-medium text-[#2E7D32] hover:underline mt-1 inline-block"
                                >
                                  Take action &rarr;
                                </Link>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Admin Profile pill */}
              <div className="flex items-center gap-2 pl-2 border-l border-stone-200">
                <div className="w-8 h-8 rounded-full bg-[#104332] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                  {admin?.fullName ? admin.fullName.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-stone-800 leading-tight">
                    {admin?.fullName || 'Admin'}
                  </div>
                  <div className="text-[10px] text-stone-500 leading-tight">
                    {admin?.role || 'SUPER_ADMIN'}
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
        </div>
      </div>
    </div>
  );
};
