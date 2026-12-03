import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export function useTaxonomy() {
  return useQuery({
    queryKey: ['taxonomy'],
    queryFn: async () => (await api.get('/api/taxonomy')).data,
    staleTime: 60 * 60_000,
  });
}
