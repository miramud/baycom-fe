'use client'

import { useOperationParams } from '@/hooks/useOperationParams'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useAuthStore } from '@/store/authStore'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import api from '@/lib/api-client'
import { formatCurrency, formatDate, formatNumber, todayISO } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import { Layers, Loader2, Plus } from 'lucide-react'

interface Payment { date: string; amount: number; reference: string }
interface SaleRow {
  sale_entry: number; date: string; customer: string; sale_type: string; depot: string | null
  waybill_quantity: number | null; quantity: number; unit_price: number; amount: number
  paid_at_sale: number; payments: Payment[]; amount_paid: number; balance: number
}
interface TransferRow {
  transfer: number; date: string; to: string; waybill_quantity: number; quantity: number; unit_price: number
  amount: number; settled: number; balance: number; truck_plate: string; settlements: Payment[]
}
interface Totals { quantity: number; amount: number; paid: number; owed_by_customers: number; owed_by_other_units: number; balance: number }
interface BatchBlock {
  batch: number; batch_number: string; received_date: string; trucks_engaged: number | null; cost_per_unit: number
  quantity_received: number; remaining: number; transit_loss?: number; supplier: string; sales: SaleRow[]; transfers: TransferRow[]; totals: Totals
}
/** One page of batches (``results``); ``count`` and ``totals`` cover every batch in the period. */
interface Report {
  count: number; next: string | null; previous: string | null
  results: BatchBlock[]; totals: Partial<Totals>
}

const PAGE_SIZE = 10

const paidCell = (atSale: number, later: Payment[]) => (
  <div className="text-right">
    {atSale > 0 && <div className="tabular-nums">{formatCurrency(atSale)}</div>}
    {later.map((p, i) => (
      <div key={i} className="text-xs text-gray-500 tabular-nums">
        {formatCurrency(p.amount)} on {formatDate(p.date)}{p.reference ? ` (${p.reference})` : ''}
      </div>
    ))}
    {atSale <= 0 && later.length === 0 && <span className="text-gray-300">—</span>}
  </div>
)

