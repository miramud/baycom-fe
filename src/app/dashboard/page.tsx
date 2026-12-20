'use client'

import { RoleDashboard, AccountsStrip, MyItems, type MyDashboard } from '@/components/dashboard/RoleDashboards'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area,
} from 'recharts'
import api from '@/lib/api-client'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import {
  Package,
  TrendingUp,
  TrendingDown,
  Truck,
  Users,
  Fuel,
  FileText,
  ClipboardList,
  Loader2,
  ArrowRight,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  BarChart3,
  ShoppingCart,
  AlertCircle,
  Plus,
  Eye,
  Calendar,
  Download,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'
import Link from 'next/link'
import { useMemo, useState } from 'react'

interface UnitPerformance {
  name: string
  code: string
  activity_type: string
  revenue: number
  previous_revenue?: number
}

interface RecentActivity {
  action: string
  type: 'procurement' | 'order' | 'sales' | 'inventory' | 'logistics'
  status: string
  time: string
  user: string
}

interface CompanyPerformance {
  company: 'BAYSCOM' | 'AYM-SHAFA'
  trips: number
  revenue: number
  expenses: number
  profit: number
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
  company_performance?: CompanyPerformance[]
  previous_month_revenue?: number
  previous_month_expenses?: number
  low_stock_count?: number
  pending_payments?: number
  /** Sales between our own units, left out of the company-wide totals. */
  inter_unit_eliminated?: { revenue: number; internal_purchases: number }
  /** AYM-SHAFA haulage income and Logistics' trip/truck costs in the month */
  haulage?: { revenue: number; costs: number }
}

// Consolidated analytics from reports/executive-dashboard/ (MD-level endpoint)
interface ExecAnalytics {
  period?: { start: string; end: string; label: string }
  kpis: { total_customer_debt: number }
  internal_unit_balances?: number
  unit_performance: { unit: string; code: string; activity_type: string; revenue: number; expenses: number; cost_of_goods: number; gross_profit: number; net_profit: number }[]
  daily_revenue_trend: { date: string; revenue: number }[]
  expense_by_category: { category: string; amount: number }[]
  customers_owing: { name: string; code: string; customer_type: string; current_balance: number }[]
  stock_levels: { product: string; business_unit: string; available: number }[]
}

// Fallback when the API predates `can_view_executive_dashboard` (mirrors EXECUTIVE_ROLES on the backend)
const EXEC_ROLES = ['admin', 'managing_director', 'coo', 'accountant']

const CHART_COLORS = ['#780E20', '#D6892E', '#164E20', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#6366f1']

const fmtK = (v: number) => {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`
  return String(v)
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
      return (
        <Badge variant="outline" className="border-green-300 text-green-700 bg-green-50 text-[10px] px-1.5 py-0">
          {status}
        </Badge>
      )
    case 'pending':
    case 'draft':
    case 'planned':
      return (
        <Badge variant="outline" className="border-amber-300 text-amber-700 bg-amber-50 text-[10px] px-1.5 py-0">
          {status}
        </Badge>
      )
    case 'rejected':
    case 'cancelled':
      return (
        <Badge variant="outline" className="border-red-300 text-red-700 bg-red-50 text-[10px] px-1.5 py-0">
          {status}
        </Badge>
      )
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

function calculateChange(current: number, previous: number | undefined): { percentage: number; isPositive: boolean } {
  if (!previous || previous === 0) return { percentage: 0, isPositive: true }
  const change = ((current - previous) / previous) * 100
  return { percentage: Math.abs(change), isPositive: change >= 0 }
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  // The month shown (YYYY-MM): this month unless picked under Filter
  const thisMonth = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })()
  const [month, setMonth] = useState(thisMonth)
  const [showFilter, setShowFilter] = useState(false)

  // Build query params for business unit filtering
  const queryParams = useMemo(() => {
    const params: Record<string, any> = {}

    // If user doesn't have all unit access, filter by their assigned business units
    if (user && !user.has_all_unit_access && user.accessible_business_units_details) {
      const businessUnitIds = user.accessible_business_units_details.map(bu => bu.id)
      if (businessUnitIds.length > 0) {
        params.business_unit__in = businessUnitIds.join(',')
      }
    }

    params.month = month
    return params
  }, [user?.accessible_business_units_details, user?.has_all_unit_access, month])

  // What this person's dashboard shows: management/accounts get the company view; unit staff,
  // fleet and HR get their own
  const { data: my } = useQuery<MyDashboard>({
    queryKey: ['dashboard-my', month],
    queryFn: () => api.get('reports/dashboard/my/', { month }),
  })
  const ownView = !!my && my.kind !== 'management' && my.kind !== 'accounts'

  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats', queryParams],
    queryFn: () => api.get('reports/dashboard/stats/', queryParams),
    refetchInterval: 5 * 60 * 1000,
  })

  const canViewExecAnalytics = useMemo(() => {
    if (!user) return false
    const u = user as any
    if (typeof u.can_view_executive_dashboard === 'boolean') return u.can_view_executive_dashboard
    const role = u.role ?? user.roles?.[0]?.name
    return Boolean(u.is_superuser) || EXEC_ROLES.includes(role)
  }, [user])

  const { data: exec, isLoading: execLoading } = useQuery<ExecAnalytics>({
    queryKey: ['report-executive-dashboard', month],
    queryFn: () => api.get('reports/executive-dashboard/', { month }),
    enabled: canViewExecAnalytics,
    staleTime: 60_000,
  })

  const currentMonth = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })

  // Export: the month's figures as a CSV the user can open in Excel
  const exportCsv = () => {
    if (!stats) return
    const rows: (string | number)[][] = [
      ['Bayscom dashboard', currentMonth],
      [],
      ['Revenue', stats.monthly_revenue],
      ['  of which operations', stats.operations_revenue],
      ['  of which haulage (AYM-SHAFA)', stats.haulage?.revenue ?? 0],
      ['Gross margin', stats.gross_margin],
      ['Running costs', stats.monthly_expenses],
      ['Inventory value (today)', stats.inventory_value],
      ['Pending memos', stats.pending_memos],
      ['Open POs', stats.active_pos],
      [],
      ['Unit', 'Revenue'],
      ...stats.unit_performance.map(u => [u.name, u.revenue]),
    ]
    if (exec) {
      rows.push([], ['Customer owing', 'Balance'], ...exec.customers_owing.map(c => [c.name, c.current_balance]))
    }
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `bayscom-dashboard-${month}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Get user's business unit names for display
  const businessUnitNames = useMemo(() => {
    if (!user || user.has_all_unit_access) return 'All Operations'
    if (!user.accessible_business_units_details || user.accessible_business_units_details.length === 0) {
      return 'No Business Units'
    }
    return user.accessible_business_units_details.map(bu => bu.name).join(', ')
  }, [user?.accessible_business_units_details, user?.has_all_unit_access])

  const revenueChange = useMemo(() => {
    if (!stats) return { percentage: 0, isPositive: true }
    return calculateChange(stats.monthly_revenue, stats.previous_month_revenue)
  }, [stats])

  const expenseChange = useMemo(() => {
    if (!stats) return { percentage: 0, isPositive: false }
    return calculateChange(stats.monthly_expenses, stats.previous_month_expenses)
  }, [stats])

  const marginPercentage = useMemo(() => {
    if (!stats || stats.monthly_revenue === 0) return 0
    return (stats.gross_margin / stats.monthly_revenue) * 100
  }, [stats])

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Page Header with Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-500 mt-1 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Overview for {currentMonth}
            </p>
            {!user?.has_all_unit_access && user?.accessible_business_units_details && user.accessible_business_units_details.length > 0 && (
              <p className="text-sm text-[#780E20] mt-1 font-medium flex items-center gap-2">
                <Activity className="w-3.5 h-3.5" />
                {businessUnitNames}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {showFilter && (
              <input
                type="month"
                value={month}
                max={thisMonth}
                onChange={(e) => e.target.value && setMonth(e.target.value)}
                className="h-9 rounded-lg border border-gray-200 px-2 text-sm"
                aria-label="Month"
              />
            )}
            <Button variant="outline" size="sm" onClick={() => setShowFilter(v => !v)}>
              <Filter className="w-4 h-4 mr-2" />
              {month === thisMonth ? 'Filter' : 'Month'}
            </Button>
            {!ownView && (
              <Button variant="outline" size="sm" onClick={exportCsv} disabled={!stats}>
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            )}
          </div>
        </div>

        {ownView ? (
          <RoleDashboard data={my!} />
        ) : (
          <>
        {my?.kind === 'accounts' && my.accounts && (
          <div className="space-y-4 mb-6">
            <AccountsStrip a={my.accounts} />
          </div>
        )}
        {isLoading ? (
          <div className="flex items-center justify-center py-32">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Loading dashboard...</span>
          </div>
        ) : stats ? (
          <>
            {/* Alerts Banner */}
            {(stats.low_stock_count || stats.pending_memos || stats.pending_payments) && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {stats.low_stock_count ? (
                  <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-amber-900">Low Stock Alert</p>
                      <p className="text-xs text-amber-700 mt-0.5">
                        {stats.low_stock_count} items are running low
                      </p>
                      <Link href="/inventory/batches" className="text-xs text-amber-600 hover:underline mt-1 inline-block">
                        View Inventory →
                      </Link>
                    </div>
                  </div>
                ) : null}

                {stats.pending_memos ? (
                  <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-blue-900">Pending Approvals</p>
                      <p className="text-xs text-blue-700 mt-0.5">
                        {stats.pending_memos} procurement memos awaiting approval
                      </p>
                      <Link href="/procurement/memos" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
                        Review Memos →
                      </Link>
                    </div>
                  </div>
                ) : null}

                {stats.pending_payments ? (
                  <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                    <XCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-red-900">Outstanding Payments</p>
                      <p className="text-xs text-red-700 mt-0.5">
                        {formatCurrency(stats.pending_payments)} pending
                      </p>
                      <Link href="/finance/payments" className="text-xs text-red-600 hover:underline mt-1 inline-block">
                        View Payments →
                      </Link>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* Primary KPI Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* Monthly Revenue */}
              <Card className="group hover:shadow-lg transition-all border-0 shadow-sm ring-1 ring-gray-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#780E20]/5 to-transparent rounded-full -mr-16 -mt-16" />
                <CardContent className="p-5 relative">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#780E20] to-[#9a1a30] flex items-center justify-center shadow-sm">
                      <DollarSign className="w-5 h-5 text-white" />
                    </div>
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                      revenueChange.isPositive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {revenueChange.isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {revenueChange.percentage.toFixed(1)}%
                    </div>
                  </div>
                  <p className="text-sm font-medium text-gray-500 mb-1">Monthly Revenue</p>
                  <p className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
                    {formatCurrency(stats.monthly_revenue)}
                  </p>
                  <p className="text-xs text-gray-400">
                    Operations: {formatCurrency(stats.operations_revenue)}
                    {Number(stats.haulage?.revenue || 0) > 0 && ` · Haulage: ${formatCurrency(stats.haulage!.revenue)}`}
                  </p>
                  {Number(stats.inter_unit_eliminated?.revenue || 0) > 0 && (
                    <p className="text-xs text-gray-400">
                      Excludes {formatCurrency(Number(stats.inter_unit_eliminated?.revenue))} of sales between our units
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Gross Margin */}
              <Card className="group hover:shadow-lg transition-all border-0 shadow-sm ring-1 ring-gray-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#164E20]/5 to-transparent rounded-full -mr-16 -mt-16" />
                <CardContent className="p-5 relative">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${
                      stats.gross_margin >= 0
                        ? 'bg-gradient-to-br from-[#164E20] to-[#1d6b2b]'
                        : 'bg-gradient-to-br from-red-500 to-red-600'
                    }`}>
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                      marginPercentage >= 20 ? 'bg-green-50 text-green-700' :
                      marginPercentage >= 10 ? 'bg-amber-50 text-amber-700' :
                      'bg-red-50 text-red-700'
                    }`}>
                      {marginPercentage.toFixed(1)}%
                    </div>
                  </div>
                  <p className="text-sm font-medium text-gray-500 mb-1">Gross Margin</p>
                  <p className={`text-2xl font-bold tracking-tight mb-1 ${
                    stats.gross_margin >= 0 ? 'text-[#164E20]' : 'text-red-600'
                  }`}>
                    {formatCurrency(stats.gross_margin)}
                  </p>
                  <p className="text-xs text-gray-400">
                    Expenses: {formatCurrency(stats.monthly_expenses)}
                  </p>
                </CardContent>
              </Card>

              {/* Inventory Value */}
              <Card className="group hover:shadow-lg transition-all border-0 shadow-sm ring-1 ring-gray-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/5 to-transparent rounded-full -mr-16 -mt-16" />
                <CardContent className="p-5 relative">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-sm">
                      <Package className="w-5 h-5 text-white" />
                    </div>
                    {stats.low_stock_count ? (
                      <div className="px-2 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                        <AlertTriangle className="w-3 h-3 inline mr-0.5" />
                        {stats.low_stock_count}
                      </div>
                    ) : (
                      <div className="px-2 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700">
                        <CheckCircle className="w-3 h-3 inline mr-0.5" />
                        OK
                      </div>
                    )}
                  </div>
                  <p className="text-sm font-medium text-gray-500 mb-1">Inventory Value</p>
                  <p className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
                    {formatCurrency(stats.inventory_value)}
                  </p>
                  <p className="text-xs text-gray-400">Active batches in stock</p>
                </CardContent>
              </Card>

              {/* Pump Sales Today */}
              <Card className="group hover:shadow-lg transition-all border-0 shadow-sm ring-1 ring-gray-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#D6892E]/5 to-transparent rounded-full -mr-16 -mt-16" />
                <CardContent className="p-5 relative">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#D6892E] to-[#c47a24] flex items-center justify-center shadow-sm">
                      <Fuel className="w-5 h-5 text-white" />
                    </div>
                    <div className="px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                      Today
                    </div>
                  </div>
                  <p className="text-sm font-medium text-gray-500 mb-1">Pump Sales</p>
                  <p className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
                    {formatCurrency(stats.pump_sales_today)}
                  </p>
                  <p className="text-xs text-gray-400">Filling station revenue</p>
                </CardContent>
              </Card>
            </div>

            {/* Secondary Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Link href="/customers" className="block group">
                <div className="flex items-center gap-3.5 p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm group-hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-lg bg-[#780E20]/10 flex items-center justify-center group-hover:bg-[#780E20]/20 transition-colors">
                    <Users className="w-5 h-5 text-[#780E20]" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900">{formatNumber(stats.active_customers)}</p>
                    <p className="text-xs text-gray-500">Active Customers</p>
                  </div>
                </div>
              </Link>

              <Link href="/logistics/trips" className="block group">
                <div className="flex items-center gap-3.5 p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm group-hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-lg bg-[#D6892E]/10 flex items-center justify-center group-hover:bg-[#D6892E]/20 transition-colors">
                    <Truck className="w-5 h-5 text-[#D6892E]" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900">{formatNumber(stats.active_trips)}</p>
                    <p className="text-xs text-gray-500">Active Trips</p>
                  </div>
                </div>
              </Link>

              <Link href="/procurement/memos" className="block group">
                <div className="flex items-center gap-3.5 p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm group-hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center group-hover:bg-amber-200 transition-colors">
                    <FileText className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900">{formatNumber(stats.pending_memos)}</p>
                    <p className="text-xs text-gray-500">Pending Memos</p>
                  </div>
                </div>
              </Link>

              <Link href="/procurement/purchase-orders" className="block group">
                <div className="flex items-center gap-3.5 p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm group-hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-lg bg-[#164E20]/10 flex items-center justify-center group-hover:bg-[#164E20]/20 transition-colors">
                    <ClipboardList className="w-5 h-5 text-[#164E20]" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900">{formatNumber(stats.active_pos)}</p>
                    <p className="text-xs text-gray-500">Active POs</p>
                  </div>
                </div>
              </Link>
            </div>

            {/* Company Performance (Logistics) */}
            {stats.company_performance && stats.company_performance.length > 0 && (
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Logistics Company Performance</CardTitle>
                      <p className="text-xs text-gray-400 mt-0.5">{currentMonth} trip revenue breakdown</p>
                    </div>
                    <Link href="/logistics/trips" className="text-xs text-[#780E20] hover:underline flex items-center gap-1">
                      View Trips <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {stats.company_performance.map((company) => (
                      <div
                        key={company.company}
                        className={`p-5 rounded-xl border-2 ${
                          company.company === 'BAYSCOM'
                            ? 'border-purple-200 bg-purple-50'
                            : 'border-amber-200 bg-amber-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 mb-4">
                          <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                              company.company === 'BAYSCOM' ? 'bg-purple-600' : 'bg-amber-600'
                            }`}
                          >
                            <Truck className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-900">
                              {company.company === 'BAYSCOM' ? 'Bayscom Energy' : 'Shafa Holdings'}
                            </h3>
                            <p className="text-sm text-gray-600">{formatNumber(company.trips)} trips this month</p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                            <span className="text-sm text-gray-600">Revenue</span>
                            <span className="text-base font-semibold text-gray-900">
                              {formatCurrency(company.revenue)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                            <span className="text-sm text-gray-600">Expenses</span>
                            <span className="text-base font-semibold text-red-600">
                              {formatCurrency(company.expenses)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between pt-2">
                            <span className="text-sm font-medium text-gray-700">Net Profit</span>
                            <span className={`text-xl font-bold ${
                              company.profit >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {formatCurrency(company.profit)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── Consolidated Analytics (MD-level) ─────────────────────────── */}
            {canViewExecAnalytics && execLoading && (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-[#780E20]" />
                <span className="ml-3 text-sm text-gray-500">Loading analytics...</span>
              </div>
            )}

            {canViewExecAnalytics && exec && (
              <>
                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Revenue Trend (Area Chart) */}
                  <Card className="lg:col-span-2 border-0 shadow-sm ring-1 ring-gray-100">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Daily Revenue Trend · {exec.period?.label ?? 'this month'}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={exec.daily_revenue_trend}>
                            <defs>
                              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#780E20" stopOpacity={0.15} />
                                <stop offset="95%" stopColor="#780E20" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => new Date(v).getDate().toString()} />
                            <YAxis tick={{ fontSize: 10 }} tickFormatter={fmtK} />
                            <Tooltip formatter={(v: number) => formatCurrency(v)} labelFormatter={(l) => new Date(l).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })} />
                            <Area type="monotone" dataKey="revenue" stroke="#780E20" strokeWidth={2} fill="url(#revGrad)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Expense Breakdown (Pie Chart) */}
                  <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Expense Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {exec.expense_by_category.length > 0 ? (
                        <div className="h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={exec.expense_by_category} dataKey="amount" nameKey="category" cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={2}>
                                {exec.expense_by_category.map((_, i) => (
                                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip formatter={(v: number) => formatCurrency(v)} />
                              <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                      ) : (
                        <div className="h-72 flex items-center justify-center text-gray-400 text-sm">No expense data</div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* BU Performance (Bar Chart + Table) */}
                <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Business Unit Performance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {exec.unit_performance.length > 0 ? (
                      <>
                        <div className="h-72 mb-6">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={exec.unit_performance} barGap={4}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="code" tick={{ fontSize: 10 }} />
                              <YAxis tick={{ fontSize: 10 }} tickFormatter={fmtK} />
                              <Tooltip formatter={(v: number) => formatCurrency(v)} />
                              <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                              <Bar dataKey="revenue" name="Revenue" fill="#780E20" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="expenses" name="Expenses" fill="#D6892E" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="net_profit" name="Net Profit" fill="#164E20" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Business Unit</TableHead>
                                <TableHead className="text-right">Revenue</TableHead>
                                <TableHead className="text-right">CoG</TableHead>
                                <TableHead className="text-right">Gross Profit</TableHead>
                                <TableHead className="text-right">Expenses</TableHead>
                                <TableHead className="text-right">Net Profit</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {exec.unit_performance.map((u, i) => (
                                <TableRow key={i}>
                                  <TableCell>
                                    <div><span className="font-medium text-gray-900">{u.unit}</span></div>
                                    <span className="text-[10px] text-gray-400 font-mono">{u.code}</span>
                                  </TableCell>
                                  <TableCell className="text-right font-semibold text-[#780E20]">{formatCurrency(u.revenue)}</TableCell>
                                  <TableCell className="text-right text-sm text-gray-600">{formatCurrency(u.cost_of_goods)}</TableCell>
                                  <TableCell className="text-right text-sm font-semibold">{formatCurrency(u.gross_profit)}</TableCell>
                                  <TableCell className="text-right text-sm text-[#D6892E]">{formatCurrency(u.expenses)}</TableCell>
                                  <TableCell className={`text-right font-bold ${u.net_profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>{formatCurrency(u.net_profit)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </>
                    ) : (
                      <div className="py-12 text-center text-gray-400 text-sm">No unit performance data</div>
                    )}
                  </CardContent>
                </Card>

                {/* Customers Owing + Stock Levels */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-red-500" /> Customers Owing
                        </CardTitle>
                        <span className="text-sm font-bold text-red-600">{formatCurrency(exec.kpis.total_customer_debt)}</span>
                      </div>
                      {Number(exec.internal_unit_balances || 0) > 0 && (
                        <p className="text-xs text-gray-500 mt-1">
                          Not counted: {formatCurrency(exec.internal_unit_balances!)} our own units owe each other (e.g. a station to the depot), settled internally.
                        </p>
                      )}
                    </CardHeader>
                    <CardContent>
                      {exec.customers_owing.length > 0 ? (
                        <div className="overflow-x-auto max-h-80 overflow-y-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Customer</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead className="text-right">Balance Owed</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {exec.customers_owing.map((c, i) => (
                                <TableRow key={i}>
                                  <TableCell>
                                    <span className="font-medium text-gray-900">{c.name}</span>
                                    <span className="text-[10px] text-gray-400 font-mono ml-2">{c.code}</span>
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">{c.customer_type}</Badge>
                                  </TableCell>
                                  <TableCell className="text-right font-semibold text-red-600">{formatCurrency(Number(c.current_balance))}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      ) : (
                        <div className="py-8 text-center text-gray-400 text-sm">No outstanding debts</div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Package className="w-4 h-4 text-gray-400" /> Current Stock Levels
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {exec.stock_levels.length > 0 ? (
                        <div className="overflow-x-auto max-h-80 overflow-y-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead>Business Unit</TableHead>
                                <TableHead className="text-right">Available</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {exec.stock_levels.map((s, i) => (
                                <TableRow key={i}>
                                  <TableCell className="font-medium text-gray-900">{s.product}</TableCell>
                                  <TableCell className="text-sm text-gray-600">{s.business_unit}</TableCell>
                                  <TableCell className="text-right font-semibold">{formatNumber(s.available)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      ) : (
                        <div className="py-8 text-center text-gray-400 text-sm">No stock data</div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </>
            )}

            {/* Quick Actions */}
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                  <Link href="/sales/customer-sales">
                    <Button variant="outline" className="w-full justify-start" size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      New Sale
                    </Button>
                  </Link>
                  <Link href="/procurement/memos/create">
                    <Button variant="outline" className="w-full justify-start" size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      New Memo
                    </Button>
                  </Link>
                  <Link href="/procurement/purchase-orders/create">
                    <Button variant="outline" className="w-full justify-start" size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      New PO
                    </Button>
                  </Link>
                  <Link href="/logistics/trips">
                    <Button variant="outline" className="w-full justify-start" size="sm">
                      <Eye className="w-4 h-4 mr-2" />
                      View Trips
                    </Button>
                  </Link>
                  <Link href="/inventory/batches">
                    <Button variant="outline" className="w-full justify-start" size="sm">
                      <Eye className="w-4 h-4 mr-2" />
                      Inventory
                    </Button>
                  </Link>
                  <Link href="/reports/pnl">
                    <Button variant="outline" className="w-full justify-start" size="sm">
                      <BarChart3 className="w-4 h-4 mr-2" />
                      P&L Report
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Bottom Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Business Unit Performance — 3 cols */}
              <Card className="lg:col-span-3 border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Operations Performance</CardTitle>
                      <p className="text-xs text-gray-400 mt-0.5">{currentMonth} revenue by business unit</p>
                    </div>
                    <Link href="/reports/pnl" className="text-xs text-[#780E20] hover:underline flex items-center gap-1">
                      View P&L <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  {stats.unit_performance.length > 0 ? (
                    <div className="space-y-4">
                      {stats.unit_performance.map((unit) => {
                        const maxRev = stats.unit_performance[0]?.revenue || 1
                        const pct = maxRev > 0 ? (unit.revenue / maxRev) * 100 : 0
                        const isPeddling = unit.activity_type?.includes('peddling')
                        const color = isPeddling ? '#D6892E' : '#780E20'

                        return (
                          <div key={unit.code} className="group">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2.5">
                                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                                <span className="text-sm font-medium text-gray-700">{unit.name}</span>
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-gray-400 border-gray-200">
                                  {unit.code}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-3">
                                {unit.previous_revenue && (
                                  <span className={`text-xs ${
                                    unit.revenue >= unit.previous_revenue ? 'text-green-600' : 'text-red-600'
                                  }`}>
                                    {unit.revenue >= unit.previous_revenue ? '+' : ''}
                                    {(((unit.revenue - unit.previous_revenue) / unit.previous_revenue) * 100).toFixed(1)}%
                                  </span>
                                )}
                                <span className="text-sm font-semibold text-gray-900 tabular-nums">
                                  {formatCurrency(unit.revenue)}
                                </span>
                              </div>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                              <div
                                className="h-2.5 rounded-full transition-all duration-500"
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
                    <div>
                      <CardTitle className="text-base">Recent Activity</CardTitle>
                      <p className="text-xs text-gray-400 mt-0.5">Last 10 actions</p>
                    </div>
                    <Clock className="w-4 h-4 text-gray-300" />
                  </div>
                </CardHeader>
                <CardContent>
                  {stats.recent_activity.length > 0 ? (
                    <div className="space-y-1 max-h-[400px] overflow-y-auto">
                      {stats.recent_activity.slice(0, 10).map((activity, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-gray-50/80 transition-colors"
                        >
                          <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${activityColors[activity.type] || 'bg-gray-400'}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-700 leading-snug">{activity.action}</p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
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
        {my && <div className="mt-6"><MyItems mine={my.mine} /></div>}
          </>
        )}
      </div>
    </AppLayout>
  )
}
