'use client'

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Truck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import apiClient from '@/lib/apiClient'
import stationApi, { type AccessoryItem } from '@/lib/station-api'
import { formatCurrency, formatNumber } from '@/lib/utils'

interface DeliveryLine {
  purchase_item_id: number; item_id: number; item: string; ordered: number; delivered: number
  remaining: number; unit_cost: number; accessory: string | null
}
interface OpenOrder { id: number; po_number: string; status: string; supplier: string | null; lines: DeliveryLine[] }

/**
 * HQ buys the station's accessories (memo → purchase order); the station receives the
 * delivery here. Receiving restocks each accessory at what was paid — its cost becomes
 * the average of what it held and what came in — and the supplier is paid through Finance.
 */
export function ReceiveAccessoryDelivery({ stationId, open, onClose }: { stationId: number; open: boolean; onClose: () => void }) {
  const qc = useQueryClient()
  const { data: orders, isLoading } = useQuery<OpenOrder[]>({
    queryKey: ['accessory-deliveries', stationId],
    queryFn: () => apiClient.get(`/stations/${stationId}/accessory-deliveries/`),
    enabled: open,
  })
  const [qty, setQty] = useState<Record<number, string>>({})
  const [day, setDay] = useState(new Date().toISOString().slice(0, 10))
  const [busy, setBusy] = useState<number | null>(null)
  useEffect(() => {
    if (orders) setQty(Object.fromEntries(orders.flatMap(o => o.lines.map(l => [l.purchase_item_id, String(l.remaining)]))))
  }, [orders])

  const receive = async (o: OpenOrder) => {
    const deliveries = o.lines.filter(l => Number(qty[l.purchase_item_id]) > 0).map(l => ({
      purchase_item_id: l.purchase_item_id, waybill_quantity: qty[l.purchase_item_id], quantity_received: qty[l.purchase_item_id],
    }))
    if (!deliveries.length) return
    setBusy(o.id)
    try {
      await apiClient.post(`/purchase-orders/${o.id}/receive/`, { deliveries, received_date: day })
      toast.success(`Received ${o.po_number}: accessories restocked`)
      qc.invalidateQueries({ queryKey: ['accessory-deliveries'] })
      qc.invalidateQueries({ queryKey: ['accessory-items'] })
      qc.invalidateQueries({ queryKey: ['accessory-transactions'] })
    } catch (e: any) {
      toast.error(e?.detail || 'Could not receive the delivery')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Receive a delivery from HQ</DialogTitle></DialogHeader>
        <p className="text-sm text-gray-600">Accessories HQ ordered for the station. Enter what arrived; each item is restocked at the price on the order.</p>
        <div className="flex items-center gap-2 text-sm"><span className="text-gray-600">Arrived on</span>
          <Input type="date" value={day} onChange={e => setDay(e.target.value)} className="w-44" /></div>
        <div className="space-y-4 max-h-[55vh] overflow-y-auto">
          {isLoading && <p className="text-sm text-gray-500">Loading…</p>}
          {orders?.length === 0 && <p className="py-6 text-center text-sm text-gray-500">No accessories on order for the station. HQ raises them as a memo, then a purchase order.</p>}
          {orders?.map(o => (
            <div key={o.id} className="rounded-xl border p-3">
              <div className="flex items-center justify-between mb-2">
                <div><span className="font-semibold">{o.po_number}</span><span className="text-sm text-gray-500"> · {o.supplier ?? 'no supplier'}</span></div>
                <Button size="sm" loading={busy === o.id} onClick={() => receive(o)}><Truck className="w-4 h-4 mr-1" />Receive</Button>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="text-xs text-gray-500"><th className="text-left">Item</th><th className="text-right">Ordered</th>
                  <th className="text-right">Still due</th><th className="text-right">Cost</th><th className="text-right w-28">Arrived</th></tr></thead>
                <tbody>
                  {o.lines.map(l => (
                    <tr key={l.purchase_item_id} className="border-t">
                      <td className="py-1.5">{l.item}<div className="text-xs text-gray-500">{l.accessory ? `restocks ${l.accessory}` : 'new at the station: set its selling price after'}</div></td>
                      <td className="text-right font-mono">{formatNumber(l.ordered)}</td>
                      <td className="text-right font-mono">{formatNumber(l.remaining)}</td>
                      <td className="text-right">{formatCurrency(l.unit_cost)}</td>
                      <td className="text-right"><Input type="number" className="h-8 text-right" value={qty[l.purchase_item_id] ?? ''}
                        onChange={e => setQty({ ...qty, [l.purchase_item_id]: e.target.value })} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The item's selling price and the catalogue item HQ buys it as (so a delivery of it restocks this). */
export function EditAccessory({ item, onClose }: { item: AccessoryItem | null; onClose: () => void }) {
  const qc = useQueryClient()
  const [price, setPrice] = useState('')
  const [catalog, setCatalog] = useState<string>('')
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (item) { setPrice(String(item.unit_price ?? '')); setCatalog(item.catalog_item ? String(item.catalog_item) : ''); setSearch('') }
  }, [item])
  const { data: catalogItems } = useQuery<{ results: { id: number; name: string; code: string }[] }>({
    queryKey: ['catalog-items', search],
    queryFn: () => apiClient.get('/items/', { params: { search, page_size: 20 } }),
    enabled: !!item,
  })
  const save = async () => {
    if (!item) return
    setSaving(true)
    try {
      await stationApi.updateAccessoryItem(item.id, { unit_price: price, catalog_item: catalog ? Number(catalog) : null } as Partial<AccessoryItem>)
      qc.invalidateQueries({ queryKey: ['accessory-items'] })
      toast.success('Saved')
      onClose()
    } catch (e: any) {
      toast.error(e?.detail || 'Could not save')
    } finally {
      setSaving(false)
    }
  }
  return (
    <Dialog open={!!item} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{item?.name || item?.item_type_display}{item?.brand ? ` — ${item.brand}` : ''}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Selling price (₦)</label>
            <Input type="number" value={price} onChange={e => setPrice(e.target.value)} />
            {item?.cost_price && <p className="text-xs text-gray-500 mt-1">Cost {formatCurrency(Number(item.cost_price))} (average of what was paid)</p>}</div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Bought by HQ as</label>
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search the item catalogue" />
            <div className="mt-2 max-h-40 overflow-y-auto rounded-lg border divide-y">
              <button className={`w-full text-left px-3 py-1.5 text-sm ${catalog === '' ? 'bg-gray-100' : ''}`} onClick={() => setCatalog('')}>Not linked</button>
              {catalogItems?.results?.map(c => (
                <button key={c.id} className={`w-full text-left px-3 py-1.5 text-sm ${catalog === String(c.id) ? 'bg-gray-900 text-white' : ''}`}
                  onClick={() => setCatalog(String(c.id))}>{c.name} <span className="text-xs opacity-70">{c.code}</span></button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={saving} onClick={save}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
