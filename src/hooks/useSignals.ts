import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useFilters } from '../context/FilterContext';
import { useWindowParams } from './useEndpoint';
import { applyFilters, type Signal } from '../lib/filters';

export interface SignalRow extends Signal {
  id?: string | number;
  volume?: number;
  delta?: number;
  relatedTerms?: string[];
  trend?: number[];
}

export interface SignalsEnvelope {
  source: string;
  signals: SignalRow[];
  page: { limit: number; offset: number; returned: number };
}

/**
 * Base fetch of /api/signals. Sends the currently-selected time window:
 *  - `months` when a preset period is active (1 / 3 / 6 / 12)
 *  - `start` + `end` when a custom date range is set in the header
 *
 * The backend is expected to honour whichever pair is provided. The returned
 * data is UNFILTERED by facet chips or user access — use
 * `useAccessibleSignals()` / `useFilteredSignals()` for that.
 */
export function useSignals() {
  const { params, key } = useWindowParams();
  return useQuery<SignalsEnvelope>({
    queryKey: ['signals', key],
    queryFn: async () =>
      (await api.get('/api/signals', { params: { ...params, trends: 1 } })).data,
  });
}

/**
 * Signals restricted to the current user's brand / market access. Owners and
 * admins see everything. For anyone else an empty `me.brands` / `me.markets`
 * means no access at all — never unrestricted access.
 */
export function useAccessibleSignals() {
  const q = useSignals();
  const { me } = useAuth();

  const signals = useMemo<SignalRow[]>(() => {
    const rows = q.data?.signals ?? [];
    // Owners and admins see every market and brand.
    if (me?.role === 'owner' || me?.role === 'admin') return rows;
    if (!me) return [];

    const brandSet  = new Set(me.brands  ?? []);
    const marketSet = new Set(me.markets ?? []);
    // No scope granted at all means nothing to show, not everything.
    if (brandSet.size === 0 && marketSet.size === 0) return [];

    return rows.filter((s) => {
      if (brandSet.size  && (!s.brand   || !brandSet.has(s.brand)))    return false;
      if (marketSet.size && (!s.country || !marketSet.has(s.country))) return false;
      return true;
    });
  }, [q.data, me]);

  return { ...q, signals };
}

/**
 * Same as `useAccessibleSignals()` but with the sidebar facet chips applied
 * on top. Every chart / view that displays signal data should prefer this
 * hook so both access scoping and facet filtering are guaranteed.
 */
export function useFilteredSignals() {
  const q = useAccessibleSignals();
  const { filters } = useFilters();
  const signals = useMemo(
    () => applyFilters(q.signals, filters) as SignalRow[],
    [q.signals, filters],
  );
  return { ...q, signals };
}
