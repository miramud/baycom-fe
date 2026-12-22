'use client'

import { useOperationParams } from '@/hooks/useOperationParams'

import { useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { fetchAllPages } from '@/lib/fetchAllPages'
import { formatCurrency, formatDate, formatNumber, todayISO } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import { ArrowDownLeft, ArrowUpRight, Loader2, Repeat, ShoppingBag, Undo2, Wallet } from 'lucide-react'

const PAGE_SIZE = 15

interface BusinessUnit { id: number; name: string; activity_type: string | null }
interface Batch { id: number; batch_number: string; remaining_quantity: string; cost_per_unit: string; received_date: string }
interface Transfer {
  id: number
  business_date: string
  from_business_unit: number
  from_bu_name: string
  to_business_unit: number
  to_bu_name: string
  waybill_quantity: string
  quantity: string
  transit_loss: string
  unit_price: string
  total_amount: string
  amount_settled: string
  balance_due: string
  settlement_status: 'unsettled' | 'partial' | 'settled'
  truck_plate: string
  from_batch_number: string | null
  to_batch_number: string | null
  status: 'pending' | 'approved' | 'completed' | 'cancelled'
  cancel_reason: string
  settlements: Settlement[]
}
interface Settlement {
  id: number
  date: string
  amount: string
  reference: string
  is_void: boolean
  void_reason: string
}
interface OpeningInfo { business_unit_id: number | null; product_id: number | null; product_name: string | null }

const settleBadge = (s: Transfer['settlement_status']) => {
  const styles = {
    settled: 'border-green-300 text-green-700 bg-green-50',
    partial: 'border-amber-300 text-amber-700 bg-amber-50',
    unsettled: 'border-gray-300 text-gray-600',
  }
  const label = { settled: 'Settled', partial: 'Part-paid', unsettled: 'Unpaid' }
  return <Badge variant="outline" className={`text-[10px] px-2 py-0.5 ${styles[s]}`}>{label[s]}</Badge>
}

export default function TransfersPage() {
  const { type, activity, activityType } = useOperationParams()
  // ?view=account (the Supplier Account menu): only what is still owed either way
  const accountView = useSearchParams()?.get('view') === 'account'
  const pageTitle = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`
  // The LPG peddler's truck is loaded at Kuchikau, where the depot officer records each load:
  // here its officer sees the loads and the drops at Garki, and records nothing new
  const lpgTruck = activityType === 'lpg_peddling'
  const { addToast } = useToast()
  const [page, setPage] = useState(1)

  // This unit + its product (the opening-stock lookup already resolves both)
  const { data: info } = useQuery<OpeningInfo>({
    queryKey: ['opening-info', activityType],
    queryFn: () => api.get('sales/daily-activities/opening-stock/', { activity_type: activityType }),
  })
  const buId = info?.business_unit_id ?? null
  const productId = info?.product_id ?? null

  // Other units dealing in the same product (AGO Trading ↔ AGO Peddling …)
  const { data: busData } = useApiList<BusinessUnit>('business-units-all', 'business-units/', { page_size: 100 })
  const counterparts = (busData?.results ?? []).filter(
    b => b.id !== buId && b.activity_type?.startsWith(`${activity}_`),
  )

  const listParams = useMemo(
    () => ({ page, page_size: PAGE_SIZE, business_unit: buId, ordering: '-business_date' }),
    [page, buId],
  )
  const { data, isLoading, refetch } = useQuery<{ count: number; results: Transfer[] }>({
    queryKey: ['transfers', buId, page],
    queryFn: () => api.get('inventory/transfers/', listParams),
    enabled: !!buId,
  })
  const allTransfers = data?.results ?? []
  const transfers = accountView ? allTransfers.filter(t => t.status !== 'cancelled' && t.settlement_status !== 'settled') : allTransfers
  const totalPages = Math.ceil((data?.count ?? 0) / PAGE_SIZE)

  const live = transfers.filter(t => t.status !== 'cancelled')
  const sentOut = live.filter(t => t.from_business_unit === buId)
  const receivedIn = live.filter(t => t.to_business_unit === buId)
  const owedToUs = sentOut.reduce((s, t) => s + Number(t.balance_due), 0)
  const weOwe = receivedIn.reduce((s, t) => s + Number(t.balance_due), 0)

  // ── Record transfer ─────────────────────────────────────────────────────
  const [xferOpen, setXferOpen] = useState(false)
  const [direction, setDirection] = useState<'out' | 'in'>(type === 'trading' ? 'out' : 'in')
  const [counterpartId, setCounterpartId] = useState('')
  const [fromBatchId, setFromBatchId] = useState('')
  const [xDate, setXDate] = useState(todayISO())
  const [xWaybill, setXWaybill] = useState('')
  const [xReceived, setXReceived] = useState('')
  const [xPrice, setXPrice] = useState('')
  const [xTruck, setXTruck] = useState('')
  const [xNotes, setXNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const senderId = direction === 'out' ? buId : Number(counterpartId) || null
  // Every batch of the sender (oldest first), then those with stock left — the
  // API has no remaining>0 filter, and the oldest page alone is mostly spent.
  const { data: batchData } = useQuery<Batch[]>({
    queryKey: ['sender-batches', senderId, productId],
    queryFn: () => fetchAllPages<Batch>('inventory/batches/', {
      business_unit: senderId, product: productId, ordering: 'received_date',
    }),
    enabled: xferOpen && !!senderId && !!productId,
  })
  const senderBatches = (batchData ?? []).filter(b => Number(b.remaining_quantity) > 0)

  const openTransfer = () => {
    setCounterpartId(counterparts[0] ? String(counterparts[0].id) : '')
    setFromBatchId('')
    setXDate(todayISO())
    setXWaybill(''); setXReceived(''); setXPrice(''); setXTruck(''); setXNotes('')
    setXferOpen(true)
  }

  const submitTransfer = async () => {
    if (!buId || !productId || !counterpartId) return
    if (!xReceived || !xPrice) {
      addToast({ type: 'error', title: 'Required', message: 'Enter quantity received and transfer price.' })
      return
    }
    if (xWaybill && Number(xWaybill) < Number(xReceived)) {
      addToast({ type: 'error', title: 'Check quantities', message: 'Waybill quantity cannot be less than quantity received.' })
      return
    }
    if (!xDate || xDate > todayISO()) {
      addToast({ type: 'error', title: 'Invalid date', message: 'Date cannot be empty or in the future.' })
      return
    }
    setSaving(true)
    try {
      await api.post('inventory/transfers/', {
        product: productId,
        from_business_unit: direction === 'out' ? buId : Number(counterpartId),
        to_business_unit: direction === 'out' ? Number(counterpartId) : buId,
        quantity_received: xReceived,
        waybill_quantity: xWaybill || null,
        unit_price: xPrice,
        business_date: xDate,
        from_batch: fromBatchId ? Number(fromBatchId) : null,
        truck_plate: xTruck,
        notes: xNotes,
      })
      addToast({ type: 'success', title: 'Transfer recorded', message: `${formatNumber(Number(xReceived))} received on ${formatDate(xDate)}` })
      setXferOpen(false)
      refetch()
    } catch (e) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not record transfer.') })
    } finally { setSaving(false) }
  }

  // ── Settle ──────────────────────────────────────────────────────────────
  const [settling, setSettling] = useState<Transfer | null>(null)
  const [sAmount, setSAmount] = useState('')
  const [sDate, setSDate] = useState(todayISO())
  const [sRef, setSRef] = useState('')

  const openSettle = (t: Transfer) => {
    setSettling(t); setSAmount(String(Number(t.balance_due))); setSDate(todayISO()); setSRef('')
  }
  const submitSettle = async () => {
    if (!settling || !sAmount) return
    setSaving(true)
    try {
      await api.post(`inventory/transfers/${settling.id}/settle/`, { amount: sAmount, date: sDate, reference: sRef })
      addToast({ type: 'success', title: 'Settlement recorded' })
      setSettling(null)
      refetch()
    } catch (e) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not record settlement.') })
    } finally { setSaving(false) }
  }

  const voidSettlement = async (t: Transfer, st: Settlement) => {
    const reason = voidReasons[st.id]?.trim()
    if (!reason) {
      addToast({ type: 'error', title: 'Reason required', message: 'Say why this settlement is being voided.' })
      return
    }
    setSaving(true)
    try {
      const updated = await api.post<Transfer>(`inventory/transfers/${t.id}/void-settlement/`, { settlement: st.id, reason })
      setSettling(updated as any)
      setSAmount(String(Number((updated as any).balance_due)))
      setVoidReasons(prev => ({ ...prev, [st.id]: '' }))
      addToast({ type: 'success', title: 'Settlement voided' })
      refetch()
    } catch (e) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not void settlement.') })
    } finally { setSaving(false) }
  }
  const [voidReasons, setVoidReasons] = useState<Record<number, string>>({})

  // ── Reverse ─────────────────────────────────────────────────────────────
  const [reversing, setReversing] = useState<Transfer | null>(null)
  const [reverseReason, setReverseReason] = useState('')
  const submitReverse = async () => {
    if (!reversing || !reverseReason.trim()) return
    setSaving(true)
    try {
      await api.post(`inventory/transfers/${reversing.id}/reverse/`, { reason: reverseReason.trim() })
      addToast({ type: 'success', title: 'Transfer reversed', message: 'Stock is back with the sending unit.' })
      setReversing(null)
      refetch()
    } catch (e) {
      addToast({ type: 'error', title: 'Cannot reverse', message: extractErrorMessage(e, 'Could not reverse transfer.') })
    } finally { setSaving(false) }
  }

  // ── Market purchase ─────────────────────────────────────────────────────
  const [buyOpen, setBuyOpen] = useState(false)
  const [bDate, setBDate] = useState(todayISO())
  const [bWaybill, setBWaybill] = useState('')
  const [bReceived, setBReceived] = useState('')
  const [bCost, setBCost] = useState('')
  const [bSupplier, setBSupplier] = useState('Open market')
  const [bTruck, setBTruck] = useState('')

  const openBuy = () => {
    setBDate(todayISO()); setBWaybill(''); setBReceived(''); setBCost(''); setBSupplier('Open market'); setBTruck('')
    setBuyOpen(true)
  }
  const submitBuy = async () => {
    if (!buId || !productId || !bReceived || !bCost) {
      addToast({ type: 'error', title: 'Required', message: 'Enter quantity received and unit cost.' })
      return
    }
    if (!bDate || bDate > todayISO()) {
      addToast({ type: 'error', title: 'Invalid date', message: 'Date cannot be empty or in the future.' })
      return
    }
    setSaving(true)
    try {
      const batch = await api.post<{ batch_number: string }>('inventory/batches/direct-receipt/', {
        product: productId, business_unit: buId,
        quantity_received: bReceived, waybill_quantity: bWaybill || null, unit_cost: bCost,
        received_date: bDate, supplier_name: bSupplier, truck_plate: bTruck,
      })
      addToast({ type: 'success', title: 'Purchase recorded', message: `Batch ${(batch as any).batch_number}` })
      setBuyOpen(false)
    } catch (e) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not record purchase.') })
    } finally { setSaving(false) }
  }

  const unit = activity === 'lpg' ? 'kg' : 'L'
  const field = (label: string, input: React.ReactNode, hint?: string) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {input}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  )

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#D6892E]/10 flex items-center justify-center">
              <Repeat className="w-5 h-5 text-[#D6892E]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900"><span className="block text-sm font-medium text-gray-500">{pageTitle}</span>{accountView ? 'Supplier Account' : type === 'trading' ? `Loads to ${activity.toUpperCase()} Peddling` : lpgTruck ? 'Loads from Kuchikau' : 'Receive Stock'}</h1>
              <p className="text-gray-500 text-sm mt-0.5">
                {type === 'trading'
                  ? 'Loads sent to the peddling unit at the transfer price, and what it still owes for them.'
                  : lpgTruck
                    ? 'Gas loaded onto the truck at Kuchikau, at cost, as the depot officer records it, and the drops made at Garki.'
                    : 'Product moved between units, internal settlements, and stock bought outside procurement.'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {/* A trading unit receives its batches on the Batch Report */}
            {type !== 'trading' && !lpgTruck && (
              <Button variant="outline" onClick={openBuy} disabled={!buId}>
                <ShoppingBag className="w-4 h-4 mr-2" />Record Market Purchase
              </Button>
            )}
            {!lpgTruck && <Button onClick={openTransfer} disabled={!buId || counterparts.length === 0}>
              <Repeat className="w-4 h-4 mr-2" />{type === 'trading' ? 'Record a load' : 'Record Transfer'}
            </Button>}
          </div>
        </div>

        <div className={`grid grid-cols-2 gap-4 ${type === 'trading' ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100"><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Sent out (this page)</p>
            <p className="text-xl font-bold text-gray-900">{formatNumber(sentOut.reduce((s, t) => s + Number(t.waybill_quantity), 0))} <span className="text-xs font-normal text-gray-400">{unit}</span></p>
          </CardContent></Card>
          {/* A trading unit receives its batches on the Batch Report, never from another unit */}
          {type !== 'trading' && (
          <Card className="border-0 shadow-sm ring-1 ring-gray-100"><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Received (this page)</p>
            <p className="text-xl font-bold text-gray-900">{formatNumber(receivedIn.reduce((s, t) => s + Number(t.quantity), 0))} <span className="text-xs font-normal text-gray-400">{unit}</span></p>
          </CardContent></Card>
          )}
          <Card className="border-0 shadow-sm ring-1 ring-green-100"><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Owed to this unit</p>
            <p className="text-xl font-bold text-[#164E20]">{formatCurrency(owedToUs)}</p>
          </CardContent></Card>
          <Card className={`border-0 shadow-sm ring-1 ${weOwe > 0 ? 'ring-red-100' : 'ring-gray-100'}`}><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">This unit owes</p>
            <p className={`text-xl font-bold ${weOwe > 0 ? 'text-red-600' : 'text-gray-900'}`}>{formatCurrency(weOwe)}</p>
          </CardContent></Card>
        </div>

        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3"><CardTitle className="text-base">Transfers</CardTitle></CardHeader>
          <CardContent>
            {isLoading || !buId ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-7 h-7 animate-spin text-[#D6892E]" /><span className="ml-3 text-gray-500">Loading…</span>
              </div>
            ) : transfers.length === 0 ? (
              <div className="text-center py-16">
                <Repeat className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                <p className="font-medium text-gray-600">No transfers yet</p>
                <p className="text-sm text-gray-400 mt-1">Use “Record Transfer” when product moves between {activity.toUpperCase()} units.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Direction</TableHead>
                        <TableHead>Batch</TableHead>
                        <TableHead>Truck</TableHead>
                        <TableHead className="text-right">Waybill</TableHead>
                        <TableHead className="text-right">Received</TableHead>
                        <TableHead className="text-right">Loss</TableHead>
                        <TableHead className="text-right">Price</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transfers.map(t => {
                        const out = t.from_business_unit === buId
                        return (
                          <TableRow key={t.id} className={t.status === 'cancelled' ? 'opacity-60' : ''}>
                            <TableCell className="text-sm whitespace-nowrap">{formatDate(t.business_date)}</TableCell>
                            <TableCell className="text-sm">
                              <span className={`inline-flex items-center gap-1 font-medium ${out ? 'text-[#780E20]' : 'text-[#164E20]'}`}>
                                {out ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownLeft className="w-3.5 h-3.5" />}
                                {out ? `To ${t.to_bu_name}` : `From ${t.from_bu_name}`}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs font-mono text-gray-600 whitespace-nowrap">
                              {(out ? t.from_batch_number : t.to_batch_number) ?? '—'}
                            </TableCell>
                            <TableCell className="text-xs font-mono">{t.truck_plate || '—'}</TableCell>
                            <TableCell className="text-right text-sm tabular-nums">{formatNumber(Number(t.waybill_quantity))}</TableCell>
                            <TableCell className="text-right text-sm tabular-nums">{formatNumber(Number(t.quantity))}</TableCell>
                            <TableCell className={`text-right text-sm tabular-nums ${Number(t.transit_loss) > 0 ? 'text-red-600' : 'text-gray-300'}`}>
                              {Number(t.transit_loss) > 0 ? formatNumber(Number(t.transit_loss)) : '—'}
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums">{formatCurrency(Number(t.unit_price))}</TableCell>
                            <TableCell className="text-right text-sm font-semibold tabular-nums">{formatCurrency(Number(t.total_amount))}</TableCell>
                            <TableCell className="text-right text-sm tabular-nums">
                              {Number(t.balance_due) > 0 ? formatCurrency(Number(t.balance_due)) : <span className="text-gray-300">—</span>}
                            </TableCell>
                            <TableCell className="text-center">
                              {t.status === 'cancelled' ? (
                                <span title={t.cancel_reason}>
                                  <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-gray-300 text-gray-500 line-through">Reversed</Badge>
                                </span>
                              ) : settleBadge(t.settlement_status)}
                            </TableCell>
                            <TableCell className="text-right">
                              {/* The truck's loads are settled with Kuchikau by Finance (Unit Accounts) and reversed there */}
                              {t.status !== 'cancelled' && !lpgTruck && (
                                <div className="flex justify-end gap-1.5">
                                  {(Number(t.balance_due) > 0 || t.settlements.length > 0) && (
                                    <Button variant="outline" size="sm" onClick={() => openSettle(t)}>
                                      <Wallet className="w-3.5 h-3.5 mr-1.5" />{Number(t.balance_due) > 0 ? 'Settle' : 'Payments'}
                                    </Button>
                                  )}
                                  <Button variant="ghost" size="sm" title="Reverse transfer" onClick={() => { setReversing(t); setReverseReason('') }}>
                                    <Undo2 className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
                {totalPages > 1 && (
                  <Pagination currentPage={page} totalPages={totalPages} totalCount={data?.count ?? 0} pageSize={PAGE_SIZE} onPageChange={setPage} className="mt-4" />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Record transfer ─────────────────────────────────────────────── */}
      <Dialog open={xferOpen} onOpenChange={setXferOpen}>
        <DialogContent className="max-w-lg !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">{type === 'trading' ? 'Record a load' : 'Record Transfer'}</h2>
            <p className="text-sm text-gray-400">{info?.product_name ?? activity.toUpperCase()} moving between units. Stock moves on the date you enter.</p>
          </div>
          <div className="px-7 py-5 space-y-4 max-h-[65vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2">
              {(['out', 'in'] as const).map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => { setDirection(d); setFromBatchId('') }}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${direction === d ? 'border-[#780E20] bg-[#780E20]/5 text-[#780E20]' : 'border-gray-200 text-gray-600'}`}
                >
                  {d === 'out' ? 'Sent from this unit' : 'Received by this unit'}
                </button>
              ))}
            </div>
            {field(direction === 'out' ? 'Sent to' : 'Received from', (
              <Select value={counterpartId} onValueChange={v => { setCounterpartId(v); setFromBatchId('') }}>
                <SelectTrigger><SelectValue placeholder="Select unit" /></SelectTrigger>
                <SelectContent>
                  {counterparts.map(b => <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            ))}
            {field('Sending batch', (
              <Select value={fromBatchId} onValueChange={setFromBatchId}>
                <SelectTrigger><SelectValue placeholder="Oldest first (FIFO)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Oldest first (FIFO)</SelectItem>
                  {senderBatches.map(b => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.batch_number}: {formatNumber(Number(b.remaining_quantity))} {unit} left @ {formatCurrency(Number(b.cost_per_unit))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ), 'Pick the loaded batch (e.g. 3RD BATCH) so the receiving batch gets the same number.')}
            <div className="grid grid-cols-2 gap-3">
              {field('Date', <Input type="date" value={xDate} max={todayISO()} onChange={e => setXDate(e.target.value)} />)}
              {field('Truck plate', <Input value={xTruck} onChange={e => setXTruck(e.target.value)} placeholder="e.g. KSF589YK" />)}
              {field(`Waybill qty (${unit})`, <Input type="number" value={xWaybill} onChange={e => setXWaybill(e.target.value)} placeholder="Same as received" />)}
              {field(`Received qty (${unit}) *`, <Input type="number" value={xReceived} onChange={e => setXReceived(e.target.value)} />)}
            </div>
            {field('Transfer price per unit *', <Input type="number" value={xPrice} onChange={e => setXPrice(e.target.value)} placeholder="e.g. 997" />,
              'The receiving unit is charged waybill qty × price and owes it until settled.')}
            {xReceived && xPrice && (
              <p className="text-sm text-gray-600">
                Amount: <span className="font-semibold">{formatCurrency(Number(xWaybill || xReceived) * Number(xPrice))}</span>
                {xWaybill && Number(xWaybill) > Number(xReceived) && (
                  <span className="ml-3 text-red-600">Transit loss {formatNumber(Number(xWaybill) - Number(xReceived))} {unit}</span>
                )}
              </p>
            )}
            {field('Notes', <Input value={xNotes} onChange={e => setXNotes(e.target.value)} />)}
          </div>
          <div className="px-7 py-4 bg-gray-50/80 flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" onClick={() => setXferOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={submitTransfer} loading={saving} disabled={!counterpartId || !xReceived || !xPrice}>Save Transfer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Settle ──────────────────────────────────────────────────────── */}
      <Dialog open={!!settling} onOpenChange={o => !o && setSettling(null)}>
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Record Settlement</h2>
            {settling && (
              <p className="text-sm text-gray-400">
                {settling.to_bu_name} paying {settling.from_bu_name}: {formatCurrency(Number(settling.balance_due))} still due
              </p>
            )}
          </div>
          <div className="px-7 py-5 space-y-4">
            {settling && settling.settlements.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-gray-500 uppercase">Payments so far</p>
                {settling.settlements.map(st => (
                  <div key={st.id} className={`rounded-lg border px-3 py-2 text-sm ${st.is_void ? 'border-gray-100 text-gray-400' : 'border-gray-200'}`}>
                    <div className="flex justify-between gap-2">
                      <span className={st.is_void ? 'line-through' : ''}>
                        {formatDate(st.date)} · {formatCurrency(Number(st.amount))}{st.reference ? ` · ${st.reference}` : ''}
                      </span>
                      {st.is_void && <span className="text-xs">Void: {st.void_reason}</span>}
                    </div>
                    {!st.is_void && (
                      <div className="flex gap-2 mt-2">
                        <Input
                          className="h-8 text-xs"
                          aria-label="Reason to void"
                          placeholder="Reason to void (e.g. posted twice)"
                          value={voidReasons[st.id] ?? ''}
                          onChange={e => setVoidReasons(prev => ({ ...prev, [st.id]: e.target.value }))}
                        />
                        <Button variant="outline" size="sm" className="h-8" disabled={saving} onClick={() => voidSettlement(settling, st)}>
                          Void
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {settling && Number(settling.balance_due) > 0 && (<>
            {field('Amount *', <Input type="number" value={sAmount} onChange={e => setSAmount(e.target.value)} />)}
            {field('Date paid', <Input type="date" value={sDate} max={todayISO()} onChange={e => setSDate(e.target.value)} />)}
            {field('Reference', <Input value={sRef} onChange={e => setSRef(e.target.value)} placeholder="Transfer / teller ref" />)}
            </>)}
          </div>
          <div className="px-7 py-4 bg-gray-50/80 flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" onClick={() => setSettling(null)} disabled={saving}>Cancel</Button>
            {settling && Number(settling.balance_due) > 0 && (
              <Button onClick={submitSettle} loading={saving} disabled={!sAmount}>Save Settlement</Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Reverse ─────────────────────────────────────────────────────── */}
      <Dialog open={!!reversing} onOpenChange={o => !o && setReversing(null)}>
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Reverse Transfer</h2>
            {reversing && (
              <p className="text-sm text-gray-500">
                {formatNumber(Number(reversing.waybill_quantity))} goes back to {reversing.from_bu_name}
                {reversing.to_batch_number ? ` and batch ${reversing.to_batch_number} is removed from ${reversing.to_bu_name}` : ''}.
                Both daily books are corrected on {formatDate(reversing.business_date)}.
              </p>
            )}
          </div>
          <div className="px-7 py-5 space-y-3">
            <p className="text-xs text-gray-500">
              Not possible once {reversing?.to_bu_name ?? 'the receiving unit'} has sold any of this stock, or while
              payments stand against it. Remove those sales or void those payments first.
            </p>
            {field('Reason *', <Input value={reverseReason} onChange={e => setReverseReason(e.target.value)} placeholder="e.g. Entered against the wrong batch" />)}
          </div>
          <div className="px-7 py-4 bg-gray-50/80 flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" onClick={() => setReversing(null)} disabled={saving}>Cancel</Button>
            <Button onClick={submitReverse} loading={saving} disabled={!reverseReason.trim()} className="bg-[#780E20] hover:bg-[#9a1a30]">
              Reverse Transfer
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Market purchase ─────────────────────────────────────────────── */}
      <Dialog open={buyOpen} onOpenChange={setBuyOpen}>
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Record Market Purchase</h2>
            <p className="text-sm text-gray-400">Product bought directly, without a memo or purchase order.</p>
          </div>
          <div className="px-7 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {field('Date received', <Input type="date" value={bDate} max={todayISO()} onChange={e => setBDate(e.target.value)} />)}
              {field('Truck plate', <Input value={bTruck} onChange={e => setBTruck(e.target.value)} />)}
              {field(`Waybill qty (${unit})`, <Input type="number" value={bWaybill} onChange={e => setBWaybill(e.target.value)} placeholder="Same as received" />)}
              {field(`Received qty (${unit}) *`, <Input type="number" value={bReceived} onChange={e => setBReceived(e.target.value)} />)}
            </div>
            {field('Cost per unit *', <Input type="number" value={bCost} onChange={e => setBCost(e.target.value)} />)}
            {field('Supplier', <Input value={bSupplier} onChange={e => setBSupplier(e.target.value)} />,
              'Saved as a market batch (…-MKT-01, -02 …) and costed for FIFO.')}
          </div>
          <div className="px-7 py-4 bg-gray-50/80 flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" onClick={() => setBuyOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={submitBuy} loading={saving} disabled={!bReceived || !bCost}>Save Purchase</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
