'use client'

import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import apiClient from '@/lib/apiClient'
import { cn } from '@/lib/utils'
import {
  Bell,
  Menu,
  Search,
  User,
  LogOut,
  Settings,
  ChevronDown,
  HelpCircle,
  Clock,
  AlertTriangle,
  CheckCircle,
  Package,
  TrendingUp,
  X,
  Command,
  Sparkles,
  ShoppingCart,
  CreditCard,
  MessageSquare,
  Star,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { Notification as NotificationAPI, NotificationType, UnreadCount } from '@/types/api'

const extractResults = (data: any) => {
  if (Array.isArray(data)) return data
  if (data?.results && Array.isArray(data.results)) return data.results
  return []
}

const getNotificationIcon = (type: NotificationType) => {
  const icons: Record<NotificationType, React.ReactNode> = {
    system: <Bell className="w-4 h-4" />,
    order: <ShoppingCart className="w-4 h-4" />,
    payment: <CreditCard className="w-4 h-4" />,
    inventory: <Package className="w-4 h-4" />,
    alert: <AlertTriangle className="w-4 h-4" />,
    reminder: <Clock className="w-4 h-4" />,
    task: <CheckCircle className="w-4 h-4" />,
    message: <MessageSquare className="w-4 h-4" />,
    promotion: <Star className="w-4 h-4" />,
  }
  return icons[type] || <Bell className="w-4 h-4" />
}

const getRelativeTime = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const getNotificationColor = (type: NotificationType) => {
  const colors: Record<NotificationType, string> = {
    system: 'bg-slate-100 text-slate-600',
    order: 'bg-amber-100 text-amber-600',
    payment: 'bg-green-100 text-green-600',
    inventory: 'bg-blue-100 text-blue-600',
    alert: 'bg-red-100 text-red-600',
    reminder: 'bg-amber-100 text-amber-600',
    task: 'bg-green-100 text-green-600',
    message: 'bg-blue-100 text-blue-600',
    promotion: 'bg-amber-100 text-amber-600',
  }
  return colors[type] || 'bg-gray-100 text-gray-600'
}

interface HeaderProps {
  onToggleSidebar: () => void
}

interface QuickAction {
  label: string
  href: string
  icon: any
  color: string
  shortcut?: string
}

export function Header({ onToggleSidebar }: HeaderProps) {
  const { user, logout } = useAuthStore()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showQuickActions, setShowQuickActions] = useState(false)
  const [searchValue, setSearchValue] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(interval)
  }, [])

  const { data: unreadCountData } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: () => apiClient.get<UnreadCount>('/notifications/unread_count/'),
    refetchInterval: 30000,
  })

  const { data: notificationsData } = useQuery({
    queryKey: ['notifications-preview'],
    queryFn: () => apiClient.get<NotificationAPI[]>('/notifications/', { params: { status: 'unread' } }),
    enabled: showNotifications,
  })

  const unreadCount = (unreadCountData as any)?.unread_count ?? (unreadCountData as any)?.total ?? 0
  const apiNotifications = extractResults(notificationsData).slice(0, 5)

  const handleLogout = async () => {
    await logout()
    window.location.href = '/auth/login'
  }

  const quickActions: QuickAction[] = [
    { label: 'New Memo', href: '/procurement/memos/create', icon: Package, color: 'burgundy', shortcut: 'Ctrl+M' },
    { label: 'Customer Search', href: '/customers', icon: User, color: 'gold', shortcut: 'Ctrl+U' },
    { label: 'Stock Check', href: '/inventory/daily-stock', icon: Package, color: 'green', shortcut: 'Ctrl+S' },
    { label: 'Sales Report', href: '/reports/sales', icon: TrendingUp, color: 'burgundy', shortcut: 'Ctrl+R' },
  ]

  return (
    <header className="relative">
      {/* Bayscom Burgundy Header Background */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#780E20] via-[#9a1a30] to-[#780E20] border-b border-[#5a0a18]/30 shadow-lg" />

      <div className="relative px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left Section */}
          <div className="flex items-center space-x-6">
            <button
              onClick={onToggleSidebar}
              className="group relative p-2.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 cursor-pointer"
            >
              <Menu className="relative h-5 w-5 text-white" />
            </button>

            {/* Search Bar */}
            <div className="hidden lg:block relative">
              <div className="group relative">
                <div className="relative flex items-center bg-white/10 backdrop-blur-sm border border-white/30 rounded-2xl px-4 py-3 w-96 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/20">
                  <Search className="h-4 w-4 text-white/70 mr-3" />
                  <input
                    type="text"
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    placeholder="Search anything..."
                    className="flex-1 bg-transparent placeholder-white/50 text-white text-sm focus:outline-none font-medium"
                  />
                  {searchValue && (
                    <button onClick={() => setSearchValue('')} className="ml-2 p-1 rounded-full hover:bg-white/20 transition-colors cursor-pointer">
                      <X className="h-3 w-3 text-white/70" />
                    </button>
                  )}
                  <kbd className="hidden xl:inline-flex items-center px-2 py-0.5 ml-2 text-xs font-semibold text-white/70 bg-white/10 border border-white/30 rounded-lg">
                    Ctrl+K
                  </kbd>
                </div>
              </div>
            </div>

            {/* Time Display */}
            <div className="hidden xl:flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
              <Clock className="h-4 w-4 text-white/70" />
              <div className="text-sm">
                <div className="font-semibold text-white">
                  {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                </div>
                <div className="text-xs text-white/70">
                  {currentTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center space-x-3">
            {/* Mobile Search */}
            <button onClick={() => setShowSearch(!showSearch)} className="lg:hidden p-2.5 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 transition-all shadow-lg cursor-pointer">
              <Search className="h-4 w-4 text-white" />
            </button>

            {/* Quick Actions */}
            <div className="relative">
              <button onClick={() => setShowQuickActions(!showQuickActions)} className="group relative p-2.5 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 transition-all shadow-lg hover:scale-105 cursor-pointer">
                <Command className="relative h-4 w-4 text-white" />
              </button>
              {showQuickActions && (
                <div className="absolute right-0 mt-3 w-72 bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 z-50 overflow-hidden">
                  <div className="p-4 border-b border-white/20 bg-gradient-to-r from-slate-50 to-rose-50">
                    <h3 className="font-semibold text-slate-800 flex items-center">
                      <Sparkles className="h-4 w-4 mr-2 text-[#780E20]" />
                      Quick Actions
                    </h3>
                  </div>
                  <div className="p-2">
                    {quickActions.map((action, index) => {
                      const IconComponent = action.icon
                      return (
                        <a key={index} href={action.href} className="group flex items-center justify-between p-3 rounded-xl hover:bg-white/60 transition-all duration-200 border border-transparent hover:border-white/30">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 rounded-lg bg-rose-100 text-[#780E20] group-hover:scale-110 transition-transform">
                              <IconComponent className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-medium text-slate-700">{action.label}</span>
                          </div>
                          {action.shortcut && (
                            <kbd className="px-2 py-1 text-xs bg-white/50 border border-white/30 rounded-md text-slate-500 font-mono">{action.shortcut}</kbd>
                          )}
                        </a>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button onClick={() => setShowNotifications(!showNotifications)} className="group relative p-2.5 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 transition-all shadow-lg hover:scale-105 cursor-pointer">
                <Bell className="relative h-4 w-4 text-white" />
                {unreadCount > 0 && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-[#D6892E] to-amber-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                    <span className="text-xs font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
                  </div>
                )}
              </button>
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-96 bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 z-50 overflow-hidden">
                  <div className="p-4 border-b border-white/20 bg-gradient-to-r from-slate-50 to-rose-50">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-800">Notifications</h3>
                      {unreadCount > 0 && (
                        <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full font-medium">{unreadCount} new</span>
                      )}
                    </div>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {apiNotifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-500">No new notifications</p>
                      </div>
                    ) : (
                      apiNotifications.map((notification: NotificationAPI) => (
                        <div key={notification.id} className={cn('p-4 border-b border-white/10 hover:bg-white/40 transition-colors cursor-pointer relative', notification.status === 'unread' && 'bg-rose-50/50')}>
                          {notification.status === 'unread' && <div className="absolute left-2 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-[#780E20] rounded-full" />}
                          <div className="flex items-start space-x-3 pl-4">
                            <div className={`p-2 rounded-lg flex-shrink-0 ${getNotificationColor(notification.notification_type)}`}>
                              {getNotificationIcon(notification.notification_type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-slate-800 mb-1">{notification.title}</p>
                              <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">{notification.message}</p>
                              <p className="text-xs text-slate-500 mt-2 flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                {getRelativeTime(notification.created_at)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-4 border-t border-white/20 bg-gradient-to-r from-slate-50 to-rose-50">
                    <Link
                      href="/notifications"
                      className="block w-full text-sm text-[#780E20] hover:text-[#5a0a18] font-semibold py-2 px-4 rounded-xl hover:bg-white/60 transition-colors text-center"
                      onClick={() => setShowNotifications(false)}
                    >
                      View All Notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* User Menu */}
            <div className="relative">
              <button onClick={() => setShowUserMenu(!showUserMenu)} className="group flex items-center space-x-3 px-4 py-2.5 rounded-2xl bg-white/10 border border-white/20 hover:bg-white/20 transition-all shadow-lg hover:scale-105 cursor-pointer">
                <div className="relative">
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name || 'User'} className="w-9 h-9 rounded-xl object-cover shadow-lg border-2 border-white/20" />
                  ) : (
                    <div className="w-9 h-9 bg-gradient-to-r from-[#D6892E] to-[#780E20] rounded-xl flex items-center justify-center shadow-lg">
                      <User className="h-4 w-4 text-white" />
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full border-2 border-white flex items-center justify-center">
                    <div className="w-1.5 h-1.5 bg-white rounded-full" />
                  </div>
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-sm font-semibold text-white">{user?.name || 'Admin User'}</p>
                  <p className="text-xs text-white/70">{user?.email || 'admin@bayscom.com'}</p>
                </div>
                <ChevronDown className="h-4 w-4 text-white/70" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-3 w-64 bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 z-50 overflow-hidden">
                  <div className="p-4 border-b border-white/20 bg-gradient-to-r from-slate-50 to-rose-50">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-r from-[#780E20] to-[#D6892E] rounded-xl flex items-center justify-center shadow-lg">
                        <User className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{user?.name || 'Admin User'}</p>
                        <p className="text-xs text-slate-500">{user?.email || 'admin@bayscom.com'}</p>
                        <div className="flex items-center mt-1">
                          <div className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                          <span className="text-xs text-green-600 font-medium">Online</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-2">
                    <a href="/profile" className="group flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-white/60 transition-all border border-transparent hover:border-white/30">
                      <div className="p-2 rounded-lg bg-rose-100 text-[#780E20] group-hover:scale-110 transition-transform"><User className="h-4 w-4" /></div>
                      <span className="text-sm font-medium text-slate-700">Profile Settings</span>
                    </a>
                    <a href="/settings" className="group flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-white/60 transition-all border border-transparent hover:border-white/30">
                      <div className="p-2 rounded-lg bg-rose-100 text-[#780E20] group-hover:scale-110 transition-transform"><Settings className="h-4 w-4" /></div>
                      <span className="text-sm font-medium text-slate-700">System Settings</span>
                    </a>
                    <a href="/help" className="group flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-white/60 transition-all border border-transparent hover:border-white/30">
                      <div className="p-2 rounded-lg bg-rose-100 text-[#780E20] group-hover:scale-110 transition-transform"><HelpCircle className="h-4 w-4" /></div>
                      <span className="text-sm font-medium text-slate-700">Help & Support</span>
                    </a>
                  </div>
                  <div className="border-t border-white/20 p-2">
                    <button onClick={handleLogout} className="group w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-red-50 transition-all border border-transparent hover:border-red-200 cursor-pointer">
                      <div className="p-2 rounded-lg bg-red-100 text-red-600 group-hover:scale-110 transition-transform"><LogOut className="h-4 w-4" /></div>
                      <span className="text-sm font-medium text-red-700">Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Search */}
        {showSearch && (
          <div className="lg:hidden mt-4 animate-in slide-in-from-top-2 duration-300">
            <div className="flex items-center bg-white/10 backdrop-blur-sm border border-white/30 rounded-2xl px-4 py-3 shadow-lg">
              <Search className="h-4 w-4 text-white/70 mr-3" />
              <input type="text" value={searchValue} onChange={(e) => setSearchValue(e.target.value)} placeholder="Search anything..." className="flex-1 bg-transparent placeholder-white/50 text-white text-sm focus:outline-none" autoFocus />
              {searchValue && (
                <button onClick={() => setSearchValue('')} className="ml-2 p-1 rounded-full hover:bg-white/20 cursor-pointer">
                  <X className="h-3 w-3 text-white/70" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Click outside overlay */}
      {(showUserMenu || showNotifications || showQuickActions) && (
        <div
          className="fixed inset-0 z-40 bg-black/10 backdrop-blur-sm"
          onClick={() => { setShowUserMenu(false); setShowNotifications(false); setShowQuickActions(false) }}
        />
      )}
    </header>
  )
}
