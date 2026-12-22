'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Input } from '@/components/ui/Input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { ArrowDownToLine, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { StationActivityGate } from '@/components/station/StationActivityGate'
import { useStation } from '@/contexts/StationContext'
import apiClient from '@/lib/apiClient'
import stationApi from '@/lib/station-api'
import { formatNumber, todayISO } from '@/lib/utils'

const kg = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${formatNumber(Math.round(v))} kg`)
const naira = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `₦${formatNumber(Math.round(v))}`)

interface OrderLine { purchase_item_id: number; product: string; ordered: number; delivered: number; remaining: number; unit_cost: number }
interface Order { id: number; po_number: string; status: string; title: string; memo: string | null; supplier: string | null; lines: OrderLine[] }

/**
 * Kuchikau's supplier trucks: the purchase orders still to arrive (HQ buys the
 * bulk on a memo; each truck is received against its order), and the trucks
 * that discharged in the month — waybill, what reached the tank, the loss on the road.
 */
function SupplierTrucks() {
  const params = useParams()
  const station = useStation().getStationByCode(String(params.code || ''))
  const { data: latest } = useQuery({
    queryKey: ['depot-day', station?.id, undefined],
    queryFn: () => stationApi.getDepotDay(station!.id),
    enabled: !!station,
  })
  const [picked, setPicked] = useState<[number, number] | null>(null)
  const [year, month] = picked ?? (latest ? latest.date.split('-').slice(0, 2).map(Number) as [number, number] : [0, 0])
  const { data: strip, isLoading } = useQuery({
    queryKey: ['depot-month', station?.id, year, month],
    queryFn: () => stationApi.getDepotMonth(station!.id, year, month),
    enabled: !!station && !!year,
  })
  const { data: open } = useQuery<Order[]>({
    queryKey: ['depot-orders', station?.id],
    queryFn: () => apiClient.get(`/stations/${station!.id}/depot-orders/`),
    enabled: !!station,
  })
  const waiting = open ?? []
  const [receiving, setReceiving] = useState<Order | null>(null)
  const shift = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1)
    setPicked([d.getFullYear(), d.getMonth() + 1])
  }
  const t = strip?.totals ?? {}

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <ArrowDownToLine className="w-8 h-8 text-[#164E20]" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Supplier trucks</h1>
            <p className="text-sm text-gray-500">{station?.name}: bulk bought on a memo, each truck received against its purchase order</p>
          </div>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">On order: to receive</CardTitle></CardHeader>
          <CardContent>
            {waiting.length === 0 ? <p className="text-sm text-gray-500">No purchase order waiting for Kuchikau. HQ raises a memo for the bulk, then a purchase order.</p> : (
              <Table>
                <TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Supplier</TableHead>
                  <TableHead className="text-right">Ordered</TableHead><TableHead className="text-right">Still to come</TableHead>
                  <TableHead className="text-right">Price/kg</TableHead><TableHead /></TableRow></TableHeader>
                <TableBody>{waiting.map(p => p.lines.map((l, i) => (
                  <TableRow key={`${p.id}-${l.purchase_item_id}`}>
                    <TableCell className="font-medium">{i === 0 ? <>{p.po_number}<div className="text-xs text-gray-500">{p.memo ? `memo ${p.memo} · ` : ''}{p.title}</div></> : ''}</TableCell>
                    <TableCell>{i === 0 ? p.supplier ?? '—' : ''}</TableCell>
                    <TableCell className="text-right font-mono">{kg(l.ordered)}</TableCell>
                    <TableCell className="text-right font-mono">{kg(l.remaining)}</TableCell>
                    <TableCell className="text-right font-mono">₦{formatNumber(l.unit_cost)}</TableCell>
                    <TableCell className="text-right">{i === 0 && <Button size="sm" onClick={() => setReceiving(p)}>Receive a truck</Button>}</TableCell>
                  </TableRow>)))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <button onClick={() => shift(-1)} className="p-1 rounded hover:bg-gray-100" aria-label="Previous month"><ChevronLeft className="w-4 h-4" /></button>
                <span className="font-semibold w-40 text-center">{year ? new Date(year, month - 1, 1).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' }) : '…'}</span>
                <button onClick={() => shift(1)} className="p-1 rounded hover:bg-gray-100" aria-label="Next month"><ChevronRight className="w-4 h-4" /></button>
              </div>
              <div className="flex gap-6 text-sm">
                <span><span className="text-gray-500">Trucks </span><b>{formatNumber(t.trucks || 0)}</b></span>
                <span><span className="text-gray-500">Reached the tank </span><b>{kg(t.received_kg)}</b></span>
                <span><span className="text-gray-500">Lost on the road </span><b>{kg(t.transit_loss_kg)}</b></span>
                <span><span className="text-gray-500">Value </span><b>{naira(t.value_in)}</b></span>
              </div>
            </div>
            {isLoading || !strip ? <div className="py-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
              : strip.trucks_in.length === 0 ? <p className="py-6 text-center text-gray-500">No supplier truck this month.</p> : (
              <Table>
                <TableHeader><TableRow><TableHead>Day</TableHead><TableHead>Supplier</TableHead><TableHead className="text-right">Waybill</TableHead>
                  <TableHead className="text-right">Reached the tank</TableHead><TableHead className="text-right">Lost on the road</TableHead>
                  <TableHead className="text-right">Cost/kg</TableHead><TableHead className="text-right">Value</TableHead></TableRow></TableHeader>
                <TableBody>{strip.trucks_in.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell><Link className="text-[#780E20] hover:underline" href={`/station/${String(params.code).toLowerCase()}/${String(params.fuel).toLowerCase()}?date=${r.date}`}>
                      {new Date(`${r.date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })}</Link></TableCell>
                    <TableCell>{r.supplier}</TableCell>
                    <TableCell className="text-right font-mono">{formatNumber(Math.round(r.waybill_kg))}</TableCell>
                    <TableCell className="text-right font-mono">{formatNumber(Math.round(r.kg))}</TableCell>
                    <TableCell className={`text-right font-mono ${r.transit_loss_kg > 0 ? 'text-amber-700' : 'text-gray-400'}`}>{r.transit_loss_kg > 0 ? formatNumber(Math.round(r.transit_loss_kg)) : '—'}</TableCell>
                    <TableCell className="text-right font-mono">₦{formatNumber(r.cost_per_kg)}</TableCell>
                    <TableCell className="text-right font-mono">{naira(r.value)}</TableCell>
                  </TableRow>))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
      <ReceiveTruck order={receiving} onClose={() => setReceiving(null)} />
    </AppLayout>
  )
}

