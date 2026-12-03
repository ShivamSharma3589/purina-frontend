import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useFilters } from '../context/FilterContext';


export interface PlatformPulseRow {
  platform: string;
  total_volume: number;
  avg_delta: number;
  signal_count: number;
  rising_count: number;
  declining_count: number;
  awareness_pct: number;
  consideration_pct: number;
  purchase_pct: number;
  top_keywords: string[];
  /** Per-platform 12-month volume series for the sparkline (attached by the API view). */
  weekly_trend?: number[];
}

export interface IntentFunnelRow {
  intent_stage: string;
  platform: string;
  brand: string | null;
  country: string | null;
  category: string | null;
  volume: number;
  signal_count: number;
}

export interface SignalMomentumRow {
  signal_id: string | number;
  keyword: string;
  platform: string;
  category: string | null;
  brand: string | null;
  country: string | null;
  intent_stage: string;
  momentum: 'rising' | 'declining';
  volume_current: number;
  delta_pct: number;
}

interface Envelope<T> { source: string; rows: T[] }

/**
 * Factory for dashboard endpoints that mirror the header's active time window.
 * The endpoint receives `months` (preset) OR `start`/`end` (custom range) so
 * the backend returns data aligned with what the user picked.
 */
function makeHook<T>(path: string, key: string) {
  return function useEndpoint() {
    const { period, customRange } = useFilters();
    const rangeKey = customRange ? `${customRange.start}:${customRange.end}` : '';
    return useQuery<Envelope<T>>({
      queryKey: [key, period, rangeKey],
      queryFn: async () => {
        const params: Record<string, string | number> =
          customRange?.start && customRange?.end
            ? { start: customRange.start, end: customRange.end }
            : { months: period };
        return (await api.get(path, { params })).data;
      },
      staleTime: 5 * 60_000,
    });
  };
}

export const usePlatformPulse  = makeHook<PlatformPulseRow>('/api/platform-pulse',  'platform-pulse');
export const useIntentFunnel   = makeHook<IntentFunnelRow>('/api/intent-funnel',    'intent-funnel');
export const useSignalMomentum = makeHook<SignalMomentumRow>('/api/signal-momentum', 'signal-momentum');
