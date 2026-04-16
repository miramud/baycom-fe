'use client'

import { useState } from 'react'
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
  Globe,
  User,
  ArrowUpRight,
  ArrowDownLeft,
  Eye,
  Pencil,
  Trash2,
  Settings,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'

const PAGE_SIZE = 25

const methodColors: Record<string, string> = {
  GET: 'bg-green-100 text-green-700',
  POST: 'bg-blue-100 text-blue-700',
  PUT: 'bg-amber-100 text-amber-700',
  PATCH: 'bg-orange-100 text-orange-700',
  DELETE: 'bg-red-100 text-red-700',
  OPTIONS: 'bg-slate-100 text-slate-600',
  HEAD: 'bg-slate-100 text-slate-600',
}

const statusColors: Record<string, string> = {
  success: 'bg-green-100 text-green-700',
  client_error: 'bg-amber-100 text-amber-700',
  server_error: 'bg-red-100 text-red-700',
}

const getMethodIcon = (method: string) => {
  switch (method) {
    case 'GET': return <Eye className="w-3.5 h-3.5" />
    case 'POST': return <ArrowUpRight className="w-3.5 h-3.5" />
    case 'PUT': return <Pencil className="w-3.5 h-3.5" />
    case 'PATCH': return <Pencil className="w-3.5 h-3.5" />
    case 'DELETE': return <Trash2 className="w-3.5 h-3.5" />
    default: return <Settings className="w-3.5 h-3.5" />
  }
}

const formatTimestamp = (ts: string) => {
  const d = new Date(ts)
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  })
}

const shortenPath = (path: string) => {
  if (path.length <= 60) return path
  return path.substring(0, 57) + '...'
}

