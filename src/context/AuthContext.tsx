import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { api } from "../lib/api";

type Status = "loading" | "signed-out" | "ready" | "error";

/** Why the app is showing the login screen. */
type SignedOutReason = "fresh" | "expired";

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
  /** Set when `status` is "signed-out": "expired" means mid-session, not a fresh visit. */
  reason: SignedOutReason;
  /** Last sign-out failure, so the user is told the server still has their session. */
  signOutError: string | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<boolean>;
  loginUrl: (provider: "google", next?: string) => string;
}

const AuthCtx = createContext<AuthState | null>(null);

function loginUrl(provider: "google", next?: string): string {
  const base = `/auth/login/${provider}`;
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
}

/** Revalidating /api/me more often than this on focus is just noise. */
const REVALIDATE_AFTER_MS = 30_000;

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
  const [reason, setReason] = useState<SignedOutReason>("fresh");
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const qc = useQueryClient();
  const lastChecked = useRef(0);

  // Cached dashboard data belongs to whoever was signed in, so it must not
  // outlive the session — the next user on this tab would see their rows.
  const forgetSession = useCallback(
    (why: SignedOutReason) => {
      setMe(null);
      setReason(why);
      setStatus("signed-out");
      qc.clear();
    },
    [qc],
  );

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get<Me>("/api/me");
      lastChecked.current = Date.now();
      setMe(data);
      setStatus("ready");
    } catch (err) {
      // Only a 401 means "not signed in". Anything else — the API being down,
      // a 500, no network — is an outage, and showing the login screen for it
      // would just send the user round a sign-in loop that cannot work.
      const code = (err as AxiosError)?.response?.status;
      if (code === 401) {
        forgetSession("fresh");
      } else {
        setMe(null);
        setStatus("error");
      }
    }
  }, [forgetSession]);

  const signOut = useCallback(async (): Promise<boolean> => {
    setSignOutError(null);
    try {
      await api.post("/auth/logout");
    } catch (err) {
      const code = (err as AxiosError)?.response?.status;
      // A 401/403 means the session is already gone, so treat it as done.
      if (code !== 401 && code !== 403) {
        // Clearing the UI here would be a lie: the server session is alive.
        setSignOutError("Could not sign out — your session is still active.");
        return false;
      }
    }
    forgetSession("fresh");
    return true;
  }, [forgetSession]);

  useEffect(() => {
    void refresh();

    // The axios interceptor fires this when any request comes back 401, e.g.
    // the session expired or access was revoked while the tab was open.
    const onUnauthenticated = () => forgetSession("expired");
    window.addEventListener("auth:unauthenticated", onUnauthenticated);

    // A role change or a revoked account should surface when the user comes
    // back to the tab, not only on the next failed request.
    const onFocus = () => {
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastChecked.current < REVALIDATE_AFTER_MS) return;
      void refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);

    return () => {
      window.removeEventListener("auth:unauthenticated", onUnauthenticated);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [refresh, forgetSession]);

  return (
    <AuthCtx.Provider
      value={{ status, me, reason, signOutError, refresh, signOut, loginUrl }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthCtx);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
