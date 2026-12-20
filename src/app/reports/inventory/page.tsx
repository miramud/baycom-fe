'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { MonthStepper, monthLabel, useReportMonth } from '@/components/reports/ReportPeriod'
import api from '@/lib/api-client'
import { formatCurrency, formatNumber } from '@/lib/utils'

interface InventoryReport {
  on_hand: { business_unit: string; product: string; unit: string; quantity: number; value: number; average_cost: number | null }[]
  total_value: number
  movement: {
    business_unit: string; unit: string; opening: number; received: number; sold: number; sent_out: number
    lost_delivering: number; closing: number
    last_count: { date: string; counted: number; book: number; gap: number } | null
  }[]
}

const q = (v: number, unit: string) => (v ? `${formatNumber(Math.round(v))} ${unit}` : '—')

/** What each unit holds now, what it is worth, and how its stock moved in the month. */
export default function InventoryReportsPage() {
  const { month, setMonth, thisMonth } = useReportMonth()
  const { data, isLoading } = useQuery<InventoryReport>({
    queryKey: ['report-inventory', month],
    queryFn: () => api.get('reports/inventory/', { month }),
    enabled: !!month,
  })

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/reports" className="rounded-lg p-2 hover:bg-gray-100" aria-label="Back to reports"><ArrowLeft className="h-5 w-5" /></Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
            <p className="text-sm text-gray-500">Stock each unit holds and what it cost, and how it moved in the month.</p>
          </div>
          <div className="ml-auto">{month && <MonthStepper month={month} setMonth={setMonth} thisMonth={thisMonth} />}</div>
        </div>

        {!data || isLoading ? <div className="py-20 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" /></div> : (
          <>
            <Card><CardContent className="overflow-x-auto pt-5">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="font-semibold">Stock on hand now</h2>
                <span className="text-sm text-gray-500">Worth <span className="font-semibold text-gray-900">{formatCurrency(data.total_value)}</span> at what it cost</span>
              </div>
              {data.on_hand.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No stock held.</p> : (
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-xs text-gray-500">
                    <th className="py-2 text-left font-medium">Unit</th><th className="px-3 py-2 text-left font-medium">Product</th>
                    <th className="px-3 py-2 text-right font-medium">Quantity</th><th className="px-3 py-2 text-right font-medium">Average cost</th>
                    <th className="py-2 text-right font-medium">Value</th>
                  </tr></thead>
                  <tbody>{data.on_hand.map(r => (
                    <tr key={`${r.business_unit}-${r.product}`} className="border-b border-gray-50">
                      <td className="py-2.5 font-medium text-gray-800">{r.business_unit}</td>
                      <td className="px-3 py-2.5 text-gray-600">{r.product}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{q(r.quantity, r.unit)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-gray-500">{r.average_cost ? `${formatCurrency(r.average_cost)}/${r.unit}` : '—'}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">{formatCurrency(r.value)}</td>
                    </tr>))}
                  </tbody>
                </table>
              )}
            </CardContent></Card>

            <Card><CardContent className="overflow-x-auto pt-5">
              <h2 className="mb-3 font-semibold">Movement in {month && monthLabel(month)}</h2>
              {data.movement.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No stock moved this month.</p> : (
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-xs text-gray-500">
                    <th className="py-2 text-left font-medium">Unit</th>
                    <th className="px-3 py-2 text-right font-medium">Opening</th><th className="px-3 py-2 text-right font-medium">Received</th>
                    <th className="px-3 py-2 text-right font-medium">Sold</th><th className="px-3 py-2 text-right font-medium">Sent to units</th>
                    <th className="px-3 py-2 text-right font-medium">Lost delivering</th><th className="px-3 py-2 text-right font-medium">Closing (book)</th>
                    <th className="py-2 text-right font-medium">Last count</th>
                  </tr></thead>
                  <tbody>{data.movement.map(m => (
                    <tr key={m.business_unit} className="border-b border-gray-50">
                      <td className="py-2.5 font-medium text-gray-800">{m.business_unit}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{q(m.opening, m.unit)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700">{m.received ? `+${q(m.received, m.unit)}` : '—'}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{m.sold ? `−${q(m.sold, m.unit)}` : '—'}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{m.sent_out ? `−${q(m.sent_out, m.unit)}` : '—'}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-red-600">{m.lost_delivering ? `−${q(m.lost_delivering, m.unit)}` : '—'}</td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{q(m.closing, m.unit) === '—' ? `0 ${m.unit}` : q(m.closing, m.unit)}</td>
                      <td className="py-2.5 text-right text-xs">
                        {m.last_count ? <>
                          <span className="tabular-nums">{q(m.last_count.counted, m.unit)}</span>
                          <span className="block text-gray-400">{new Date(`${m.last_count.date}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
                            {Math.abs(m.last_count.gap) >= 1 && <span className={m.last_count.gap > 0 ? ' text-red-600' : ' text-emerald-700'}> · {m.last_count.gap > 0 ? `${formatNumber(Math.round(m.last_count.gap))} ${m.unit} below book` : `${formatNumber(Math.round(-m.last_count.gap))} ${m.unit} above book`}</span>}</span>
                        </> : <span className="text-gray-400">not counted</span>}
                      </td>
                    </tr>))}
                  </tbody>
                </table>
              )}
            </CardContent></Card>
          </>
        )}
      </div>
    </AppLayout>
  )
}
