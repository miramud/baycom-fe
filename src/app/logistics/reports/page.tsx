'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Download, Loader2 } from 'lucide-react'
import { logisticsApi, type MonthlyPL, type ProductBreakdown, type TruckPerformance } from '@/lib/logistics-api'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { FleetPeriodBar, fleetName, useFleetPeriod } from '@/components/logistics/FleetPeriodBar'
import { formatCurrency, formatNumber } from '@/lib/utils'

const n = (v: string | number | undefined | null) => Number(v || 0)
const monthName = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })

const SUM_KEYS = ['bayscom_revenue', 'shafa_revenue', 'month_total_income', 'month_total_expense', 'fuel', 'feeding',
  'admin_charges', 'other_trip', 'trip_expenses', 'maintenance', 'salary', 'bonus', 'general_expenses', 'other_expenses',
  'total_revenue', 'total_expenses', 'net_profit'] as const
type Sums = Record<(typeof SUM_KEYS)[number], number> & { total_trips: number; bayscom_trips: number; shafa_trips: number }

/**
 * The fleet's P&L, laid out like their own monthly sheet: income from Bayscom and from Shafa trips,
 * less trip expenses (fuelling, feeding, admin charges), truck repairs & maintenance, drivers' salary
 * and bonus, and other expenses. Bayscom trucks and Chinese trucks kept apart, by month or by year.
 */
