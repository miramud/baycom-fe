'use client'
import { ReceiptButton } from '@/components/finance/ReceiptButton'

import { useOperationParams } from '@/hooks/useOperationParams'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { CustomerSelect, type CustomerOption } from '@/components/ui/CustomerSelect'
import { useApiList } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { formatCurrency, formatDate, todayISO } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import { Plus, Search, Loader2, Wallet, CheckCircle, Clock, XCircle } from 'lucide-react'

const PAGE_SIZE = 20

interface Settlement {
  id: number
  date: string
  customer_id: number
  customer_name: string
  amount: string
  reference: string
  status: 'pending' | 'cleared' | 'bounced' | 'cancelled'
  recorded_by: string | null
  confirmed_by: string | null
  confirmation_notes: string
}

interface Owing {
  customer_id: number
  customer_name: string
  customer_code: string | null
  customer_phone: string | null
  outstanding_balance: number
}

const STATUS = {
  pending: { label: 'Awaiting accounts', cls: 'border-amber-300 text-amber-800 bg-amber-50', Icon: Clock },
  cleared: { label: 'Confirmed', cls: 'border-green-300 text-green-700 bg-green-50', Icon: CheckCircle },
  bounced: { label: 'Rejected', cls: 'border-red-300 text-red-700 bg-red-50', Icon: XCircle },
  cancelled: { label: 'Cancelled', cls: 'border-gray-300 text-gray-600 bg-gray-50', Icon: XCircle },
} as const

/**
 * Customers paying for what they bought on credit (the DEBTORS sheet's "amount paid").
 * The unit's officer records it — they deal with the customer — and it settles the
 * customer's oldest unpaid sales at once; accounts then confirm it against the bank.
 */
