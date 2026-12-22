'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { ToastProvider } from '@/components/ui/Toast'
import { RouteTracker } from '@/components/RouteTracker'
import { StationProvider } from '@/contexts/StationContext'

// Routes that don't need StationProvider (auth pages, landing page, etc.)
const AUTH_ROUTES = [
  '/auth/login',
  '/auth/mfa-verify',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/set-password',
  '/auth/change-password',
  '/auth',
]

const EXACT_MATCH_ROUTES = ['/', '/landing']

export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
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

  // Check if current route needs StationProvider
  const isAuthRoute = pathname
    ? AUTH_ROUTES.some(route => pathname.startsWith(route)) || EXACT_MATCH_ROUTES.includes(pathname)
    : true
  const needsStationProvider = !isAuthRoute

  return (
    <QueryClientProvider client={queryClient}>
      {needsStationProvider ? (
        <StationProvider>
          <ToastProvider>
            <RouteTracker />
            {children}
          </ToastProvider>
        </StationProvider>
      ) : (
        <ToastProvider>
          <RouteTracker />
          {children}
        </ToastProvider>
      )}
    </QueryClientProvider>
  )
}
