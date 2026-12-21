'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Loader2, Plus } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import type { Retirement } from '@/components/memo/RetirementSheet'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'

const TONE: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700', submitted: 'bg-amber-50 text-amber-800', pending_review: 'bg-amber-50 text-amber-800',
  reviewed: 'bg-amber-50 text-amber-800', approved: 'bg-emerald-50 text-emerald-800', rejected: 'bg-red-50 text-red-700',
}
const month = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })

/**
 * Imprest: request a float by memo, retire what was spent, then ask for it to be replenished.
 */
export default function ImprestPage() {
  const { data: memos, isLoading: l1 } = useQuery<any>({ queryKey: ['memos', 'imprest'], queryFn: () => api.get('memos/', { memo_type: 'imprest', page_size: 50 }) })
  const { data: rets, isLoading: l2 } = useQuery<any>({ queryKey: ['retirements'], queryFn: () => api.get('imprest-retirements/', { page_size: 50 }) })
  const imprests: any[] = memos?.results ?? []
  const retirements: Retirement[] = rets?.results ?? []

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Imprest</h1>
            <p className="text-sm text-gray-500">The float is requested by memo, retired with the list of expenses, then replenished.</p>
          </div>
          <Link href="/procurement/memos/create?type=imprest" className="ml-auto">
            <Button className="bg-[#780E20] hover:bg-[#5f0b19]"><Plus className="mr-1 h-4 w-4" />Request imprest</Button>
          </Link>
        </div>

        <ol className="grid gap-3 text-sm sm:grid-cols-3">
          {[['1. Request', 'Raise an imprest memo. It is reviewed, approved and paid like any memo.'],
            ['2. Retire', 'Open the approved memo and list what was spent: truck, item, quantity, price.'],
            ['3. Replenish', 'Once finance approves the retirement, ask for what was spent to be topped up.']].map(([t, d]) => (
            <li key={t} className="rounded-xl bg-white p-4 ring-1 ring-gray-200/70"><p className="font-semibold text-gray-900">{t}</p><p className="mt-1 text-gray-500">{d}</p></li>
          ))}
        </ol>

        <Card>
          <CardHeader><CardTitle>Imprest requests</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            {l1 ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-gray-400" /> : imprests.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">No imprest requested yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="border-b text-xs text-gray-500"><tr>
                  <th className="py-2 text-left font-medium">Memo</th><th className="px-3 py-2 text-left font-medium">Title</th>
                  <th className="px-3 py-2 text-left font-medium">Raised</th><th className="px-3 py-2 text-left font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr></thead>
                <tbody>{imprests.map(m => (
                  <tr key={m.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2.5"><Link href={`/procurement/memos/${m.id}`} className="font-medium text-[#780E20] hover:underline">{m.memo_number}</Link></td>
                    <td className="px-3 py-2.5 text-gray-700">{m.title}</td>
                    <td className="px-3 py-2.5 text-gray-500">{month(m.created_at)}</td>
                    <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[m.status] || TONE.draft}`}>{m.status_display || m.status}</span></td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{formatCurrency(Number(m.total_amount))}</td>
                  </tr>))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Retirements</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            {l2 ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-gray-400" /> : retirements.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">Nothing retired yet. Retire from an approved imprest memo.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="border-b text-xs text-gray-500"><tr>
                  <th className="py-2 text-left font-medium">Retirement</th><th className="px-3 py-2 text-left font-medium">Month</th>
                  <th className="px-3 py-2 text-left font-medium">Imprest</th><th className="px-3 py-2 text-left font-medium">Status</th>
                  <th className="px-3 py-2 text-left font-medium">Replenished by</th><th className="py-2 text-right font-medium">Spent</th>
                </tr></thead>
                <tbody>{retirements.map(r => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2.5"><Link href={`/procurement/imprest/${r.id}`} className="font-medium text-[#780E20] hover:underline">{r.number}</Link></td>
                    <td className="px-3 py-2.5 text-gray-600">{month(r.period)}</td>
                    <td className="px-3 py-2.5 text-gray-600">{r.imprest_number}</td>
                    <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[r.status]}`}>{r.status_display}</span></td>
                    <td className="px-3 py-2.5 text-gray-500">{r.replenishment_number || '—'}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{formatCurrency(Number(r.total_amount))}</td>
                  </tr>))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
