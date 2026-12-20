'use client'

import { useState, useMemo, Fragment } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { Pagination } from '@/components/ui/Pagination'
import { useApiList } from '@/hooks/useApiQuery'
import { cn } from '@/lib/utils'
import type { ActivityLog } from '@/types/api'
import {
  Activity,
  Search,
  Clock,
  Loader2,
  Inbox,
  Filter,
  User,
  Plus,
  Edit,
  Trash2,
  Eye,
  Download,
  Upload,
  Shield,
  FileText,
  Package,
  Truck,
  Building2,
  ShoppingCart,
  CreditCard,
  Check,
  X,
  ChevronDown,
  AlertCircle,
  MapPin,
  Calendar,
  UserPlus,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

const PAGE_SIZE = 50

interface ParsedActivity {
  action: string
  actionType: 'create' | 'update' | 'delete' | 'view' | 'export' | 'import' | 'login' | 'other'
  resource: string
  resourceType: string
  description: string
  icon: any
  color: string
}

// Parse HTTP method + path into human-readable activity
const parseActivity = (log: ActivityLog): ParsedActivity => {
  const { method, path, request_body } = log
  const segments = path.split('/').filter(Boolean)

  // Remove 'api/v1' prefix if present
  const cleanSegments = segments.filter(s => s !== 'api' && !s.match(/^v\d+$/))

  // Determine resource type
  let resourceType = cleanSegments[0] || 'system'
  let resourceName = ''
  let resourceId = ''

  // Extract resource name from path or body
  if (cleanSegments.length > 1 && /^\d+$/.test(cleanSegments[1])) {
    // Has ID in path
    resourceId = cleanSegments[1]
    resourceName = `#${cleanSegments[1]}`
  } else if (request_body?.name) {
    resourceName = request_body.name
  } else if (request_body?.first_name && request_body?.last_name) {
    resourceName = `${request_body.first_name} ${request_body.last_name}`
  } else if (request_body?.vehicle) {
    resourceName = request_body.vehicle
  } else if (request_body?.code) {
    resourceName = request_body.code
  }

  // Determine action
  let action = ''
  let actionType: ParsedActivity['actionType'] = 'other'
  let icon = Activity
  let color = 'from-slate-600 to-slate-700'

  if (method === 'POST') {
    if (path.includes('/login') || path.includes('/auth')) {
      action = 'Logged in'
      actionType = 'login'
      icon = Shield
      color = 'from-green-600 to-green-700'
    } else if (path.includes('/export')) {
      action = 'Exported'
      actionType = 'export'
      icon = Download
      color = 'from-blue-600 to-blue-700'
    } else if (path.includes('/import')) {
      action = 'Imported'
      actionType = 'import'
      icon = Upload
      color = 'from-purple-600 to-purple-700'
    } else {
      action = 'Created'
      actionType = 'create'
      icon = Plus
      color = 'from-green-600 to-green-700'
    }
  } else if (method === 'PUT' || method === 'PATCH') {
    action = 'Updated'
    actionType = 'update'
    icon = Edit
    color = 'from-amber-600 to-amber-700'
  } else if (method === 'DELETE') {
    action = 'Deleted'
    actionType = 'delete'
    icon = Trash2
    color = 'from-red-600 to-red-700'
  } else if (method === 'GET') {
    if (path.includes('/export')) {
      action = 'Exported'
      actionType = 'export'
      icon = Download
      color = 'from-blue-600 to-blue-700'
    } else {
      action = 'Viewed'
      actionType = 'view'
      icon = Eye
      color = 'from-blue-600 to-blue-700'
    }
  }

  // Determine resource icon
  let resourceIcon = FileText
  if (resourceType.includes('user')) resourceIcon = User
  else if (resourceType.includes('customer')) resourceIcon = UserPlus
  else if (resourceType.includes('supplier')) resourceIcon = Building2
  else if (resourceType.includes('product') || resourceType.includes('item')) resourceIcon = Package
  else if (resourceType.includes('trip') || resourceType.includes('vehicle') || resourceType.includes('fleet')) resourceIcon = Truck
  else if (resourceType.includes('sale') || resourceType.includes('order')) resourceIcon = ShoppingCart
  else if (resourceType.includes('payment') || resourceType.includes('voucher')) resourceIcon = CreditCard
  else if (resourceType.includes('expense')) resourceIcon = DollarSign
  else if (resourceType === 'memos' || resourceType === 'memo') resourceIcon = FileText
  else if (resourceType.includes('business') || resourceType.includes('department')) resourceIcon = Building2

  // Clean up resource type name for display
  const resourceTypeDisplay = resourceType
    .replace(/-/g, ' ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase())
    .replace(/s$/, '') // Remove trailing 's'

  // Build human-readable description
  let description = ''

  if (actionType === 'login') {
    description = 'Logged into the system'
  } else if (actionType === 'view') {
    if (resourceId) {
      description = `Viewed ${resourceTypeDisplay.toLowerCase()} ${resourceName || resourceId}`
    } else {
      description = `Viewed ${resourceTypeDisplay.toLowerCase()} list`
    }
  } else if (actionType === 'create') {
    description = `Created new ${resourceTypeDisplay.toLowerCase()}`
    if (resourceName && !resourceName.startsWith('#')) {
      description += ` "${resourceName}"`
    }
  } else if (actionType === 'update') {
    description = `Updated ${resourceTypeDisplay.toLowerCase()}`
    if (resourceName) {
      description += ` ${resourceName}`
    }
  } else if (actionType === 'delete') {
    description = `Deleted ${resourceTypeDisplay.toLowerCase()}`
    if (resourceName) {
      description += ` ${resourceName}`
    }
  } else if (actionType === 'export') {
    description = `Exported ${resourceTypeDisplay.toLowerCase()} data`
  } else if (actionType === 'import') {
    description = `Imported ${resourceTypeDisplay.toLowerCase()} data`
  } else {
    description = `${action} ${resourceTypeDisplay.toLowerCase()}`
    if (resourceName) {
      description += ` ${resourceName}`
    }
  }

  return {
    action,
    actionType,
    resource: resourceName || resourceId || resourceType,
    resourceType: resourceTypeDisplay,
    description,
    icon: resourceIcon,
    color,
  }
}

// Format date and time
const formatDateTime = (timestamp: string) => {
  const d = new Date(timestamp)
  const today = new Date()
  const isToday = d.toDateString() === today.toDateString()

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const isYesterday = d.toDateString() === yesterday.toDateString()

  const time = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })

  if (isToday) {
    return `Today at ${time}`
  } else if (isYesterday) {
    return `Yesterday at ${time}`
  } else {
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: d.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
    }) + ` at ${time}`
  }
}

