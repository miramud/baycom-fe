'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api-client'
import { formatCurrency, formatNumber } from '@/lib/utils'
import {
  DollarSign,
  Package,
  TrendingUp,
  Truck,
  Users,
  Fuel,
  FileText,
  ClipboardList,
  Loader2,
  ArrowRight,
  Clock,
} from 'lucide-react'
import Link from 'next/link'

interface UnitPerformance {
  name: string
  code: string
  activity_type: string
  revenue: number
}

interface RecentActivity {
  action: string
  type: 'procurement' | 'order' | 'sales' | 'inventory' | 'logistics'
  status: string
  time: string
  user: string
}

interface DashboardStats {
  monthly_revenue: number
  operations_revenue: number
  pump_sales_today: number
  inventory_value: number
  active_customers: number
  active_trips: number
  monthly_expenses: number
  gross_margin: number
  pending_memos: number
  active_pos: number
  unit_performance: UnitPerformance[]
  recent_activity: RecentActivity[]
}

const activityColors: Record<string, string> = {
  procurement: 'bg-[#780E20]',
  order: 'bg-[#D6892E]',
  sales: 'bg-[#164E20]',
  inventory: 'bg-blue-500',
  logistics: 'bg-purple-500',
}

const statusBadge = (status: string) => {
  switch (status) {
    case 'approved':
    case 'delivered':
    case 'completed':
    case 'recorded':
      return <Badge variant="outline" className="border-green-300 text-green-700 bg-green-50 text-[10px] px-1.5 py-0">
        {status}
      </Badge>
    case 'pending':
    case 'draft':
    case 'planned':
      return <Badge variant="outline" className="border-amber-300 text-amber-700 bg-amber-50 text-[10px] px-1.5 py-0">
        {status}
      </Badge>
    case 'rejected':
    case 'cancelled':
      return <Badge variant="outline" className="border-red-300 text-red-700 bg-red-50 text-[10px] px-1.5 py-0">
        {status}
      </Badge>
    default:
      return <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{status}</Badge>
  }
}

