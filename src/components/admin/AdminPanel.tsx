import { useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useSignals } from '../../hooks/useSignals';

type Role = 'owner' | 'admin' | 'viewer';

interface AdminUser {
  email: string;
  name?: string | null;
  role: Role;
  markets?: string[] | null;
  brands?: string[] | null;
}

interface NewUserPayload {
  email: string;
  name: string;
  role: Role;
  markets: string[];
  brands: string[];
}

interface PendingChange {
  role?: Role;
  markets?: string[];
  brands?: string[];
}

function initialsFrom(name?: string | null, email?: string | null): string {
  const src = (name ?? email ?? '').trim();
  if (!src) return '?';
  const parts = src.split(/[\s.@]+/).filter(Boolean);
  return (
    ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() ||
    src[0].toUpperCase()
  );
}

export default function AdminPanel() {
  const { me } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const canManage = me?.role === 'owner' || me?.role === 'admin';

  // Derive markets/brands from the signals dataset (matches vanilla behaviour).
  const signalsQ = useSignals();
  const { markets, brands } = useMemo(() => {
    const list = signalsQ.data?.signals ?? [];
    const mkts = [...new Set(list.map((s) => s.country).filter(Boolean) as string[])].sort();
    const brs  = [...new Set(list.map((s) => s.brand).filter(Boolean) as string[])].sort();
    return { markets: mkts, brands: brs };
  }, [signalsQ.data]);

  // ── Users query ──────────────────────────────────────────────
  const usersQ = useQuery<AdminUser[]>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data } = await api.get('/admin/users');
      // Backend should return a plain list, but tolerate common wrappers
      // ({users:[...]}, {results:[...]}, {data:[...]}) or an unexpected shape.
      if (Array.isArray(data)) return data as AdminUser[];
      if (Array.isArray(data?.users)) return data.users as AdminUser[];
      if (Array.isArray(data?.results)) return data.results as AdminUser[];
      if (Array.isArray(data?.data)) return data.data as AdminUser[];
      return [] as AdminUser[];
    },
    enabled: canManage,
  });

  const users: AdminUser[] = usersQ.data ?? [];

  // ── Invite form state ────────────────────────────────────────
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName]   = useState('');
  const [newRole, setNewRole]   = useState<Role>('viewer');
  const [newMarkets, setNewMarkets] = useState<string[]>([]);
  const [newBrands, setNewBrands]   = useState<string[]>([]);
  const [addError, setAddError] = useState('');

  // Default new-user access lists to "all" whenever the source lists load/change.
  useEffect(() => { setNewMarkets(markets); }, [markets]);
  useEffect(() => { setNewBrands(brands);   }, [brands]);

  // ── Pending edits for existing users ─────────────────────────
  const [pending, setPending] = useState<Record<string, PendingChange>>({});
  const pendingCount = Object.keys(pending).length;

  // Clear pending state whenever the underlying user list refetches.
  useEffect(() => {
    if (usersQ.data) setPending({});
  }, [usersQ.data]);

  const addUserMut = useMutation({
    mutationFn: (body: NewUserPayload) => api.post('/admin/users', body),
    onSuccess: () => {
      setNewEmail('');
      setNewName('');
      setNewRole('viewer');
      setNewMarkets(markets);
      setNewBrands(brands);
      setAddError('');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: unknown) => {
      console.log('Add user error:', err);
      const msg =
        (err as { response?: { data?: { detail?: string; error?: string } } })?.response?.data?.detail ??
        (err as { response?: { data?: { detail?: string; error?: string } } })?.response?.data?.error ??
        'Failed to add user';
      setAddError(msg);
    },
  });

  const removeUserMut = useMutation({
    mutationFn: (email: string) =>
      api.delete('/admin/users', { params: { email } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  // No PATCH endpoint — mirror vanilla implementation with delete + re-insert.
  const saveMut = useMutation({
    mutationFn: async (payloads: NewUserPayload[]) => {
      for (const p of payloads) {
        await api.delete('/admin/users', { params: { email: p.email } });
        await api.post('/admin/users', p);
      }
    },
    onSuccess: () => {
      setPending({});
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  if (!canManage) return null;

  // ── Handlers ─────────────────────────────────────────────────

  function close() {
    // Return to previous view if any, otherwise fall back to /overview.
    if (window.history.length > 1) navigate(-1);
    else navigate('/overview');
  }

  function onOverlayClick(e: MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) close();
  }

  function toggle(list: string[], item: string, checked: boolean): string[] {
    return checked ? [...new Set([...list, item])] : list.filter((x) => x !== item);
  }

  function getRow(u: AdminUser) {
    const p = pending[u.email] ?? {};
    return {
      role:    p.role    ?? u.role,
      markets: p.markets ?? u.markets ?? [],
      brands:  p.brands  ?? u.brands  ?? brands,
    };
  }

  function markPending(email: string, patch: PendingChange) {
    setPending((prev) => ({ ...prev, [email]: { ...prev[email], ...patch } }));
  }

  function onSubmitNew(e: FormEvent) {
    e.preventDefault();
    const email = newEmail.trim().toLowerCase();
    setAddError('');
    if (!email) { setAddError('Email is required.'); return; }
    if (users.some((u) => u.email.toLowerCase() === email)) {
      setAddError('A user with this email already exists.');
      return;
    }
    addUserMut.mutate({
      email,
      name: newName.trim() || email.split('@')[0],
      role: newRole,
      markets: [...newMarkets],
      brands: [...newBrands],
    });
  }

  function onRemove(u: AdminUser) {
    if (u.role === 'owner' || u.email === me?.email) return;
    if (!window.confirm(`Remove ${u.name || u.email} from this dashboard?`)) return;
    setPending((prev) => {
      const next = { ...prev };
      delete next[u.email];
      return next;
    });
    removeUserMut.mutate(u.email);
  }

  function onSave() {
    if (!pendingCount) return;
    const payloads: NewUserPayload[] = [];
    for (const u of users) {
      if (!pending[u.email]) continue;
      const row = getRow(u);
      payloads.push({
        email: u.email,
        name: u.name || '',
        role: row.role,
        markets: row.markets,
        brands: row.brands,
      });
    }
    if (payloads.length) saveMut.mutate(payloads);
  }

  const saveLabel = saveMut.isPending
    ? 'Saving…'
    : pendingCount
      ? `Save Changes (${pendingCount} user${pendingCount > 1 ? 's' : ''})`
      : 'Save Changes';

  const currentEmail = me?.email ?? '';

  return (
    <div
      className="admin-overlay open"
      id="admin-overlay"
      onClick={onOverlayClick}
    >
      <div className="admin-panel">
        {/* Header */}
        <div className="admin-hdr">
          <div className="admin-hdr-title">Manage Users</div>
          <button type="button" className="admin-close-btn" onClick={close}>
            &times;
          </button>
        </div>

        {/* Invite section */}
        <div className="admin-section">
          <div className="admin-section-title">Invite User</div>
          <form onSubmit={onSubmitNew}>
            <div className="admin-form-row">
              <input
                id="admin-new-email"
                type="email"
                placeholder="Email address"
                className="admin-input"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
              />
              <input
                id="admin-new-name"
                type="text"
                placeholder="Full name"
                className="admin-input"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="admin-form-row">
              <select
                id="admin-new-role"
                className="admin-select"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as Role)}
              >
                <option value="viewer">Viewer &mdash; read only</option>
                <option value="admin">Admin &mdash; can manage users</option>
              </select>
              <button
                type="submit"
                className="admin-add-btn"
                disabled={addUserMut.isPending}
              >
                + Add User
              </button>
            </div>
            <div className="admin-form-row admin-markets-row">
              <span className="admin-markets-label">Market access</span>
              <div className="market-cb-wrap" id="admin-new-markets">
                {markets.map((m) => {
                  const checked = newMarkets.includes(m);
                  return (
                    <label
                      key={m}
                      className={`market-cb-label${checked ? ' checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => setNewMarkets((s) => toggle(s, m, e.target.checked))}
                      />
                      {m}
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="admin-form-row admin-markets-row">
              <span className="admin-markets-label">Brand access</span>
              <div className="market-cb-wrap" id="admin-new-brands">
                {brands.map((b) => {
                  const checked = newBrands.includes(b);
                  return (
                    <label
                      key={b}
                      className={`market-cb-label${checked ? ' checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => setNewBrands((s) => toggle(s, b, e.target.checked))}
                      />
                      {b}
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="admin-error" id="admin-add-error">{addError}</div>
          </form>
        </div>

        {/* Current users */}
        <div className="admin-section-scroll">
          <div className="admin-section-title" style={{ paddingTop: 4 }}>Current Users</div>
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Market Access</th>
                <th>Brand Access</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="admin-user-list">
              {usersQ.isLoading && (
                <tr><td colSpan={5} style={{ padding: 16 }}>Loading&hellip;</td></tr>
              )}
              {users.map((u) => {
                const row = getRow(u);
                const isOwner = u.role === 'owner';
                const isSelf  = u.email === currentEmail;
                const canEdit = !isOwner && !isSelf;
                const isDirty = !!pending[u.email];

                return (
                  <tr key={u.email} className={isDirty ? 'admin-row-dirty' : ''}>
                    <td>
                      <div className="admin-user-info">
                        <div className="admin-user-avatar">{initialsFrom(u.name, u.email)}</div>
                        <div>
                          <div className="admin-user-name">{u.name || '—'}</div>
                          <div className="admin-user-email">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {canEdit ? (
                        <select
                          className="admin-role-select"
                          value={row.role}
                          onChange={(e) => markPending(u.email, { role: e.target.value as Role })}
                        >
                          <option value="viewer">Viewer</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <span className={`admin-role-badge role-${u.role}`}>
                          {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                        </span>
                      )}
                    </td>
                    <td>
                      {isOwner ? (
                        <span className="admin-all-markets">All markets</span>
                      ) : (
                        <div className="market-cb-wrap">
                          {markets.map((m) => {
                            const checked = row.markets.includes(m);
                            return (
                              <label
                                key={m}
                                className={`market-cb-label${checked ? ' checked' : ''}`}
                                style={!canEdit ? { pointerEvents: 'none', opacity: 0.6 } : undefined}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={!canEdit}
                                  onChange={(e) =>
                                    markPending(u.email, {
                                      markets: toggle(row.markets, m, e.target.checked),
                                    })
                                  }
                                />
                                {m}
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td>
                      {isOwner ? (
                        <span className="admin-all-markets">All brands</span>
                      ) : (
                        <div className="market-cb-wrap">
                          {brands.map((b) => {
                            const checked = row.brands.includes(b);
                            return (
                              <label
                                key={b}
                                className={`market-cb-label${checked ? ' checked' : ''}`}
                                style={!canEdit ? { pointerEvents: 'none', opacity: 0.6 } : undefined}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={!canEdit}
                                  onChange={(e) =>
                                    markPending(u.email, {
                                      brands: toggle(row.brands, b, e.target.checked),
                                    })
                                  }
                                />
                                {b}
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-remove-btn"
                        onClick={() => onRemove(u)}
                        disabled={isOwner || isSelf || removeUserMut.isPending}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="admin-footer">
          <button
            id="admin-save-btn"
            type="button"
            className="admin-save-btn"
            onClick={onSave}
            disabled={!pendingCount || saveMut.isPending}
            style={{ opacity: pendingCount ? 1 : 0.5 }}
          >
            {saveLabel}
          </button>
        </div>
      </div>
    </div>
  );
}