export default function ActivityLogPage() {
  const [page, setPage] = useState(1)
  const [actionFilter, setActionFilter] = useState('')
  const [resourceFilter, setResourceFilter] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [expandedRow, setExpandedRow] = useState<number | null>(null)

  const params: Record<string, any> = { page, page_size: PAGE_SIZE, ordering: '-timestamp' }
  if (actionFilter) {
    // Map action filter to method
    const methodMap: Record<string, string> = {
      create: 'POST',
      update: 'PATCH,PUT',
      delete: 'DELETE',
      view: 'GET',
    }
    if (methodMap[actionFilter]) {
      params.method = methodMap[actionFilter]
    }
  }
  if (resourceFilter) params.search = resourceFilter
  if (userSearch) params.search = userSearch

  const { data, isLoading } = useApiList<ActivityLog>('activity-logs', '/activity-logs/', params)
  const logs = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // Parse all activities
  const parsedLogs = useMemo(() => {
    return logs.map(log => ({
      ...log,
      parsed: parseActivity(log),
    }))
  }, [logs])

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <div className="p-3 rounded-xl bg-gradient-to-r from-[#780E20] to-[#9a1a30] text-white shadow-lg">
              <Activity className="w-7 h-7" />
            </div>
            Activity Log
          </h1>
          <p className="text-slate-600 mt-2">
            Complete audit trail of all user actions and system activities
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100">
                  <Activity className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Total Activities</p>
                  <p className="text-xl font-bold text-slate-900">{totalCount.toLocaleString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-100">
                  <Plus className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Created</p>
                  <p className="text-xl font-bold text-slate-900">
                    {parsedLogs.filter(l => l.parsed.actionType === 'create').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-100">
                  <Edit className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Updated</p>
                  <p className="text-xl font-bold text-slate-900">
                    {parsedLogs.filter(l => l.parsed.actionType === 'update').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-100">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Deleted</p>
                  <p className="text-xl font-bold text-slate-900">
                    {parsedLogs.filter(l => l.parsed.actionType === 'delete').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Filter className="w-4 h-4" />
                Filters
              </div>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search user or resource..."
                  value={userSearch}
                  onChange={(e) => { setUserSearch(e.target.value); setPage(1) }}
                  className="pl-9"
                />
              </div>
              <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setPage(1) }}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Actions</SelectItem>
                  <SelectItem value="create">Created</SelectItem>
                  <SelectItem value="update">Updated</SelectItem>
                  <SelectItem value="delete">Deleted</SelectItem>
                  <SelectItem value="view">Viewed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={resourceFilter} onValueChange={(v) => { setResourceFilter(v); setPage(1) }}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Resources" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Resources</SelectItem>
                  <SelectItem value="customers">Customers</SelectItem>
                  <SelectItem value="suppliers">Suppliers</SelectItem>
                  <SelectItem value="users">Users</SelectItem>
                  <SelectItem value="trips">Trips</SelectItem>
                  <SelectItem value="vehicles">Vehicles</SelectItem>
                  <SelectItem value="products">Products</SelectItem>
                  <SelectItem value="sales">Sales</SelectItem>
                  <SelectItem value="expenses">Expenses</SelectItem>
                  <SelectItem value="memos">Memos</SelectItem>
                </SelectContent>
              </Select>
              {(actionFilter || resourceFilter || userSearch) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setActionFilter(''); setResourceFilter(''); setUserSearch(''); setPage(1) }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Activity Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-[#780E20] animate-spin mb-4" />
                <p className="text-slate-600">Loading activities...</p>
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <Inbox className="w-16 h-16 mb-4" />
                <p className="text-lg font-medium text-slate-600">No activities found</p>
                <p className="text-sm mt-1">Try adjusting your filters</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead className="w-48">User</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead className="w-40">Location</TableHead>
                      <TableHead className="w-52">Date & Time</TableHead>
                      <TableHead className="w-28">Status</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedLogs.map((log) => {
                      const Icon = log.parsed.icon
                      const isExpanded = expandedRow === log.id
                      const hasDetails = log.request_body || log.query_params
                      const isError = log.status_code >= 400

                      return (
                        <Fragment key={log.id}>
                          <TableRow
                            className={cn(
                              'hover:bg-slate-50 transition-colors',
                              isExpanded && 'bg-slate-50',
                              isError && 'bg-red-50/30'
                            )}
                          >
                            {/* Action Icon */}
                            <TableCell>
                              <div className={cn(
                                'w-9 h-9 rounded-lg flex items-center justify-center',
                                'bg-gradient-to-r shadow-sm',
                                log.parsed.color
                              )}>
                                <Icon className="w-4 h-4 text-white" />
                              </div>
                            </TableCell>

                            {/* User */}
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-[#780E20] to-[#D6892E] flex items-center justify-center flex-shrink-0">
                                  <User className="w-4 h-4 text-white" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-slate-900 truncate">
                                    {log.user_name || 'Anonymous'}
                                  </p>
                                  {log.user_email && (
                                    <p className="text-xs text-slate-500 truncate">
                                      {log.user_email}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </TableCell>

                            {/* Action Description */}
                            <TableCell>
                              <div className="flex items-start gap-2">
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm text-slate-900 font-medium">
                                    {log.parsed.description}
                                  </p>
                                  {log.duration_ms > 1000 && (
                                    <p className="text-xs text-amber-600 flex items-center gap-1 mt-1">
                                      <AlertCircle className="w-3 h-3" />
                                      Slow response ({log.duration_ms}ms)
                                    </p>
                                  )}
                                </div>
                              </div>
                            </TableCell>

                            {/* Location (IP) */}
                            <TableCell>
                              {log.ip_address ? (
                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                  <MapPin className="w-4 h-4 text-slate-400" />
                                  <span className="font-mono">{log.ip_address}</span>
                                </div>
                              ) : (
                                <span className="text-sm text-slate-400">—</span>
                              )}
                            </TableCell>

                            {/* Date & Time */}
                            <TableCell>
                              <div className="flex items-center gap-2 text-sm text-slate-600">
                                <Clock className="w-4 h-4 text-slate-400" />
                                <span>{formatDateTime(log.timestamp)}</span>
                              </div>
                            </TableCell>

                            {/* Status */}
                            <TableCell>
                              {isError ? (
                                <Badge variant="destructive" className="flex items-center gap-1 w-fit">
                                  <X className="w-3 h-3" />
                                  Failed
                                </Badge>
                              ) : (
                                <Badge className="bg-green-100 text-green-700 flex items-center gap-1 w-fit">
                                  <Check className="w-3 h-3" />
                                  Success
                                </Badge>
                              )}
                            </TableCell>

                            {/* Expand Button */}
                            <TableCell>
                              {hasDetails && (
                                <button
                                  onClick={() => setExpandedRow(isExpanded ? null : log.id)}
                                  className="text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                  <ChevronDown className={cn(
                                    "w-4 h-4 transition-transform",
                                    isExpanded && "rotate-180"
                                  )} />
                                </button>
                              )}
                            </TableCell>
                          </TableRow>

                          {/* Expanded Row */}
                          {isExpanded && hasDetails && (
                            <TableRow key={`${log.id}-details`}>
                              <TableCell colSpan={7} className="bg-slate-50 p-6">
                                <div className="space-y-4">
                                  {log.request_body && (
                                    <div>
                                      <p className="text-xs font-semibold text-slate-700 mb-2 uppercase tracking-wide">
                                        Request Data
                                      </p>
                                      <pre className="bg-white rounded-lg p-4 text-xs text-slate-700 overflow-x-auto border border-slate-200 max-h-64">
                                        {JSON.stringify(log.request_body, null, 2)}
                                      </pre>
                                    </div>
                                  )}
                                  {log.query_params && Object.keys(log.query_params).length > 0 && (
                                    <div>
                                      <p className="text-xs font-semibold text-slate-700 mb-2 uppercase tracking-wide">
                                        Query Parameters
                                      </p>
                                      <pre className="bg-white rounded-lg p-4 text-xs text-slate-700 overflow-x-auto border border-slate-200">
                                        {JSON.stringify(log.query_params, null, 2)}
                                      </pre>
                                    </div>
                                  )}
                                  {log.user_agent && (
                                    <div>
                                      <p className="text-xs font-semibold text-slate-700 mb-2 uppercase tracking-wide">
                                        User Agent
                                      </p>
                                      <p className="text-xs text-slate-600 bg-white rounded-lg p-4 border border-slate-200 break-all">
                                        {log.user_agent}
                                      </p>
                                    </div>
                                  )}
                                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                                    <div className="flex items-center gap-4">
                                      <span className="font-mono">{log.method} {log.path}</span>
                                      <span>Status: {log.status_code}</span>
                                    </div>
                                    <span>Duration: {log.duration_ms}ms</span>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      )
                    })}
                  </TableBody>
                </Table>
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
