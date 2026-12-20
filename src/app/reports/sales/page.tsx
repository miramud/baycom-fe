'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { MonthStepper, monthLabel, useReportMonth } from '@/components/reports/ReportPeriod'
import api from '@/lib/api-client'
import { formatCurrency, formatNumber } from '@/lib/utils'

interface UnitRow {
  business_unit: string; unit: string; sales: number; customers: number; quantity: number; revenue: number
  average_price: number | null; gross_margin: number; paid_at_sale: number; on_credit: number
  to_our_units: { quantity: number; value: number }; own_use: number
}
interface SalesReport {
  by_unit: UnitRow[]
  totals: { sales: number; revenue: number; gross_margin: number; paid_at_sale: number; on_credit: number }
  by_day: { date: string; revenue: number }[]
  top_customers: { customer: string; business_unit: string; unit: string; sales: number; quantity: number; revenue: number; owed: number }[]
}

const fmtK = (v: number) => (v >= 1e9 ? `${(v / 1e9).toFixed(1)}bn` : v >= 1e6 ? `${(v / 1e6).toFixed(1)}m` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}k` : String(v))
const qty = (q: number, unit: string) => `${formatNumber(Math.round(q))} ${unit}`

/** Customer sales recorded by the units: by unit, by day, and who bought the most. */
export default function SalesReportsPage() {
  const { month, setMonth, thisMonth } = useReportMonth()
  const { data, isLoading } = useQuery<SalesReport>({
    queryKey: ['report-sales', month],
    queryFn: () => api.get('reports/sales/', { month }),
    enabled: !!month,
  })
  const t = data?.totals

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/reports" className="rounded-lg p-2 hover:bg-gray-100" aria-label="Back to reports"><ArrowLeft className="h-5 w-5" /></Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
            <p className="text-sm text-gray-500">Customer sales recorded by each unit. Sales to our own units are shown apart.</p>
          </div>
          <div className="ml-auto">{month && <MonthStepper month={month} setMonth={setMonth} thisMonth={thisMonth} />}</div>
        </div>

        {!data || isLoading ? <div className="py-20 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" /></div> : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[['Revenue', formatCurrency(t!.revenue), `${formatNumber(t!.sales)} sales`],
                ['Gross margin', formatCurrency(t!.gross_margin), t!.revenue ? `${((t!.gross_margin / t!.revenue) * 100).toFixed(1)}% of revenue` : ''],
                ['Paid at the sale', formatCurrency(t!.paid_at_sale), ''],
                ['Still owed on these sales', formatCurrency(t!.on_credit), 'see Debtors for who owes'],
              ].map(([label, value, sub]) => (
                <div key={label} className="rounded-2xl bg-white p-5 ring-1 ring-gray-200/70">
                  <p className="text-sm text-gray-500">{label}</p>
                  <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
                  {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
                </div>
              ))}
            </div>

            <Card><CardContent className="overflow-x-auto pt-5">
              <h2 className="mb-3 font-semibold">By unit</h2>
              {data.by_unit.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No sales in {month && monthLabel(month)}.</p> : (
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-xs text-gray-500">
                    <th className="py-2 text-left font-medium">Unit</th>
                    <th className="px-3 py-2 text-right font-medium">Sales</th>
                    <th className="px-3 py-2 text-right font-medium">Sold</th>
                    <th className="px-3 py-2 text-right font-medium">Revenue</th>
                    <th className="px-3 py-2 text-right font-medium">Avg price</th>
                    <th className="px-3 py-2 text-right font-medium">Gross margin</th>
                    <th className="px-3 py-2 text-right font-medium">Still owed</th>
                    <th className="py-2 text-right font-medium">To our units</th>
                  </tr></thead>
                  <tbody>{data.by_unit.map(r => (
                    <tr key={r.business_unit} className="border-b border-gray-50">
                      <td className="py-2.5 font-medium text-gray-800">{r.business_unit}<div className="text-xs font-normal text-gray-400">{r.customers} customers</div></td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(r.sales)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{qty(r.quantity, r.unit)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{formatCurrency(r.revenue)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-gray-500">{r.average_price ? `${formatCurrency(r.average_price)}/${r.unit}` : '—'}</td>
                      <td className={`px-3 py-2.5 text-right tabular-nums ${r.gross_margin < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{formatCurrency(r.gross_margin)}</td>
                      <td className={`px-3 py-2.5 text-right tabular-nums ${r.on_credit > 0 ? 'text-red-600' : 'text-gray-400'}`}>{formatCurrency(r.on_credit)}</td>
                      <td className="py-2.5 text-right tabular-nums text-gray-500">{r.to_our_units.quantity ? qty(r.to_our_units.quantity, r.unit) : '—'}</td>
                    </tr>))}
                  </tbody>
                </table>
              )}
            </CardContent></Card>

            <div className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-3"><CardContent className="pt-5">
                <h2 className="mb-3 font-semibold">Revenue by day</h2>
                {data.by_day.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No sales.</p> : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.by_day} margin={{ left: -10, right: 8, top: 4 }}>
                        <CartesianGrid vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} tickFormatter={v => String(new Date(v).getDate())} />
                        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} tickFormatter={fmtK} />
                        <Tooltip formatter={(v: number) => [formatCurrency(v), 'Revenue']} labelFormatter={l => new Date(l).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })} />
                        <Bar dataKey="revenue" fill="#780E20" radius={[3, 3, 0, 0]} maxBarSize={22} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent></Card>
              <Card className="lg:col-span-2"><CardContent className="pt-5">
                <h2 className="mb-3 font-semibold">Top customers</h2>
                {data.top_customers.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No named customers.</p> : (
                  <ul className="divide-y divide-gray-50">{data.top_customers.map(c => (
                    <li key={`${c.customer}-${c.business_unit}`} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span className="min-w-0"><span className="block truncate font-medium text-gray-800">{c.customer}</span>
                        <span className="text-xs text-gray-400">{c.business_unit} · {qty(c.quantity, c.unit)}</span></span>
                      <span className="shrink-0 text-right"><span className="block font-semibold tabular-nums">{formatCurrency(c.revenue)}</span>
                        {c.owed > 0 && <span className="text-xs text-red-600">owes {formatCurrency(c.owed)}</span>}</span>
                    </li>))}
                  </ul>
                )}
              </CardContent></Card>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}
