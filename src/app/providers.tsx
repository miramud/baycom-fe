'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { ToastProvider } from '@/components/ui/Toast'
import { RouteTracker } from '@/components/RouteTracker'
import { StationProvider } from '@/contexts/StationContext'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            gcTime: 10 * 60 * 1000,
            retry: (failureCount, error) => {
              const status = (error as any)?.response?.status
              if (status === 404 || status === 401) return false
              return failureCount < 2
            },
            refetchOnWindowFocus: false,
            refetchOnReconnect: true,
          },
          mutations: {
            retry: 1,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <StationProvider>
        <ToastProvider>
          <RouteTracker />
          {children}
        </ToastProvider>
      </StationProvider>
    </QueryClientProvider>
  )
}
