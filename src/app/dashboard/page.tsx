'use client'

import { RoleDashboard, AccountsStrip, MyItems, type MyDashboard } from '@/components/dashboard/RoleDashboards'
import { AppLayout } from '@/components/layout/AppLayout'
import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api from '@/lib/api-client'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import {
  AlertTriangle, ArrowRight, ChevronLeft, ChevronRight, ClipboardList, Download, FileText, Fuel, Info,
  Loader2, Package, Plus, Truck, Users, Wallet,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

interface UnitPerformance { name: string; code: string; activity_type: string; revenue: number; previous_revenue?: number }
interface RecentActivity { action: string; type: 'procurement' | 'order' | 'sales' | 'inventory' | 'logistics'; status: string; time: string; user: string }
interface CompanyPerformance { company: 'BAYSCOM' | 'AYM-SHAFA'; trips: number; revenue: number; expenses: number; profit: number }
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
  inter_unit_eliminated?: { revenue: number; internal_purchases: number }
  haulage?: { revenue: number; costs: number }
  /** YYYY-MM of the newest month with a sale */
  latest_sales_month?: string | null
}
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
const MAROON = '#780E20'

const fmtK = (v: number) => (Math.abs(v) >= 1e9 ? `${(v / 1e9).toFixed(1)}bn` : Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)}m` : Math.abs(v) >= 1e3 ? `${(v / 1e3).toFixed(0)}k` : String(v))
const naira = (v: number | null | undefined) => (v ? formatCurrency(v) : '₦0')
const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
const monthLabel = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })
const shiftMonth = (m: string, by: number) => { const d = new Date(`${m}-01T12:00:00`); d.setMonth(d.getMonth() + by); return ym(d) }
const change = (now: number, before?: number) => (before ? ((now - before) / before) * 100 : null)

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.floor(hours / 24)} d ago`
}

/* ── Small building blocks ─────────────────────────────────────────────── */

