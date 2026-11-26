'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { format } from 'date-fns'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { extractErrorMessage } from '@/lib/errorUtils'
import { BELOW_COST_CODE, errorCode } from '@/lib/dealer-price-api'
import type { InternalDepot } from '@/lib/internal-depot-api'
import depotSupplyApi, {
  NO_PRICE_CODE, unitLabel, type Dispatch, type OrderOrigin, type SupplyOrder,
} from '@/lib/depot-supply-api'

const today = () => format(new Date(), 'yyyy-MM-dd')
const num = (v: string | number | null | undefined) => Number(v ?? 0)
const fmt = (v: number, dp = 2) => v.toLocaleString(undefined, { minimumFractionDigits: dp, maximumFractionDigits: dp })

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  )
}

function useAction<T>(fn: () => Promise<T>, done: (r: T) => void, title: string, onError?: (e: any) => void) {
  const { addToast } = useToast()
  return useMutation({
    mutationFn: fn,
    onSuccess: done,
    onError: (e: any) => {
      onError?.(e)
      addToast({ type: 'error', title, message: extractErrorMessage(e, 'Please try again.') })
    },
  })
}

interface Unit { id: number; name: string; code: string }

// ── New supply order ────────────────────────────────────────────────────────

export function NewOrderDialog({ open, onOpenChange, depots, units, onDone }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  depots: InternalDepot[]
  units: Unit[]
  onDone: (order: SupplyOrder) => void
}) {
  const options = useMemo(() => depots.filter((d) => d.is_active).flatMap((d) =>
    d.products.filter((p) => p.is_active).map((p) => ({ depot: d, product: p }))), [depots])
  const [form, setForm] = useState({ depot_product: '', receiving_unit: '', quantity: '', origin: 'request' as OrderOrigin, required_by: '', notes: '' })
  useEffect(() => {
    if (open) setForm({ depot_product: options.length === 1 ? String(options[0].product.id) : '', receiving_unit: '', quantity: '', origin: 'request', required_by: '', notes: '' })
  }, [open, options])

  const chosen = options.find((o) => String(o.product.id) === form.depot_product)
  const receivers = units.filter((u) => u.id !== chosen?.depot.business_unit)
  const policy = chosen?.product.current_policy
  const unit = unitLabel(chosen?.product.unit_of_measure)
  const qty = num(form.quantity)
  const needsApproval = !!policy && (policy.approval_mode === 'always'
    || (policy.approval_mode === 'above_threshold' && qty > num(policy.approval_threshold_qty)))

  const submit = useAction(() => depotSupplyApi.raiseOrder({
    depot_product: Number(form.depot_product), receiving_unit: Number(form.receiving_unit), quantity: form.quantity,
    origin: form.origin, required_by: form.required_by || null, notes: form.notes,
  }), (order) => { onDone(order); onOpenChange(false) }, 'Could not raise the order')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New supply order</DialogTitle>
          <DialogDescription>Order stock from a depot for a unit, or push stock to a unit from the depot.</DialogDescription>
        </DialogHeader>
        <div className="px-7 pb-4 space-y-4">
          <Field label="Who is raising it">
            <div className="grid grid-cols-2 gap-2">
              {([['request', 'The receiving unit (request)'], ['push', 'The depot (push)']] as const).map(([value, label]) => (
                <button key={value} type="button" onClick={() => setForm({ ...form, origin: value })}
                  className={`rounded-lg border px-3 py-2 text-sm text-left ${form.origin === value ? 'border-[#780E20] bg-[#780E20]/5 text-[#780E20] font-medium' : 'border-gray-200 text-gray-700'}`}>
                  {label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Depot and product *">
            <Select value={form.depot_product} onValueChange={(v) => setForm({ ...form, depot_product: v, receiving_unit: '' })}>
              <SelectTrigger>
                <SelectValue placeholder="Choose depot product" />
                <SelectContent>
                  {options.map((o) => (
                    <SelectItem key={o.product.id} value={String(o.product.id)}>{o.depot.business_unit_name} · {o.product.product_name}</SelectItem>
                  ))}
                </SelectContent>
              </SelectTrigger>
            </Select>
          </Field>
          <Field label="Receiving unit *">
            <Select value={form.receiving_unit} onValueChange={(v) => setForm({ ...form, receiving_unit: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Who gets the stock" />
                <SelectContent>
                  {receivers.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name} ({u.code})</SelectItem>)}
                </SelectContent>
              </SelectTrigger>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Quantity (${unit}) *`}>
              <Input type="number" min="0" step="0.01" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </Field>
            <Field label="Needed by">
              <Input type="date" value={form.required_by} min={today()} onChange={(e) => setForm({ ...form, required_by: e.target.value })} />
            </Field>
          </div>
          <Field label="Notes">
            <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional" />
          </Field>
          {policy && qty > 0 && (
            <p className={`text-sm rounded-lg px-3 py-2 ${needsApproval ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-800'}`}>
              {needsApproval
                ? `This order needs approval by the ${policy.approver_role === 'hq' ? 'HQ' : 'depot manager'} before it can be dispatched.`
                : 'Approved at once for as much as the depot has free; that quantity is reserved for this order.'}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submit.isPending}>Cancel</Button>
          <Button onClick={() => submit.mutate()} loading={submit.isPending}
            disabled={!form.depot_product || !form.receiving_unit || qty <= 0}>Raise order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Approve ─────────────────────────────────────────────────────────────────

export function ApproveDialog({ order, onClose, onDone }: { order: SupplyOrder | null; onClose: () => void; onDone: () => void }) {
  const [qty, setQty] = useState('')
  useEffect(() => { if (order) setQty(String(num(order.requested_qty))) }, [order])
  const submit = useAction(() => depotSupplyApi.approve(order!.id, qty), () => { onDone(); onClose() }, 'Could not approve')
  const unit = unitLabel(order?.unit_of_measure)
  return (
    <Dialog open={!!order} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Approve {order?.number}</DialogTitle>
          <DialogDescription>
            {order?.receiving_unit_name} asked for {fmt(num(order?.requested_qty))} {unit}. You can approve part of it; the approved quantity is reserved.
          </DialogDescription>
        </DialogHeader>
        <div className="px-7 pb-4">
          <Field label={`Approved quantity (${unit})`}>
            <Input type="number" min="0" step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => submit.mutate()} loading={submit.isPending} disabled={num(qty) <= 0}>Approve</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Reason (reject, cancel, return, reverse) ────────────────────────────────

export function ReasonDialog({ open, title, description, confirmLabel, destructive, onClose, onConfirm, loading }: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  destructive?: boolean
  onClose: () => void
  onConfirm: (reason: string) => void
  loading?: boolean
}) {
  const [reason, setReason] = useState('')
  useEffect(() => { if (open) setReason('') }, [open])
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="px-7 pb-4">
          <Field label="Reason *">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>Back</Button>
          <Button variant={destructive ? 'destructive' : 'default'} onClick={() => onConfirm(reason.trim())}
            loading={loading} disabled={!reason.trim()}>{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Dispatch a truck ────────────────────────────────────────────────────────

export function DispatchDialog({ order, onClose, onDone }: { order: SupplyOrder | null; onClose: () => void; onDone: (d: Dispatch) => void }) {
  const blank = { waybill_qty: '', dispatch_date: today(), waybill_number: '', truck_plate: '', driver_name: '', haulier_name: '', notes: '', below_cost_reason: '' }
  const [form, setForm] = useState(blank)
  const [askReason, setAskReason] = useState(false)
  useEffect(() => {
    if (order) setForm({ ...blank, waybill_qty: num(order.remaining_qty) > 0 ? String(num(order.remaining_qty)) : '' })
    setAskReason(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order])
  const unit = unitLabel(order?.unit_of_measure)
  const qty = num(form.waybill_qty)
  const over = order ? qty - num(order.remaining_qty) : 0

  // The unit's price from the depot's price list on the dispatch date, and the FIFO cost.
  const quoteQ = useQuery({
    queryKey: ['depot-dispatch-quote', order?.id, form.dispatch_date],
    queryFn: () => depotSupplyApi.quote(order!.id, form.dispatch_date || undefined),
    enabled: !!order,
  })
  const quote = quoteQ.data
  const price = quote && quote.unit_price !== null ? num(quote.unit_price) : null
  const cost = quote && quote.cost !== null ? num(quote.cost) : null
  const noPrice = !!quote && price === null
  const belowCost = !noPrice && (!!quote?.below_cost || askReason)

  const submit = useAction(() => depotSupplyApi.dispatch(order!.id, {
    ...form, below_cost_reason: belowCost ? form.below_cost_reason.trim() : '',
  }), (d) => { onDone(d); onClose() }, 'Could not dispatch', (e) => {
    if (errorCode(e) === BELOW_COST_CODE) setAskReason(true)
    if (errorCode(e) === NO_PRICE_CODE) quoteQ.refetch()
  })

  return (
    <Dialog open={!!order} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Dispatch against {order?.number}</DialogTitle>
          <DialogDescription>
            To {order?.receiving_unit_name}. {fmt(num(order?.remaining_qty))} {unit} left on this order. Dispatching sells the waybill
            quantity to {order?.receiving_unit_name} at its price from the depot price list and raises a purchase order at
            {' '}{order?.receiving_unit_name}. The stock is in transit until they record the receipt.
          </DialogDescription>
        </DialogHeader>
        <div className="px-7 pb-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Waybill quantity (${unit}) *`}>
              <Input type="number" min="0" step="0.01" value={form.waybill_qty} onChange={(e) => setForm({ ...form, waybill_qty: e.target.value })} />
            </Field>
            <Field label="Dispatch date">
              <Input type="date" max={today()} value={form.dispatch_date} onChange={(e) => setForm({ ...form, dispatch_date: e.target.value })} />
            </Field>
          </div>
          {over > 0 && (
            <p className="text-sm rounded-lg px-3 py-2 bg-amber-50 text-amber-800">
              {order?.needs_approval
                ? `That is ${fmt(over)} ${unit} more than was approved. Orders that needed approval cannot be over-dispatched.`
                : `That is ${fmt(over)} ${unit} more than the order. It is allowed if the depot has the free stock.`}
            </p>
          )}
          <div className="rounded-lg border border-gray-200 px-3 py-2 text-sm space-y-1">
            {quoteQ.isLoading ? (
              <div className="text-gray-500">Getting the price…</div>
            ) : noPrice ? (
              <p className="flex gap-2 text-amber-800">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>
                  {quote?.customer_name || order?.receiving_unit_name} has no price on {form.dispatch_date || 'this date'}.
                  {' '}<Link href="/depot-supply/prices" className="underline font-medium">Set it on Depot Prices</Link> first.
                </span>
              </p>
            ) : (
              <>
                <div className="flex justify-between"><span className="text-gray-500">Price to {order?.receiving_unit_name}</span>
                  <span className="font-medium">₦{fmt(price ?? 0)} / {unit}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">FIFO cost</span>
                  <span>{cost !== null ? `₦${fmt(cost)} / ${unit}` : '—'}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Amount {order?.receiving_unit_name} will owe</span>
                  <span className="font-semibold">₦{fmt(qty * (price ?? 0))}</span></div>
                {cost !== null && price !== null && (
                  <div className="flex justify-between text-xs"><span className="text-gray-500">Depot profit</span>
                    <span className={price < cost ? 'text-red-700 font-medium' : ''}>₦{fmt(qty * (price - cost))}</span></div>
                )}
              </>
            )}
          </div>
          {belowCost && (
            <Field label="Reason for selling below cost *">
              <Textarea rows={2} value={form.below_cost_reason} onChange={(e) => setForm({ ...form, below_cost_reason: e.target.value })}
                placeholder="The price is below the FIFO cost. Say why." />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Truck plate *">
              <Input value={form.truck_plate} onChange={(e) => setForm({ ...form, truck_plate: e.target.value.toUpperCase() })} />
            </Field>
            <Field label="Driver *">
              <Input value={form.driver_name} onChange={(e) => setForm({ ...form, driver_name: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Haulier">
              <Input value={form.haulier_name} onChange={(e) => setForm({ ...form, haulier_name: e.target.value })} placeholder="Optional" />
            </Field>
            <Field label="Waybill number">
              <Input value={form.waybill_number} onChange={(e) => setForm({ ...form, waybill_number: e.target.value })} />
            </Field>
          </div>
          <Field label="Notes">
            <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional" />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={submit.isPending}>Cancel</Button>
          <Button onClick={() => submit.mutate()} loading={submit.isPending}
            disabled={qty <= 0 || !form.truck_plate.trim() || !form.driver_name.trim() || noPrice
              || (belowCost && !form.below_cost_reason.trim())}>Dispatch</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Record receipt (GRN) ────────────────────────────────────────────────────

export function ReceiveDialog({ dispatch, onClose, onDone }: { dispatch: Dispatch | null; onClose: () => void; onDone: (d: Dispatch) => void }) {
  const [form, setForm] = useState({ received_qty: '', received_date: today(), remarks: '', receiver_tank_reading: '' })
  useEffect(() => {
    if (dispatch) setForm({ received_qty: '', received_date: today(), remarks: '', receiver_tank_reading: '' })
  }, [dispatch])
  const unit = unitLabel(dispatch?.unit_of_measure)
  const waybill = num(dispatch?.waybill_qty)
  const entered = form.received_qty.trim() !== ''
  const received = num(form.received_qty)
  const loss = Math.max(waybill - received, 0)
  const over = Math.max(received - waybill, 0)
  const lossPct = waybill ? (loss * 100) / waybill : 0
  const submit = useAction(() => depotSupplyApi.receive(dispatch!.id, {
    received_qty: form.received_qty, received_date: form.received_date || null, remarks: form.remarks,
    receiver_tank_reading: form.receiver_tank_reading || null,
  }), (d) => { onDone(d); onClose() }, 'Could not record the receipt')

  return (
    <Dialog open={!!dispatch} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Record receipt (GRN) for {dispatch?.number}</DialogTitle>
          <DialogDescription>
            {dispatch?.truck_plate} ({dispatch?.driver_name}) left {dispatch?.depot_name} on {dispatch?.dispatch_date} with {fmt(waybill)} {unit}.
            Weigh what arrived. This makes the goods received note on purchase order {dispatch?.purchase_order_number || '—'}; it is the
            same receipt as receiving that order in Procurement.
          </DialogDescription>
        </DialogHeader>
        <div className="px-7 pb-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Quantity received (${unit}) *`}>
              <Input type="number" min="0" step="0.01" value={form.received_qty} onChange={(e) => setForm({ ...form, received_qty: e.target.value })} />
            </Field>
            <Field label="Received on">
              <Input type="date" min={dispatch?.dispatch_date} max={today()} value={form.received_date}
                onChange={(e) => setForm({ ...form, received_date: e.target.value })} />
            </Field>
          </div>
          {entered && (
            <div className="rounded-lg border border-gray-200 px-3 py-2 text-sm space-y-1">
              <div className="flex justify-between"><span className="text-gray-500">Billed by {dispatch?.depot_name} (waybill × price)</span>
                <span className="font-medium">₦{fmt(num(dispatch?.amount))}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Transit loss</span>
                <span className="font-medium">{fmt(loss)} {unit} ({fmt(lossPct)}%)</span></div>
              <p className="text-xs text-gray-500">
                The loss is recorded on the GRN like any supplier delivery. What you owe the depot does not change.
              </p>
            </div>
          )}
          {over > 0 && (
            <p className="flex gap-2 text-sm rounded-lg px-3 py-2 bg-amber-50 text-amber-800">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              {fmt(over)} {unit} more than the waybill. Explain it below; the dispatch will be flagged for review.
            </p>
          )}
          <Field label={over > 0 ? 'Remarks *' : 'Remarks'}>
            <Textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
          </Field>
          <Field label={`Tank reading after offloading (${unit})`}>
            <Input type="number" min="0" step="0.01" value={form.receiver_tank_reading}
              onChange={(e) => setForm({ ...form, receiver_tank_reading: e.target.value })} placeholder="Optional" />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={submit.isPending}>Cancel</Button>
          <Button onClick={() => submit.mutate()} loading={submit.isPending}
            disabled={!entered || received < 0 || (over > 0 && !form.remarks.trim())}>Record receipt</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
