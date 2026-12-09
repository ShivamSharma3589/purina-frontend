import type { ReactNode } from "react";
import { useAuth } from "../../context/AuthContext";
import LoginScreen from "./LoginScreen";
import RouteLoader from "../common/RouteLoader";

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { status, refresh } = useAuth();

  if (status === "loading") {
    return (
      <div className="login-error" style={{ padding: 24 }}>
        <RouteLoader />
      </div>
    );
  }
  // An outage is not a sign-out: offering the login button here would send the
  // user to a provider that cannot complete the round trip anyway.
  if (status === "error") {
    return (
      <div id="login-screen">
        <div className="login-card">
          <div className="login-title">Can't reach the server</div>
          <button
            type="button"
            className="login-btn"
            style={{ marginTop: 8 }}
            onClick={() => void refresh()}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }
  if (status === "signed-out") {
    return <LoginScreen />;
  }
  return <>{children}</>;
}