export default function CustomerPaymentsPage() {
  const { type, activity, activityType } = useOperationParams()
  const pageTitle = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`
  const { addToast } = useToast()
  const qc = useQueryClient()
  const params = useSearchParams()

  const { data: buData } = useApiList<{ id: number; name: string }>(`bus-${activityType}`, 'business-units/', {
    page_size: 50, activity_type: activityType,
  })
  const businessUnit = buData?.results?.[0]

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const listParams = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (businessUnit) p.business_unit = businessUnit.id
    if (search) p.search = search
    if (status) p.status = status
    return p
  }, [page, businessUnit, search, status])
  const { data, isLoading } = useQuery<{ count: number; results: Settlement[] }>({
    queryKey: ['customer-settlements', activityType, listParams],
    queryFn: () => api.get('payments/customer-settlements/', listParams),
    enabled: !!businessUnit,
  })
  const rows = data?.results ?? []

  // Customers who owe this unit (the debtors), for the payment form
  const { data: owingData } = useQuery<{ results: Owing[] }>({
    queryKey: ['owing-customers', activityType, businessUnit?.id],
    queryFn: () => api.get('sales/customer-ledger/', { business_unit: businessUnit!.id, page_size: 500 }),
    enabled: !!businessUnit,
  })
  const owing = (owingData?.results ?? []).filter(c => Number(c.outstanding_balance) > 0)
  const customerOptions: CustomerOption[] = owing.map(c => ({
    id: c.customer_id, name: c.customer_name, code: c.customer_code || '', phone: c.customer_phone || undefined,
  }))

  // ── Record a payment ───────────────────────────────────────────────────
  const [open, setOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerId, setCustomerId] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [payDate, setPayDate] = useState(todayISO())
  const [reference, setReference] = useState('')
  const [saving, setSaving] = useState(false)
  const owes = owing.find(c => c.customer_id === customerId)?.outstanding_balance

  const openFor = (c?: Owing) => {
    setCustomerName(c?.customer_name || ''); setCustomerId(c?.customer_id ?? null)
    setAmount(c ? String(Number(c.outstanding_balance)) : ''); setPayDate(todayISO()); setReference('')
    setOpen(true)
  }
  // Opened from a customer's account: ?customer=<id>
  useEffect(() => {
    const id = Number(params.get('customer'))
    if (id && owing.length && !open) {
      const c = owing.find(o => o.customer_id === id)
      if (c) openFor(c)
    }
  }, [params, owing.length])  // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!customerId || !(Number(amount) > 0) || !payDate) return
    setSaving(true)
    try {
      const r = await api.post<{ status: string }>('payments/customer-settlement/', {
        customer: customerId, amount: Number(amount).toFixed(2), date: payDate, reference: reference.trim(),
      }) as any
      addToast({
        type: 'success', title: 'Payment recorded',
        message: `${formatCurrency(Number(amount))} from ${customerName}, set against their oldest unpaid sales.${r?.status === 'pending' ? ' Accounts will confirm it against the bank.' : ''}`,
      })
      setOpen(false)
      qc.invalidateQueries({ queryKey: ['customer-settlements'] })
      qc.invalidateQueries({ queryKey: ['owing-customers'] })
      qc.invalidateQueries({ queryKey: ['sales-for-lodgement'] })
      qc.invalidateQueries({ queryKey: ['lodgements-summary'] })
    } catch (e: any) {
      addToast({ type: 'error', title: 'Payment not recorded', message: extractErrorMessage(e) })
    } finally { setSaving(false) }
  }

  const totalOwed = owing.reduce((s, c) => s + Number(c.outstanding_balance), 0)
  const pending = rows.filter(r => r.status === 'pending')

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#780E20]/10 flex items-center justify-center"><Wallet className="w-5 h-5 text-[#780E20]" /></div>
            <div>
              <p className="text-xs text-gray-500">{pageTitle}</p>
              <h1 className="text-2xl font-bold text-gray-900">Customer Payments</h1>
              <p className="text-sm text-gray-500">Customers paying for what they bought on credit. Accounts confirm each payment against the bank.</p>
            </div>
          </div>
          <Button onClick={() => openFor()}><Plus className="w-4 h-4 mr-2" />Customer paid</Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500">Customers owe</p>
            <p className="text-xl font-bold text-red-600">{formatCurrency(totalOwed)}</p>
            <p className="text-[11px] text-gray-400">{owing.length} {owing.length === 1 ? 'customer' : 'customers'}</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500">Awaiting accounts (this page)</p>
            <p className="text-xl font-bold text-amber-700">{formatCurrency(pending.reduce((s, r) => s + Number(r.amount), 0))}</p>
            <p className="text-[11px] text-gray-400">{pending.length} {pending.length === 1 ? 'payment' : 'payments'}</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500">Payments recorded</p>
            <p className="text-xl font-bold text-gray-900">{data?.count ?? 0}</p>
          </CardContent></Card>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="flex flex-wrap items-center gap-3 p-4 border-b border-gray-100">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input className="pl-9" placeholder="Search customer…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
              </div>
              <div className="flex rounded-lg border border-gray-200 p-0.5 text-xs font-medium">
                {[['', 'All'], ['pending', 'Awaiting accounts'], ['cleared', 'Confirmed'], ['bounced', 'Rejected']].map(([v, l]) => (
                  <button key={v} type="button" onClick={() => { setStatus(v); setPage(1) }}
                    className={`rounded-md px-3 py-1.5 ${status === v ? 'bg-[#780E20] text-white' : 'text-gray-600 hover:text-gray-900'}`}>{l}</button>
                ))}
              </div>
            </div>
            {isLoading ? (
              <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-300" /></div>
            ) : rows.length === 0 ? (
              <p className="py-16 text-center text-sm text-gray-500">No customer payments{status ? ' with this status' : ''} yet.</p>
            ) : (
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead className="text-right">Amount</TableHead>
                  <TableHead>Teller / reference</TableHead><TableHead>Recorded by</TableHead><TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody>{rows.map(r => {
                  const st = STATUS[r.status] ?? STATUS.pending
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap">{formatDate(r.date)}</TableCell>
                      <TableCell className="font-medium">{r.customer_name}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{formatCurrency(Number(r.amount))}</TableCell>
                      <TableCell className="text-gray-500">{r.reference || '—'}</TableCell>
                      <TableCell className="text-gray-500 text-sm">{r.recorded_by || '—'}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] px-2 py-0.5 ${st.cls}`}><st.Icon className="w-3 h-3 mr-1" />{st.label}</Badge>
                        {r.status === 'bounced' && r.confirmation_notes && <p className="text-[11px] text-red-600 mt-1">{r.confirmation_notes}</p>}
                        {r.status === 'cleared' && r.confirmed_by && <p className="text-[11px] text-gray-400 mt-1">by {r.confirmed_by}</p>}
                        {r.status === 'cleared' && <div className="mt-1.5"><ReceiptButton payment={r.id} /></div>}
                      </TableCell>
                    </TableRow>
                  )
                })}</TableBody>
              </Table>
            )}
            {(data?.count ?? 0) > PAGE_SIZE && (
              <div className="p-4 border-t border-gray-100">
                <Pagination currentPage={page} totalPages={Math.ceil((data?.count ?? 0) / PAGE_SIZE)} totalCount={data?.count ?? 0} pageSize={PAGE_SIZE} onPageChange={setPage} />
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-md !p-0 overflow-hidden">
            <div className="px-7 pt-7 pb-5 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Customer paid</h2>
              <p className="text-sm text-gray-400">It settles the customer&apos;s oldest unpaid sales first. Accounts confirm it against the bank.</p>
            </div>
            <div className="px-7 py-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer <span className="text-red-400">*</span></label>
                <CustomerSelect
                  customers={customerOptions}
                  value={customerName}
                  onChange={(name) => { setCustomerName(name); setCustomerId(customerOptions.find(c => c.name === name)?.id ?? null) }}
                  onCreateNew={async () => null}
                  onSelected={(c) => {
                    setCustomerId(c.id)
                    const o = owing.find(x => x.customer_id === c.id)
                    if (o) setAmount(String(Number(o.outstanding_balance)))
                  }}
                  placeholder="Search customers who owe…"
                />
                {owes !== undefined && <p className="text-xs text-gray-500 mt-1">Owes {formatCurrency(Number(owes))}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pay-amount" className="block text-sm font-medium text-gray-700 mb-1">Amount paid <span className="text-red-400">*</span></label>
                  <Input id="pay-amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="pay-date" className="block text-sm font-medium text-gray-700 mb-1">Date paid <span className="text-red-400">*</span></label>
                  <Input id="pay-date" type="date" value={payDate} max={todayISO()} onChange={e => setPayDate(e.target.value)} />
                </div>
              </div>
              <div>
                <label htmlFor="pay-ref" className="block text-sm font-medium text-gray-700 mb-1">Teller / reference</label>
                <Input id="pay-ref" value={reference} onChange={e => setReference(e.target.value)} placeholder="e.g. TRN or transfer ref" />
              </div>
            </div>
            <div className="px-7 py-4 bg-gray-50/80 flex justify-end gap-3 border-t border-gray-100">
              <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
              <Button onClick={save} loading={saving} disabled={!customerId || !(Number(amount) > 0) || !payDate}>Save payment</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
