import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../lib/api';

type Status = 'loading' | 'signed-out' | 'ready';

export interface SessionUser {
  provider: 'google';
  sub: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'viewer';
}

export interface Me {
  email: string;
  name: string;
  role: SessionUser['role'];
  markets: string[];
  brands: string[];
}

interface AuthState {
  status: Status;
  user: SessionUser | null;
  me: Me | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  loginUrl: (provider: 'google', next?: string) => string;
}

const initial: AuthState = {
  status: 'loading',
  user: null,
  me: null,
  refresh: async () => {},
  signOut: async () => {},
  loginUrl: () => '#',
};

const AuthCtx = createContext<AuthState | null>(null);

function loginUrl(provider: 'google', next?: string): string {
  const base = `/auth/login/${provider}`;
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<SessionUser | null>(null);
  const [me, setMe] = useState<Me | null>(null);

  const refresh = useCallback(async () => {
     if (import.meta.env.DEV) {
        setUser({ provider: 'google', sub: 'dev', email: 'dev@wppmedia.com', name: 'Samaira', role: 'viewer' });
        setMe({ email: 'dev@wppmedia.com', name: 'Samaira', role: 'viewer', markets: ['UK'], brands: ['Purina'] });
        setStatus('ready');
        return;
    }
    try {
      
      const { data } = await api.get('/auth/session');
      if (!data?.authenticated) {
        setUser(null);
        setMe(null);
        setStatus('signed-out');
        return;
      }
      setUser(data.user as SessionUser);
      try {
        const meRes = await api.get('/api/me');
        setMe(meRes.data as Me);
        setStatus('ready');
      } catch {
        // Authenticated upstream but not authorised — treat as signed out.
        setMe(null);
        setStatus('signed-out');
      }
    } catch {
      setUser(null);
      setMe(null);
      setStatus('signed-out');
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setMe(null);
      setStatus('signed-out');
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onUnauth = () => {
      setUser(null);
      setMe(null);
      setStatus('signed-out');
    };
    window.addEventListener('auth:unauthenticated', onUnauth);
    return () => window.removeEventListener('auth:unauthenticated', onUnauth);
  }, [refresh]);

  return (
    <AuthCtx.Provider value={{ status, user, me, refresh, signOut, loginUrl }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth(): AuthState {
  const v = useContext(AuthCtx);
  if (!v) return initial;
  return v;
}
