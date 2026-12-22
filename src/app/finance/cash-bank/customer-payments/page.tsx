'use client'
import { ReceiptButton } from '@/components/finance/ReceiptButton'

import { useMemo, useState } from 'react'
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
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { CheckCircle, Clock, Loader2, Search, XCircle, Wallet } from 'lucide-react'

const PAGE_SIZE = 25

interface Settlement {
  id: number
  date: string
  customer_name: string
  business_unit_name: string | null
  amount: string
  reference: string
  status: 'pending' | 'cleared' | 'bounced' | 'cancelled'
  recorded_by: string | null
  confirmed_by: string | null
  confirmed_at: string | null
  confirmation_notes: string
}

/**
 * Accounts confirm the customer payments the units' officers record, against the bank
 * statement. Confirming changes nothing else (the sales were settled when it was recorded);
 * rejecting undoes it, so the customer owes again.
 */
export default function ConfirmCustomerPaymentsPage() {
  const { addToast } = useToast()
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('pending')
  const [search, setSearch] = useState('')
  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (status) p.status = status
    if (search) p.search = search
    return p
  }, [page, status, search])
  const { data, isLoading } = useQuery<{ count: number; results: Settlement[] }>({
    queryKey: ['confirm-customer-payments', params],
    queryFn: () => api.get('payments/customer-settlements/', params),
  })
  const rows = data?.results ?? []

  const [busy, setBusy] = useState<number | null>(null)
  const [rejecting, setRejecting] = useState<Settlement | null>(null)
  const [reason, setReason] = useState('')

  const act = async (row: Settlement, action: 'approve' | 'reject', notes = '') => {
    setBusy(row.id)
    try {
      await api.post(`payments/${row.id}/confirm-settlement/`, { action, notes })
      addToast({
        type: 'success', title: action === 'approve' ? 'Confirmed' : 'Rejected',
        message: action === 'approve'
          ? `${formatCurrency(Number(row.amount))} from ${row.customer_name} is confirmed.`
          : `${row.customer_name} owes ${formatCurrency(Number(row.amount))} again.`,
      })
      setRejecting(null); setReason('')
      qc.invalidateQueries({ queryKey: ['confirm-customer-payments'] })
    } catch (e: any) {
      addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e) })
    } finally { setBusy(null) }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-600/10 flex items-center justify-center"><Wallet className="w-5 h-5 text-teal-700" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Confirm Customer Payments</h1>
            <p className="text-sm text-gray-500">Payments the units recorded for their credit customers. Confirm each one against the bank statement, or reject it if it is not there.</p>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="flex flex-wrap items-center gap-3 p-4 border-b border-gray-100">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input className="pl-9" placeholder="Search customer…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
              </div>
              <div className="flex rounded-lg border border-gray-200 p-0.5 text-xs font-medium">
                {[['pending', 'To confirm'], ['cleared', 'Confirmed'], ['bounced', 'Rejected'], ['', 'All']].map(([v, l]) => (
                  <button key={v} type="button" onClick={() => { setStatus(v); setPage(1) }}
                    className={`rounded-md px-3 py-1.5 ${status === v ? 'bg-teal-700 text-white' : 'text-gray-600 hover:text-gray-900'}`}>{l}</button>
                ))}
              </div>
            </div>
            {isLoading ? (
              <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-300" /></div>
            ) : rows.length === 0 ? (
              <p className="py-16 text-center text-sm text-gray-500">{status === 'pending' ? 'Nothing waiting to be confirmed.' : 'No payments.'}</p>
            ) : (
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Date paid</TableHead><TableHead>Customer</TableHead><TableHead>Unit</TableHead>
                  <TableHead className="text-right">Amount</TableHead><TableHead>Teller / reference</TableHead>
                  <TableHead>Recorded by</TableHead><TableHead className="text-right">{status === 'pending' ? 'Action' : 'Status'}</TableHead>
                </TableRow></TableHeader>
                <TableBody>{rows.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap">{formatDate(r.date)}</TableCell>
                    <TableCell className="font-medium">{r.customer_name}</TableCell>
                    <TableCell className="text-gray-500 text-sm">{r.business_unit_name || '—'}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatCurrency(Number(r.amount))}</TableCell>
                    <TableCell className="text-gray-500">{r.reference || '—'}</TableCell>
                    <TableCell className="text-gray-500 text-sm">{r.recorded_by || '—'}</TableCell>
                    <TableCell className="text-right">
                      {r.status === 'pending' ? (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => { setRejecting(r); setReason('') }} disabled={busy === r.id}>
                            <XCircle className="w-3.5 h-3.5 mr-1" />Reject
                          </Button>
                          <Button size="sm" onClick={() => act(r, 'approve')} loading={busy === r.id}>
                            <CheckCircle className="w-3.5 h-3.5 mr-1" />Confirm
                          </Button>
                        </div>
                      ) : r.status === 'cleared' ? (
                        <span className="inline-flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] border-green-300 text-green-700 bg-green-50"><CheckCircle className="w-3 h-3 mr-1" />Confirmed{r.confirmed_by ? ` by ${r.confirmed_by}` : ''}</Badge>
                          <ReceiptButton payment={r.id} />
                        </span>
                      ) : r.status === 'bounced' ? (
                        <span className="text-right">
                          <Badge variant="outline" className="text-[10px] border-red-300 text-red-700 bg-red-50"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>
                          {r.confirmation_notes && <span className="block text-[11px] text-red-600 mt-1">{r.confirmation_notes}</span>}
                        </span>
                      ) : (
                        <Badge variant="outline" className="text-[10px]"><Clock className="w-3 h-3 mr-1" />{r.status}</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            )}
            {(data?.count ?? 0) > PAGE_SIZE && (
              <div className="p-4 border-t border-gray-100">
                <Pagination currentPage={page} totalPages={Math.ceil((data?.count ?? 0) / PAGE_SIZE)} totalCount={data?.count ?? 0} pageSize={PAGE_SIZE} onPageChange={setPage} />
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={!!rejecting} onOpenChange={(o) => { if (!o) setRejecting(null) }}>
          <DialogContent className="max-w-md !p-0 overflow-hidden">
            <div className="px-7 pt-7 pb-5 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Reject this payment?</h2>
              <p className="text-sm text-gray-400">
                {rejecting && <>{rejecting.customer_name} will owe {formatCurrency(Number(rejecting.amount))} again, and the sales it settled will be unpaid.</>}
              </p>
            </div>
            <div className="px-7 py-5">
              <label htmlFor="reject-reason" className="block text-sm font-medium text-gray-700 mb-1">Why <span className="text-red-400">*</span></label>
              <Input id="reject-reason" value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Not on the Fidelity statement" />
            </div>
            <div className="px-7 py-4 bg-gray-50/80 flex justify-end gap-3 border-t border-gray-100">
              <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
              <Button onClick={() => rejecting && act(rejecting, 'reject', reason)} disabled={!reason.trim()} loading={!!rejecting && busy === rejecting.id}>Reject payment</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
