import { INTENT_CONFIG, type IntentStage, type PlatformKey } from '../config/intentConfig';

export function fmtVolume(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return (n / 1_000).toFixed(0) + 'K';
  return String(n);
}

export function fmtDelta(d: number): string {
  const sign = d >= 0 ? '+' : '';
  return sign + d.toFixed(1) + '%';
}

export function platformColor(p: PlatformKey | string): string {
  return INTENT_CONFIG.platforms[p as PlatformKey]?.color ?? '#888';
}

export function intentColor(s: IntentStage | string): string {
  return INTENT_CONFIG.intentStages[s as IntentStage]?.color ?? '#888';
}