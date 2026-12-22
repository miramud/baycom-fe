'use client'

/** The chart of accounts, grouped as the IFRS statements read: each account shows the line it adds to. */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Loader2, Search } from 'lucide-react'
import api from '@/lib/api-client'

interface Account { id: number; code: string; name: string; type: string; ifrs_line: string; intercompany: boolean
  contra: boolean; sage_code: string; business_unit: string | null }
interface Section { key: string; statement: string; group: string; heading: string; accounts: Account[] }

export default function ChartOfAccountsPage() {
  const [q, setQ] = useState('')
  const { data, isLoading } = useQuery<{ sections: Section[] }>({ queryKey: ['ledger-chart'], queryFn: () => api.get('finance/ledger/chart/') })
  const match = (a: Account) => !q || `${a.code} ${a.name} ${a.ifrs_line} ${a.sage_code}`.toLowerCase().includes(q.toLowerCase())
  const statement = (s: string) => s === 'sofp' ? 'Statement of financial position' : s === 'pl' ? 'Statement of profit or loss' : ''
  let last = ''

  return (
    <AppLayout>
      <div className="space-y-5 max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Chart of Accounts</h1>
            <p className="text-sm text-gray-500">One chart for every unit; each entry carries its unit, so each unit has its own books and the company&apos;s are all of them together.</p>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search code, name, line…"
              className="h-10 w-64 rounded-lg border border-gray-300 pl-9 pr-3 text-sm" />
          </div>
        </div>
        {isLoading || !data ? <div className="py-24 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div> : (
          <div className="bg-white rounded-xl ring-1 ring-gray-200 p-6 space-y-1">
            {data.sections.map(sec => {
              const rows = sec.accounts.filter(match)
              if (!rows.length) return null
              const head = statement(sec.statement) !== last ? statement(sec.statement) : ''
              last = statement(sec.statement)
              return (
                <div key={sec.key}>
                  {head && <p className="pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#780E20]">{head}</p>}
                  <p className="pt-2 pb-1 font-semibold text-gray-800">{sec.heading}</p>
                  <table className="w-full text-sm">
                    <tbody>
                      {rows.map(a => (
                        <tr key={a.id} className="border-b border-gray-100">
                          <td className="py-1.5 w-24 font-mono text-xs text-gray-500">{a.code}</td>
                          <td className="py-1.5">
                            {a.name}
                            {a.intercompany && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">between units · removed on consolidation</span>}
                            {a.contra && <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600">reduces its line</span>}
                          </td>
                          <td className="py-1.5 text-xs text-gray-500 w-64">{a.ifrs_line}</td>
                          <td className="py-1.5 text-xs text-gray-400 w-28 text-right">{a.sage_code ? `Sage ${a.sage_code}` : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
