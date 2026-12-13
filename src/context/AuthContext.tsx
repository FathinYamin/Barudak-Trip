import React, { createContext, useCallback, useContext, useState } from 'react';
import type { UserProfile } from '../types';
import { apiFetch, setAuthToken } from '../utils/api';

interface AuthContextValue {
  user: UserProfile | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: { fullName: string; email: string; phone: string; password: string }) => Promise<UserProfile>;
  adminLogin: (email: string, password: string) => Promise<UserProfile>;
  adminClaim: (email: string, password: string) => Promise<UserProfile>;
  logout: () => void;
  updateUserLocal: (user: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async (payload: { fullName: string; email: string; phone: string; password: string }) => {
      const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(data.token);
      setUser(data.user);
      return data.user;
    },
    []
  );

  const adminLogin = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const adminClaim = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  const updateUserLocal = useCallback((next: UserProfile) => {
    setUser(next);
  }, []);

  const isAdmin = Boolean(user && ['staff', 'admin', 'super_admin'].includes(user.role));

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        isAuthenticated: Boolean(user),
        login,
        register,
        adminLogin,
        adminClaim,
        logout,
        updateUserLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
