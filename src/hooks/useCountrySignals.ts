import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useWindowParams } from './useEndpoint';
import { COUNTRY_DATA, type CountryDataMap } from '../components/charts/globalData';

interface CountrySignalRow {
  country_code: string;
  volume_current: number;
  delta_pct: number;
}

/** Country demand for the header's window, falling back to the static map. */
export function useCountryData(): CountryDataMap {
  const { params, key } = useWindowParams();
  const q = useQuery<CountryDataMap>({
    queryKey: ['country-signals', key],
    queryFn: async () => {
      const { data } = await api.get('/api/country-signals', { params });
      const rows: CountrySignalRow[] = data?.rows ?? [];
      if (!rows.length) return COUNTRY_DATA;

      const merged: CountryDataMap = {};
      for (const [id, base] of Object.entries(COUNTRY_DATA)) {
        const match = rows.find((r) => r.country_code === base.code);
        merged[id] = match
          ? { ...base, volume: match.volume_current, delta: match.delta_pct }
          : base;
      }
      return merged;
    },
    retry: false,
  });
  return q.data ?? COUNTRY_DATA;
}
