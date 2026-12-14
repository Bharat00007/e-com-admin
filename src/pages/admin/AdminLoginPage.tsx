import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { CircularLoader } from '../../components/ui/CircularLoader';
import { ShieldCheck, Lock, Mail, Eye, EyeOff, AlertCircle, Sparkles } from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('admin@thesniff.co');
  const [password, setPassword] = useState('AdminPassword123!');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please provide both administrator email and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid administrator credentials. Please check and try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('admin@thesniff.co');
    setPassword('AdminPassword123!');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#0A241C] flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-stone-100 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-0 -left-40 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -right-40 w-96 h-96 bg-[#2E7D32]/15 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10 px-4">
        {/* Brand badge */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full overflow-hidden shadow-xl shadow-emerald-950/40 mb-4 ring-4 ring-emerald-500/20 border border-white/15">
          <img src="/brand-emblem.jpg" alt="The Sniff Co." className="w-full h-full object-cover" />
        </div>
        <h2
          style={{ fontFamily: "'Poppins', sans-serif" }}
          className="text-2xl sm:text-3xl tracking-wider text-white uppercase leading-none"
        >
          <span className="font-medium">THE </span>
          <span className="font-black">SNIFF</span>
          <span className="font-medium"> CO.</span>
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-emerald-400 font-medium tracking-wide uppercase">
          Shop Owner & Administrator Portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
        <div className="bg-white text-stone-800 py-8 px-6 shadow-2xl rounded-2xl sm:px-10 border border-emerald-900/30">
          <div className="flex items-center justify-between pb-6 border-b border-stone-100">
            <div className="flex items-center gap-2 text-stone-800">
              <ShieldCheck className="w-5 h-5 text-[#2E7D32]" />
              <span className="font-semibold text-sm">Protected System Access</span>
            </div>
            <button
              type="button"
              onClick={handleFillDemo}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E7D32] hover:text-[#1B5E20] bg-emerald-50 hover:bg-emerald-100/70 px-2.5 py-1 rounded-md transition-colors"
              title="Auto-fill demo credentials"
            >
              <Sparkles className="w-3 h-3" />
              <span>Fill Admin Demo</span>
            </button>
          </div>

          {error && (
            <div className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200/80 flex items-start gap-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-stone-700">
                Email Address
              </label>
              <div className="mt-1.5 relative rounded-lg shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#2E7D32] focus:border-[#2E7D32] transition-colors"
                  placeholder="admin@thesniff.co"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-stone-700">
                Password
              </label>
              <div className="mt-1.5 relative rounded-lg shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-9 pr-10 py-2 text-sm rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#2E7D32] focus:border-[#2E7D32] transition-colors"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-stone-400 hover:text-stone-600 focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-[#104332] hover:bg-[#0D2D23] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2E7D32] disabled:opacity-60 transition-all cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <CircularLoader size="xs" color="white" />
                    <span>Signing in...</span>
                  </span>
                ) : (
                  <span>Sign In to Admin Dashboard</span>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-stone-100 text-center">
            <a
              href="/"
              className="text-xs font-medium text-stone-500 hover:text-stone-800 transition-colors"
            >
              &larr; Return to Customer Storefront
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