function Panel({ title, sub, action, children, className = '' }: { title: string; sub?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-white p-5 ring-1 ring-gray-200/70 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-gray-900">{title}</h2>
          {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function SeeAll({ href, children = 'See all' }: { href: string; children?: React.ReactNode }) {
  return <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#780E20] hover:underline">{children}<ArrowRight className="h-3 w-3" /></Link>
}

function Kpi({ label, value, sub, delta, goodWhenUp = true, href }: { label: string; value: string; sub?: string; delta?: number | null; goodWhenUp?: boolean; href?: string }) {
  const tone = delta == null ? '' : (delta >= 0) === goodWhenUp ? 'text-emerald-700 bg-emerald-50' : 'text-red-700 bg-red-50'
  const body = (
    <div className="h-full rounded-2xl bg-white p-5 ring-1 ring-gray-200/70 transition hover:ring-gray-300">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900 tabular-nums">{value}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
        {delta != null && <span className={`rounded-full px-2 py-0.5 font-medium ${tone}`}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}%</span>}
        {sub && <span>{sub}</span>}
      </div>
    </div>
  )
  return href ? <Link href={href} className="block">{body}</Link> : body
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-sm text-gray-400">{children}</p>
}

/* ── Page ──────────────────────────────────────────────────────────────── */

export default function DashboardPage() {
  const { user } = useAuthStore()
  const thisMonth = ym(new Date())
  const [month, setMonth] = useState(thisMonth)
  const [picked, setPicked] = useState(false)          // the user chose a month themselves
  const [jumpedFrom, setJumpedFrom] = useState<string | null>(null)

  const queryParams = useMemo(() => {
    const params: Record<string, any> = { month }
    if (user && !user.has_all_unit_access && user.accessible_business_units_details?.length) {
      params.business_unit__in = user.accessible_business_units_details.map(bu => bu.id).join(',')
    }
    return params
  }, [user?.accessible_business_units_details, user?.has_all_unit_access, month])

  // Management and accounts see the company; unit staff, fleet and HR see their own dashboard
  const { data: my } = useQuery<MyDashboard>({ queryKey: ['dashboard-my', month], queryFn: () => api.get('reports/dashboard/my/', { month }) })
  const ownView = !!my && my.kind !== 'management' && my.kind !== 'accounts'

  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats', queryParams],
    queryFn: () => api.get('reports/dashboard/stats/', queryParams),
    refetchInterval: 5 * 60 * 1000,
  })

  const canViewExec = useMemo(() => {
    if (!user) return false
    const u = user as any
    if (typeof u.can_view_executive_dashboard === 'boolean') return u.can_view_executive_dashboard
    return Boolean(u.is_superuser) || EXEC_ROLES.includes(u.role ?? user.roles?.[0]?.name)
  }, [user])

  const { data: exec, isLoading: execLoading } = useQuery<ExecAnalytics>({
    queryKey: ['report-executive-dashboard', month],
    queryFn: () => api.get('reports/executive-dashboard/', { month }),
    enabled: canViewExec,
    staleTime: 60_000,
  })

  // Open on the newest month with sales while this month is still empty
  useEffect(() => {
    if (picked || !stats?.latest_sales_month || month !== thisMonth) return
    if (!stats.monthly_revenue && stats.latest_sales_month < thisMonth) {
      setJumpedFrom(thisMonth)
      setMonth(stats.latest_sales_month)
    }
  }, [stats, picked, month, thisMonth])

  // The depot has no sales: open on the last month its records reach, as Depot Day does
  const depotLatest = my?.unit?.depot && my.unit.units.every(u => u.activity_type === 'lpg_mega') ? my.unit.depot.latest_month : null
  useEffect(() => {
    if (picked || !depotLatest || month !== thisMonth || depotLatest >= thisMonth) return
    setMonth(depotLatest)
  }, [depotLatest, picked, month, thisMonth])

  const go = (m: string) => { setPicked(true); setJumpedFrom(null); setMonth(m) }

  const exportCsv = () => {
    if (!stats) return
    const rows: (string | number)[][] = [
      ['Bayscom dashboard', monthLabel(month)], [],
      ['Revenue', stats.monthly_revenue], ['  of which operations', stats.operations_revenue],
      ['  of which haulage (AYM-SHAFA)', stats.haulage?.revenue ?? 0], ['Gross margin', stats.gross_margin],
      ['Running costs', stats.monthly_expenses], ['Inventory value (today)', stats.inventory_value],
      ['Pending memos', stats.pending_memos], ['Open POs', stats.active_pos], [],
      ['Unit', 'Revenue'], ...stats.unit_performance.map(u => [u.name, u.revenue]),
    ]
    if (exec) rows.push([], ['Customer owing', 'Balance'], ...exec.customers_owing.map(c => [c.name, c.current_balance]))
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a'); a.href = url; a.download = `bayscom-dashboard-${month}.csv`; a.click(); URL.revokeObjectURL(url)
  }

  const greeting = (() => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' })()
  const firstName = (user as any)?.first_name || ''
  const scopeLabel = user && !user.has_all_unit_access && user.accessible_business_units_details?.length
    ? user.accessible_business_units_details.map(bu => bu.name).join(', ') : 'All operations'

  const units = exec?.unit_performance?.length
    ? exec.unit_performance.map(u => ({ name: u.unit, code: u.code, revenue: u.revenue, gross: u.gross_profit, net: u.net_profit, expenses: u.expenses, cog: u.cost_of_goods }))
    : (stats?.unit_performance ?? []).map(u => ({ name: u.name, code: u.code, revenue: u.revenue, gross: null as number | null, net: null as number | null, expenses: null as number | null, cog: null as number | null }))
  const topRevenue = Math.max(1, ...units.map(u => u.revenue))
  const marginPct = stats?.monthly_revenue ? (stats.gross_margin / stats.monthly_revenue) * 100 : null
  const trendHasData = !!exec?.daily_revenue_trend?.some(d => d.revenue)
  const expenseTotal = exec?.expense_by_category?.reduce((s, e) => s + Number(e.amount), 0) ?? 0

  const attention = stats ? [
    stats.pending_memos ? { label: `${stats.pending_memos} memo${stats.pending_memos === 1 ? '' : 's'} waiting for approval`, href: '/procurement/memos', icon: FileText } : null,
    stats.pending_payments ? { label: `${formatCurrency(stats.pending_payments)} in payments outstanding`, href: '/finance/payments', icon: Wallet } : null,
    stats.low_stock_count ? { label: `${stats.low_stock_count} item${stats.low_stock_count === 1 ? '' : 's'} running low`, href: '/inventory/batches', icon: Package } : null,
  ].filter(Boolean) as { label: string; href: string; icon: typeof FileText }[] : []

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* ── Header ───────────────────────────────────────────────── */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm text-gray-500">{greeting}{firstName ? `, ${firstName}` : ''}</p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-gray-900">Dashboard</h1>
            <p className="mt-1 text-sm text-gray-500">{scopeLabel}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg bg-white ring-1 ring-gray-200">
              <button className="rounded-l-lg p-2 hover:bg-gray-50" onClick={() => go(shiftMonth(month, -1))} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
              <span className="w-36 text-center text-sm font-medium">{monthLabel(month)}</span>
              <button className="rounded-r-lg p-2 hover:bg-gray-50 disabled:opacity-30" disabled={month >= thisMonth} onClick={() => go(shiftMonth(month, 1))} aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
            </div>
            {!ownView && (
              <button onClick={exportCsv} disabled={!stats} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-50">
                <Download className="h-4 w-4" /> Export
              </button>
            )}
          </div>
        </div>

        {ownView ? <RoleDashboard data={my!} /> : (
          <>
            {jumpedFrom && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">
                <Info className="h-4 w-4 shrink-0" />
                Nothing has been sold in {monthLabel(jumpedFrom)} yet, so this shows {monthLabel(month)}, the latest month with sales.
                <button className="font-semibold underline" onClick={() => go(jumpedFrom)}>Show {monthLabel(jumpedFrom)}</button>
              </div>
            )}

            {/* Your items, accounts' to-dos and anything waiting */}
            {my && (my.mine.open_memos > 0 || my.mine.open_requests > 0 || my.mine.memos_sent_back > 0) && <MyItems mine={my.mine} />}
            {my?.kind === 'accounts' && my.accounts && <AccountsStrip a={my.accounts} />}
            {attention.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attention.map(a => (
                  <Link key={a.href} href={a.href} className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-sm text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100">
                    <a.icon className="h-4 w-4" />{a.label}<ArrowRight className="h-3 w-3" />
                  </Link>
                ))}
              </div>
            )}

            {isLoading || !stats ? (
              <div className="flex items-center justify-center py-32 text-gray-500">
                {isLoading ? <><Loader2 className="h-6 w-6 animate-spin text-[#780E20]" /><span className="ml-3">Loading the dashboard…</span></>
                  : 'Could not load the dashboard. Please try again.'}
              </div>
            ) : (
              <>
                {/* ── The month in four numbers ─────────────────────────── */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <Kpi label="Revenue" value={naira(stats.monthly_revenue)} delta={change(stats.monthly_revenue, stats.previous_month_revenue)}
                    sub={stats.haulage?.revenue ? `incl. ${fmtK(stats.haulage.revenue)} haulage` : stats.previous_month_revenue ? 'vs last month' : 'sales this month'} href="/reports/pnl" />
                  <Kpi label="Gross margin" value={naira(stats.gross_margin)}
                    sub={marginPct != null ? `${marginPct.toFixed(1)}% of revenue` : 'no sales yet'} />
                  <Kpi label="Running costs" value={naira(stats.monthly_expenses)} goodWhenUp={false}
                    delta={change(stats.monthly_expenses, stats.previous_month_expenses)} sub={stats.previous_month_expenses ? 'vs last month' : 'expenses this month'} href="/finance/expenses" />
                  {exec
                    ? <Kpi label="Customers owe us" value={naira(exec.kpis.total_customer_debt)} sub={`${exec.customers_owing.length} customers`} href="/finance/receivables/debtors" />
                    : <Kpi label="Stock value" value={naira(stats.inventory_value)} sub="at cost, today" href="/inventory/batches" />}
                </div>

                {/* Everyday counts */}
                <div className="flex flex-wrap gap-x-8 gap-y-3 rounded-2xl bg-white px-5 py-4 text-sm ring-1 ring-gray-200/70">
                  {[
                    { icon: Package, label: 'Stock value', value: naira(stats.inventory_value), href: '/inventory/batches', show: !!exec },
                    { icon: Fuel, label: 'Pump sales today', value: naira(stats.pump_sales_today), href: '/stations', show: true },
                    { icon: Users, label: 'Active customers', value: formatNumber(stats.active_customers), href: '/customers', show: true },
                    { icon: Truck, label: 'Trips on the road', value: formatNumber(stats.active_trips), href: '/logistics/trips', show: true },
                    { icon: ClipboardList, label: 'Open POs', value: formatNumber(stats.active_pos), href: '/procurement/purchase-orders', show: true },
                  ].filter(x => x.show).map(x => (
                    <Link key={x.label} href={x.href} className="group flex items-center gap-2.5">
                      <x.icon className="h-4 w-4 text-gray-400 group-hover:text-[#780E20]" />
                      <span className="text-gray-500">{x.label}</span>
                      <span className="font-semibold tabular-nums text-gray-900">{x.value}</span>
                    </Link>
                  ))}
                </div>

                {/* ── Revenue: by day and by unit ────────────────────────── */}
                <div className="grid gap-6 lg:grid-cols-3">
                  {canViewExec && (
                    <Panel title="Revenue by day" sub={exec?.period?.label ?? monthLabel(month)} className="lg:col-span-2">
                      {execLoading ? <div className="flex h-64 items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-gray-400" /></div>
                        : trendHasData ? (
                          <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={exec!.daily_revenue_trend} margin={{ left: -10, right: 8, top: 4 }}>
                                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} interval="preserveStartEnd" tickFormatter={v => String(new Date(v).getDate())} />
                                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} tickFormatter={fmtK} />
                                <Tooltip cursor={{ fill: '#f8fafc' }} formatter={(v: number) => [formatCurrency(v), 'Revenue']} labelFormatter={l => new Date(l).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })} />
                                <Bar dataKey="revenue" fill={MAROON} radius={[3, 3, 0, 0]} maxBarSize={22} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        ) : <Empty>No sales recorded in {monthLabel(month)}.</Empty>}
                    </Panel>
                  )}

                  <Panel title="Revenue by unit" sub="Sales made by each business unit" action={<SeeAll href="/reports/pnl">P&amp;L</SeeAll>}
                    className={canViewExec ? '' : 'lg:col-span-3'}>
                    {units.length === 0 ? <Empty>No unit sold anything this month.</Empty> : (
                      <ul className="space-y-4">
                        {[...units].sort((a, b) => b.revenue - a.revenue).map(u => (
                          <li key={u.code}>
                            <div className="flex items-baseline justify-between gap-3 text-sm">
                              <span className="truncate font-medium text-gray-800">{u.name}</span>
                              <span className="shrink-0 font-semibold tabular-nums">{naira(u.revenue)}</span>
                            </div>
                            <div className="mt-1.5 h-2 rounded-full bg-gray-100">
                              <div className="h-2 rounded-full bg-[#780E20]" style={{ width: `${u.revenue ? Math.max(2, (u.revenue / topRevenue) * 100) : 0}%` }} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Panel>
                </div>

                {/* ── Profit by unit ─────────────────────────────────────── */}
                {exec && exec.unit_performance.length > 0 && (
                  <Panel title="Profit by unit" sub={`${monthLabel(month)}: what each unit sold, what it cost and what it kept`} action={<SeeAll href="/reports/pnl">Full P&amp;L</SeeAll>}>
                    <div className="-mx-5 overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-100 text-xs text-gray-500">
                            <th className="px-5 py-2 text-left font-medium">Unit</th>
                            <th className="px-3 py-2 text-right font-medium">Revenue</th>
                            <th className="px-3 py-2 text-right font-medium">Cost of goods</th>
                            <th className="px-3 py-2 text-right font-medium">Gross profit</th>
                            <th className="px-3 py-2 text-right font-medium">Expenses</th>
                            <th className="px-5 py-2 text-right font-medium">Net profit</th>
                          </tr>
                        </thead>
                        <tbody>
                          {exec.unit_performance.map(u => (
                            <tr key={u.code} className="border-b border-gray-50 last:border-0">
                              <td className="px-5 py-2.5 font-medium text-gray-800">{u.unit}</td>
                              <td className="px-3 py-2.5 text-right tabular-nums">{naira(u.revenue)}</td>
                              <td className="px-3 py-2.5 text-right tabular-nums text-gray-500">{naira(u.cost_of_goods)}</td>
                              <td className="px-3 py-2.5 text-right tabular-nums">{naira(u.gross_profit)}</td>
                              <td className="px-3 py-2.5 text-right tabular-nums text-gray-500">{naira(u.expenses)}</td>
                              <td className={`px-5 py-2.5 text-right font-semibold tabular-nums ${u.net_profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{naira(u.net_profit)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                )}

                {/* ── Money owed, stock, running costs ───────────────────── */}
                {exec && (
                  <div className="grid gap-6 lg:grid-cols-3">
                    <Panel title="Customers who owe us" sub={`${naira(exec.kpis.total_customer_debt)} in total`} action={<SeeAll href="/finance/receivables/debtors" />}>
                      {exec.customers_owing.length === 0 ? <Empty>Nobody owes us anything.</Empty> : (
                        <ul className="divide-y divide-gray-50">
                          {exec.customers_owing.slice(0, 6).map(c => (
                            <li key={c.code} className="flex items-center justify-between gap-3 py-2 text-sm">
                              <span className="min-w-0"><span className="block truncate font-medium text-gray-800">{c.name}</span>
                                <span className="text-xs capitalize text-gray-400">{c.customer_type}</span></span>
                              <span className="shrink-0 font-semibold tabular-nums text-red-600">{naira(Number(c.current_balance))}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {Number(exec.internal_unit_balances || 0) > 0 && (
                        <p className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-500">
                          Not counted: {formatCurrency(exec.internal_unit_balances!)} our own units owe each other, settled internally.
                        </p>
                      )}
                    </Panel>

                    <Panel title="Stock on hand" sub="Available now, by unit" action={<SeeAll href="/inventory/batches" />}>
                      {exec.stock_levels.length === 0 ? <Empty>No stock held.</Empty> : (
                        <ul className="divide-y divide-gray-50">
                          {exec.stock_levels.map((s, i) => (
                            <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
                              <span className="min-w-0"><span className="block truncate font-medium text-gray-800">{s.business_unit}</span>
                                <span className="text-xs text-gray-400">{s.product}</span></span>
                              <span className="shrink-0 font-semibold tabular-nums">{formatNumber(Math.round(Number(s.available)))} {s.product === 'LPG' ? 'kg' : 'L'}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Panel>

                    <Panel title="Running costs" sub={expenseTotal ? `${naira(expenseTotal)} by type` : monthLabel(month)} action={<SeeAll href="/finance/expenses" />}>
                      {!exec.expense_by_category.length ? <Empty>No running costs recorded.</Empty> : (
                        <ul className="space-y-3">
                          {[...exec.expense_by_category].sort((a, b) => b.amount - a.amount).slice(0, 6).map(e => (
                            <li key={e.category}>
                              <div className="flex justify-between gap-3 text-sm"><span className="truncate text-gray-700">{e.category}</span>
                                <span className="shrink-0 font-medium tabular-nums">{naira(Number(e.amount))}</span></div>
                              <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                                <div className="h-1.5 rounded-full bg-[#D6892E]" style={{ width: `${Math.max(2, (Number(e.amount) / (expenseTotal || 1)) * 100)}%` }} />
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Panel>
                  </div>
                )}

                {/* ── Haulage and the latest activity ────────────────────── */}
                <div className="grid gap-6 lg:grid-cols-3">
                  {stats.company_performance && stats.company_performance.length > 0 && (
                    <Panel title="Haulage" sub={`${monthLabel(month)} trips`} action={<SeeAll href="/logistics/trips">Trips</SeeAll>}>
                      <div className="space-y-4">
                        {stats.company_performance.map(c => (
                          <div key={c.company} className="rounded-xl bg-gray-50 p-4">
                            <div className="flex items-baseline justify-between">
                              <p className="font-medium">{c.company === 'BAYSCOM' ? 'Bayscom trips' : 'AYM-SHAFA trips'}</p>
                              <p className="text-xs text-gray-500">{formatNumber(c.trips)} trips</p>
                            </div>
                            <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                              <div><dt className="text-gray-500">Revenue</dt><dd className="font-semibold tabular-nums">{fmtK(c.revenue)}</dd></div>
                              <div><dt className="text-gray-500">Costs</dt><dd className="font-semibold tabular-nums">{fmtK(c.expenses)}</dd></div>
                              <div><dt className="text-gray-500">Profit</dt><dd className={`font-semibold tabular-nums ${c.profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{fmtK(c.profit)}</dd></div>
                            </dl>
                          </div>
                        ))}
                      </div>
                    </Panel>
                  )}

                  <Panel title="Latest activity" sub="Memos, purchase orders and sales days"
                    className={stats.company_performance?.length ? 'lg:col-span-2' : 'lg:col-span-3'}>
                    {stats.recent_activity.length === 0 ? <Empty>Nothing yet.</Empty> : (
                      <ul className="divide-y divide-gray-50">
                        {stats.recent_activity.slice(0, 8).map((a, i) => (
                          <li key={i} className="flex items-center gap-3 py-2.5 text-sm">
                            <span className={`h-2 w-2 shrink-0 rounded-full ${a.type === 'sales' ? 'bg-emerald-600' : a.type === 'order' ? 'bg-[#D6892E]' : 'bg-[#780E20]'}`} />
                            <span className="min-w-0 flex-1 truncate text-gray-800">{a.action}</span>
                            {a.user && <span className="hidden shrink-0 text-xs text-gray-400 sm:inline">{a.user}</span>}
                            <span className="w-20 shrink-0 text-right text-xs text-gray-400">{timeAgo(a.time)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Panel>
                </div>

                {/* Shortcuts */}
                <div className="flex flex-wrap gap-2">
                  {[
                    ['New sale', '/sales/customer-sales'], ['New memo', '/procurement/memos/create'], ['New PO', '/procurement/purchase-orders/create'],
                  ].map(([label, href]) => (
                    <Link key={href} href={href} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium ring-1 ring-gray-200 hover:bg-gray-50">
                      <Plus className="h-4 w-4 text-[#780E20]" />{label}
                    </Link>
                  ))}
                  {stats.inter_unit_eliminated?.revenue ? (
                    <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-gray-500">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {formatCurrency(stats.inter_unit_eliminated.revenue)} of sales between our own units is left out of revenue.
                    </span>
                  ) : null}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}
