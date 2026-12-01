// utils/queryClient.ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // These defaults prevent unnecessary background re-fetches
            staleTime: 1000 * 60 * 5, // Data is fresh for 5 minutes
            gcTime: 1000 * 60 * 30,    // Unused data stays in cache for 30 mins
            retry: 1,                 // Only retry failed requests once
            refetchOnWindowFocus: false, // Don't refetch every time user switches tabs
        },
        mutations: {
            // Global error handling for mutations could go here
            retry: false,
        },
    },
});