'use client'

/**
 * Statement of profit or loss (IFRS 18): revenue to profit for the period with the required
 * subtotals — operating profit, and profit before financing and income taxes — for one unit or
 * the company (consolidated, inter-unit sales removed). Read from the general ledger.
 */
import { Fragment, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import api from '@/lib/api-client'
import { UnitPicker, money, todayISO } from '@/components/finance/LedgerBits'

interface Line { account_id: number; code: string; name: string; amount: number }
interface Section { key: string; heading: string; category: string; lines: Line[]; total: number }
interface PL {
  business_unit: { name: string } | null; consolidated: boolean; start: string; end: string
  sections: Section[]
  subtotals: { gross_profit: number; operating_profit: number; profit_before_financing_and_income_taxes: number
    profit_before_tax: number; profit_for_the_period: number }
}

const long = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

// Where each subtotal falls, after which section (IFRS 18 order)
const AFTER: Record<string, [keyof PL['subtotals'], string][]> = {
  cost_of_sales: [['gross_profit', 'Gross profit']],
  other_operating_expenses: [['operating_profit', 'Operating profit']],
  investing: [['profit_before_financing_and_income_taxes', 'Profit before financing and income taxes']],
  financing: [['profit_before_tax', 'Profit before tax']],
  income_tax: [['profit_for_the_period', 'Profit for the period']],
}
const COSTS = new Set(['cost_of_sales', 'selling_distribution', 'administrative', 'impairment', 'other_operating_expenses', 'financing', 'income_tax'])
const CATEGORY: Record<string, string> = { operating: 'Operating category', investing: 'Investing category', financing: 'Financing category', income_tax: 'Income taxes' }

export default function ProfitOrLossPage() {
  const today = todayISO()
  const [unit, setUnit] = useState('all')
  const [start, setStart] = useState(`${today.slice(0, 4)}-01-01`)
  const [end, setEnd] = useState(today)
  const { data, isLoading } = useQuery<PL>({
    queryKey: ['ledger-pl', unit, start, end],
    queryFn: () => api.get('finance/ledger/profit-or-loss/', { business_unit: unit, start, end }),
  })
  let lastCategory = ''

  return (
    <AppLayout>
      <div className="space-y-5 max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Statement of Profit or Loss</h1>
            <p className="text-sm text-gray-500">IFRS 18 presentation, from the general ledger</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <UnitPicker value={unit} onChange={setUnit} />
            <input type="date" value={start} onChange={e => setStart(e.target.value)} className="h-10 rounded-lg border border-gray-300 px-2 text-sm" />
            <span className="text-gray-400 text-sm">to</span>
            <input type="date" value={end} onChange={e => setEnd(e.target.value)} className="h-10 rounded-lg border border-gray-300 px-2 text-sm" />
            <Button variant="outline" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" />Print</Button>
          </div>
        </div>

        {isLoading || !data ? <div className="py-24 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div> : (
          <div className="bg-white rounded-xl ring-1 ring-gray-200 p-8 print:ring-0 print:p-0">
            <div className="text-center mb-6">
              <p className="font-bold text-lg">Bayscom Energy Limited{data.business_unit ? ` — ${data.business_unit.name}` : ''}</p>
              <p className="font-semibold">Statement of profit or loss{data.consolidated ? ' (consolidated)' : ''}</p>
              <p className="text-sm text-gray-500">For the period {long(data.start)} to {long(data.end)} · amounts in Naira</p>
            </div>
            <table className="w-full text-sm">
              <tbody>
                {data.sections.map(sec => {
                  const showCat = sec.category !== lastCategory
                  lastCategory = sec.category
                  const sign = COSTS.has(sec.key) ? -1 : 1
                  return (
                    <Fragment key={sec.key}>
                      {showCat && (
                        <tr><td colSpan={2} className="pt-5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#780E20]">{CATEGORY[sec.category]}</td></tr>
                      )}
                      {(sec.lines.length > 0 || sec.key === 'revenue') && (
                        <tr>
                          <td className="py-1.5 font-medium text-gray-800">{sec.heading}</td>
                          <td className="py-1.5 text-right tabular-nums font-medium">{money(sign * sec.total, false)}</td>
                        </tr>
                      )}
                      {sec.lines.map(l => (
                        <tr key={l.account_id} className="text-gray-500">
                          <td className="py-0.5 pl-5 text-xs">{l.code} {l.name}</td>
                          <td className="py-0.5 pr-24 text-right text-xs tabular-nums">{money(sign * l.amount)}</td>
                        </tr>
                      ))}
                      {(AFTER[sec.key] || []).map(([k, label]) => (
                        <tr key={k} className={k === 'profit_for_the_period' ? 'border-y-2 border-gray-800' : 'border-t border-gray-300'}>
                          <td className="py-2 font-bold text-gray-900">{label}</td>
                          <td className="py-2 text-right tabular-nums font-bold">{money(data.subtotals[k], false)}</td>
                        </tr>
                      ))}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
            {data.consolidated && (
              <p className="mt-6 text-xs text-gray-500">Consolidated: sales, purchases and charges between Bayscom&apos;s own units are removed.</p>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
