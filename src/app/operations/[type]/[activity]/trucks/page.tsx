'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Pencil, Truck } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { formatNumber } from '@/lib/utils'

interface PeddlingTruck {
  id: number; plate_number: string; vehicle_type: string; capacity: string
  purchase_date: string | null; purchase_price: string | null; status: string
  driver: { id: number; name: string; phone: string; license_number: string } | null
  to_fill: string[]
  sales: { count: number; quantity: number; value: number; dealers: number; last_sale: string | null }
  months: { month: string; count: number; quantity: number; value: number; loaded: number; dropped: number }[]
  loads: { count: number; quantity: number }
  drops: { count: number; quantity: number }
  on_truck: number | null
  recent_moves: { date: string; kind: 'load' | 'drop'; quantity: number; where: string }[]
}
interface TrucksResponse {
  trucks: PeddlingTruck[]
  other_carriers: { plate: string; count: number; quantity: number; last: string }[]
}

const n = (v: unknown) => Number(v ?? 0)
const naira = (v: unknown) => (n(v) ? `₦${formatNumber(Math.round(n(v)))}` : '—')
const tbc = (v: string | null | undefined) => (!v || v.startsWith('TBC') ? '' : v)

/** The business's own peddling trucks: their details, and what each has sold. */
export default function PeddlingTrucks() {
  const params = useParams()
  const code = String(params.activity || '').toLowerCase()
  const activity = `${code}_peddling`
  const unit = code === 'lpg' ? 'kg' : 'L'
  const { data: res, isLoading } = useQuery<TrucksResponse>({
    queryKey: ['peddling-trucks', activity],
    queryFn: () => api.get('logistics/vehicles/peddling-trucks/', { activity }),
  })
  const [editing, setEditing] = useState<PeddlingTruck | null>(null)
  const data = res?.trucks
  const fq = (v: unknown) => formatNumber(Math.round(n(v)))

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Truck className="w-8 h-8 text-[#D6892E]" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{code.toUpperCase()} peddling trucks</h1>
            <p className="text-sm text-gray-500">Bayscom&apos;s own trucks: who drives them and what each has sold</p>
          </div>
        </div>

        {isLoading ? <div className="py-10 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
          : !data?.length ? <Card><CardContent className="py-10 text-center text-gray-500">No trucks registered for {code.toUpperCase()} peddling.</CardContent></Card>
          : (
          <div className="grid lg:grid-cols-2 gap-5">
            {data.map(t => (
              <Card key={t.id}><CardContent className="pt-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-lg font-bold font-mono">{tbc(t.plate_number) || <span className="text-amber-600">Plate to fill</span>}</div>
                    <div className="text-sm text-gray-500">{t.vehicle_type} · {n(t.capacity) ? `${formatNumber(n(t.capacity))} ${unit}` : 'capacity to fill'}</div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setEditing(t)}><Pencil className="w-4 h-4 mr-1" />Edit</Button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-gray-500">Driver</span><div className="font-medium">{t.driver?.name ?? '—'}{t.driver?.phone ? ` · ${t.driver.phone}` : ''}</div></div>
                  <div><span className="text-gray-500">Bought</span><div className="font-medium">{t.purchase_date ?? '—'}{t.purchase_price ? ` · ${naira(t.purchase_price)}` : ''}</div></div>
                </div>
                {t.to_fill.length > 0 && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">To fill in: {t.to_fill.join(', ')}</div>
                )}
                <div className="rounded-lg border">
                  <div className="grid grid-cols-5 text-xs text-gray-500 px-3 py-1.5 border-b bg-gray-50">
                    <span>Month</span><span className="text-right">Loaded</span><span className="text-right">Sold</span>
                    <span className="text-right">Dropped</span><span className="text-right">Sales value</span>
                  </div>
                  {t.months.length === 0 && <div className="px-3 py-3 text-sm text-gray-500">No loads or sales on this truck yet.</div>}
                  {t.months.slice(0, 6).map(m => (
                    <div key={m.month} className="grid grid-cols-5 text-sm px-3 py-1 border-b last:border-0">
                      <span>{new Date(`${m.month}-01T12:00:00`).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })}</span>
                      <span className="text-right font-mono">{n(m.loaded) ? fq(m.loaded) : '—'}</span>
                      <span className="text-right font-mono">{n(m.quantity) ? fq(m.quantity) : '—'}</span>
                      <span className="text-right font-mono">{n(m.dropped) ? fq(m.dropped) : '—'}</span>
                      <span className="text-right font-mono">{naira(m.value)}</span>
                    </div>
                  ))}
                  {(t.sales.count > 0 || t.loads.count > 0) && (
                    <div className="grid grid-cols-5 text-sm px-3 py-1.5 font-semibold bg-gray-50">
                      <span>All</span><span className="text-right font-mono">{fq(t.loads.quantity)}</span>
                      <span className="text-right font-mono">{fq(t.sales.quantity)}</span>
                      <span className="text-right font-mono">{fq(t.drops.quantity)}</span>
                      <span className="text-right font-mono">{naira(t.sales.value)}</span>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-gray-50 py-2"><div className="text-gray-500">Loads</div><div className="font-semibold text-sm">{t.loads.count}</div></div>
                  <div className="rounded-lg bg-gray-50 py-2"><div className="text-gray-500">{code === 'lpg' ? 'Drops at Garki' : 'Drops'}</div><div className="font-semibold text-sm">{t.drops.count}</div></div>
                  <div className="rounded-lg bg-amber-50 py-2"><div className="text-gray-500">On the truck now</div>
                    <div className="font-semibold text-sm">{t.on_truck === null ? '—' : `${fq(t.on_truck)} ${unit}`}</div></div>
                </div>
                {t.recent_moves.length > 0 && (
                  <div className="text-xs text-gray-600 space-y-0.5">
                    <div className="font-semibold text-gray-500 uppercase">Latest loads and drops</div>
                    {t.recent_moves.slice(0, 5).map((r, i) => (
                      <div key={i} className="flex justify-between"><span>{r.date} · {r.kind === 'load' ? `loaded at ${r.where}` : `dropped at ${r.where}`}</span>
                        <span className="font-mono">{fq(r.quantity)} {unit}</span></div>
                    ))}
                  </div>
                )}
                {t.sales.count > 0 && <p className="text-xs text-gray-500">{t.sales.dealers} customers · last sale {t.sales.last_sale}</p>}
              </CardContent></Card>
            ))}
          </div>
        )}

        {!!res?.other_carriers.length && (
          <Card><CardContent className="pt-5">
            <h2 className="font-semibold">Loads carried by other trucks</h2>
            <p className="text-xs text-gray-500 mb-2">Loads the business received on trucks that are not its own peddling trucks (e.g. haulage tankers from the trading unit).</p>
            <table className="w-full text-sm">
              <thead><tr className="text-xs text-gray-500 border-b"><th className="text-left py-1">Truck</th><th className="text-right">Loads</th>
                <th className="text-right">{unit}</th><th className="text-right">Last</th></tr></thead>
              <tbody>{res.other_carriers.map(c => (
                <tr key={c.plate} className="border-b last:border-0"><td className="py-1 font-mono">{c.plate}</td><td className="text-right">{c.count}</td>
                  <td className="text-right font-mono">{fq(c.quantity)}</td><td className="text-right">{c.last}</td></tr>))}</tbody>
            </table>
          </CardContent></Card>
        )}
      </div>
      <EditTruck truck={editing} unit={unit} onClose={() => setEditing(null)} />
    </AppLayout>
  )
}

