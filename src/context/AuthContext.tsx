import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { PublicUser } from '../shared/types';
import { apiRequest, setAuthToken, setOnBlockedHandler } from '../lib/api';
import { useToast } from './ToastContext';

interface SetupStatus {
  adminClaimRequired: boolean;
  googleConfigured: boolean;
  stripeMode: 'test' | 'stripe';
}

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  setupStatus: SetupStatus;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    image?: string;
  }) => Promise<PublicUser>;
  claimAdmin: (payload: {
    name: string;
    email: string;
    password: string;
  }) => Promise<PublicUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshSetupStatus: () => Promise<void>;
  setUser: (user: PublicUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [setupStatus, setSetupStatus] = useState<SetupStatus>({
    adminClaimRequired: false,
    googleConfigured: false,
    stripeMode: 'test',
  });
  const toast = useToast();

  const refreshSetupStatus = useCallback(async () => {
    try {
      const data = await apiRequest<SetupStatus>('/api/auth/setup-status');
      setSetupStatus(data);
    } catch {
      // Keep defaults silently
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/me');
      setAuthToken(data.token);
      setUser(data.user);
    } catch {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    setOnBlockedHandler((message) => {
      setUser(null);
      setAuthToken(null);
      toast.error(message);
    });
    return () => setOnBlockedHandler(null);
  }, [toast]);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.all([refreshUser(), refreshSetupStatus()]);
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshUser, refreshSetupStatus]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; image?: string }) => {
      const data = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/register', {
        method: 'POST',
        body: payload,
      });
      setAuthToken(data.token);
      setUser(data.user);
      return data.user;
    },
    []
  );

  const claimAdmin = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const data = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/claim-admin', {
        method: 'POST',
        body: payload,
      });
      setAuthToken(data.token);
      setUser(data.user);
      setSetupStatus((prev) => ({ ...prev, adminClaimRequired: false }));
      return data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        setupStatus,
        login,
        register,
        claimAdmin,
        logout,
        refreshUser,
        refreshSetupStatus,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
