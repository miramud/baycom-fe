'use client'

/**
 * Invoices to clients (AYM-SHAFA's haulage first): what each is for, what has been paid as the
 * client pays, and "Create invoice" to bill the delivered trips accounts choose.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { formatCurrency, formatNumber, todayISO } from '@/lib/utils'
import { FileText, Loader2, Plus } from 'lucide-react'

interface Row {
  id: number; invoice_number: string; kind_label: string; customer_name: string; invoice_date: string; due_date: string
  total: string; paid: string; balance: string; status: 'unpaid' | 'part_paid' | 'paid' | 'overdue' | 'void'; lines_count: number
}
interface Billable {
  clients: { id: number; name: string }[]
  pay_to_accounts?: { label: string; text: string }[]
  trips: { id: number; trip_number: string; date: string | null; description: string; quantity: string; unit: string; rate: string; amount: string }[]
}

const STATUS: Record<Row['status'], [string, string]> = {
  unpaid: ['Unpaid', 'bg-amber-50 text-amber-700 ring-amber-200'],
  part_paid: ['Part paid', 'bg-blue-50 text-blue-700 ring-blue-200'],
  paid: ['Paid', 'bg-green-50 text-green-700 ring-green-200'],
  overdue: ['Overdue', 'bg-red-50 text-red-700 ring-red-200'],
  void: ['Void', 'bg-gray-100 text-gray-500 ring-gray-200'],
}
const day = (iso: string | null) => iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

export default function InvoicesPage() {
  const { data, isLoading } = useQuery<{ results: Row[] }>({ queryKey: ['invoices'], queryFn: () => api.get('invoices/') })
  const rows = data?.results ?? []
  const live = rows.filter(r => r.status !== 'void')
  const owed = live.reduce((s, r) => s + Number(r.balance), 0)
  const overdue = live.filter(r => r.status === 'overdue').reduce((s, r) => s + Number(r.balance), 0)
  const [creating, setCreating] = useState(false)

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
            <p className="text-sm text-gray-500">Bills to clients for what they owe us: haulage by our trucks, later the shared facility charge.</p>
          </div>
          <Button onClick={() => setCreating(true)}><Plus className="w-4 h-4 mr-2" />Create invoice</Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent className="p-5"><p className="text-sm text-gray-500">Invoices</p><p className="text-2xl font-bold mt-1">{live.length}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-sm text-gray-500">Still owed on them</p><p className="text-2xl font-bold mt-1 text-[#780E20]">{formatCurrency(owed)}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-sm text-gray-500">Overdue</p><p className={`text-2xl font-bold mt-1 ${overdue ? 'text-red-600' : ''}`}>{formatCurrency(overdue)}</p></CardContent></Card>
        </div>

        <Card><CardContent className="p-0">
          {isLoading ? <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
            : rows.length === 0 ? (
              <div className="py-16 text-center text-sm text-gray-500">
                <FileText className="w-10 h-10 mx-auto mb-2 text-gray-300" />No invoices yet. Use “Create invoice” to bill a client’s delivered trips.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                  <th className="px-5 py-3 font-medium">Invoice</th><th className="px-3 py-3 font-medium">Client</th>
                  <th className="px-3 py-3 font-medium">Date</th><th className="px-3 py-3 font-medium">Due</th>
                  <th className="px-3 py-3 font-medium text-right">Total</th><th className="px-3 py-3 font-medium text-right">Paid</th>
                  <th className="px-3 py-3 font-medium text-right">Balance</th><th className="px-5 py-3 font-medium">Status</th></tr></thead>
                <tbody>{rows.map(r => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/60">
                    <td className="px-5 py-3"><Link href={`/finance/receivables/invoices/${r.id}`} className="font-medium text-[#780E20] hover:underline">{r.invoice_number}</Link>
                      <div className="text-xs text-gray-500">{r.kind_label} · {r.lines_count} line{r.lines_count === 1 ? '' : 's'}</div></td>
                    <td className="px-3 py-3">{r.customer_name}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{day(r.invoice_date)}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{day(r.due_date)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(Number(r.total))}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(Number(r.paid))}</td>
                    <td className="px-3 py-3 text-right tabular-nums font-medium">{formatCurrency(Number(r.balance))}</td>
                    <td className="px-5 py-3"><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${STATUS[r.status][1]}`}>{STATUS[r.status][0]}</span></td>
                  </tr>))}
                </tbody>
              </table>
            )}
        </CardContent></Card>
      </div>
      <CreateInvoice open={creating} onClose={() => setCreating(false)} />
    </AppLayout>
  )
}

/** Pick the client, then the delivered trips to bill (all ticked); one invoice for what is ticked. */
function CreateInvoice({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const qc = useQueryClient()
  const { addToast } = useToast()
  const [client, setClient] = useState<number | null>(null)
  const [unticked, setUnticked] = useState<Set<number>>(new Set())
  const [form, setForm] = useState({ date: todayISO(), dueDays: '30', notes: '', payTo: 0 })
  const [saving, setSaving] = useState(false)
  const { data } = useQuery<Billable>({
    queryKey: ['invoices-billable', client],
    queryFn: () => api.get('invoices/billable/', client ? { customer: client } : {}),
    enabled: open,
  })
  const clients = data?.clients ?? []
  useEffect(() => { if (open && client === null && clients[0]) setClient(clients[0].id) }, [open, client, clients])
  const trips = client ? data?.trips ?? [] : []
  const chosen = trips.filter(t => !unticked.has(t.id))
  const total = useMemo(() => chosen.reduce((s, t) => s + Number(t.amount), 0), [chosen])
  const toggle = (id: number) => setUnticked(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })

  const save = async () => {
    if (!client || chosen.length === 0) return
    setSaving(true)
    try {
      const inv = await api.post<{ id: number; invoice_number: string }>('invoices/', {
        customer: client, trip_ids: chosen.map(t => t.id), invoice_date: form.date, due_days: Number(form.dueDays || 0), notes: form.notes,
        pay_to: form.payTo >= 0 ? data?.pay_to_accounts?.[form.payTo]?.text ?? '' : '',
      })
      addToast({ type: 'success', title: `Invoice ${(inv as any).invoice_number} created`, message: `${chosen.length} trip${chosen.length === 1 ? '' : 's'}, ${formatCurrency(total)}` })
      qc.invalidateQueries({ queryKey: ['invoices'] }); qc.invalidateQueries({ queryKey: ['invoices-billable'] })
      onClose(); setUnticked(new Set())
      router.push(`/finance/receivables/invoices/${(inv as any).id}`)
    } catch (e) {
      addToast({ type: 'error', title: 'Invoice not created', message: extractErrorMessage(e) })
    } finally { setSaving(false) }
  }

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Create invoice</DialogTitle>
          <DialogDescription>The client’s delivered trips not yet invoiced. Untick any to leave for a later invoice.</DialogDescription>
        </DialogHeader>
        <div className="px-7 pb-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="text-sm font-medium text-gray-700">Client
              <select value={client ?? ''} onChange={e => { setClient(Number(e.target.value)); setUnticked(new Set()) }}
                      className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
            <label className="text-sm font-medium text-gray-700">Invoice date
              <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="mt-1" /></label>
            <label className="text-sm font-medium text-gray-700">Days to pay
              <Input type="number" min="0" value={form.dueDays} onChange={e => setForm({ ...form, dueDays: e.target.value })} className="mt-1" /></label>
          </div>
          <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-100">
            {trips.length === 0 ? <p className="p-6 text-center text-sm text-gray-500">Every delivered trip for this client is already on an invoice.</p> : (
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-50"><tr className="text-left text-xs text-gray-500">
                  <th className="px-3 py-2 w-8"><input type="checkbox" aria-label="Tick all trips" checked={unticked.size === 0}
                    onChange={() => setUnticked(unticked.size === 0 ? new Set(trips.map(t => t.id)) : new Set())} /></th>
                  <th className="px-2 py-2 font-medium">Date</th><th className="px-2 py-2 font-medium">Trip</th>
                  <th className="px-2 py-2 font-medium text-right">Qty</th><th className="px-2 py-2 font-medium text-right">Rate</th>
                  <th className="px-3 py-2 font-medium text-right">Amount</th></tr></thead>
                <tbody>{trips.map(t => (
                  <tr key={t.id} className={`border-t border-gray-50 ${unticked.has(t.id) ? 'text-gray-400' : ''}`}>
                    <td className="px-3 py-2"><input type="checkbox" aria-label={`Bill ${t.trip_number}`} checked={!unticked.has(t.id)} onChange={() => toggle(t.id)} /></td>
                    <td className="px-2 py-2 whitespace-nowrap">{day(t.date)}</td>
                    <td className="px-2 py-2">{t.description}</td>
                    <td className="px-2 py-2 text-right tabular-nums whitespace-nowrap">{formatNumber(Number(t.quantity))} {t.unit}</td>
                    <td className="px-2 py-2 text-right tabular-nums">₦{Number(t.rate).toLocaleString('en-NG', { maximumFractionDigits: 4 })}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(Number(t.amount))}</td>
                  </tr>))}
                </tbody>
              </table>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-sm font-medium text-gray-700">Pay to
              <select value={form.payTo} onChange={e => setForm({ ...form, payTo: Number(e.target.value) })}
                      className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
                {(data?.pay_to_accounts ?? []).map((a, i) => <option key={a.label} value={i}>{a.label}</option>)}
                <option value={-1}>Do not print an account</option>
              </select></label>
            <label className="text-sm font-medium text-gray-700">Notes / Terms
              <Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="e.g. Please pay." className="mt-1" /></label>
          </div>
          <div className="flex justify-end gap-2 text-sm"><span className="text-gray-500">{chosen.length} trip{chosen.length === 1 ? '' : 's'} · Invoice total</span>
            <span className="font-bold text-[#780E20] tabular-nums">{formatCurrency(total)}</span></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button loading={saving} disabled={!client || chosen.length === 0} onClick={save}>Create invoice</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