function EditTruck({ truck, unit, onClose }: { truck: PeddlingTruck | null; unit: string; onClose: () => void }) {
  const qc = useQueryClient()
  const { addToast } = useToast()
  const [f, setF] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [loadedFor, setLoadedFor] = useState<number | null>(null)
  if (truck && loadedFor !== truck.id) {
    setLoadedFor(truck.id)
    setF({
      plate_number: tbc(truck.plate_number), vehicle_type: truck.vehicle_type, capacity: n(truck.capacity) ? String(n(truck.capacity)) : '',
      purchase_date: truck.purchase_date ?? '', purchase_price: truck.purchase_price ?? '',
      driver_name: truck.driver?.name ?? '', driver_phone: truck.driver?.phone ?? '', license_number: tbc(truck.driver?.license_number),
    })
  }
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    if (!truck) return
    setSaving(true)
    try {
      await api.patch(`logistics/vehicles/${truck.id}/`, {
        ...(f.plate_number ? { plate_number: f.plate_number.toUpperCase().replace(/\s+/g, '') } : {}),
        vehicle_type: f.vehicle_type, capacity: f.capacity || 0,
        purchase_date: f.purchase_date, purchase_price: f.purchase_price,
      })
      if (truck.driver) {
        await api.patch(`logistics/drivers/${truck.driver.id}/`, {
          name: f.driver_name, phone: f.driver_phone,
          ...(f.license_number ? { license_number: f.license_number } : {}),
        })
      }
      addToast({ type: 'success', title: 'Truck saved', message: f.plate_number || truck.plate_number })
      qc.invalidateQueries({ queryKey: ['peddling-trucks'] })
      setLoadedFor(null)
      onClose()
    } catch (e) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not save the truck.') })
    } finally {
      setSaving(false)
    }
  }
  const field = (k: string, label: string, type = 'text', placeholder = '') => (
    <div><label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <Input type={type} value={f[k] ?? ''} onChange={set(k)} placeholder={placeholder} /></div>
  )
  return (
    <Dialog open={!!truck} onOpenChange={o => { if (!o) { setLoadedFor(null); onClose() } }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Truck details</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {field('plate_number', 'Plate number', 'text', 'e.g. ABC123XY')}
          {field('vehicle_type', 'Type')}
          {field('capacity', `Capacity (${unit})`, 'number')}
          {field('purchase_date', 'Purchase date', 'date')}
          {field('purchase_price', 'Purchase price (₦)', 'number')}
        </div>
        {truck?.driver && <>
          <div className="pt-2 text-xs font-semibold uppercase text-gray-500">Driver</div>
          <div className="grid grid-cols-2 gap-3">
            {field('driver_name', 'Name')}
            {field('driver_phone', 'Phone')}
            {field('license_number', "Driver's licence no.")}
          </div>
        </>}
        <DialogFooter><Button variant="outline" onClick={() => { setLoadedFor(null); onClose() }}>Cancel</Button>
          <Button loading={saving} onClick={save}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
