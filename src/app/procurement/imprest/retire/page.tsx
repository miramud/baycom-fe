'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/Toast'
import { RetirementSheetEditor, blankLine, type Retirement, type RetirementLine } from '@/components/memo/RetirementSheet'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { formatCurrency } from '@/lib/utils'

export default function RetirePage() {
  return <Suspense fallback={null}><RetireForm /></Suspense>
}

const thisMonth = () => new Date().toISOString().slice(0, 7)

/** Retire an approved imprest: the list of what the money was spent on, as on the retirement sheet. */
function RetireForm() {
  const router = useRouter()
  const imprestId = useSearchParams().get('imprest')
  const { addToast } = useToast()
  const [period, setPeriod] = useState(thisMonth())
  const [fleet, setFleet] = useState('main')
  const [notes, setNotes] = useState('')
  const [lines, setLinesState] = useState<RetirementLine[]>([blankLine(`${thisMonth()}-01`)])
  const [saving, setSaving] = useState(false)
  const setLines = (fn: (prev: RetirementLine[]) => RetirementLine[]) => setLinesState(fn)

  const { data: memo } = useQuery<any>({
    queryKey: ['memo', imprestId], queryFn: () => api.get(`memos/${imprestId}/`), enabled: !!imprestId,
  })

  const save = async (submit: boolean) => {
    const filled = lines.filter(l => l.description.trim() || Number(l.amount))
    if (!filled.length) { addToast({ type: 'error', title: 'Nothing to retire', message: 'Add what the money was spent on.' }); return }
    setSaving(true)
    try {
      const r = await api.post<Retirement>('imprest-retirements/', {
        imprest: Number(imprestId), period, fleet, notes,
        lines: filled.map(l => ({ ...l, amount: l.amount || '0' })),
      })
      if (submit) await api.post(`imprest-retirements/${r.id}/submit/`)
      addToast({ type: 'success', title: submit ? 'Retirement submitted' : 'Retirement saved',
        message: `${r.number}: ${formatCurrency(Number(r.total_amount))}${submit ? ', sent for approval.' : ' saved as a draft.'}` })
      router.push(`/procurement/imprest/${r.id}`)
    } catch (e) {
      addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e, 'Could not save the retirement.') })
    } finally { setSaving(false) }
  }

  if (!imprestId) return <AppLayout><p className="py-20 text-center text-gray-500">Open this from an approved imprest memo.</p></AppLayout>

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link href={`/procurement/memos/${imprestId}`} className="rounded-lg p-2 hover:bg-gray-100" aria-label="Back to the imprest"><ArrowLeft className="h-5 w-5" /></Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Retire imprest</h1>
            <p className="text-sm text-gray-500">
              {memo ? <>{memo.memo_number} · {memo.business_unit_name} · advanced {formatCurrency(Number(memo.total_amount))}, {formatCurrency(Number(memo.imprest?.left ?? 0))} left to retire</> : <Loader2 className="inline h-4 w-4 animate-spin" />}
            </p>
          </div>
        </div>

        <Card><CardContent className="space-y-5 pt-5">
          <div className="flex flex-wrap gap-4">
            <label className="text-sm text-gray-600">Month spent
              <input type="month" value={period} onChange={e => setPeriod(e.target.value)} className="mt-1 block h-9 rounded-md border border-gray-300 px-2 text-sm" />
            </label>
            <label className="text-sm text-gray-600">Other expenses go to
              <select value={fleet} onChange={e => setFleet(e.target.value)} className="mt-1 block h-9 rounded-md border border-gray-300 bg-white px-2 text-sm">
                <option value="main">Bayscom trucks</option>
                <option value="chinese">Chinese trucks</option>
              </select>
            </label>
          </div>
          <RetirementSheetEditor lines={lines} setLines={setLines} period={period} />
          <label className="block text-sm text-gray-600">Notes
            <Textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Anything finance should know" />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => save(false)} disabled={saving}>Save draft</Button>
            <Button className="bg-[#780E20] hover:bg-[#5f0b19]" onClick={() => save(true)} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Submit for approval
            </Button>
          </div>
        </CardContent></Card>
      </div>
    </AppLayout>
  )
}
