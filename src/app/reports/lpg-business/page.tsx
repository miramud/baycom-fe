'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Flame, Loader2 } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import api from '@/lib/api-client'
import { formatNumber } from '@/lib/utils'

type Money = number
interface Unit {
  business_unit: string; role: 'storage' | 'wholesale' | 'retail'; kg_sold: number
  revenue: Money; cost_of_sales: Money; gross_margin: Money; accessories: { revenue: Money; cost: Money; margin: Money }
  shortage_value: Money; expenses: Money; memo_expenses: Money; net_profit: Money; uncosted_volume: number
}
interface Month {
  year: number; month: number; units: Unit[]; between_units: { value: Money; cost: Money }
  gas: { revenue: Money; cost: Money; margin: Money }; accessories: { revenue: Money; cost: Money; margin: Money }
  revenue: Money; cost_of_sales: Money; gross_margin: Money; shortage_value: Money
  expenses: { label: string; amount: Money; by_unit: Record<string, Money> }[]
  total_expenses: Money; memo_expenses: Money; unit_expenses: Money; net_profit: Money; uncosted_volume: number
}
interface Year {
  year: number
  months: { month: number; revenue: Money; gross_margin: Money; total_expenses: Money; memo_expenses: Money
    shortage_value: Money; net_profit: Money; kg_sold: number }[]
  totals: Record<string, Money>
}

const n = (v: unknown) => Number(v ?? 0)
const naira = (v: unknown) => { const x = n(v); return x === 0 ? '—' : `${x < 0 ? '−' : ''}₦${formatNumber(Math.round(Math.abs(x)))}` }
const less = (v: unknown) => (n(v) ? `− ${naira(v)}` : '—')
const kg = (v: unknown) => `${formatNumber(Math.round(n(v)))} kg`
const perKg = (value: unknown, q: unknown) => n(q) ? `₦${formatNumber(Math.round(n(value) / n(q)))}/kg` : ''
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const ROLE = { storage: 'Storage — buys from the supplier, hands gas over at cost', wholesale: 'The truck — sells to the dealers (wholesale)', retail: 'Garki — sells at the pumps (retail)' }

/**
 * The LPG business as one: Kuchikau stores, the truck sells to dealers, Garki sells at the pumps.
 * Built from each unit's own Month Report P&L; gas moved between them is not revenue.
 */
