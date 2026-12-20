'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useRouter, usePathname } from 'next/navigation'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { Loader2 } from 'lucide-react'
import { saveLastVisitedPath } from '@/components/RouteTracker'

interface AppLayoutProps {
  children: React.ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const { isAuthenticated, isLoading, checkAuth, _hasHydrated, setHasHydrated } = useAuthStore()
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [ready, setReady] = useState(false)

  // On a phone or tablet the menu covers the page: start it closed, and close it after a page is picked
  const isSmall = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
  useEffect(() => {
    if (isSmall()) setSidebarCollapsed(true)
  }, [pathname])

  // Run checkAuth once on mount, then mark ready
  useEffect(() => {
    checkAuth().finally(() => setReady(true))

    // Safety: if hydration never fires, force it after 2s
    const timeout = setTimeout(() => {
      if (!_hasHydrated) setHasHydrated(true)
      setReady(true)
    }, 2000)

    return () => clearTimeout(timeout)
  }, [])

  // Redirect to login if not authenticated (only after ready)
  const hasRedirected = useRef(false)
  useEffect(() => {
    if (ready && !isAuthenticated && !hasRedirected.current) {
      hasRedirected.current = true
      if (pathname) saveLastVisitedPath(pathname)
      router.push('/auth/login')
    }
    if (isAuthenticated) {
      hasRedirected.current = false
    }
  }, [ready, isAuthenticated, pathname, router])

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#780E20] via-[#5a0a18] to-[#3c0410]">
        <div className="text-center">
          <div className="relative">
            <div className="absolute inset-0 -top-10 -left-10 w-32 h-32 bg-[#D6892E]/20 rounded-full blur-xl animate-pulse" />
            <div className="absolute inset-0 -bottom-10 -right-10 w-32 h-32 bg-[#164E20]/20 rounded-full blur-xl animate-pulse delay-1000" />
            <div className="relative bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 shadow-2xl">
              <Loader2 className="h-12 w-12 animate-spin mx-auto text-white mb-6" />
              <div className="space-y-2">
                <h3 className="text-xl font-semibold text-white">Bayscom ERP</h3>
                <p className="text-white/70">Initializing your workspace...</p>
                <div className="mt-4 w-full bg-white/10 rounded-full h-1.5">
                  <div className="bg-gradient-to-r from-[#D6892E] to-[#164E20] h-1.5 rounded-full animate-pulse w-3/4" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) return null

  return (
    <div className="h-screen flex bg-gradient-to-br from-slate-50 via-white to-slate-100 overflow-hidden">
      <Sidebar collapsed={sidebarCollapsed} />
      <div className="flex-1 flex flex-col min-w-0 relative">
        <Header onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <main className="flex-1 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-slate-50/90 to-rose-50/40" />
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 25px 25px, rgba(120, 14, 32, 0.05) 2px, transparent 0)`,
            backgroundSize: '50px 50px',
          }} />
          <div className="relative h-full overflow-y-auto">
            <div className="p-6 lg:p-8 max-w-full">
              <div className="animate-in fade-in duration-500">
                {children}
              </div>
            </div>
          </div>
        </main>
      </div>
      {!sidebarCollapsed && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/20 backdrop-blur-sm" onClick={() => setSidebarCollapsed(true)} />
      )}
    </div>
  )
}

export default AppLayout
