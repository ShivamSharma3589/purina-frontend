import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "../lib/api";

type Status = "loading" | "signed-out" | "ready";

export type Role = "owner" | "admin" | "viewer";

/** The signed-in user, exactly as `GET /api/me` returns it. */
export interface Me {
  email: string;
  name: string | null;
  role: Role | null;
  markets: string[] | null;
  brands: string[] | null;
  identity_provider?: string | null;
  created_at?: string | null;
}

interface AuthState {
  status: Status;
  me: Me | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  loginUrl: (provider: "google", next?: string) => string;
}

const AuthCtx = createContext<AuthState | null>(null);

const initial: AuthState = {
  status: "loading",
  me: null,
  refresh: async () => {},
  signOut: async () => {},
  loginUrl: () => "#",
};

function loginUrl(provider: "google", next?: string): string {
  const base = `/auth/login/${provider}`;
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
}

/**
 * Session state for the whole app.
 *
 * `GET /api/me` is the single source of truth: it answers 200 only for a
 * session cookie that still maps to an authorised user, and 401 otherwise, so
 * there is nothing to reconcile between two endpoints.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [me, setMe] = useState<Me | null>(null);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get<Me>("/api/me");
      setMe(data);
      setStatus("ready");
    } catch {
      setMe(null);
      setStatus("signed-out");
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setMe(null);
      setStatus("signed-out");
    }
  }, []);

  useEffect(() => {
    void refresh();
    // The axios interceptor fires this when any request comes back 401, e.g.
    // the session expired or access was revoked while the tab was open.
    const onUnauthenticated = () => {
      setMe(null);
      setStatus("signed-out");
    };
    window.addEventListener("auth:unauthenticated", onUnauthenticated);
    return () =>
      window.removeEventListener("auth:unauthenticated", onUnauthenticated);
  }, [refresh]);

  return (
    <AuthCtx.Provider value={{ status, me, refresh, signOut, loginUrl }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth(): AuthState {
  return useContext(AuthCtx) ?? initial;
}
