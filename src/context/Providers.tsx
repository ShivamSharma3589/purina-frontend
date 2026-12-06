import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { AuthProvider } from "./AuthContext";
import { FilterProvider } from "./FilterContext";

// Dashboard data changes slowly, so hooks inherit these instead of each
// repeating a staleTime.
const qc = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      // A 4xx will fail the same way twice, so only retry server/network faults.
      retry: (failureCount, error) => {
        const status = (error as AxiosError)?.response?.status;
        if (status && status < 500) return false;
        return failureCount < 1;
      },
    },
  },
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <FilterProvider>{children}</FilterProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