export default function LpgBusinessPnl() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState<number | null>(null)

  const { data: yr, isLoading: yl } = useQuery<Year>({
    queryKey: ['lpg-business', year],
    queryFn: () => api.get('reports/operations/lpg-business/', { year }),
  })
  const latest = yr?.months.filter(m => n(m.revenue) || n(m.total_expenses)).at(-1)?.month
  const m = month ?? latest ?? null
  const { data, isLoading } = useQuery<Month>({
    queryKey: ['lpg-business', year, m],
    queryFn: () => api.get('reports/operations/lpg-business/', { year, month: m }),
    enabled: !!m,
  })
  const sellers = data?.units.filter(u => u.role !== 'storage') ?? []

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Flame className="w-8 h-8 text-[#D6892E]" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">LPG business P&amp;L</h1>
              <p className="text-sm text-gray-500">Kuchikau, the truck and Garki as one business: gas is costed at what the supplier was paid and profit is made where it is sold</p>
            </div>
          </div>
          <div className="flex items-center rounded-lg border border-gray-300 bg-white">
            <button className="p-2" onClick={() => { setYear(year - 1); setMonth(null) }} aria-label="Previous year"><ChevronLeft className="w-4 h-4" /></button>
            <span className="px-2 text-sm font-medium w-16 text-center">{year}</span>
            <button className="p-2" onClick={() => { setYear(year + 1); setMonth(null) }} aria-label="Next year"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>

        {/* The year, month by month — pick one */}
        <Card><CardContent className="pt-5 overflow-x-auto">
          {yl || !yr ? <div className="py-6 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-gray-400" /></div> : (
            <table className="w-full text-sm">
              <thead><tr className="text-xs text-gray-500 border-b">
                <th className="text-left py-2">Month</th><th className="text-right">Kg sold</th><th className="text-right">Sales</th>
                <th className="text-right">Gross margin</th><th className="text-right">Losses</th><th className="text-right">Expenses</th>
                <th className="text-right">of which memos</th><th className="text-right font-semibold">Net profit</th></tr></thead>
              <tbody>
                {yr.months.map(r => (
                  <tr key={r.month} onClick={() => setMonth(r.month)}
                    className={`border-b cursor-pointer hover:bg-gray-50 ${r.month === m ? 'bg-amber-50 font-medium' : ''}`}>
                    <td className="py-1.5">{MONTHS[r.month - 1]}</td>
                    <td className="text-right font-mono">{n(r.kg_sold) ? formatNumber(Math.round(n(r.kg_sold))) : '—'}</td>
                    <td className="text-right font-mono">{naira(r.revenue)}</td>
                    <td className="text-right font-mono">{naira(r.gross_margin)}</td>
                    <td className="text-right font-mono text-gray-500">{naira(r.shortage_value)}</td>
                    <td className="text-right font-mono text-gray-500">{naira(r.total_expenses)}</td>
                    <td className="text-right font-mono text-gray-400">{naira(r.memo_expenses)}</td>
                    <td className={`text-right font-mono font-semibold ${n(r.net_profit) < 0 ? 'text-red-600' : ''}`}>{naira(r.net_profit)}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="py-2">Year</td><td />
                  <td className="text-right font-mono">{naira(yr.totals.revenue)}</td>
                  <td className="text-right font-mono">{naira(yr.totals.gross_margin)}</td>
                  <td className="text-right font-mono">{naira(yr.totals.shortage_value)}</td>
                  <td className="text-right font-mono">{naira(yr.totals.total_expenses)}</td>
                  <td className="text-right font-mono">{naira(yr.totals.memo_expenses)}</td>
                  <td className={`text-right font-mono ${n(yr.totals.net_profit) < 0 ? 'text-red-600' : ''}`}>{naira(yr.totals.net_profit)}</td>
                </tr>
              </tbody>
            </table>
          )}
        </CardContent></Card>

        {m && (isLoading || !data ? <div className="py-10 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div> : (
          <div className="grid lg:grid-cols-5 gap-5">
            {/* The statement */}
            <Card className="lg:col-span-3">
              <CardHeader><CardTitle>{MONTHS[m - 1]} {year}</CardTitle></CardHeader>
              <CardContent className="text-sm">
                {sellers.map(u => (
                  <div key={u.business_unit} className="flex justify-between py-1">
                    <span>Gas sold — {u.role === 'wholesale' ? 'to the dealers (wholesale)' : 'at the pumps (retail)'}
                      <span className="text-xs text-gray-500"> · {kg(u.kg_sold)} {perKg(u.revenue - u.accessories.revenue, u.kg_sold)}</span></span>
                    <span className="font-mono">{naira(u.revenue - u.accessories.revenue)}</span>
                  </div>
                ))}
                <div className="flex justify-between py-1"><span>Accessories sold (Garki)</span><span className="font-mono">{naira(data.accessories.revenue)}</span></div>
                <div className="flex justify-between py-1 border-t font-medium"><span>Sales</span><span className="font-mono">{naira(data.revenue)}</span></div>
                <div className="flex justify-between py-1 text-gray-600"><span>Cost of the gas sold (FIFO: what the supplier was paid)</span><span className="font-mono">{less(data.gas.cost)}</span></div>
                <div className="flex justify-between py-1 text-gray-600"><span>Cost of the accessories sold</span><span className="font-mono">{less(data.accessories.cost)}</span></div>
                <div className="flex justify-between py-1 border-t font-medium"><span>Gross margin</span><span className="font-mono">{naira(data.gross_margin)}</span></div>
                <div className="flex justify-between py-1 text-gray-600"><span>Losses found at counts (at cost)</span><span className="font-mono">{less(data.shortage_value)}</span></div>
                <div className="pt-2 pb-1 text-xs font-semibold text-gray-500 uppercase">Expenses</div>
                {data.expenses.length === 0 && <div className="py-1 text-gray-500">None this month</div>}
                {data.expenses.map(e => (
                  <div key={e.label} className="flex justify-between py-0.5 text-gray-600">
                    <span>{e.label}<span className="text-xs text-gray-400"> · {Object.keys(e.by_unit).join(', ')}</span></span>
                    <span className="font-mono">{less(e.amount)}</span>
                  </div>
                ))}
                {n(data.memo_expenses) > 0 && <div className="text-xs text-gray-500 py-1">Of these, {naira(data.memo_expenses)} were memos HQ paid; {naira(data.unit_expenses)} the units&apos; own.</div>}
                <div className={`flex justify-between py-2 mt-1 border-t-2 text-base font-bold ${n(data.net_profit) < 0 ? 'text-red-600' : ''}`}>
                  <span>Net profit</span><span className="font-mono">{naira(data.net_profit)}</span></div>
                {n(data.between_units.value) > 0 && <p className="text-xs text-gray-500">Gas moved between the units ({naira(data.between_units.value)}, at cost) is not counted as a sale.</p>}
                {n(data.uncosted_volume) > 0 && <p className="text-xs text-red-600">{kg(data.uncosted_volume)} sold without a cost: the margin on it is not counted.</p>}
              </CardContent>
            </Card>

            {/* Each unit's part, from its own Month Report */}
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Each unit&apos;s part</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                {data.units.map(u => (
                  <div key={u.business_unit} className="rounded-xl border p-3">
                    <div className="font-semibold">{u.business_unit}</div>
                    <div className="text-xs text-gray-500 mb-2">{ROLE[u.role]}</div>
                    {u.role === 'storage' ? (
                      <div className="flex justify-between"><span className="text-gray-600">Expenses</span><span className="font-mono">{naira(u.expenses)}</span></div>
                    ) : (<>
                      <div className="flex justify-between"><span className="text-gray-600">Sold</span><span className="font-mono">{kg(u.kg_sold)} · {naira(u.revenue)}</span></div>
                      <div className="flex justify-between"><span className="text-gray-600">Margin over cost</span>
                        <span className={`font-mono ${n(u.gross_margin) < 0 ? 'text-red-600' : ''}`}>{naira(u.gross_margin)} {perKg(u.gross_margin, u.kg_sold)}</span></div>
                      <div className="flex justify-between"><span className="text-gray-600">Expenses</span><span className="font-mono">{naira(u.expenses)}</span></div>
                    </>)}
                    <div className="flex justify-between border-t mt-1 pt-1 font-medium"><span>Net</span>
                      <span className={`font-mono ${n(u.net_profit) < 0 ? 'text-red-600' : ''}`}>{naira(u.net_profit)}</span></div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        ))}
      </div>
    </AppLayout>
  )
}
