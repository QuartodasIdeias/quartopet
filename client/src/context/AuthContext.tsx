import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '../lib/api';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  permissions: string[];
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (token: string, user: UserProfile) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
  isStaff: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: UserProfile }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = (token: string, profile: UserProfile) => {
    setStoredToken(token);
    setUser(profile);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const hasPermission = (perm: string) => {
    if (!user) return false;
    return user.role === 'ADMIN_MASTER' || user.permissions.includes(perm);
  };

  const isStaff = Boolean(user && user.role !== 'CUSTOMER');

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser, hasPermission, isStaff }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
