import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import LoginScreen from './LoginScreen';

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();

  if (status === 'loading') {
    return <div className="login-error" style={{ padding: 24 }}>Loading…</div>;
  }
  if (status === 'signed-out') {
    return <LoginScreen />;
  }
  return <>{children}</>;
}
