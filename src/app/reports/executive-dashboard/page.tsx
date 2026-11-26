'use client'

import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { formatCurrency, formatNumber } from '@/lib/utils'
import api from '@/lib/api-client'
import Link from 'next/link'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area,
} from 'recharts'
import {
  DollarSign, TrendingDown, TrendingUp, Loader2, ArrowLeft,
  Users, Truck, Package, FileText, ClipboardList, AlertTriangle,
  ArrowUpRight, ArrowDownRight,
} from 'lucide-react'

const COLORS = ['#780E20', '#D6892E', '#164E20', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#6366f1']

interface ExecDashboard {
  kpis: {
    total_revenue: number; total_expenses: number; total_cost_of_goods: number
    gross_profit: number; net_profit: number; profit_margin_pct: number
    revenue_change_pct: number; inventory_value: number; total_customer_debt: number
    active_customers: number; active_trips: number; pending_memos: number; active_pos: number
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

export default function ExecutiveDashboardPage() {
  const { data, isLoading } = useQuery<ExecDashboard>({
    queryKey: ['report-executive-dashboard'],
    queryFn: () => api.get('reports/executive-dashboard/'),
    staleTime: 60_000,
  })

  const currentMonth = new Date().toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })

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
    return (
      <AppLayout>
        <div className="text-center py-24 text-gray-500">Unable to load dashboard.</div>
      </AppLayout>
    )
  }

  const k = data.kpis

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link href="/reports"><Button variant="outline" size="sm"><ArrowLeft className="w-4 h-4" /></Button></Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Executive Dashboard</h1>
            <p className="text-gray-500 text-sm mt-0.5">{currentMonth} consolidated performance</p>
          </div>
        </div>

        {/* ── Hero KPIs ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Revenue</p>
                  <p className="text-lg font-bold text-[#780E20] mt-1">{formatCurrency(k.total_revenue)}</p>
                  <div className="mt-1"><ChangeBadge value={k.revenue_change_pct} /> <span className="text-[11px] text-gray-400 ml-1">vs last month</span></div>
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

        {/* ── Secondary Stats ───────────────────────────────────────────── */}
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
            <div><p className="text-base font-bold text-gray-900">{k.active_trips}</p><p className="text-[11px] text-gray-500">Active Trips</p></div>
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
              <CardTitle className="text-base">Daily Revenue Trend (30 days)</CardTitle>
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
