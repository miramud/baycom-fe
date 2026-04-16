'use client'

import { useState } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import { useQueryClient, useMutation } from '@tanstack/react-query'
import api from '@/lib/api-client'
import { cn } from '@/lib/utils'
import type { Notification as NotificationAPI, NotificationType } from '@/types/api'
import {
  Bell,
  CheckCheck,
  Clock,
  ShoppingCart,
  CreditCard,
  Package,
  AlertTriangle,
  CheckCircle,
  MessageSquare,
  Star,
  Loader2,
  Inbox,
  Eye,
  Filter,
} from 'lucide-react'

const PAGE_SIZE = 20

const getNotificationIcon = (type: NotificationType) => {
  const icons: Record<NotificationType, React.ReactNode> = {
    system: <Bell className="w-5 h-5" />,
    order: <ShoppingCart className="w-5 h-5" />,
    payment: <CreditCard className="w-5 h-5" />,
    inventory: <Package className="w-5 h-5" />,
    alert: <AlertTriangle className="w-5 h-5" />,
    reminder: <Clock className="w-5 h-5" />,
    task: <CheckCircle className="w-5 h-5" />,
    message: <MessageSquare className="w-5 h-5" />,
    promotion: <Star className="w-5 h-5" />,
  }
  return icons[type] || <Bell className="w-5 h-5" />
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

const getPriorityBadge = (priority: string) => {
  const styles: Record<string, string> = {
    low: 'bg-slate-100 text-slate-700',
    medium: 'bg-blue-100 text-blue-700',
    high: 'bg-amber-100 text-amber-700',
    urgent: 'bg-red-100 text-red-700',
  }
  return styles[priority] || 'bg-slate-100 text-slate-700'
}

const getRelativeTime = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function NotificationsPage() {
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')

  const params: Record<string, any> = { page, page_size: PAGE_SIZE }
  if (statusFilter) params.status = statusFilter
  if (typeFilter) params.notification_type = typeFilter
  if (priorityFilter) params.priority = priorityFilter

  const { data, isLoading } = useApiList<NotificationAPI>('notifications', '/notifications/', params)
  const notifications = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const markReadMutation = useMutation({
    mutationFn: (id: number) => api.post(`/notifications/${id}/mark_read/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] })
    },
  })

  const markAllReadMutation = useMutation({
    mutationFn: () => api.post('/notifications/mark_all_read/'),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] })
      addToast({ type: 'success', title: 'Done', message: `Marked ${data?.marked_read || 'all'} notifications as read` })
    },
  })

  const handleMarkRead = (id: number) => {
    markReadMutation.mutate(id)
  }

  const handleNavigate = (notification: NotificationAPI) => {
    if (notification.status === 'unread') {
      markReadMutation.mutate(notification.id)
    }
    if (notification.action_url) {
      window.location.href = notification.action_url
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#780E20] to-[#9a1a30] text-white shadow-lg">
                <Bell className="w-6 h-6" />
              </div>
              Notifications
            </h1>
            <p className="text-slate-600 mt-1">
              {totalCount} notification{totalCount !== 1 ? 's' : ''}
            </p>
          </div>
          <Button
            onClick={() => markAllReadMutation.mutate()}
            disabled={markAllReadMutation.isPending}
            className="bg-gradient-to-r from-[#780E20] to-[#9a1a30] text-white hover:from-[#9a1a30] hover:to-[#780E20] shadow-lg"
          >
            {markAllReadMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <CheckCheck className="w-4 h-4 mr-2" />
            )}
            Mark All Read
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Filter className="w-4 h-4" />
                Filters
              </div>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Statuses" />
                  <SelectContent>
                    <SelectItem value="">All Statuses</SelectItem>
                    <SelectItem value="unread">Unread</SelectItem>
                    <SelectItem value="read">Read</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </SelectTrigger>
              </Select>
              <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(1) }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Types" />
                  <SelectContent>
                    <SelectItem value="">All Types</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                    <SelectItem value="order">Order</SelectItem>
                    <SelectItem value="payment">Payment</SelectItem>
                    <SelectItem value="inventory">Inventory</SelectItem>
                    <SelectItem value="alert">Alert</SelectItem>
                    <SelectItem value="reminder">Reminder</SelectItem>
                    <SelectItem value="task">Task</SelectItem>
                  </SelectContent>
                </SelectTrigger>
              </Select>
              <Select value={priorityFilter} onValueChange={(v) => { setPriorityFilter(v); setPage(1) }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Priorities" />
                  <SelectContent>
                    <SelectItem value="">All Priorities</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </SelectTrigger>
              </Select>
              {(statusFilter || typeFilter || priorityFilter) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setStatusFilter(''); setTypeFilter(''); setPriorityFilter(''); setPage(1) }}
                >
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Notification List */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-[#780E20] animate-spin" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <Inbox className="w-16 h-16 mb-4" />
                <p className="text-lg font-medium">No notifications</p>
                <p className="text-sm mt-1">You're all caught up</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={cn(
                      'flex items-start gap-4 p-5 hover:bg-slate-50/80 transition-colors cursor-pointer group',
                      notification.status === 'unread' && 'bg-rose-50/30 border-l-4 border-l-[#780E20]',
                      notification.status === 'read' && 'border-l-4 border-l-transparent',
                    )}
                    onClick={() => handleNavigate(notification)}
                  >
                    {/* Icon */}
                    <div className={cn('p-2.5 rounded-xl flex-shrink-0', getNotificationColor(notification.notification_type))}>
                      {getNotificationIcon(notification.notification_type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <p className={cn(
                            'text-sm text-slate-900 mb-1',
                            notification.status === 'unread' ? 'font-semibold' : 'font-medium'
                          )}>
                            {notification.title}
                          </p>
                          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                            {notification.message}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', getPriorityBadge(notification.priority))}>
                            {notification.priority}
                          </span>
                          {notification.status === 'unread' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); handleMarkRead(notification.id) }}
                              className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white shadow-sm border border-slate-200"
                              title="Mark as read"
                            >
                              <Eye className="w-3.5 h-3.5 text-slate-500" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {getRelativeTime(notification.created_at)}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {notification.notification_type}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalCount={totalCount}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </AppLayout>
  )
}