/** One supplier truck discharging at the depot: its waybill, what reached the tank (the rest was lost on the road). */
function ReceiveTruck({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const qc = useQueryClient()
  const line = order?.lines[0]
  const [form, setForm] = useState({ day: todayISO(), truck: '', waybill: '', received: '' })   // Lagos date, not UTC
  const [saving, setSaving] = useState(false)
  const loss = Number(form.waybill || 0) - Number(form.received || 0)
  const save = async () => {
    if (!order || !line) return
    setSaving(true)
    try {
      await apiClient.post(`/purchase-orders/${order.id}/receive/`, {
        received_date: form.day, truck_plate: form.truck,
        deliveries: [{ purchase_item_id: line.purchase_item_id, waybill_quantity: form.waybill, quantity_received: form.received }],
      })
      toast.success(`Truck received on ${order.po_number}: ${formatNumber(Number(form.received))} kg into the tank`)
      ;['depot-orders', 'depot-day', 'depot-month'].forEach(k => qc.invalidateQueries({ queryKey: [k] }))
      setForm({ ...form, truck: '', waybill: '', received: '' })
      onClose()
    } catch (e: any) {
      toast.error(e?.detail || 'Could not receive the truck')
    } finally {
      setSaving(false)
    }
  }
  return (
    <Dialog open={!!order} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Receive a truck: {order?.po_number}</DialogTitle>
          {line && (
            <DialogDescription>
              {order?.supplier} · {line.product} · {kg(line.remaining)} still to come at ₦{formatNumber(line.unit_cost)}/kg
            </DialogDescription>
          )}
        </DialogHeader>
        <div className="px-7 pb-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Arrived on</label>
              <Input type="date" value={form.day} onChange={e => setForm({ ...form, day: e.target.value })} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Truck plate</label>
              <Input value={form.truck} onChange={e => setForm({ ...form, truck: e.target.value.toUpperCase() })} placeholder="e.g. KTG 123 XA" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Waybill (kg)</label>
              <Input type="number" value={form.waybill} onChange={e => setForm({ ...form, waybill: e.target.value, received: form.received || e.target.value })} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Reached the tank (kg)</label>
              <Input type="number" value={form.received} onChange={e => setForm({ ...form, received: e.target.value })} /></div>
          </div>
          {loss > 0 && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {formatNumber(loss)} kg lost on the road ({(loss / Number(form.waybill) * 100).toFixed(2)}%){line ? `, worth ₦${formatNumber(Math.round(loss * line.unit_cost))}` : ''}.
              It is recorded on the delivery and not taken into stock.
            </p>
          )}
          {loss < 0 && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">More reached the tank than the waybill says: check the figures.</p>}
          {line && Number(form.received) > 0 && (
            <div className="rounded-lg border border-gray-100 px-3 py-2 text-sm space-y-1">
              {loss > 0 && (
                <div className="flex justify-between"><span className="text-gray-500">Paid on the waybill</span>
                  <span className="font-semibold tabular-nums">₦{formatNumber(Math.round(Number(form.waybill) * line.unit_cost))}</span></div>
              )}
              <div className="flex justify-between"><span className="text-gray-500">Into stock (what reached the tank)</span>
                <span className="font-semibold tabular-nums">₦{formatNumber(Math.round(Number(form.received) * line.unit_cost))}</span></div>
            </div>
          )}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button loading={saving} disabled={!form.waybill || !form.received || loss < 0} onClick={save}>Receive truck</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function SupplierTrucksPage() {
  return <StationActivityGate><Suspense><SupplierTrucks /></Suspense></StationActivityGate>
}