export default function BatchReportPage() {
  const { type, activity, activityType } = useOperationParams()
  const title = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`
  const unit = activity === 'lpg' ? ' kg' : ' L'
  const [from, setFrom] = useState(`${todayISO().slice(0, 4)}-01-01`)
  const [to, setTo] = useState(todayISO())
  const [page, setPage] = useState(1)

  const { data, isLoading, error } = useQuery<Report>({
    queryKey: ['trading-batches', activityType, from, to, page],
    queryFn: () => api.get('reports/operations/trading-batches/', {
      activity_type: activityType, date_from: from, date_to: to, page, page_size: PAGE_SIZE,
    }),
    enabled: !!from && !!to,
    placeholderData: (prev) => prev,
  })
  // ── Receive a batch: the trading report's batch header (trucks engaged @ cost) ──
  // Posted through the direct-receipt service so the stock books, FIFO and this report all see it.
  const { user } = useAuthStore()
  // The unit's officer receives the trucks it buys (the API keeps it to their own units)
  const canReceive = ['admin', 'coo', 'warehouse_officer', 'sales_officer'].includes((user as any)?.role) || !!(user as any)?.is_superuser
  const qc = useQueryClient()
  const { addToast } = useToast()
  const { data: info } = useQuery<{ business_unit_id: number | null; product_id: number | null }>({
    queryKey: ['opening-info', activityType],
    queryFn: () => api.get('sales/daily-activities/opening-stock/', { activity_type: activityType }),
    enabled: canReceive,
  })
  const year = todayISO().slice(0, 4)
  const { data: yearBatches } = useQuery<{ results: { batch_number: string }[] }>({
    queryKey: ['batches-numbers', info?.business_unit_id, year],
    queryFn: () => api.get('inventory/batches/', { business_unit: info?.business_unit_id, search: `-${year}-`, page_size: 200 }),
    enabled: canReceive && !!info?.business_unit_id,
  })
  const nextNumber = () => {
    const nums = (yearBatches?.results ?? []).map(b => b.batch_number.match(new RegExp(`-${year}-(\\d+)$`))?.[1]).filter(Boolean).map(Number)
    return String((nums.length ? Math.max(...nums) : 0) + 1)
  }
  const [recvOpen, setRecvOpen] = useState(false)
  const [rv, setRv] = useState({ date: todayISO(), number: '', trucks: '', waybill: '', qty: '', cost: '', supplier: 'Open market' })
  const [saving, setSaving] = useState(false)
  const openReceive = () => { setRv({ date: todayISO(), number: nextNumber(), trucks: '', waybill: '', qty: '', cost: '', supplier: 'Open market' }); setRecvOpen(true) }
  const submitReceive = async () => {
    if (!info?.business_unit_id || !info?.product_id) return
    setSaving(true)
    try {
      const b = await api.post<{ batch_number: string }>('inventory/batches/direct-receipt/', {
        product: info.product_id, business_unit: info.business_unit_id, received_date: rv.date,
        batch_label: `BATCH ${rv.number}`, trucks_engaged: rv.trucks ? Number(rv.trucks) : null,
        waybill_quantity: rv.waybill || null, quantity_received: rv.qty, unit_cost: rv.cost, supplier_name: rv.supplier,
      })
      addToast({ type: 'success', title: 'Batch received', message: `${(b as any).batch_number}: ${formatNumber(Number(rv.qty))}${unit} @ ${formatCurrency(Number(rv.cost))}` })
      setRecvOpen(false)
      qc.invalidateQueries({ queryKey: ['trading-batches'] }); qc.invalidateQueries({ queryKey: ['batches-numbers'] })
    } catch (e) {
      addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e, 'Could not receive the batch.') })
    } finally { setSaving(false) }
  }

  const g = data?.totals ?? {}
  const batches = data?.results ?? []
  const totalCount = data?.count ?? 0

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#780E20]/10 flex items-center justify-center"><Layers className="w-5 h-5 text-[#780E20]" /></div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900"><span className="block text-sm font-medium text-gray-500">{title}</span>Batch Report</h1>
              <p className="text-gray-500 text-sm mt-0.5">Each loaded batch: who bought it, what was paid and when, and what is still owed.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="br-from" className="text-sm text-gray-500">Received from</label>
            <Input id="br-from" type="date" value={from} max={to} onChange={e => { setFrom(e.target.value); setPage(1) }} className="w-40" />
            <label htmlFor="br-to" className="text-sm text-gray-500">to</label>
            <Input id="br-to" type="date" value={to} max={todayISO()} onChange={e => { setTo(e.target.value); setPage(1) }} className="w-40" />
            {canReceive && (
              <Button onClick={openReceive} disabled={!info?.business_unit_id} className="ml-2">
                <Plus className="w-4 h-4 mr-1" />Receive Batch
              </Button>
            )}
          </div>
        </div>

        {data && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {([
              ['Batches', String(totalCount)],
              ['Sales value', formatCurrency(g.amount ?? 0)],
              ['Paid', formatCurrency(g.paid ?? 0)],
              ['Owed by customers', formatCurrency(g.owed_by_customers ?? 0)],
              ['Owed by other units', formatCurrency(g.owed_by_other_units ?? 0)],
            ] as [string, string][]).map(([label, value]) => (
              <Card key={label} className="border-0 shadow-sm ring-1 ring-gray-100"><CardContent className="p-4">
                <p className="text-xs font-medium text-gray-500 mb-1">{label}</p>
                <p className="text-lg font-bold text-gray-900 tabular-nums">{value}</p>
              </CardContent></Card>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-[#D6892E]" /></div>
        ) : error ? (
          <p className="text-sm text-red-600">{extractErrorMessage(error, 'Could not load the batch report.')}</p>
        ) : data && totalCount === 0 ? (
          <p className="text-sm text-gray-500 py-12 text-center">No batches received in this period.</p>
        ) : batches.map(b => (
          <Card key={b.batch} className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="font-mono">{b.batch_number}</span>
                <span className="text-sm font-normal text-gray-500">
                  Received {formatDate(b.received_date)}
                  {b.trucks_engaged ? ` · ${b.trucks_engaged} trucks` : ''}
                  {` · ${formatNumber(b.quantity_received)}${unit} @ ${formatCurrency(b.cost_per_unit)}`}
                  {` · ${formatNumber(b.remaining)}${unit} left`}
                  {Number(b.transit_loss) > 0 && <span className="text-[#D6892E]">{` · transit loss ${formatNumber(Number(b.transit_loss))}${unit}`}</span>}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Depot</TableHead>
                    <TableHead className="text-right">Waybill</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {b.sales.map(r => (
                    <TableRow key={`s${r.sale_entry}`}>
                      <TableCell className="text-sm whitespace-nowrap">{formatDate(r.date)}</TableCell>
                      <TableCell className="text-sm font-medium">
                        {r.customer}
                        {r.sale_type === 'inter_unit' && <span className="block text-[11px] text-gray-500">Inter-unit</span>}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">{r.depot ?? '—'}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{r.waybill_quantity === null ? '—' : formatNumber(r.waybill_quantity)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatNumber(r.quantity)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatCurrency(r.unit_price)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatCurrency(r.amount)}</TableCell>
                      <TableCell className="text-sm">{paidCell(r.paid_at_sale, r.payments)}</TableCell>
                      <TableCell className={`text-right text-sm tabular-nums ${r.balance > 0 ? 'text-red-600 font-medium' : 'text-gray-300'}`}>
                        {r.balance > 0 ? formatCurrency(r.balance) : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                  {b.transfers.map(t => (
                    <TableRow key={`t${t.transfer}`} className="bg-gray-50/60">
                      <TableCell className="text-sm whitespace-nowrap">{formatDate(t.date)}</TableCell>
                      <TableCell className="text-sm font-medium">
                        {t.to}
                        <span className="block text-[11px] text-gray-500">Transfer{t.truck_plate ? ` · ${t.truck_plate}` : ''}</span>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">—</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatNumber(t.waybill_quantity)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatNumber(t.quantity)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatCurrency(t.unit_price)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatCurrency(t.amount)}</TableCell>
                      <TableCell className="text-sm">{paidCell(0, t.settlements)}</TableCell>
                      <TableCell className={`text-right text-sm tabular-nums ${t.balance > 0 ? 'text-[#780E20] font-medium' : 'text-gray-300'}`}>
                        {t.balance > 0 ? formatCurrency(t.balance) : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="font-semibold border-t-2">
                    <TableCell colSpan={4}>Batch total</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(b.totals.quantity)}</TableCell>
                    <TableCell />
                    <TableCell className="text-right tabular-nums">{formatCurrency(b.totals.amount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrency(b.totals.paid)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrency(b.totals.balance)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
              {b.totals.owed_by_other_units > 0 && (
                <p className="text-xs text-gray-500 mt-2">
                  Of the balance, {formatCurrency(b.totals.owed_by_other_units)} is owed by other business units and
                  {` ${formatCurrency(b.totals.owed_by_customers)}`} by outside customers.
                </p>
              )}
            </CardContent>
          </Card>
        ))}
        {totalCount > PAGE_SIZE && (
          <Pagination currentPage={page} totalPages={Math.ceil(totalCount / PAGE_SIZE)} totalCount={totalCount}
                      pageSize={PAGE_SIZE} onPageChange={setPage} />
        )}

        <Dialog open={recvOpen} onOpenChange={setRecvOpen}>
          <DialogContent className="max-w-md !p-0 overflow-hidden">
            <div className="px-7 pt-7 pb-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Receive a batch</h2>
              <p className="text-sm text-gray-400">As the trading report heads it: the trucks engaged and the cost per litre.</p>
            </div>
            <div className="px-7 py-5 grid grid-cols-2 gap-3">
              <label className="text-sm font-medium text-gray-700">Date loaded
                <Input type="date" value={rv.date} max={todayISO()} onChange={e => setRv({ ...rv, date: e.target.value })} className="mt-1" />
              </label>
              <label className="text-sm font-medium text-gray-700">Batch no.
                <Input value={rv.number} onChange={e => setRv({ ...rv, number: e.target.value })} className="mt-1" />
              </label>
              <label className="text-sm font-medium text-gray-700">Trucks engaged
                <Input type="number" min="1" value={rv.trucks} onChange={e => setRv({ ...rv, trucks: e.target.value })} className="mt-1" />
              </label>
              <label className="text-sm font-medium text-gray-700">Waybill qty ({unit.trim()})
                <Input type="number" value={rv.waybill} onChange={e => setRv({ ...rv, waybill: e.target.value })} className="mt-1" placeholder="e.g. 225000" />
              </label>
              <label className="text-sm font-medium text-gray-700">Received qty ({unit.trim()}) *
                <Input type="number" value={rv.qty} onChange={e => setRv({ ...rv, qty: e.target.value })} className="mt-1" placeholder={rv.waybill || 'What arrived'} />
              </label>
              {Number(rv.waybill) > 0 && Number(rv.qty) > 0 && (
                <p className={`col-span-2 text-sm ${Number(rv.waybill) < Number(rv.qty) ? 'text-red-600' : Number(rv.waybill) > Number(rv.qty) ? 'text-[#D6892E]' : 'text-gray-500'}`}>
                  {Number(rv.waybill) < Number(rv.qty)
                    ? 'Received is more than the waybill: check the figures.'
                    : Number(rv.waybill) > Number(rv.qty)
                      ? `Transit loss ${formatNumber(Number(rv.waybill) - Number(rv.qty))}${unit} (${((Number(rv.waybill) - Number(rv.qty)) / Number(rv.waybill) * 100).toFixed(2)}%)`
                        + (Number(rv.cost) > 0
                          ? `, worth ${formatCurrency((Number(rv.waybill) - Number(rv.qty)) * Number(rv.cost))}. Stock carries what arrived; the loss shows as its own line in the month's P&L.`
                          : '')
                      : 'No transit loss.'}
                </p>
              )}
              <label className="text-sm font-medium text-gray-700">Cost per {unit.trim() === 'kg' ? 'kg' : 'litre'} *
                <Input type="number" value={rv.cost} onChange={e => setRv({ ...rv, cost: e.target.value })} className="mt-1" placeholder="e.g. 1700" />
              </label>
              <label className="text-sm font-medium text-gray-700">Bought from
                <Input value={rv.supplier} onChange={e => setRv({ ...rv, supplier: e.target.value })} className="mt-1" />
              </label>
              {Number(rv.qty) > 0 && Number(rv.cost) > 0 && (
                <div className="col-span-2 text-sm text-gray-600 space-y-0.5">
                  {Number(rv.waybill) > Number(rv.qty) && (
                    <p>Paid on the waybill <span className="font-semibold text-gray-900">{formatCurrency(Number(rv.waybill) * Number(rv.cost))}</span></p>
                  )}
                  <p>Stock value (what arrived) <span className="font-semibold text-gray-900">{formatCurrency(Number(rv.qty) * Number(rv.cost))}</span></p>
                </div>
              )}
            </div>
            <div className="px-7 py-4 bg-gray-50/80 flex justify-end gap-3 border-t border-gray-100">
              <Button variant="outline" onClick={() => setRecvOpen(false)} disabled={saving}>Cancel</Button>
              <Button onClick={submitReceive} loading={saving} disabled={!(Number(rv.qty) > 0) || !(Number(rv.cost) > 0) || !rv.number.trim() || (Number(rv.waybill) > 0 && Number(rv.waybill) < Number(rv.qty))}>Receive batch</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