export default function ActivityLogPage() {
  const [page, setPage] = useState(1)
  const [methodFilter, setMethodFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [searchPath, setSearchPath] = useState('')
  const [expandedRow, setExpandedRow] = useState<number | null>(null)

  const params: Record<string, any> = { page, page_size: PAGE_SIZE, ordering: '-timestamp' }
  if (methodFilter) params.method = methodFilter
  if (statusFilter) params.response_status = statusFilter
  if (searchPath) params.search = searchPath

  const { data, isLoading } = useApiList<ActivityLog>('activity-logs', '/activity-logs/', params)
  const logs = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#780E20] to-[#9a1a30] text-white shadow-lg">
              <Activity className="w-6 h-6" />
            </div>
            Activity Log
          </h1>
          <p className="text-slate-600 mt-1">
            {totalCount.toLocaleString()} recorded request{totalCount !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Filter className="w-4 h-4" />
                Filters
              </div>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search by path..."
                  value={searchPath}
                  onChange={(e) => { setSearchPath(e.target.value); setPage(1) }}
                  className="pl-9"
                />
              </div>
              <Select value={methodFilter} onValueChange={(v) => { setMethodFilter(v); setPage(1) }}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="All Methods" />
                  <SelectContent>
                    <SelectItem value="">All Methods</SelectItem>
                    <SelectItem value="GET">GET</SelectItem>
                    <SelectItem value="POST">POST</SelectItem>
                    <SelectItem value="PUT">PUT</SelectItem>
                    <SelectItem value="PATCH">PATCH</SelectItem>
                    <SelectItem value="DELETE">DELETE</SelectItem>
                  </SelectContent>
                </SelectTrigger>
              </Select>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Statuses" />
                  <SelectContent>
                    <SelectItem value="">All Statuses</SelectItem>
                    <SelectItem value="success">Success (2xx/3xx)</SelectItem>
                    <SelectItem value="client_error">Client Error (4xx)</SelectItem>
                    <SelectItem value="server_error">Server Error (5xx)</SelectItem>
                  </SelectContent>
                </SelectTrigger>
              </Select>
              {(methodFilter || statusFilter || searchPath) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setMethodFilter(''); setStatusFilter(''); setSearchPath(''); setPage(1) }}
                >
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Activity Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-[#780E20] animate-spin" />
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <Inbox className="w-16 h-16 mb-4" />
                <p className="text-lg font-medium">No activity logs</p>
                <p className="text-sm mt-1">No requests match your filters</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-20">Method</TableHead>
                      <TableHead>Path</TableHead>
                      <TableHead className="w-20">Status</TableHead>
                      <TableHead className="w-24">Duration</TableHead>
                      <TableHead className="w-40">User</TableHead>
                      <TableHead className="w-32">IP Address</TableHead>
                      <TableHead className="w-44">Time</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <>
                        <TableRow
                          key={log.id}
                          className={cn(
                            'hover:bg-slate-50/80 cursor-pointer transition-colors',
                            log.response_status === 'server_error' && 'bg-red-50/30',
                            expandedRow === log.id && 'bg-slate-50',
                          )}
                          onClick={() => setExpandedRow(expandedRow === log.id ? null : log.id)}
                        >
                          <TableCell>
                            <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold', methodColors[log.method] || 'bg-slate-100 text-slate-600')}>
                              {getMethodIcon(log.method)}
                              {log.method}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm font-mono text-slate-700" title={log.path}>
                              {shortenPath(log.path)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={cn(
                              'inline-block px-2 py-0.5 rounded-md text-xs font-bold',
                              log.status_code >= 500 ? 'bg-red-100 text-red-700' :
                              log.status_code >= 400 ? 'bg-amber-100 text-amber-700' :
                              'bg-green-100 text-green-700'
                            )}>
                              {log.status_code}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={cn(
                              'text-sm font-medium',
                              log.duration_ms > 1000 ? 'text-red-600' :
                              log.duration_ms > 500 ? 'text-amber-600' :
                              'text-slate-600'
                            )}>
                              {log.duration_ms}ms
                            </span>
                          </TableCell>
                          <TableCell>
                            {log.user_name ? (
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-gradient-to-r from-[#780E20] to-[#D6892E] flex items-center justify-center flex-shrink-0">
                                  <User className="w-3 h-3 text-white" />
                                </div>
                                <span className="text-sm text-slate-700 truncate max-w-[120px]" title={log.user_email || ''}>
                                  {log.user_name}
                                </span>
                              </div>
                            ) : (
                              <span className="text-sm text-slate-400 italic">Anonymous</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-slate-500 flex items-center gap-1">
                              <Globe className="w-3 h-3" />
                              {log.ip_address || '-'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-slate-500 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTimestamp(log.timestamp)}
                            </span>
                          </TableCell>
                          <TableCell>
                            {(log.request_body || log.query_params) && (
                              expandedRow === log.id
                                ? <ChevronUp className="w-4 h-4 text-slate-400" />
                                : <ChevronDown className="w-4 h-4 text-slate-400" />
                            )}
                          </TableCell>
                        </TableRow>
                        {expandedRow === log.id && (log.request_body || log.query_params || log.user_agent) && (
                          <TableRow key={`${log.id}-detail`}>
                            <TableCell colSpan={8} className="bg-slate-50 py-4 px-6">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                {log.request_body && (
                                  <div>
                                    <p className="font-semibold text-slate-700 mb-1">Request Body</p>
                                    <pre className="bg-white rounded-lg p-3 border border-slate-200 text-xs text-slate-600 overflow-x-auto max-h-48">
                                      {JSON.stringify(log.request_body, null, 2)}
                                    </pre>
                                  </div>
                                )}
                                {log.query_params && (
                                  <div>
                                    <p className="font-semibold text-slate-700 mb-1">Query Parameters</p>
                                    <pre className="bg-white rounded-lg p-3 border border-slate-200 text-xs text-slate-600 overflow-x-auto max-h-48">
                                      {JSON.stringify(log.query_params, null, 2)}
                                    </pre>
                                  </div>
                                )}
                                {log.user_agent && (
                                  <div className="md:col-span-2">
                                    <p className="font-semibold text-slate-700 mb-1">User Agent</p>
                                    <p className="text-xs text-slate-500 bg-white rounded-lg p-3 border border-slate-200 break-all">
                                      {log.user_agent}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    ))}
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
