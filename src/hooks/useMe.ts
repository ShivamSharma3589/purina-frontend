import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface Me { role: 'owner' | 'admin' | 'viewer'; marketAccess: string[]; brandAccess: string[] }

export function useMe() {
  const { user } = useAuth();
  return useQuery<Me>({
    queryKey: ['me', user?.email],
    queryFn: async () => (await api.get('/api/me')).data,
    enabled: !!user,
    staleTime: 10 * 60_000,
  });
}
