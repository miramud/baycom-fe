'use client'

import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { formatCurrency, formatNumber } from '@/lib/utils'
import api from '@/lib/api-client'
import Link from 'next/link'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area,
} from 'recharts'
import {
  TrendingDown,
  TrendingUp,
  Loader2,
  ArrowLeft,
  Users,
  Truck,
  Package,
  FileText,
  ClipboardList,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  CalendarRange,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

const COLORS = ['#780E20', '#D6892E', '#164E20', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#6366f1']

interface Period { start: string; end: string; days: number; kind: string; preset: string; label: string }
type Granularity = 'day' | 'week' | 'month'

interface ExecDashboard {
  period: Period
  comparison_period: Period
  /** Stock, debt, open documents and trips on the road are as at this day, whatever the period. */
  as_of: string
  revenue_trend_granularity: Granularity
  kpis: {
    total_revenue: number; total_expenses: number; total_cost_of_goods: number
    gross_profit: number; net_profit: number; profit_margin_pct: number
    revenue_change_pct: number; inventory_value: number; total_customer_debt: number
    active_customers: number; active_trips: number; pending_memos: number; active_pos: number
    planned_trips: number; trips_in_period: number
    previous_revenue: number; previous_expenses: number; expense_change_pct: number
    /** Sales between our own units, left out of the company-wide totals. */
    inter_unit_revenue_eliminated?: number; internal_purchases_eliminated?: number
  }
  unit_performance: { unit: string; code: string; activity_type: string; revenue: number; expenses: number; cost_of_goods: number; gross_profit: number; net_profit: number }[]
  daily_revenue_trend: { date: string; revenue: number }[]
  expense_by_category: { category: string; amount: number }[]
  customers_owing: { name: string; code: string; customer_type: string; current_balance: number }[]
  stock_levels: { product: string; business_unit: string; available: number }[]
}

function ChangeBadge({ value }: { value: number }) {
  if (value === 0) return null
  const up = value > 0
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${up ? 'text-green-600' : 'text-red-500'}`}>
      {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
      {up ? '+' : ''}{value}%
    </span>
  )
}

const fmtK = (v: number) => {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`
  return String(v)
}

// ── Period filter ────────────────────────────────────────────────────────────
// Sent as one of ?period= | ?month=YYYY-MM | ?week=YYYY-Www | ?date_from=&date_to=
type Mode = 'preset' | 'month' | 'week' | 'range'
type PeriodParams = Record<string, string>

const PRESETS: { value: string; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This week' },
  { value: 'last_week', label: 'Last week' },
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
  { value: 'last_90_days', label: 'Last 90 days' },
  { value: 'this_quarter', label: 'This quarter' },
  { value: 'last_quarter', label: 'Last quarter' },
  { value: 'this_year', label: 'This year' },
  { value: 'last_year', label: 'Last year' },
]
const MODES: { value: Mode; label: string }[] = [
  { value: 'preset', label: 'Quick' }, { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' }, { value: 'range', label: 'Date range' },
]

const pad = (n: number) => String(n).padStart(2, '0')
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/** ISO week "YYYY-Www" — the value an <input type="week"> holds and the API reads. */
function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((t.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
  return `${t.getUTCFullYear()}-W${pad(week)}`
}

interface FilterValues { preset: string; month: string; week: string; from: string; to: string }

function PeriodFilter({ onChange }: { onChange: (p: PeriodParams) => void }) {
  const now = new Date()
  const [mode, setMode] = useState<Mode>('preset')
  const [v, setV] = useState<FilterValues>({
    preset: 'this_month',
    month: `${now.getFullYear()}-${pad(now.getMonth() + 1)}`,
    week: isoWeek(now),
    from: isoDay(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: isoDay(now),
  })

  const apply = (m: Mode, patch: Partial<FilterValues> = {}) => {
    const next = { ...v, ...patch }
    setMode(m)
    setV(next)
    if (m === 'preset') onChange({ period: next.preset })
    else if (m === 'month' && next.month) onChange({ month: next.month })
    else if (m === 'week' && next.week) onChange({ week: next.week })
    else if (m === 'range' && next.from && next.to) onChange({ date_from: next.from, date_to: next.to })
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="inline-flex rounded-lg ring-1 ring-gray-200 bg-white p-0.5">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            onClick={() => apply(m.value)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mode === m.value ? 'bg-[#780E20] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            {m.label}
          </button>
        ))}
      </div>
      {mode === 'preset' && (
        <div className="w-44">
          <Select value={v.preset} onValueChange={(preset) => apply('preset', { preset })}>
            <SelectTrigger><SelectValue placeholder="Choose a period" /></SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}
      {mode === 'month' && (
        <Input type="month" className="w-44" value={v.month} max={`${now.getFullYear()}-${pad(now.getMonth() + 1)}`}
          onChange={(e) => apply('month', { month: e.target.value })} />
      )}
      {mode === 'week' && (
        <Input type="week" className="w-48" value={v.week} max={isoWeek(now)} placeholder="2026-W48"
          onChange={(e) => apply('week', { week: e.target.value })} />
      )}
      {mode === 'range' && (
        <div className="flex items-center gap-2">
          <Input type="date" className="w-40" value={v.from} max={v.to || isoDay(now)}
            onChange={(e) => apply('range', { from: e.target.value })} />
          <span className="text-gray-400 text-sm">to</span>
          <Input type="date" className="w-40" value={v.to} min={v.from} max={isoDay(now)}
            onChange={(e) => apply('range', { to: e.target.value })} />
        </div>
      )}
    </div>
  )
}

const TREND_TITLE: Record<Granularity, string> = { day: 'Daily', week: 'Weekly', month: 'Monthly' }

function trendTick(v: string, g: Granularity) {
  const d = new Date(v)
  if (g === 'month') return d.toLocaleDateString('en-NG', { month: 'short', year: '2-digit' })
  if (g === 'week') return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
  return d.getDate().toString()
}

function trendLabel(v: string, g: Granularity) {
  const d = new Date(v)
  if (g === 'month') return d.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })
  if (g === 'week') return `Week of ${d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}`
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
}

const fmtDay = (v: string) => new Date(v).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })

