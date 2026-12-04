import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useFilters } from '../context/FilterContext';

export interface Envelope<T> { source: string; rows: T[] }

/**
 * The header's active time window as API params: `months` for a preset,
 * `start` + `end` for a custom range. `key` identifies it in a query key.
 */
export function useWindowParams() {
  const { period, customRange } = useFilters();
  const custom = Boolean(customRange?.start && customRange?.end);
  if (custom) {
    const { start, end } = customRange!;
    return { params: { start, end } as Record<string, string | number>, key: `${start}:${end}` };
  }
  return { params: { months: period } as Record<string, string | number>, key: String(period) };
}

/** A windowed endpoint returning `{ rows }`. */
export function useWindowedEndpoint<T>(path: string, key: string): UseQueryResult<Envelope<T>> {
  const { params, key: windowKey } = useWindowParams();
  return useQuery<Envelope<T>>({
    queryKey: [key, windowKey],
    queryFn: async () => (await api.get(path, { params })).data,
  });
}

/** An endpoint that may legitimately be empty: rows, or null — never an error. */
export function useOptionalEndpoint<T>(path: string, key: string, qs = '') {
  return useQuery<T[] | null>({
    queryKey: [key, qs],
    queryFn: async () => {
      try {
        const { data } = await api.get(path + qs);
        return (data?.rows?.length ? data.rows : null) as T[] | null;
      } catch {
        return null;
      }
    },
    retry: false,
  });
}
