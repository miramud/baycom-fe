'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, Gauge, Lightbulb, Loader2, Send, Truck } from 'lucide-react'
import { endOfMonth, format, subDays, subMonths } from 'date-fns'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { extractErrorMessage } from '@/lib/errorUtils'
import internalDepotApi, { type InternalDepot } from '@/lib/internal-depot-api'
import depotSupplyApi, { type ReplenishmentRow } from '@/lib/depot-supply-api'

const n = (v: string | number | null | undefined) => Number(v ?? 0)
const qty = (v: string | number | null | undefined) => (v === null || v === undefined ? '—' : n(v).toLocaleString(undefined, { maximumFractionDigits: 2 }))
const money = (v: string | number | null | undefined) => (v === null || v === undefined ? '—'
  : `₦${n(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
const ymd = (d: Date) => format(d, 'yyyy-MM-dd')

type Tab = 'replenish' | 'signals' | 'transit'
const TABS: [Tab, string, any][] = [
  ['replenish', 'Replenishment', Lightbulb],
  ['signals', 'Depot stock signals', Gauge], ['transit', 'In transit', Truck],
]

function Th({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return <th className={`px-3 py-2 text-xs font-medium text-gray-500 uppercase tracking-wide ${right ? 'text-right' : 'text-left'}`}>{children}</th>
}
function Td({ children, right, className = '' }: { children?: React.ReactNode; right?: boolean; className?: string }) {
  return <td className={`px-3 py-2 text-sm text-gray-800 ${right ? 'text-right tabular-nums' : ''} ${className}`}>{children}</td>
}
const Spinner = () => <div className="flex items-center justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-[#780E20]" /></div>

function ReplenishmentTab({ depot }: { depot: InternalDepot }) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['replenishment', depot.id], queryFn: () => depotSupplyApi.replenishment(depot.id) })
  const rows = data ?? []
  const key = (r: ReplenishmentRow) => `${r.depot_product}-${r.receiving_unit}`
  const [chosen, setChosen] = useState<Record<string, string>>({})
  useEffect(() => {
    setChosen(Object.fromEntries(rows.filter((r) => r.suggest).map((r) => [key(r), String(n(r.suggested_qty))])))
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps
  const items = rows.filter((r) => n(chosen[key(r)]) > 0)
  const push = useMutation({
    mutationFn: () => depotSupplyApi.pushSuggestions(depot.id, items.map((r) => ({
      depot_product: r.depot_product, receiving_unit: r.receiving_unit, quantity: String(n(chosen[key(r)])),
    }))),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['replenishment'] })
      queryClient.invalidateQueries({ queryKey: ['depot-orders'] })
      addToast({ type: 'success', title: `${res.orders.length} push order(s) raised`, message: res.orders.map((o) => o.number).join(', ') })
    },
    onError: (e: any) => addToast({ type: 'error', title: 'Could not raise the orders', message: extractErrorMessage(e, 'Please try again.') }),
  })
  if (isLoading) return <Spinner />
  return (
    <Card><CardContent className="p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
        <p className="text-sm text-gray-600 max-w-3xl">Days of cover = (on hand + in transit + on order) ÷ average daily sales over the last 14 days.
          Below the policy minimum, the suggestion tops the unit up to its target, within its free tank space.</p>
        <Button onClick={() => push.mutate()} loading={push.isPending} disabled={items.length === 0}><Send className="w-4 h-4 mr-2" />Raise {items.length} push order(s)</Button>
      </div>
      {rows.length === 0 ? <p className="px-5 py-8 text-sm text-gray-500 text-center">No units supplied yet.</p> : (
        <div className="overflow-x-auto"><table className="min-w-full divide-y divide-gray-100">
          <thead className="bg-gray-50"><tr>
            <Th>Unit</Th><Th right>On hand</Th><Th right>In transit</Th><Th right>On order</Th><Th right>Sales / day</Th>
            <Th right>Cover (days)</Th><Th right>Policy</Th><Th right>Tank</Th><Th right>Push qty</Th>
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((r) => (
              <tr key={key(r)} className={r.suggest ? 'bg-amber-50/50' : ''}>
                <Td><div className="font-medium">{r.receiving_unit_name}</div><div className="text-xs text-gray-500">{r.product_name}</div></Td>
                <Td right>{qty(r.on_hand)}</Td><Td right>{qty(r.in_transit)}</Td><Td right>{qty(r.on_order)}</Td>
                <Td right>{qty(r.avg_daily_sales)}</Td>
                <Td right className={r.suggest ? 'text-amber-800 font-semibold' : ''}>{r.cover_days !== null ? qty(r.cover_days) : <span className="text-xs text-gray-400">{r.reason}</span>}</Td>
                <Td right className="text-xs text-gray-500">below {qty(r.min_cover_days)} → {qty(r.target_cover_days)}</Td>
                <Td right>{r.tank_capacity ? qty(r.tank_capacity) : '—'}</Td>
                <Td right><Input className="w-28 ml-auto text-right" type="number" min="0" step="1" value={chosen[key(r)] ?? ''}
                  onChange={(e) => setChosen({ ...chosen, [key(r)]: e.target.value })} placeholder="0" /></Td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </CardContent></Card>
  )
}

function SignalsTab({ depot }: { depot: InternalDepot }) {
  const [range, setRange] = useState({ date_from: ymd(subDays(new Date(), 29)), date_to: ymd(new Date()) })
  const reorder = useQuery({ queryKey: ['reorder-signal', depot.id], queryFn: () => depotSupplyApi.reorderSignal(depot.id) })
  const variance = useQuery({ queryKey: ['tank-variance', depot.id, range], queryFn: () => depotSupplyApi.tankVariance(depot.id, range) })
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        {(reorder.data ?? []).map((s) => (
          <Card key={s.depot_product} className={s.reorder ? 'ring-2 ring-red-200' : ''}><CardContent className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">{s.product_name}: depot cover</h3>
              {s.reorder ? <Badge className="bg-red-600"><AlertTriangle className="w-3 h-3 mr-1 inline" />Reorder from suppliers</Badge> : <Badge className="bg-[#164E20]">OK</Badge>}
            </div>
            <p className="text-3xl font-bold text-gray-900 mt-2">{s.cover_days !== null ? `${qty(s.cover_days)} days` : 'No recent dispatches'}</p>
            <p className="text-sm text-gray-500 mt-1">{qty(s.free)} free ({qty(s.on_hand)} on hand − {qty(s.reserved)} reserved) ÷ {qty(s.avg_daily_dispatch)} dispatched a day. Alert below {s.threshold_days} days.</p>
          </CardContent></Card>
        ))}
      </div>
      <Card><CardContent className="p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
          <div><h3 className="font-semibold text-gray-900">Tank variance</h3>
            <p className="text-xs text-gray-500">Gauge (latest reading of each tank that day) against the daily book&apos;s closing stock. Over 1% is flagged.</p></div>
          <div className="flex gap-2">
            <Input type="date" value={range.date_from} max={range.date_to} onChange={(e) => setRange({ ...range, date_from: e.target.value })} />
            <Input type="date" value={range.date_to} onChange={(e) => setRange({ ...range, date_to: e.target.value })} />
          </div>
        </div>
        {variance.isLoading ? <Spinner /> : (variance.data ?? []).length === 0 ? (
          <p className="px-5 py-8 text-sm text-gray-500 text-center">No tank readings in this period.</p>
        ) : (
          <div className="overflow-x-auto"><table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50"><tr><Th>Date</Th><Th>Product</Th><Th right>Gauge</Th><Th right>Book</Th><Th right>Variance</Th><Th right>%</Th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {(variance.data ?? []).map((v) => (
                <tr key={`${v.depot_product}-${v.date}`} className={v.alert ? 'bg-red-50/50' : ''}>
                  <Td>{v.date}</Td><Td>{v.product_name}</Td><Td right>{qty(v.gauge)}</Td><Td right>{qty(v.book)}</Td>
                  <Td right className={v.alert ? 'text-red-700 font-medium' : ''}>{qty(v.variance)}</Td>
                  <Td right className={v.alert ? 'text-red-700 font-medium' : ''}>{v.variance_pct !== null ? `${n(v.variance_pct).toFixed(2)}%` : '—'}</Td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </CardContent></Card>
    </div>
  )
}

function TransitTab({ depot }: { depot: InternalDepot }) {
  const [asOf, setAsOf] = useState(ymd(endOfMonth(subMonths(new Date(), 1))))
  const { data, isLoading } = useQuery({ queryKey: ['in-transit-at', depot.id, asOf], queryFn: () => depotSupplyApi.inTransit(depot.id, asOf) })
  return (
    <Card><CardContent className="p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
        <div><h3 className="font-semibold text-gray-900">Stock in transit at the end of a day</h3>
          <p className="text-xs text-gray-500">For month-end: kg that had left the depot but not reached the receiving unit, so neither book holds it.</p></div>
        <div className="flex items-center gap-2">
          <Input type="date" value={asOf} max={ymd(new Date())} onChange={(e) => setAsOf(e.target.value)} />
          <Button variant="outline" size="sm" onClick={() => setAsOf(ymd(new Date()))}>Today</Button>
        </div>
      </div>
      {isLoading || !data ? <Spinner /> : (
        <>
          <div className="px-5 py-3 text-sm text-gray-700">{qty(data.total_qty)} in transit at {data.as_of}, billed at {money(data.total_value)}.</div>
          {data.rows.length > 0 && (
            <div className="overflow-x-auto"><table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50"><tr><Th>Dispatch</Th><Th>To</Th><Th>Left depot</Th><Th right>Days on road</Th><Th right>Waybill</Th><Th right>Billed</Th><Th>Since</Th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {data.rows.map((r) => (
                  <tr key={r.dispatch}>
                    <Td><div className="font-medium">{r.number}</div><div className="text-xs text-gray-500">{r.truck_plate}</div></Td>
                    <Td>{r.receiving_unit_name}</Td><Td>{r.dispatch_date}</Td><Td right>{r.days_on_road}</Td>
                    <Td right>{qty(r.waybill_qty)}</Td><Td right>{money(r.value)}</Td>
                    <Td>{r.received_date ? `Received ${r.received_date}` : 'Still in transit'}</Td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </>
      )}
    </CardContent></Card>
  )
}

export default function DepotInsightsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['internal-depots'], queryFn: () => internalDepotApi.list() })
  const depots = useMemo(() => (data?.results ?? []).filter((d) => d.is_active), [data])
  const [depotId, setDepotId] = useState<string>('')
  const depot = depots.find((d) => String(d.id) === depotId) ?? depots[0]
  const [tab, setTab] = useState<Tab>('replenish')

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <Link href="/depot-supply" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-2"><ArrowLeft className="w-4 h-4 mr-1" /> Depot Supply</Link>
            <h1 className="text-3xl font-bold text-gray-900">Depot Insights</h1>
            <p className="text-gray-600 mt-1 max-w-3xl">Restocking suggestions, the depot&apos;s own stock signals, and stock on the road.</p>
          </div>
          {depots.length > 1 && (
            <div className="w-56"><Select value={String(depot?.id ?? '')} onValueChange={setDepotId}>
              <SelectTrigger><SelectValue placeholder="Depot" />
                <SelectContent>{depots.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.business_unit_name}</SelectItem>)}</SelectContent>
              </SelectTrigger>
            </Select></div>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          {TABS.map(([key, label, Icon]) => (
            <button key={key} onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm ${tab === key ? 'bg-[#780E20] text-white' : 'text-gray-600 bg-white ring-1 ring-gray-200 hover:bg-gray-50'}`}>
              <Icon className="w-4 h-4" />{label}
            </button>
          ))}
        </div>
        {isLoading ? <Spinner /> : !depot ? (
          <Card><CardContent className="py-10 text-center text-gray-500">No internal depot you can see.</CardContent></Card>
        ) : (
          <>
            {tab === 'replenish' && <ReplenishmentTab depot={depot} />}
            {tab === 'signals' && <SignalsTab depot={depot} />}
            {tab === 'transit' && <TransitTab depot={depot} />}
          </>
        )}
      </div>
    </AppLayout>
  )
}