export default function ExecutiveDashboardPage() {
  const [params, setParams] = useState<PeriodParams>({ period: 'this_month' })
  const { data, isLoading, isFetching, error } = useQuery<ExecDashboard>({
    queryKey: ['report-executive-dashboard', params],
    queryFn: () => api.get('reports/executive-dashboard/', params),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    // A refused period (400) or no access (403) will not succeed on a retry
    retry: (count, err: any) => (err?.response?.status ?? 500) >= 500 && count < 2,
  })

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading executive dashboard...</span>
        </div>
      </AppLayout>
    )
  }

  if (!data) {
    const status = (error as any)?.response?.status
    return (
      <AppLayout>
        <div className="text-center py-24 text-gray-500">
          {status === 403
            ? 'The executive dashboard is open to the Managing Director, the COO and admins.'
            : 'Unable to load dashboard.'}
        </div>
      </AppLayout>
    )
  }

  const k = data.kpis
  const g: Granularity = data.revenue_trend_granularity ?? 'day'
  // Older API responses have no period block: they are always this month to date
  const periodLabel = data.period?.label ?? 'This month'
  // A period the API refused (e.g. one that has not started): keep showing the last good one
  const refused = (error as any)?.response?.data

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/reports"><Button variant="outline" size="sm"><ArrowLeft className="w-4 h-4" /></Button></Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Executive Dashboard</h1>
              <p className="text-gray-500 text-sm mt-0.5 flex items-center gap-1.5">
                <CalendarRange className="w-3.5 h-3.5" /> {periodLabel} · consolidated performance
                {isFetching && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#780E20]" />}
              </p>
            </div>
          </div>
          <PeriodFilter onChange={setParams} />
        </div>
        {error && refused && (
          <p className="text-sm text-red-600">
            {refused.message || refused.detail || 'That period could not be shown.'} Still showing {periodLabel}.
          </p>
        )}

        {/* ── Hero KPIs ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Revenue</p>
                  <p className="text-lg font-bold text-[#780E20] mt-1">{formatCurrency(k.total_revenue)}</p>
                  <div className="mt-1"><ChangeBadge value={k.revenue_change_pct} /> <span className="text-[11px] text-gray-400 ml-1">vs {data.comparison_period?.label ?? 'last month'}</span></div>
                  {Number(k.inter_unit_revenue_eliminated || 0) > 0 && (
                    <p className="text-[11px] text-gray-400 mt-1">Excludes {formatCurrency(Number(k.inter_unit_revenue_eliminated))} of sales between our units</p>
                  )}
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#780E20]/10 flex items-center justify-center"><DollarSign className="w-5 h-5 text-[#780E20]" /></div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Expenses</p>
                  <p className="text-lg font-bold text-[#D6892E] mt-1">{formatCurrency(k.total_expenses)}</p>
                  <p className="text-xs text-gray-400 mt-1">CoG: {formatCurrency(k.total_cost_of_goods)}</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#D6892E]/10 flex items-center justify-center"><TrendingDown className="w-5 h-5 text-[#D6892E]" /></div>
              </div>
            </CardContent>
          </Card>
          <Card className={`border-0 shadow-sm ring-1 ${k.net_profit >= 0 ? 'ring-green-100' : 'ring-red-100'}`}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Net Profit</p>
                  <p className={`text-lg font-bold mt-1 ${k.net_profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>{formatCurrency(k.net_profit)}</p>
                  <p className="text-xs text-gray-400 mt-1">{k.profit_margin_pct}% margin</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.net_profit >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                  {k.net_profit >= 0 ? <TrendingUp className="w-5 h-5 text-[#164E20]" /> : <TrendingDown className="w-5 h-5 text-red-500" />}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Inventory Value</p>
                  <p className="text-lg font-bold text-gray-900 mt-1">{formatCurrency(k.inventory_value)}</p>
                  <p className="text-xs text-gray-400 mt-1">Active stock batches</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center"><Package className="w-5 h-5 text-gray-400" /></div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Secondary Stats (as at today, whatever the period) ────────── */}
        <p className="text-[11px] text-gray-400 -mb-3">
          Debt, customers, trips on the road, memos, POs and stock are as at {fmtDay(data.as_of ?? new Date().toISOString())}.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center"><AlertTriangle className="w-4 h-4 text-red-500" /></div>
            <div><p className="text-base font-bold text-red-600">{formatCurrency(k.total_customer_debt)}</p><p className="text-[11px] text-gray-500">Customer Debt</p></div>
          </div>
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-[#780E20]/10 flex items-center justify-center"><Users className="w-4 h-4 text-[#780E20]" /></div>
            <div><p className="text-base font-bold text-gray-900">{k.active_customers}</p><p className="text-[11px] text-gray-500">Active Customers</p></div>
          </div>
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-[#D6892E]/10 flex items-center justify-center"><Truck className="w-4 h-4 text-[#D6892E]" /></div>
            <div>
              <p className="text-base font-bold text-gray-900">{k.active_trips}</p>
              <p className="text-[11px] text-gray-500">On the road · {k.planned_trips ?? 0} planned</p>
              <p className="text-[10px] text-gray-400">{k.trips_in_period ?? 0} trips in period</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center"><FileText className="w-4 h-4 text-amber-500" /></div>
            <div><p className="text-base font-bold text-gray-900">{k.pending_memos}</p><p className="text-[11px] text-gray-500">Pending Memos</p></div>
          </div>
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-[#164E20]/10 flex items-center justify-center"><ClipboardList className="w-4 h-4 text-[#164E20]" /></div>
            <div><p className="text-base font-bold text-gray-900">{k.active_pos}</p><p className="text-[11px] text-gray-500">Active POs</p></div>
          </div>
        </div>

        {/* ── Charts Row ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue Trend (Area Chart) */}
          <Card className="lg:col-span-2 border-0 shadow-sm ring-1 ring-gray-100">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{TREND_TITLE[g]} Revenue Trend · {periodLabel}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.daily_revenue_trend}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#780E20" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#780E20" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => trendTick(v, g)} />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={fmtK} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} labelFormatter={(l) => trendLabel(String(l), g)} />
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
              {data.expense_by_category.length > 0 ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.expense_by_category} dataKey="amount" nameKey="category" cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={2}>
                        {data.expense_by_category.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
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

        {/* ── BU Performance (Bar Chart + Table) ────────────────────────── */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Business Unit Performance</CardTitle>
          </CardHeader>
          <CardContent>
            {data.unit_performance.length > 0 ? (
              <>
                <div className="h-72 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.unit_performance} barGap={4}>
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
                      {data.unit_performance.map((u, i) => (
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

        {/* ── Bottom Grid ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Customers Owing */}
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-500" /> Customers Owing
                </CardTitle>
                <span className="text-sm font-bold text-red-600">{formatCurrency(k.total_customer_debt)}</span>
              </div>
            </CardHeader>
            <CardContent>
              {data.customers_owing.length > 0 ? (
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
                      {data.customers_owing.map((c, i) => (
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

          {/* Stock Levels */}
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="w-4 h-4 text-gray-400" /> Current Stock Levels
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.stock_levels.length > 0 ? (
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
                      {data.stock_levels.map((s, i) => (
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
      </div>
    </AppLayout>
  )
}
