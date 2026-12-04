import { useWindowedEndpoint } from './useEndpoint';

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

export const usePlatformPulse = () =>
  useWindowedEndpoint<PlatformPulseRow>('/api/platform-pulse', 'platform-pulse');

export const useIntentFunnel = () =>
  useWindowedEndpoint<IntentFunnelRow>('/api/intent-funnel', 'intent-funnel');

export const useSignalMomentum = () =>
  useWindowedEndpoint<SignalMomentumRow>('/api/signal-momentum', 'signal-momentum');