function timeAgo(isoString: string) {
  const diff = Date.now() - new Date(isoString).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('reports/dashboard/stats/'),
    refetchInterval: 5 * 60 * 1000,
  })

  const currentMonth = new Date().toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })

  return (
    <AppLayout>
      <div className="space-y-7">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">
            Overview for {currentMonth}
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-32">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Loading dashboard...</span>
          </div>
        ) : stats ? (
          <>
            {/* KPI Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {/* Monthly Revenue */}
              <Card className="group hover:shadow-lg transition-all border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">Monthly Revenue</p>
                      <p className="text-lg font-bold text-gray-900 tracking-tight">
                        {formatCurrency(stats.monthly_revenue)}
                      </p>
                      <p className="text-xs text-gray-400">
                        Operations: {formatCurrency(stats.operations_revenue)}
                      </p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#780E20] to-[#9a1a30] flex items-center justify-center shadow-sm">
                      <DollarSign className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Inventory Value */}
              <Card className="group hover:shadow-lg transition-all border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">Inventory Value</p>
                      <p className="text-lg font-bold text-gray-900 tracking-tight">
                        {formatCurrency(stats.inventory_value)}
                      </p>
                      <p className="text-xs text-gray-400">Active batches in stock</p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#164E20] to-[#1d6b2b] flex items-center justify-center shadow-sm">
                      <Package className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Gross Margin */}
              <Card className="group hover:shadow-lg transition-all border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">Gross Margin</p>
                      <p className={`text-lg font-bold tracking-tight ${stats.gross_margin >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                        {formatCurrency(stats.gross_margin)}
                      </p>
                      <p className="text-xs text-gray-400">
                        Expenses: {formatCurrency(stats.monthly_expenses)}
                      </p>
                    </div>
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${
                      stats.gross_margin >= 0
                        ? 'bg-gradient-to-br from-[#164E20] to-[#1d6b2b]'
                        : 'bg-gradient-to-br from-red-500 to-red-600'
                    }`}>
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Pump Sales Today */}
              <Card className="group hover:shadow-lg transition-all border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">Pump Sales Today</p>
                      <p className="text-lg font-bold text-gray-900 tracking-tight">
                        {formatCurrency(stats.pump_sales_today)}
                      </p>
                      <p className="text-xs text-gray-400">Filling station revenue</p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#D6892E] to-[#c47a24] flex items-center justify-center shadow-sm">
                      <Fuel className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Secondary Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="flex items-center gap-3.5 p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-[#780E20]/10 flex items-center justify-center">
                  <Users className="w-4.5 h-4.5 text-[#780E20]" />
                </div>
                <div>
                  <p className="text-base font-bold text-gray-900">{formatNumber(stats.active_customers)}</p>
                  <p className="text-xs text-gray-500">Active Customers</p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-[#D6892E]/10 flex items-center justify-center">
                  <Truck className="w-4.5 h-4.5 text-[#D6892E]" />
                </div>
                <div>
                  <p className="text-base font-bold text-gray-900">{formatNumber(stats.active_trips)}</p>
                  <p className="text-xs text-gray-500">Active Trips</p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center">
                  <FileText className="w-4.5 h-4.5 text-amber-600" />
                </div>
                <div>
                  <p className="text-base font-bold text-gray-900">{formatNumber(stats.pending_memos)}</p>
                  <p className="text-xs text-gray-500">Pending Memos</p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-[#164E20]/10 flex items-center justify-center">
                  <ClipboardList className="w-4.5 h-4.5 text-[#164E20]" />
                </div>
                <div>
                  <p className="text-base font-bold text-gray-900">{formatNumber(stats.active_pos)}</p>
                  <p className="text-xs text-gray-500">Active POs</p>
                </div>
              </div>
            </div>

            {/* Bottom Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Business Unit Performance — 3 cols */}
              <Card className="lg:col-span-3 border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Operations Performance</CardTitle>
                    <Link href="/reports/pnl" className="text-xs text-[#780E20] hover:underline flex items-center gap-1">
                      View P&L <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{currentMonth} revenue by business unit</p>
                </CardHeader>
                <CardContent>
                  {stats.unit_performance.length > 0 ? (
                    <div className="space-y-3.5">
                      {stats.unit_performance.map((unit) => {
                        const maxRev = stats.unit_performance[0]?.revenue || 1
                        const pct = maxRev > 0 ? (unit.revenue / maxRev) * 100 : 0
                        const isPeddling = unit.activity_type?.includes('peddling')
                        const color = isPeddling ? '#D6892E' : '#780E20'

                        return (
                          <div key={unit.code} className="group">
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-2.5">
                                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                                <span className="text-sm font-medium text-gray-700">{unit.name}</span>
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-gray-400 border-gray-200">
                                  {unit.code}
                                </Badge>
                              </div>
                              <span className="text-sm font-semibold text-gray-900 tabular-nums">
                                {formatCurrency(unit.revenue)}
                              </span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                              <div
                                className="h-2 rounded-full transition-all duration-500"
                                style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: color }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-gray-400">
                      <Package className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                      <p className="text-sm">No operations activity this month</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Activity — 2 cols */}
              <Card className="lg:col-span-2 border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Recent Activity</CardTitle>
                    <Clock className="w-4 h-4 text-gray-300" />
                  </div>
                </CardHeader>
                <CardContent>
                  {stats.recent_activity.length > 0 ? (
                    <div className="space-y-1">
                      {stats.recent_activity.map((activity, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-gray-50/80 transition-colors"
                        >
                          <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${activityColors[activity.type] || 'bg-gray-400'}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-700 leading-snug truncate">{activity.action}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[11px] text-gray-400">{timeAgo(activity.time)}</span>
                              {statusBadge(activity.status)}
                              {activity.user && (
                                <span className="text-[11px] text-gray-400 truncate">{activity.user}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-gray-400">
                      <Clock className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                      <p className="text-sm">No recent activity</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : (
          <div className="text-center py-24 text-gray-500">
            <p>Could not load dashboard data. Please try again.</p>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
