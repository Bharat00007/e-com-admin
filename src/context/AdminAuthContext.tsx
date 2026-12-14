import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AdminUser, adminService } from '../services/adminService';

interface AdminAuthContextType {
  admin: AdminUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AdminUser>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

const ADMIN_TOKEN_KEY = 'sniff_co_admin_token';
const ADMIN_REFRESH_TOKEN_KEY = 'sniff_co_admin_refresh_token';
const ADMIN_USER_KEY = 'sniff_co_admin_user';

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  });

  const [admin, setAdmin] = useState<AdminUser | null>(() => {
    const saved = localStorage.getItem(ADMIN_USER_KEY);
    if (!saved) return null;
    try {
      return JSON.parse(saved) as AdminUser;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  const logout = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_REFRESH_TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
    setToken(null);
    setAdmin(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const currentToken = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!currentToken) {
      setAdmin(null);
      setIsLoading(false);
      return;
    }

    try {
      const user = await adminService.getMe();
      setAdmin(user);
      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
    } catch {
      logout();
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    void refreshProfile();

    const handleRefreshed = (e: Event) => {
      const custom = e as CustomEvent<{ token: string }>;
      if (custom.detail?.token) {
        setToken(custom.detail.token);
      }
    };

    const handleExpired = () => {
      logout();
    };

    window.addEventListener('sniff_co_admin_token_refreshed', handleRefreshed);
    window.addEventListener('sniff_co_admin_session_expired', handleExpired);

    return () => {
      window.removeEventListener('sniff_co_admin_token_refreshed', handleRefreshed);
      window.removeEventListener('sniff_co_admin_session_expired', handleExpired);
    };
  }, [refreshProfile, logout]);

  const login = async (email: string, password: string): Promise<AdminUser> => {
    setIsLoading(true);
    try {
      const res = await adminService.login({ email, password });
      setToken(res.token);
      setAdmin(res.admin);
      localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
      if (res.refreshToken) {
        localStorage.setItem(ADMIN_REFRESH_TOKEN_KEY, res.refreshToken);
      }
      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(res.admin));
      return res.admin;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        token,
        isAuthenticated: Boolean(token && admin),
        isLoading,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth(): AdminAuthContextType {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
