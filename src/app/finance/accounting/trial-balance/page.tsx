'use client'

/** Trial balance at a date: every account with a balance, debit or credit, for one unit or consolidated. */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { AlertTriangle, CheckCircle2, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import api from '@/lib/api-client'
import { UnitPicker, money, todayISO } from '@/components/finance/LedgerBits'

interface Row { account_id: number; code: string; name: string; section: string; debit: number; credit: number }
interface TB { business_unit: { name: string } | null; consolidated: boolean; as_of: string; rows: Row[]
  total_debit: number; total_credit: number; balanced: boolean; intercompany_difference: number }

export default function TrialBalancePage() {
  const [unit, setUnit] = useState('all')
  const [asOf, setAsOf] = useState(todayISO())
  const { data, isLoading } = useQuery<TB>({
    queryKey: ['ledger-tb', unit, asOf],
    queryFn: () => api.get('finance/ledger/trial-balance/', { business_unit: unit, as_of: asOf }),
  })

  return (
    <AppLayout>
      <div className="space-y-5 max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Trial Balance</h1>
            <p className="text-sm text-gray-500">Every account&apos;s balance from the general ledger</p>
          </div>
          <div className="flex items-center gap-2">
            <UnitPicker value={unit} onChange={setUnit} />
            <input type="date" value={asOf} onChange={e => setAsOf(e.target.value)} className="h-10 rounded-lg border border-gray-300 px-2 text-sm" />
            <Button variant="outline" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" />Print</Button>
          </div>
        </div>
        {isLoading || !data ? <div className="py-24 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div> : (
          <div className="bg-white rounded-xl ring-1 ring-gray-200 p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">Bayscom Energy Limited{data.business_unit ? ` — ${data.business_unit.name}` : ' (consolidated)'} · as at {data.as_of}</p>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${data.balanced ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                {data.balanced ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                {data.balanced ? 'Debits equal credits' : 'Debits and credits differ'}
              </span>
            </div>
            {data.rows.length === 0 ? (
              <p className="py-12 text-center text-sm text-gray-500">Nothing posted yet. Start with each unit&apos;s opening balances from Sage (Accounting → Opening Balances).</p>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-300 text-left text-xs uppercase text-gray-500">
                  <th className="py-2 w-24">Code</th><th>Account</th><th className="text-right w-44">Debit</th><th className="text-right w-44">Credit</th></tr></thead>
                <tbody>
                  {data.rows.map(r => (
                    <tr key={r.account_id} className="border-b border-gray-100">
                      <td className="py-1.5 font-mono text-xs text-gray-500">{r.code}</td><td>{r.name}</td>
                      <td className="text-right tabular-nums">{money(r.debit)}</td><td className="text-right tabular-nums">{money(r.credit)}</td>
                    </tr>
                  ))}
                  <tr className="border-y-2 border-gray-800 font-bold"><td /><td className="py-2">Total</td>
                    <td className="text-right tabular-nums">{money(data.total_debit, false)}</td><td className="text-right tabular-nums">{money(data.total_credit, false)}</td></tr>
                </tbody>
              </table>
            )}
            {data.consolidated && Number(data.intercompany_difference) !== 0 && (
              <p className="mt-3 text-xs text-red-700">Inter-unit balances do not cancel by {money(data.intercompany_difference, false)}.</p>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
