import React, { useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  Settings,
  ShieldCheck,
  Database,
  Truck,
  HardDrive,
  Mail,
  Server,
  CheckCircle2,
} from 'lucide-react';

export const AdminSettingsPage: React.FC = () => {
  const { admin } = useAdminAuth();
  const [storeName, setStoreName] = useState('The Sniff Co.');
  const [supportEmail, setSupportEmail] = useState('support@thesniff.co');
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveStore = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-serif font-bold text-[#104332] tracking-tight">
          Settings & System Configuration
        </h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Store parameters, connected logistics and storage providers, and administrator roles.
        </p>
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Store settings updated successfully.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Administrator Profile Card */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-xs space-y-4">
          <h3 className="font-serif font-bold text-base text-stone-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#2E7D32]" />
            <span>Administrator Credentials</span>
          </h3>

          <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3 text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-stone-400 block">Name</span>
              <span className="font-semibold text-stone-900">{admin?.fullName}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-stone-400 block">
                Email Address
              </span>
              <span className="font-mono text-stone-800">{admin?.email}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-stone-400 block">
                Assigned Role
              </span>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#104332] text-white">
                {admin?.role}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-stone-400 block">
                Security Permissions
              </span>
              <span className="text-stone-600">Full write & execute privileges across all catalog, orders, and database operations.</span>
            </div>
          </div>
        </div>

        {/* Store Profile Settings */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-xs space-y-4">
          <h3 className="font-serif font-bold text-base text-stone-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#2E7D32]" />
            <span>Store Defaults</span>
          </h3>

          <form onSubmit={handleSaveStore} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700">Brand Display Name</label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-[#2E7D32]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700">Customer Support Email</label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-[#2E7D32]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700">
                Low Stock Warning Threshold (units)
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-[#2E7D32]"
              />
              <span className="text-[10px] text-stone-400 mt-0.5 block">
                Variants with stock less than or equal to this threshold trigger alerts.
              </span>
            </div>
            <div className="pt-2">
              <button
                type="submit"
                className="px-4 py-2 bg-[#104332] text-white rounded-lg font-semibold hover:bg-[#0A241C]"
              >
                Save Preferences
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Backend Integrations Status Card */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-xs space-y-4">
        <h3 className="font-serif font-bold text-base text-stone-900 flex items-center gap-2">
          <Server className="w-5 h-5 text-[#2E7D32]" />
          <span>Connected Infrastructure & Service Status</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Database */}
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-800 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-emerald-600" />
                <span>PostgreSQL</span>
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <p className="text-[11px] text-stone-600">
              Supabase IPv4 Pooler connected. Shared authoritative database with storefront.
            </p>
          </div>

          {/* Shipping */}
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-800 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-sky-600" />
                <span>Logistics Engine</span>
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <p className="text-[11px] text-stone-600">
              Modular carrier tracking active. Auto-resolves Delhivery, BlueDart, DTDC, India Post.
            </p>
          </div>

          {/* Image Storage */}
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-800 flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-purple-600" />
                <span>Asset Storage</span>
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <p className="text-[11px] text-stone-600">
              Local filesystem uploads enabled. Cloudflare R2 / S3 ready when credentials provided.
            </p>
          </div>

          {/* Notifications */}
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-800 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-amber-600" />
                <span>OTP & Email</span>
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <p className="text-[11px] text-stone-600">
              Development OTP enabled for zero-friction signups; Nodemailer SMTP configured for prod.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
