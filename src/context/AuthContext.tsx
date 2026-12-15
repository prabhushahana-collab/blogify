import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, setAuthToken } from '../services/api';
import type { User } from '../types/blog';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  hasAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    username: string;
    email: string;
    password: string;
    role: 'author' | 'reader';
  }) => Promise<User>;
  setupAdmin: (payload: { username: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUserDirect: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const [meResult, adminStatus] = await Promise.allSettled([
        authApi.me(),
        authApi.adminStatus(),
      ]);
      if (meResult.status === 'fulfilled') {
        setUser(meResult.value.user);
      } else {
        setUser(null);
      }
      if (adminStatus.status === 'fulfilled') {
        setHasAdmin(adminStatus.value.hasAdmin);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login({ email, password });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async (payload: {
      username: string;
      email: string;
      password: string;
      role: 'author' | 'reader';
    }) => {
      const data = await authApi.register(payload);
      setUser(data.user);
      return data.user;
    },
    []
  );

  const setupAdmin = useCallback(
    async (payload: { username: string; email: string; password: string }) => {
      const data = await authApi.setupAdmin(payload);
      setUser(data.user);
      setHasAdmin(true);
      return data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const setUserDirect = useCallback((nextUser: User) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        hasAdmin,
        login,
        register,
        setupAdmin,
        logout,
        refreshUser,
        setUserDirect,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
