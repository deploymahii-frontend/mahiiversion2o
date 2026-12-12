'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthUserSummary } from '@mahii/shared';
import { apiFetch } from '@/lib/api';
import { getDefaultPortalPath } from '@/lib/portalRouting';

export { getDefaultPortalPath };

interface AuthState {
  user: AuthUserSummary | null;
  accessToken: string | null;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  setSession: (user: AuthUserSummary, accessToken: string, refreshToken: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    isLoading: true,
  });

  useEffect(() => {
    const token = window.localStorage.getItem('mahii_access_token');
    if (!token) {
      setState({ user: null, accessToken: null, isLoading: false });
      return;
    }

    apiFetch<{ user: AuthUserSummary }>('/auth/me', { token })
      .then((res) => {
        if (res.success && res.data?.user) {
          setState({ user: res.data.user, accessToken: token, isLoading: false });
        } else {
          window.localStorage.removeItem('mahii_access_token');
          window.localStorage.removeItem('mahii_refresh_token');
          setState({ user: null, accessToken: null, isLoading: false });
        }
      })
      .catch(() => {
        setState({ user: null, accessToken: null, isLoading: false });
      });
  }, []);

  const setSession = (user: AuthUserSummary, accessToken: string, refreshToken: string) => {
    window.localStorage.setItem('mahii_access_token', accessToken);
    window.localStorage.setItem('mahii_refresh_token', refreshToken);
    setState({ user, accessToken, isLoading: false });
  };

  const logout = () => {
    window.localStorage.removeItem('mahii_access_token');
    window.localStorage.removeItem('mahii_refresh_token');
    setState({ user: null, accessToken: null, isLoading: false });
  };

  return (
    <AuthContext.Provider value={{ ...state, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
