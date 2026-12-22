'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const EXCLUDED_ROUTES = [
  '/',
  '/landing',
  '/auth/login',
  '/auth/mfa-verify',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/set-password',
  '/auth/change-password',
]

const LAST_VISITED_KEY = 'bayscom_last_visited_path'

export function saveLastVisitedPath(path: string) {
  if (typeof window === 'undefined') return
  if (EXCLUDED_ROUTES.some(route => path.startsWith(route))) return
  localStorage.setItem(LAST_VISITED_KEY, path)
}

export function getLastVisitedPath(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(LAST_VISITED_KEY)
}

export function clearLastVisitedPath() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(LAST_VISITED_KEY)
}

export function getRedirectPath(): string {
  const lastPath = getLastVisitedPath()
  clearLastVisitedPath()
  return lastPath || '/dashboard'
}

export function RouteTracker() {
  const pathname = usePathname()

  useEffect(() => {
    if (pathname) saveLastVisitedPath(pathname)
  }, [pathname])

  return null
}
