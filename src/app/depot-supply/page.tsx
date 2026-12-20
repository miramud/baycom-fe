'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Check, FileText, Lightbulb, Loader2, PackageCheck, Plus, RotateCcw, Tag, Truck, Undo2, Warehouse, X } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/lib/errorUtils'
import { useAuthStore } from '@/store/authStore'
import internalDepotApi, { type InternalDepot } from '@/lib/internal-depot-api'
import depotSupplyApi, {
  DISPATCH_STATUS_LABELS,
  OPEN_ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  unitLabel,
  type Dispatch,
  type SupplyOrder,
} from '@/lib/depot-supply-api'
import { ApproveDialog, DispatchDialog, NewOrderDialog, ReasonDialog, ReceiveDialog } from '@/components/internal-depots/SupplyDialogs'

const HQ_ROLES = ['admin', 'coo', 'managing_director']
const n = (v: string | number | null | undefined) => Number(v ?? 0)
const qty = (v: string | number | null | undefined) => n(v).toLocaleString(undefined, { maximumFractionDigits: 2 })
const money = (v: string | number | null | undefined) => `₦${n(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

interface Unit { id: number; name: string; code: string; is_active: boolean }

type ReasonAction =
  | { kind: 'reject' | 'cancel'; order: SupplyOrder }
  | { kind: 'return' | 'reverse'; dispatch: Dispatch }

const PAYMENT_TEXT = { paid: 'Paid', partial: 'Part paid', unpaid: 'Unpaid' } as const

/** The purchase order and GRN at the receiving unit, linked to Procurement. */
function PoGrn({ d }: { d: Dispatch }) {
  if (!d.purchase_order) return <span className="text-gray-400">—</span>
  return (
    <div>
      <Link href={`/procurement/purchase-orders/${d.purchase_order}`} className="text-[#780E20] hover:underline">
        {d.purchase_order_number || 'Purchase order'}
      </Link>
      <div className="text-xs text-gray-500">{d.grn_number ? `GRN ${d.grn_number}` : 'Not received yet'}</div>
    </div>
  )
}

const REASON_TEXT = {
  reject: { title: 'Reject order', description: 'The receiving unit will see the reason.', confirm: 'Reject', destructive: true },
  cancel: { title: 'Cancel order', description: 'Anything not yet dispatched is released back to the depot\'s free stock. An order with dispatches is closed short.', confirm: 'Cancel order', destructive: true },
  return: { title: 'Truck returned to depot', description: 'The stock goes back to the depot on the lots it came from, and the order can be dispatched again.', confirm: 'Return to depot', destructive: false },
  reverse: { title: 'Reverse receipt', description: 'Undoes the GRN and the sale: the receiving unit gives the stock back, the depot gets it back on its original lots, and the unit\'s balance is undone. Money already paid stays with the unit as credit. Refused if the stock was used.', confirm: 'Reverse', destructive: true },
} as const

function DepotStockCard({ depot }: { depot: InternalDepot }) {
  const { data } = useQuery({ queryKey: ['depot-stock', depot.id], queryFn: () => depotSupplyApi.stock(depot.id) })
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <Warehouse className="w-5 h-5 text-[#780E20]" />
          <h2 className="font-semibold text-gray-900">{depot.business_unit_name}</h2>
        </div>
        {(data ?? []).filter((s) => s.is_active).map((s) => {
          const u = unitLabel(s.unit_of_measure)
          return (
            <div key={s.depot_product} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              {([['On hand', s.on_hand], ['Reserved for orders', s.reserved], ['Free to order', s.free], ['In transit', s.in_transit]] as const).map(([label, value]) => (
                <div key={label} className="rounded-lg bg-gray-50 px-3 py-2">
                  <div className="text-xs text-gray-500">{s.product_name} · {label}</div>
                  <div className="text-lg font-semibold text-gray-900">{qty(value)} <span className="text-xs font-normal text-gray-500">{u}</span></div>
                </div>
              ))}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

function Th({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return <th className={`px-3 py-2 text-xs font-medium text-gray-500 uppercase tracking-wide ${right ? 'text-right' : 'text-left'}`}>{children}</th>
}
function Td({ children, right, className = '' }: { children?: React.ReactNode; right?: boolean; className?: string }) {
  return <td className={`px-3 py-2 text-sm text-gray-800 ${right ? 'text-right tabular-nums' : ''} ${className}`}>{children}</td>
}

function Section({ title, icon: Icon, count, children, empty }: {
  title: string; icon: any; count: number; children: React.ReactNode; empty: string
}) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
          <Icon className="w-5 h-5 text-[#780E20]" />
          <h2 className="font-semibold text-gray-900">{title}</h2>
          <Badge variant="secondary">{count}</Badge>
        </div>
        {count === 0 ? <p className="px-5 py-8 text-sm text-gray-500 text-center">{empty}</p> : <div className="overflow-x-auto">{children}</div>}
      </CardContent>
    </Card>
  )
}

export default function DepotSupplyPage() {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user) as any
  const isHQ = !!user && (user.is_superuser || HQ_ROLES.includes(user.role))
  const [unitFilter, setUnitFilter] = useState('all')
  const params = unitFilter === 'all' ? {} : { business_unit: unitFilter }

  const { data: depotData } = useQuery({ queryKey: ['internal-depots'], queryFn: () => internalDepotApi.list() })
  const depots = (depotData?.results ?? []).filter((d) => d.is_active)
  const { data: unitData } = useApiList<Unit>('business-units', 'business-units/', { page_size: 200 })
  const units = (unitData?.results ?? []).filter((u) => u.is_active)

  const ordersQ = useQuery({
    queryKey: ['depot-orders', unitFilter],
    queryFn: () => depotSupplyApi.orders({ ...params, status: OPEN_ORDER_STATUSES.join(',') }),
  })
  const transitQ = useQuery({
    queryKey: ['depot-dispatches', 'in_transit', unitFilter],
    queryFn: () => depotSupplyApi.dispatches({ ...params, status: 'in_transit' }),
  })
  const recentQ = useQuery({
    queryKey: ['depot-dispatches', 'done', unitFilter],
    queryFn: () => depotSupplyApi.dispatches({ ...params, status: 'received,returned,reversed', page_size: 25 }),
  })
  const orders = ordersQ.data?.results ?? []
  const inTransit = transitQ.data?.results ?? []
  const recent = recentQ.data?.results ?? []

  // The backend enforces who may act (spec §13); these only hide buttons the user could not use.
  const allUnits = isHQ || !!user?.has_all_unit_access
  const myUnitIds = useMemo(
    () => new Set<number>((user?.accessible_business_units_details ?? []).map((bu: { id: number }) => bu.id)),
    [user?.accessible_business_units_details],
  )
  const mine = (unitId: number) => allUnits || myUnitIds.has(unitId)
  const filterUnits = units.filter((u) => mine(u.id))

  const [newOrder, setNewOrder] = useState(false)
  const [approving, setApproving] = useState<SupplyOrder | null>(null)
  const [dispatching, setDispatching] = useState<SupplyOrder | null>(null)
  const [receiving, setReceiving] = useState<Dispatch | null>(null)
  const [reasonFor, setReasonFor] = useState<ReasonAction | null>(null)

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['depot-orders'] })
    queryClient.invalidateQueries({ queryKey: ['depot-dispatches'] })
    queryClient.invalidateQueries({ queryKey: ['depot-stock'] })
  }

  const reasonAction = useMutation({
    mutationFn: ({ action, reason }: { action: ReasonAction; reason: string }): Promise<SupplyOrder | Dispatch> => {
      switch (action.kind) {
        case 'reject': return depotSupplyApi.reject(action.order.id, reason)
        case 'cancel': return depotSupplyApi.cancel(action.order.id, reason)
        case 'return': return depotSupplyApi.returnToDepot(action.dispatch.id, reason)
        case 'reverse': return depotSupplyApi.reverse(action.dispatch.id, reason)
      }
    },
    onSuccess: () => { refresh(); setReasonFor(null) },
    onError: (e: any) => addToast({ type: 'error', title: 'Could not complete that', message: extractErrorMessage(e, 'Please try again.') }),
  })

  // HQ and accounts clear flagged receipts (self-received by the LPG officer, or over the waybill)
  const canReview = isHQ || user?.role === 'accountant'
  const markReviewed = useMutation({
    mutationFn: (d: Dispatch) => depotSupplyApi.markReviewed(d.id),
    onSuccess: () => { refresh(); addToast({ type: 'success', title: 'Receipt reviewed' }) },
    onError: (e: any) => addToast({ type: 'error', title: 'Could not mark reviewed', message: extractErrorMessage(e, 'Please try again.') }),
  })

  const loading = ordersQ.isLoading || transitQ.isLoading || recentQ.isLoading

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Depot Supply</h1>
            <p className="text-gray-600 mt-1 max-w-3xl">
              Orders from the internal depot, trucks on the road, and receipts. Each dispatch is a sale to the receiving unit at its
              price from the depot price list, and a purchase order at that unit. The unit records the receipt as a GRN and pays
              the depot like any customer, through Finance → Payments.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/depot-supply/insights"><Button variant="outline"><Lightbulb className="w-4 h-4 mr-2" /> Insights</Button></Link>
            <Link href="/depot-supply/statements"><Button variant="outline"><FileText className="w-4 h-4 mr-2" /> Unit accounts</Button></Link>
            <Link href="/depot-supply/prices"><Button variant="outline"><Tag className="w-4 h-4 mr-2" /> Prices</Button></Link>
            <div className="w-56">
              <Select value={unitFilter} onValueChange={setUnitFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All my units" />
                  <SelectContent>
                    <SelectItem value="all">All my units</SelectItem>
                    {filterUnits.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}
                  </SelectContent>
                </SelectTrigger>
              </Select>
            </div>
            <Button onClick={() => setNewOrder(true)} disabled={depots.length === 0}><Plus className="w-4 h-4 mr-2" /> New order</Button>
          </div>
        </div>

        {depots.length === 0 && !loading && (
          <Card><CardContent className="py-10 text-center text-gray-500">
            No internal depot is registered yet. HQ registers Kuchikau on the Internal Depots page.
          </CardContent></Card>
        )}
        <div className="grid gap-4">{depots.map((d) => <DepotStockCard key={d.id} depot={d} />)}</div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" /><span className="ml-3">Loading…</span>
          </div>
        ) : (
          <>
            <Section title="Open orders" icon={PackageCheck} count={orders.length} empty="No open orders.">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50"><tr>
                  <Th>Order</Th><Th>From → to</Th><Th right>Requested</Th><Th right>Approved</Th><Th right>Dispatched</Th>
                  <Th right>Left</Th><Th>Status</Th><Th>Needed by</Th><Th />
                </tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.map((o) => {
                    const u = unitLabel(o.unit_of_measure)
                    const dispatchable = o.status === 'approved' || o.status === 'partly_dispatched'
                    return (
                      <tr key={o.id}>
                        <Td><div className="font-medium">{o.number}</div>
                          <div className="text-xs text-gray-500">{o.origin === 'push' ? 'Pushed by depot' : 'Requested'} · {o.order_date}</div></Td>
                        <Td>{o.depot_name} → <span className="font-medium">{o.receiving_unit_name}</span><div className="text-xs text-gray-500">{o.product_name}</div></Td>
                        <Td right>{qty(o.requested_qty)} {u}</Td>
                        <Td right>{o.approved_qty ? `${qty(o.approved_qty)} ${u}` : '—'}</Td>
                        <Td right>{qty(o.dispatched_qty)} {u}</Td>
                        <Td right>{qty(o.remaining_qty)} {u}</Td>
                        <Td>
                          <Badge variant={o.status === 'submitted' ? 'secondary' : 'default'} className={o.status === 'submitted' ? 'bg-amber-100 text-amber-800' : 'bg-[#164E20]'}>
                            {o.status === 'submitted' && !o.needs_approval ? 'Waiting for stock' : ORDER_STATUS_LABELS[o.status]}
                          </Badge>
                        </Td>
                        <Td>{o.required_by ?? '—'}</Td>
                        <Td>
                          <div className="flex justify-end gap-1">
                            {o.can_approve && <Button size="sm" onClick={() => setApproving(o)}><Check className="w-4 h-4 mr-1" />Approve</Button>}
                            {o.can_approve && o.needs_approval && <Button size="sm" variant="outline" onClick={() => setReasonFor({ kind: 'reject', order: o })}>Reject</Button>}
                            {dispatchable && mine(o.depot_unit) && (
                              <Button size="sm" onClick={() => setDispatching(o)}><Truck className="w-4 h-4 mr-1" />Dispatch</Button>
                            )}
                            <Button size="sm" variant="ghost" title="Cancel or close short" onClick={() => setReasonFor({ kind: 'cancel', order: o })}><X className="w-4 h-4" /></Button>
                          </div>
                        </Td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </Section>

            <Section title="Trucks in transit" icon={Truck} count={inTransit.length} empty="No trucks on the road.">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50"><tr>
                  <Th>Dispatch</Th><Th>To</Th><Th>Truck</Th><Th right>Waybill</Th><Th right>Price / unit</Th><Th right>Amount</Th>
                  <Th>Purchase order</Th><Th>Left depot</Th><Th />
                </tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {inTransit.map((d) => (
                    <tr key={d.id} className={d.is_overdue ? 'bg-red-50/50' : ''}>
                      <Td><div className="font-medium">{d.number}</div><div className="text-xs text-gray-500">{d.order_number}{d.waybill_number && ` · WB ${d.waybill_number}`}</div></Td>
                      <Td>{d.receiving_unit_name}<div className="text-xs text-gray-500">{d.product_name}</div></Td>
                      <Td>{d.truck_plate}<div className="text-xs text-gray-500">{d.driver_name}{d.haulier_name && ` · ${d.haulier_name}`}</div></Td>
                      <Td right>{qty(d.waybill_qty)} {unitLabel(d.unit_of_measure)}</Td>
                      <Td right>{money(d.unit_price)}</Td>
                      <Td right>{money(d.amount)}</Td>
                      <Td><PoGrn d={d} /></Td>
                      <Td>
                        {new Date(d.dispatched_at).toLocaleString()}
                        {d.is_overdue && <div className="flex items-center gap-1 text-xs text-red-700 font-medium"><AlertTriangle className="w-3 h-3" />Receipt overdue</div>}
                      </Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          {mine(d.receiving_unit) && (
                            <Button size="sm" onClick={() => setReceiving(d)}><PackageCheck className="w-4 h-4 mr-1" />Record receipt (GRN)</Button>
                          )}
                          {mine(d.depot_unit) && (
                            <Button size="sm" variant="ghost" title="Truck came back" onClick={() => setReasonFor({ kind: 'return', dispatch: d })}><Undo2 className="w-4 h-4" /></Button>
                          )}
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>

            <Section title="Recent receipts" icon={PackageCheck} count={recent.length} empty="Nothing received yet.">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50"><tr>
                  <Th>Dispatch</Th><Th>To</Th><Th right>Waybill</Th><Th right>Received</Th><Th right>Transit loss</Th>
                  <Th right>Price / unit</Th><Th right>Amount</Th><Th>Purchase order / GRN</Th><Th>Status</Th><Th />
                </tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {recent.map((d) => {
                    const u = unitLabel(d.unit_of_measure)
                    const billed = d.status === 'received'
                    return (
                      <tr key={d.id}>
                        <Td><div className="font-medium">{d.number}</div><div className="text-xs text-gray-500">{d.truck_plate} · {d.dispatch_date}</div></Td>
                        <Td>{d.receiving_unit_name}<div className="text-xs text-gray-500">{d.received_date ? `Received ${d.received_date}` : d.cancel_reason}</div></Td>
                        <Td right>{qty(d.waybill_qty)} {u}</Td>
                        <Td right>{d.received_qty ? `${qty(d.received_qty)} ${u}` : '—'}</Td>
                        <Td right>
                          {d.transit_loss_qty !== null ? `${qty(d.transit_loss_qty)} ${u} (${n(d.transit_loss_pct).toFixed(2)}%)` : '—'}
                        </Td>
                        <Td right>{billed ? money(d.unit_price) : '—'}</Td>
                        <Td right>
                          {billed ? money(d.amount) : '—'}
                          {billed && d.payment_status && (
                            <div className={`text-xs font-normal ${d.payment_status === 'paid' ? 'text-green-700' : d.payment_status === 'partial' ? 'text-amber-700' : 'text-gray-500'}`}>
                              {d.payment_status === 'partial' ? `${money(d.balance_due)} left` : PAYMENT_TEXT[d.payment_status]}
                            </div>
                          )}
                        </Td>
                        <Td>{billed ? <PoGrn d={d} /> : '—'}</Td>
                        <Td>
                          <div className="flex flex-wrap gap-1">
                            <Badge variant={d.status === 'received' ? 'default' : 'secondary'} className={d.status === 'received' ? 'bg-[#164E20]' : ''}>{DISPATCH_STATUS_LABELS[d.status]}</Badge>
                            {d.self_received && (
                              <Badge className={d.needs_review ? 'bg-amber-600' : 'bg-gray-500'}
                                title={d.reviewed_by_name ? `Reviewed by ${d.reviewed_by_name}` : 'Dispatched and received by the same person'}>
                                {d.needs_review ? 'Self-received: review' : 'Self-received (reviewed)'}
                              </Badge>
                            )}
                            {d.needs_review && !d.self_received && <Badge className="bg-amber-600">Over waybill: review</Badge>}
                          </div>
                        </Td>
                        <Td>
                          {(isHQ || (canReview && d.needs_review)) && d.status === 'received' && (
                            <div className="flex justify-end">
                              {canReview && d.needs_review && (
                                <Button size="sm" variant="ghost" title="Mark reviewed" loading={markReviewed.isPending}
                                  onClick={() => markReviewed.mutate(d)}><Check className="w-4 h-4" /></Button>
                              )}
                              {isHQ && <Button size="sm" variant="ghost" title="Reverse receipt" onClick={() => setReasonFor({ kind: 'reverse', dispatch: d })}><RotateCcw className="w-4 h-4" /></Button>}
                            </div>
                          )}
                        </Td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </Section>
          </>
        )}

        <NewOrderDialog open={newOrder} onOpenChange={setNewOrder} depots={depots} units={filterUnits}
          onDone={(o) => {
            refresh()
            addToast({ type: 'success', title: `Order ${o.number} raised`, message: ORDER_STATUS_LABELS[o.status] })
          }} />
        <ApproveDialog order={approving} onClose={() => setApproving(null)} onDone={refresh} />
        <DispatchDialog order={dispatching} onClose={() => setDispatching(null)}
          onDone={(d) => {
            refresh()
            addToast({
              type: 'success', title: `${d.number} on the way`,
              message: `Sold to ${d.receiving_unit_name} at ${money(d.unit_price)} per ${unitLabel(d.unit_of_measure)}: ${money(d.amount)}.${d.purchase_order_number ? ` Purchase order ${d.purchase_order_number} raised.` : ''}`,
            })
          }} />
        <ReceiveDialog dispatch={receiving} onClose={() => setReceiving(null)}
          onDone={(d) => {
            refresh()
            addToast({
              type: 'success', title: `${d.number} received`,
              message: `${d.grn_number ? `GRN ${d.grn_number} recorded. ` : ''}${money(d.balance_due ?? d.amount)} owed to ${d.depot_name}.`,
            })
          }} />
        {reasonFor && (
          <ReasonDialog
            open={!!reasonFor}
            title={REASON_TEXT[reasonFor.kind].title}
            description={REASON_TEXT[reasonFor.kind].description}
            confirmLabel={REASON_TEXT[reasonFor.kind].confirm}
            destructive={REASON_TEXT[reasonFor.kind].destructive}
            onClose={() => setReasonFor(null)}
            onConfirm={(reason) => reasonAction.mutate({ action: reasonFor, reason })}
            loading={reasonAction.isPending}
          />
        )}
      </div>
    </AppLayout>
  )
}
