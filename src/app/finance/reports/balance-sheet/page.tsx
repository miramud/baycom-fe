'use client'

/**
 * Statement of financial position at a date, line by line (IFRS line items), for one unit or the
 * company (consolidated: what the units owe each other removed). Read from the general ledger.
 */
import { Fragment, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import api from '@/lib/api-client'
import { UnitPicker, money, todayISO } from '@/components/finance/LedgerBits'

interface Acc { account_id: number | null; code: string; name: string; amount: number }
interface Line { line: string; amount: number; accounts: Acc[] }
interface Section { key: string; heading: string; group: 'assets' | 'equity' | 'liabilities'; lines: Line[]; total: number }
interface SOFP {
  business_unit: { name: string } | null; consolidated: boolean; as_of: string; sections: Section[]
  totals: { assets: number; equity: number; liabilities: number; equity_and_liabilities: number }
  balanced: boolean; intercompany_difference: number
}

const long = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

export default function FinancialPositionPage() {
  const [unit, setUnit] = useState('all')
  const [asOf, setAsOf] = useState(todayISO())
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const { data, isLoading } = useQuery<SOFP>({
    queryKey: ['ledger-sofp', unit, asOf],
    queryFn: () => api.get('finance/ledger/financial-position/', { business_unit: unit, as_of: asOf }),
  })

  const group = (g: Section['group'], title: string, total: number) => (
    <>
      <tr><td colSpan={2} className="pt-5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#780E20]">{title}</td></tr>
      {data!.sections.filter(s => s.group === g).map(sec => (
        <Fragment key={sec.key}>
          <tr><td colSpan={2} className="pt-2 font-semibold text-gray-800">{sec.heading}</td></tr>
          {sec.lines.map(l => {
            const k = `${sec.key}:${l.line}`
            return (
              <Fragment key={k}>
                <tr className="cursor-pointer hover:bg-gray-50" onClick={() => setOpen(o => ({ ...o, [k]: !o[k] }))}>
                  <td className="py-1 pl-4 text-gray-700">
                    <span className="inline-flex items-center gap-1 print:hidden">{open[k] ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}</span> {l.line}
                  </td>
                  <td className="py-1 text-right tabular-nums">{money(l.amount, false)}</td>
                </tr>
                {open[k] && l.accounts.map((a, i) => (
                  <tr key={i} className="text-xs text-gray-500">
                    <td className="pl-10 py-0.5">{a.code} {a.name}</td>
                    <td className="pr-24 text-right tabular-nums">{money(a.amount)}</td>
                  </tr>
                ))}
              </Fragment>
            )
          })}
          <tr className="border-t border-gray-200"><td className="py-1 pl-4 text-gray-600">Total {sec.heading.toLowerCase()}</td>
            <td className="py-1 text-right tabular-nums font-medium">{money(sec.total, false)}</td></tr>
        </Fragment>
      ))}
      <tr className="border-y-2 border-gray-800"><td className="py-2 font-bold">{title === 'Assets' ? 'Total assets' : `Total ${title.toLowerCase()}`}</td>
        <td className="py-2 text-right tabular-nums font-bold">{money(total, false)}</td></tr>
    </>
  )

  return (
    <AppLayout>
      <div className="space-y-5 max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Statement of Financial Position</h1>
            <p className="text-sm text-gray-500">From the general ledger · click a line to see its accounts</p>
          </div>
          <div className="flex items-center gap-2">
            <UnitPicker value={unit} onChange={setUnit} />
            <input type="date" value={asOf} onChange={e => setAsOf(e.target.value)} className="h-10 rounded-lg border border-gray-300 px-2 text-sm" />
            <Button variant="outline" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" />Print</Button>
          </div>
        </div>
        {isLoading || !data ? <div className="py-24 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div> : (
          <div className="bg-white rounded-xl ring-1 ring-gray-200 p-8 print:ring-0 print:p-0">
            <div className="text-center mb-4">
              <p className="font-bold text-lg">Bayscom Energy Limited{data.business_unit ? ` — ${data.business_unit.name}` : ''}</p>
              <p className="font-semibold">Statement of financial position{data.consolidated ? ' (consolidated)' : ''}</p>
              <p className="text-sm text-gray-500">As at {long(data.as_of)} · amounts in Naira</p>
            </div>
            <div className={`mb-4 flex items-center gap-2 rounded-lg px-3 py-2 text-xs print:hidden ${data.balanced ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
              {data.balanced ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              {data.balanced ? 'Balances: assets equal equity and liabilities.'
                : `Does not balance: assets ${money(data.totals.assets, false)}, equity and liabilities ${money(data.totals.equity_and_liabilities, false)}.`}
              {data.consolidated && Number(data.intercompany_difference) !== 0 && (
                <span className="ml-2 font-semibold">Inter-unit balances do not cancel by {money(data.intercompany_difference, false)}: one unit has recorded something the other has not.</span>
              )}
            </div>
            <table className="w-full text-sm">
              <tbody>
                {group('assets', 'Assets', data.totals.assets)}
                {group('equity', 'Equity', data.totals.equity)}
                {group('liabilities', 'Liabilities', data.totals.liabilities)}
                <tr className="border-b-4 border-double border-gray-800"><td className="py-2 font-bold">Total equity and liabilities</td>
                  <td className="py-2 text-right tabular-nums font-bold">{money(data.totals.equity_and_liabilities, false)}</td></tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
