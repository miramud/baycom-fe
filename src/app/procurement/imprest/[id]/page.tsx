'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2, Pencil } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/Toast'
import { RetirementSheetEditor, RetirementSheetView, type Retirement, type RetirementLine } from '@/components/memo/RetirementSheet'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'

const TONE: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700', submitted: 'bg-amber-50 text-amber-800',
  approved: 'bg-emerald-50 text-emerald-800', rejected: 'bg-red-50 text-red-700',
}

/** One retirement: the sheet, who submitted and approved it, and its next step. */
export default function RetirementPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const { addToast } = useToast()
  const user = useAuthStore(s => s.user) as any
  const [editing, setEditing] = useState(false)
  const [lines, setLinesState] = useState<RetirementLine[]>([])
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState('')

  const { data: r, isLoading } = useQuery<Retirement>({ queryKey: ['retirement', id], queryFn: () => api.get(`imprest-retirements/${id}/`) })
  const refresh = () => { qc.invalidateQueries({ queryKey: ['retirement', id] }); qc.invalidateQueries({ queryKey: ['retirements'] }) }

  const act = async (name: string, path: string, body?: any, after?: (res: any) => void) => {
    setBusy(name)
    try {
      const res = await api.post(`imprest-retirements/${id}/${path}/`, body)
      refresh(); after?.(res)
    } catch (e) {
      addToast({ type: 'error', title: 'Not done', message: extractErrorMessage(e, 'Please try again.') })
    } finally { setBusy('') }
  }

  if (isLoading || !r) return <AppLayout><div className="py-20 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" /></div></AppLayout>

  const mine = user && r.created_by === user.id
  const canEdit = (r.status === 'draft' || r.status === 'rejected')
  const isApprover = user && (user.is_superuser || ['admin', 'coo', 'managing_director', 'accountant'].includes(user.role))
  const period = r.period.slice(0, 7)

  const startEdit = () => { setLines(() => r.lines.map(l => ({ ...l, amount: String(Number(l.amount)), quantity: l.quantity || '', receipt_number: l.receipt_number || '' }))); setEditing(true) }
  const setLines = (fn: (prev: RetirementLine[]) => RetirementLine[]) => setLinesState(fn)
  const saveEdit = async () => {
    setBusy('save')
    try {
      await api.patch(`imprest-retirements/${id}/`, { lines: lines.filter(l => l.description.trim() || Number(l.amount)) })
      refresh(); setEditing(false)
      addToast({ type: 'success', title: 'Saved', message: 'The retirement was updated.' })
    } catch (e) {
      addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e, 'Please check the lines.') })
    } finally { setBusy('') }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/procurement/imprest" className="rounded-lg p-2 hover:bg-gray-100" aria-label="Back to imprest"><ArrowLeft className="h-5 w-5" /></Link>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Imprest retirement</p>
            <h1 className="text-2xl font-bold text-gray-900">{r.number}
              <span className={`ml-3 rounded-full px-2.5 py-0.5 align-middle text-xs font-semibold ${TONE[r.status]}`}>{r.status_display}</span>
            </h1>
            <p className="text-sm text-gray-500">
              {new Date(`${r.period}T12:00:00`).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })} · from{' '}
              <Link href={`/procurement/memos/${r.imprest}`} className="font-medium text-[#780E20] hover:underline">{r.imprest_number}</Link>
              {' '}({formatCurrency(Number(r.imprest_amount))}) · {r.business_unit_name}
            </p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-xs text-gray-500">Retired</p>
            <p className="text-2xl font-bold tabular-nums text-[#780E20]">{formatCurrency(Number(r.total_amount))}</p>
          </div>
        </div>

        {r.status === 'rejected' && r.review_notes && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"><span className="font-semibold">Sent back:</span> {r.review_notes}</p>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Breakdown of the expenses</CardTitle>
                {canEdit && !editing && <Button variant="outline" size="sm" onClick={startEdit}><Pencil className="mr-1 h-3.5 w-3.5" />Edit</Button>}
              </div>
            </CardHeader>
            <CardContent>
              {editing ? (
                <div className="space-y-4">
                  <RetirementSheetEditor lines={lines} setLines={setLines} period={period} />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
                    <Button onClick={saveEdit} disabled={busy === 'save'} className="bg-[#780E20] hover:bg-[#5f0b19]">Save</Button>
                  </div>
                </div>
              ) : <RetirementSheetView lines={r.lines} />}
              {r.notes && <p className="mt-4 text-sm text-gray-600"><span className="font-medium">Notes:</span> {r.notes}</p>}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle>Next step</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {canEdit && (
                  <Button className="w-full bg-[#780E20] hover:bg-[#5f0b19]" disabled={!!busy || editing}
                    onClick={() => act('submit', 'submit', undefined, () => addToast({ type: 'success', title: 'Submitted', message: 'Sent for approval.' }))}>
                    {r.status === 'rejected' ? 'Resubmit for approval' : 'Submit for approval'}
                  </Button>
                )}
                {r.status === 'submitted' && isApprover && (
                  <>
                    <Textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Note (required to send back)" />
                    <Button className="w-full bg-emerald-700 hover:bg-emerald-800" disabled={!!busy}
                      onClick={() => act('approve', 'approve', { notes }, () => addToast({ type: 'success', title: 'Approved', message: 'Each expense is now in the books.' }))}>
                      Approve and post to the books
                    </Button>
                    <Button variant="outline" className="w-full border-red-300 text-red-700 hover:bg-red-50" disabled={!!busy || !notes.trim()}
                      onClick={() => act('reject', 'reject', { notes })}>Send back for correction</Button>
                  </>
                )}
                {r.status === 'submitted' && !isApprover && <p className="text-sm text-gray-500">Waiting for finance to approve.</p>}
                {r.status === 'approved' && (
                  r.replenishment ? (
                    <p className="text-sm text-gray-600">Replenished by{' '}
                      <Link href={`/procurement/memos/${r.replenishment}`} className="font-medium text-[#780E20] hover:underline">{r.replenishment_number}</Link>.
                    </p>
                  ) : (
                    <>
                      <p className="text-sm text-gray-600">Approved and posted. Ask for the {formatCurrency(Number(r.total_amount))} spent to be replenished:</p>
                      <Button className="w-full bg-[#780E20] hover:bg-[#5f0b19]" disabled={!!busy}
                        onClick={() => act('replenish', 'replenish', undefined, (m: any) => router.push(`/procurement/memos/${m.id}`))}>
                        Request replenishment
                      </Button>
                    </>
                  )
                )}
                {mine === false && canEdit && <p className="text-xs text-gray-400">Raised by {r.created_by_name}.</p>}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>History</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm text-gray-600">
                <p>Drafted by {r.created_by_name || '—'}</p>
                {r.submitted_at && <p>Submitted by {r.submitted_by_name} · {formatDateTime(r.submitted_at)}</p>}
                {r.approved_at && <p>Approved by {r.approved_by_name} · {formatDateTime(r.approved_at)}{r.review_notes && r.status === 'approved' ? `: ${r.review_notes}` : ''}</p>}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