export default function LogisticsReportsPage() {
  const fp = useFleetPeriod({ year: '2026' })
  const { data: months = [], isLoading } = useQuery<MonthlyPL[]>({
    queryKey: ['monthlyPL', fp.params], queryFn: () => logisticsApi.getMonthlyPL(fp.params),
  })
  const { data: trucks = [] } = useQuery<TruckPerformance[]>({
    queryKey: ['truckPerformance', fp.params], queryFn: () => logisticsApi.getTruckPerformance(fp.params),
  })
  const { data: products = [] } = useQuery<ProductBreakdown[]>({
    queryKey: ['productBreakdown', fp.params], queryFn: () => logisticsApi.getProductBreakdown(fp.params),
  })

  const t = useMemo<Sums>(() => {
    const s = Object.fromEntries([...SUM_KEYS, 'total_trips', 'bayscom_trips', 'shafa_trips'].map(k => [k, 0])) as Sums
    for (const m of months) {
      for (const k of SUM_KEYS) s[k] += n((m as any)[k])
      s.total_trips += m.total_trips; s.bayscom_trips += m.bayscom_trips; s.shafa_trips += m.shafa_trips
    }
    return s
  }, [months])

  const exportCsv = () => {
    const rows = [['Month', 'Trips', 'Bayscom trips income', 'Shafa trips income', 'Income held as totals', 'Fuelling', 'Feeding',
      'Admin charges', 'Other trip costs', 'Repairs & maintenance', 'Salary', 'Bonus', 'Other expenses', 'Expense held as totals',
      'Total income', 'Total expenses', 'Net income'],
    ...[...months].reverse().map(m => [m.month, m.total_trips, m.bayscom_revenue, m.shafa_revenue, m.month_total_income, m.fuel,
      m.feeding, m.admin_charges, m.other_trip, m.maintenance, m.salary, m.bonus, m.other_expenses, m.month_total_expense,
      m.total_revenue, m.total_expenses, m.net_profit])]
    const blob = new Blob([rows.map(r => r.map(v => `"${String(v ?? '')}"`).join(',')).join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `Logistics P&L ${fp.label}.csv`
    a.click()
  }

  const margin = t.total_revenue ? (t.net_profit / t.total_revenue) * 100 : 0
  const heldAsTotals = t.month_total_income || t.month_total_expense

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Logistics P&amp;L</h1>
            <p className="text-sm text-gray-500">{fp.label}</p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <FleetPeriodBar fp={fp} />
            <Button variant="outline" onClick={exportCsv} disabled={!months.length}><Download className="mr-2 h-4 w-4" />Export</Button>
          </div>
        </div>

        {isLoading ? <div className="py-20 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" /></div>
          : months.length === 0 ? (
            <Card><CardContent className="py-16 text-center text-sm text-gray-500">No trips or expenses for {fp.label}.</CardContent></Card>
          ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[['Income', formatCurrency(t.total_revenue), `${formatNumber(t.total_trips)} trips`],
                ['Expenses', formatCurrency(t.total_expenses), `${t.total_revenue ? ((t.total_expenses / t.total_revenue) * 100).toFixed(1) : 0}% of income`],
                ['Net income', formatCurrency(t.net_profit), `${margin.toFixed(1)}% margin`],
                ['Shafa trips', formatNumber(t.shafa_trips), `${formatNumber(t.bayscom_trips)} Bayscom trips`]].map(([k, v, sub], i) => (
                <div key={k} className="rounded-2xl bg-white p-5 ring-1 ring-gray-200/70">
                  <p className="text-sm text-gray-500">{k}</p>
                  <p className={`mt-2 text-2xl font-bold tabular-nums ${i === 2 ? (t.net_profit < 0 ? 'text-red-600' : 'text-emerald-700') : 'text-gray-900'}`}>{v}</p>
                  <p className="mt-1 text-xs text-gray-500">{sub}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 xl:grid-cols-5">
              {/* Income statement, as their P&L sheet */}
              <Card className="xl:col-span-2">
                <CardHeader><CardTitle>Income statement</CardTitle></CardHeader>
                <CardContent>
                  <table className="w-full text-sm">
                    <tbody>
                      <Line label={`Income from Bayscom trips (${t.bayscom_trips})`} value={t.bayscom_revenue} />
                      <Line label={`Income from Shafa trips (${t.shafa_trips})`} value={t.shafa_revenue} />
                      {t.month_total_income > 0 && <Line label="Income held as monthly totals" value={t.month_total_income} />}
                      <Line label="Total income" value={t.total_revenue} strong />
                      <tr><td colSpan={2} className="pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-gray-400">Less</td></tr>
                      <Line label="Fuelling" value={t.fuel} indent />
                      <Line label="Feeding" value={t.feeding} indent />
                      <Line label="Admin charges" value={t.admin_charges} indent />
                      {t.other_trip !== 0 && <Line label="Other trip costs" value={t.other_trip} indent />}
                      <Line label="Trip expenses" value={t.trip_expenses} sub />
                      <Line label="Trucks' repairs & maintenance" value={t.maintenance} />
                      <Line label="Drivers' salary & bonus" value={t.general_expenses} />
                      <Line label="Other expenses" value={t.other_expenses} />
                      {t.month_total_expense > 0 && <Line label="Expense held as monthly totals" value={t.month_total_expense} />}
                      <Line label="Total expenses" value={t.total_expenses} strong />
                      <tr className="border-t-2 border-gray-300">
                        <td className="py-3 font-bold">Net income</td>
                        <td className={`py-3 text-right text-lg font-bold tabular-nums ${t.net_profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{formatCurrency(t.net_profit)}</td>
                      </tr>
                    </tbody>
                  </table>
                  {heldAsTotals > 0 && (
                    <p className="mt-3 text-xs text-gray-500">Some 2025 months survive only in the year-end report, so they are held as each truck&apos;s monthly totals, without trip detail.</p>
                  )}
                </CardContent>
              </Card>

              {/* Month by month */}
              <Card className="xl:col-span-3">
                <CardHeader><CardTitle>Month by month</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b text-xs text-gray-500"><tr>
                      <th className="py-2 text-left font-medium">Month</th>
                      <th className="px-2 py-2 text-right font-medium">Trips</th>
                      <th className="px-2 py-2 text-right font-medium">Income</th>
                      <th className="px-2 py-2 text-right font-medium">Trip costs</th>
                      <th className="px-2 py-2 text-right font-medium">Repairs</th>
                      <th className="px-2 py-2 text-right font-medium" title="Drivers' salary and bonus, other expenses, and expenses held as monthly totals">Salary &amp; other</th>
                      <th className="py-2 text-right font-medium">Net</th>
                    </tr></thead>
                    <tbody>{months.map(m => {
                      const tripCosts = n(m.trip_expenses)
                      const rest = n(m.general_expenses) + n(m.other_expenses)
                      return (
                        <tr key={m.month} className="border-b border-gray-50">
                          <td className="py-2 font-medium text-gray-800">{monthName(m.month)}{m.totals_only && <span className="ml-1 text-xs font-normal text-gray-400">(totals)</span>}</td>
                          <td className="px-2 py-2 text-right tabular-nums">{m.total_trips || '—'}</td>
                          <td className="px-2 py-2 text-right tabular-nums">{formatCurrency(n(m.total_revenue))}</td>
                          <td className="px-2 py-2 text-right tabular-nums text-gray-600">{m.totals_only ? '—' : formatCurrency(tripCosts)}</td>
                          <td className="px-2 py-2 text-right tabular-nums text-gray-600">{m.totals_only ? '—' : formatCurrency(n(m.maintenance))}</td>
                          <td className="px-2 py-2 text-right tabular-nums text-gray-600">{formatCurrency(rest + n(m.month_total_expense))}</td>
                          <td className={`py-2 text-right font-semibold tabular-nums ${n(m.net_profit) < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{formatCurrency(n(m.net_profit))}</td>
                        </tr>
                      )
                    })}</tbody>
                  </table>
                </CardContent>
              </Card>
            </div>

            {/* Consolidated truck report */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Trucks consolidated report</CardTitle>
                  <span className="text-xs text-gray-500">Income, expense and balance per truck: {fp.label}</span>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b text-xs text-gray-500"><tr>
                    <th className="py-2 text-left font-medium">S/N</th><th className="px-2 py-2 text-left font-medium">Truck</th>
                    {!fp.fleet && <th className="px-2 py-2 text-left font-medium">Fleet</th>}
                    <th className="px-2 py-2 text-right font-medium">Trips</th><th className="px-2 py-2 text-right font-medium">Total income</th>
                    <th className="px-2 py-2 text-right font-medium">Total expense</th><th className="py-2 text-right font-medium">Balance</th>
                  </tr></thead>
                  <tbody>{[...trucks].sort((a, b) => a.registration_number.localeCompare(b.registration_number)).map((r, i) => (
                    <tr key={r.vehicle_id} className="border-b border-gray-50">
                      <td className="py-2 text-gray-400">{i + 1}</td>
                      <td className="px-2 py-2 font-medium text-gray-900">{r.registration_number}</td>
                      {!fp.fleet && <td className="px-2 py-2 text-gray-500">{fleetName(r.fleet)}</td>}
                      <td className="px-2 py-2 text-right tabular-nums">{r.trips || '—'}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{formatCurrency(n(r.revenue))}</td>
                      <td className="px-2 py-2 text-right tabular-nums text-gray-600">{formatCurrency(n(r.expenses))}</td>
                      <td className={`py-2 text-right font-semibold tabular-nums ${n(r.profit) < 0 ? 'text-red-600' : ''}`}>{formatCurrency(n(r.profit))}</td>
                    </tr>))}
                  </tbody>
                  <tfoot><tr className="font-bold">
                    <td colSpan={fp.fleet ? 3 : 4} className="py-3">Total</td>
                    <td className="px-2 py-3 text-right tabular-nums">{formatCurrency(trucks.reduce((s, r) => s + n(r.revenue), 0))}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{formatCurrency(trucks.reduce((s, r) => s + n(r.expenses), 0))}</td>
                    <td className="py-3 text-right tabular-nums">{formatCurrency(trucks.reduce((s, r) => s + n(r.profit), 0))}</td>
                  </tr></tfoot>
                </table>
                <p className="mt-3 text-xs text-gray-500">
                  Other expenses not charged to a truck are in the income statement, not here. See them under{' '}
                  <Link href="/logistics/fleet-expenses" className="font-medium text-[#780E20] hover:underline">Salaries & other expenses</Link>.
                </p>
              </CardContent>
            </Card>

            {products.length > 0 && (
              <Card>
                <CardHeader><CardTitle>By product carried</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b text-xs text-gray-500"><tr>
                      <th className="py-2 text-left font-medium">Product</th><th className="px-2 py-2 text-right font-medium">Trips</th>
                      <th className="px-2 py-2 text-right font-medium">Income</th><th className="px-2 py-2 text-right font-medium">Trip costs</th>
                      <th className="py-2 text-right font-medium">After trip costs</th>
                    </tr></thead>
                    <tbody>{products.map(p => (
                      <tr key={p.product_code} className="border-b border-gray-50">
                        <td className="py-2 font-medium">{p.product_name || p.product_code}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{p.trips}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{formatCurrency(n(p.revenue))}</td>
                        <td className="px-2 py-2 text-right tabular-nums text-gray-600">{formatCurrency(n(p.expenses))}</td>
                        <td className="py-2 text-right font-semibold tabular-nums">{formatCurrency(n(p.profit))}</td>
                      </tr>))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}

function Line({ label, value, strong, indent, sub }: { label: string; value: number; strong?: boolean; indent?: boolean; sub?: boolean }) {
  return (
    <tr className={strong ? 'border-t border-gray-200' : ''}>
      <td className={`py-1.5 ${indent ? 'pl-4 text-gray-600' : ''} ${strong ? 'font-semibold' : ''} ${sub ? 'italic text-gray-700' : ''}`}>{label}</td>
      <td className={`py-1.5 text-right tabular-nums ${strong ? 'font-semibold' : ''} ${indent ? 'text-gray-600' : ''} ${sub ? 'italic' : ''}`}>{formatCurrency(value)}</td>
    </tr>
  )
}
