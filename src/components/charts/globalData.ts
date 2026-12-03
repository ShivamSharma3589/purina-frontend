/**
 * Hardcoded country dataset used across the Global view when
 * `/api/country-signals` is unavailable. 
 * The numeric string key is the ISO 3166-1 numeric code, matching the
 * `id` field on features from `world-atlas@2/countries-110m.json`.
 */
export interface CountryDatum {
  label: string;
  code: string;
  volume: number;
  delta: number;
}

export type CountryDataMap = Record<string, CountryDatum>;

export const COUNTRY_DATA: CountryDataMap = {
  '826': { label: 'United Kingdom', code: 'UK', volume: 890000,  delta: 18.2 },
  '276': { label: 'Germany',        code: 'DE', volume: 720000,  delta: 14.5 },
  '250': { label: 'France',         code: 'FR', volume: 640000,  delta: 11.3 },
  '380': { label: 'Italy',          code: 'IT', volume: 510000,  delta:  8.7 },
  '840': { label: 'United States',  code: 'US', volume: 2840000, delta: 22.1 },
  '76':  { label: 'Brazil',         code: 'BR', volume: 780000,  delta: 31.4 },
  '484': { label: 'Mexico',         code: 'MX', volume: 540000,  delta: 19.8 },
  '124': { label: 'Canada',         code: 'CA', volume: 410000,  delta: 12.5 },
  '36':  { label: 'Australia',      code: 'AU', volume: 390000,  delta:  9.2 },
  '392': { label: 'Japan',          code: 'JP', volume: 560000,  delta:  6.8 },
  '156': { label: 'China',          code: 'CN', volume: 1240000, delta: 28.3 },
  '356': { label: 'India',          code: 'IN', volume: 1580000, delta: 44.7 },
  '710': { label: 'South Africa',   code: 'ZA', volume: 220000,  delta: 17.3 },
  '566': { label: 'Nigeria',        code: 'NG', volume: 180000,  delta: 52.1 },
  '724': { label: 'Spain',          code: 'ES', volume: 430000,  delta:  7.9 },
  '756': { label: 'Switzerland',    code: 'CH', volume: 280000,  delta: 13.6 },
  '616': { label: 'Poland',         code: 'PL', volume: 310000,  delta: 21.4 },
  '410': { label: 'South Korea',    code: 'KR', volume: 470000,  delta: 16.2 },
  '360': { label: 'Indonesia',      code: 'ID', volume: 620000,  delta: 38.9 },
  '32':  { label: 'Argentina',      code: 'AR', volume: 290000,  delta: 14.1 },
};
