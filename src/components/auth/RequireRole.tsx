import type { ReactNode } from 'react';
import { useAuth, type Role } from '../../context/AuthContext';

/**
 * Hides a whole route from roles that cannot use it.
 *
 * The API enforces the same rule; this only saves the user from a page whose
 * every request would come back 403.
 */
export default function RequireRole({
  roles,
  children,
}: {
  roles: Role[];
  children: ReactNode;
}) {
  const { me } = useAuth();

  if (!me?.role || !roles.includes(me.role)) {
    return (
      <div className="login-error" style={{ padding: 24 }}>
        You don’t have access to this page. Ask an owner if you need it.
      </div>
    );
  }
  return <>{children}</>;
}
