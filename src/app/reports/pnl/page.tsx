'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { ArrowLeft, Loader2, PieChart } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'

interface UnitRow {
  unit: string; code: string; activity_type: string
  revenue: number; cost_of_goods: number; gross_profit: number; expenses: number; net_profit: number
}
interface Exec {
  period?: { start: string; end: string; label: string }
  unit_performance: UnitRow[]
}

const monthBounds = (m: string) => {
  const [y, mo] = m.split('-').map(Number)
  return { from: `${m}-01`, to: `${m}-${String(new Date(y, mo, 0).getDate()).padStart(2, '0')}` }
}

/**
 * Profit & loss by business unit: the same figures as the dashboard's "Profit by unit"
 * (one P&L for the whole app), for any period.
 */
export default function PnlReportsPage() {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [params, setParams] = useState<{ date_from: string; date_to: string } | null>(null)

  // Open on the latest month with sales
  const { data: latest } = useQuery<{ latest_sales_month?: string | null }>({
    queryKey: ['finance-summary-latest'],
    queryFn: () => api.get('finance/summary/'),
    staleTime: 5 * 60_000,
  })
  useEffect(() => {
    if (params || latest === undefined) return
    const now = new Date()
    const { from, to } = monthBounds(latest.latest_sales_month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)
    setDateFrom(from); setDateTo(to); setParams({ date_from: from, date_to: to })
  }, [latest, params])

  const { data, isFetching } = useQuery<Exec>({
    queryKey: ['report-unit-pnl', params],
    queryFn: () => api.get('reports/executive-dashboard/', params!),
    enabled: !!params,
  })

  const rows = data?.unit_performance ?? []
  const total = rows.reduce((t, r) => ({
    revenue: t.revenue + r.revenue, cost_of_goods: t.cost_of_goods + r.cost_of_goods, gross_profit: t.gross_profit + r.gross_profit,
    expenses: t.expenses + r.expenses, net_profit: t.net_profit + r.net_profit,
  }), { revenue: 0, cost_of_goods: 0, gross_profit: 0, expenses: 0, net_profit: 0 })
  const margin = (r: { revenue: number; net_profit: number }) => (r.revenue ? `${((r.net_profit / r.revenue) * 100).toFixed(1)}%` : '—')

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/reports" className="rounded-lg p-2 hover:bg-gray-100" aria-label="Back to reports"><ArrowLeft className="h-5 w-5" /></Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">P&amp;L by business unit</h1>
            <p className="text-sm text-gray-500">What each unit sold, what it cost and what it kept. The same figures as the dashboard.</p>
          </div>
        </div>

        <Card><CardContent className="flex flex-wrap items-end gap-3 pt-5">
          <label className="text-sm text-gray-600">From<Input type="date" className="mt-1 w-44" value={dateFrom} onChange={e => setDateFrom(e.target.value)} /></label>
          <label className="text-sm text-gray-600">To<Input type="date" className="mt-1 w-44" value={dateTo} onChange={e => setDateTo(e.target.value)} /></label>
          <Button onClick={() => dateFrom && dateTo && setParams({ date_from: dateFrom, date_to: dateTo })} loading={isFetching}>
            <PieChart className="mr-2 h-4 w-4" />Show
          </Button>
          {data?.period?.label && <span className="ml-auto text-sm text-gray-500">{data.period.label}</span>}
        </CardContent></Card>

        <Card><CardContent className="overflow-x-auto pt-5">
          {!data ? <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" /></div>
            : rows.length === 0 ? <p className="py-10 text-center text-sm text-gray-500">No unit sold anything in this period.</p> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-gray-500">
                  <th className="py-2 text-left font-medium">Unit</th>
                  <th className="px-3 py-2 text-right font-medium">Revenue</th>
                  <th className="px-3 py-2 text-right font-medium">Cost of goods</th>
                  <th className="px-3 py-2 text-right font-medium">Gross profit</th>
                  <th className="px-3 py-2 text-right font-medium">Expenses</th>
                  <th className="px-3 py-2 text-right font-medium">Net profit</th>
                  <th className="py-2 text-right font-medium">Margin</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.code} className="border-b border-gray-50">
                    <td className="py-2.5 font-medium text-gray-800">{r.unit}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(r.revenue)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-gray-500">{formatCurrency(r.cost_of_goods)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(r.gross_profit)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-gray-500">{formatCurrency(r.expenses)}</td>
                    <td className={`px-3 py-2.5 text-right font-semibold tabular-nums ${r.net_profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{formatCurrency(r.net_profit)}</td>
                    <td className="py-2.5 text-right tabular-nums text-gray-500">{margin(r)}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="py-3">All units</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(total.revenue)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(total.cost_of_goods)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(total.gross_profit)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(total.expenses)}</td>
                  <td className={`px-3 py-3 text-right tabular-nums ${total.net_profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{formatCurrency(total.net_profit)}</td>
                  <td className="py-3 text-right tabular-nums">{margin(total)}</td>
                </tr>
              </tbody>
            </table>
          )}
          {rows.length > 0 && (
            <p className="mt-4 text-xs text-gray-500">
              Sales between our own units are counted in the unit that made them. For the LPG business as one (Kuchikau, the truck and Garki), see the{' '}
              <Link href="/reports/lpg-business" className="font-medium text-[#780E20] hover:underline">LPG business P&amp;L</Link>.
            </p>
          )}
        </CardContent></Card>
      </div>
    </AppLayout>
  )
}
