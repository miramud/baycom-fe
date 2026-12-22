'use client'

import { useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useStation } from '@/contexts/StationContext'
import { useAuthStore } from '@/store/authStore'
import stationApi, { type AccessoryItem, type AccessoryTransaction } from '@/lib/station-api'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { Loader2, Package, Plus, ShoppingCart, AlertTriangle, Truck } from 'lucide-react'
import { EditAccessory, ReceiveAccessoryDelivery } from '@/components/station/AccessoryDeliveries'

const ITEM_TYPES: [string, string][] = [
  ['cylinder_3kg', '3kg Cylinder'], ['cylinder_5kg', '5kg Cylinder'], ['cylinder_6kg', '6kg Cylinder'],
  ['cylinder_12.5kg', '12.5kg Cylinder'], ['cylinder_50kg', '50kg Cylinder'], ['burner', 'Gas Burner'],
  ['regulator', 'Gas Regulator'], ['hose', 'LPG Hose'], ['clip', 'Hose Clip'], ['valve', 'Cylinder Valve'],
  ['nozzle', 'Filling Nozzle'], ['adapter', 'Gas Adapter'], ['other', 'Other'],
]
const MOVES: [AccessoryTransaction['transaction_type'], string][] = [
  // stock comes in only on HQ's deliveries ("Receive a delivery"); these are the station's own movements
  ['sale', 'Sale'], ['return', 'Return / exchange'], ['damage', 'Damaged / write-off'],
]
const n = (v: string | number | null | undefined) => Number(v ?? 0)

/** Accessories held at the station: stock by lot, the month's sales and margin, every movement. */
export default function AccessoriesPage() {
  const params = useParams()
  // HQ links each item to the catalogue it buys from; the attendant only sells and receives
  const me = useAuthStore((st) => st.user) as any
  const hq = !!me && (me.is_superuser || ['admin', 'coo', 'managing_director', 'accountant'].includes(me.role))
  const qc = useQueryClient()
  const { getStationByCode, isLoading: stationLoading } = useStation()
  const station = getStationByCode(String(params.code))
  const [tab, setTab] = useState<'stock' | 'sales'>('stock')
  const [month, setMonth] = useState<string | null>(null)
  const [itemOpen, setItemOpen] = useState(false)
  const [receiving, setReceiving] = useState(false)
  const [editing, setEditing] = useState<AccessoryItem | null>(null)
  const [moveFor, setMoveFor] = useState<AccessoryItem | null>(null)
  const [move, setMove] = useState({ type: 'sale' as AccessoryTransaction['transaction_type'], qty: '', price: '', date: new Date().toISOString().slice(0, 10), remarks: '' })
  const [item, setItem] = useState({ item_type: 'cylinder_12.5kg', name: '', brand: '', lot: 'Main stock', unit_price: '', cost_price: '', reorder_level: '0' })

  const { data: itemsData, isLoading } = useQuery({
    queryKey: ['accessory-items', station?.id],
    queryFn: () => fetchAllAsPage<AccessoryItem>('accessories/items/', { station: station!.id }),
    enabled: !!station,
  })
  const items = useMemo(() => itemsData?.results ?? [], [itemsData])

  const { data: lastSale } = useQuery({
    queryKey: ['accessory-last-sale', station?.id],
    queryFn: () => stationApi.getAccessoryTransactions({ accessory_item__station: station!.id, transaction_type: 'sale', ordering: '-date', page_size: 1 }),
    enabled: !!station,
  })
  const ym = month ?? (lastSale?.results?.[0]?.date?.slice(0, 7) || new Date().toISOString().slice(0, 7))
  const [y, m] = ym.split('-').map(Number)
  const monthName = new Date(y, m - 1, 1).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })
  const from = `${ym}-01`, to = `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`

  const { data: txData } = useQuery({
    queryKey: ['accessory-transactions', station?.id, ym],
    queryFn: () => fetchAllAsPage<AccessoryTransaction>('accessories/transactions/', { accessory_item__station: station!.id, date__gte: from, date__lte: to }),
    enabled: !!station,
  })
  const tx = txData?.results ?? []

  // One line per accessory, grouped by kind (cylinders by size), in one table
  const lots = useMemo(() => {
    const family = (t: string) => t.startsWith('cylinder') ? 'Cylinders' : t === 'burner' ? 'Burners'
      : t === 'regulator' ? 'Regulators' : (t === 'hose' || t === 'clip') ? 'Hoses & clips' : 'Other'
    const kg = (t: string) => Number(t.replace(/[^0-9.]/g, '')) || 0
    const by: Record<string, AccessoryItem[]> = {}
    for (const i of items) (by[family(i.item_type)] ??= []).push(i)
    const order = ['Cylinders', 'Burners', 'Regulators', 'Hoses & clips', 'Other']
    return order.filter(f => by[f]).map(f => [f, by[f].sort((a, b) =>
      kg(a.item_type) - kg(b.item_type) || (a.name || '').localeCompare(b.name || '') || (a.brand || '').localeCompare(b.brand || ''))] as const)
  }, [items])

  const stock = useMemo(() => ({
    units: items.reduce((s, i) => s + n(i.current_stock), 0),
    atCost: items.reduce((s, i) => s + n(i.current_stock) * n(i.cost_price), 0),
    atPrice: items.reduce((s, i) => s + n(i.current_stock) * n(i.unit_price), 0),
    low: items.filter(i => i.is_low_stock && n(i.reorder_level) > 0).length,
  }), [items])

  const monthSales = useMemo(() => {
    const by: Record<number, { label: string; lot: string; qty: number; value: number; cost: number }> = {}
    for (const t of tx.filter(t => t.transaction_type === 'sale')) {
      const it = items.find(i => i.id === t.accessory_item)
      const r = by[t.accessory_item] ??= { label: t.accessory_item_label, lot: it?.lot ?? '', qty: 0, value: 0, cost: 0 }
      r.qty += n(t.quantity)
      r.value += n(t.total_amount)
      r.cost += n(t.quantity) * n(t.cost_price)
    }
    const rows = Object.values(by).sort((a, b) => b.value - a.value)
    return { rows, qty: rows.reduce((s, r) => s + r.qty, 0), value: rows.reduce((s, r) => s + r.value, 0), cost: rows.reduce((s, r) => s + r.cost, 0) }
  }, [tx, items])

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['accessory-items'] })
    qc.invalidateQueries({ queryKey: ['accessory-transactions'] })
    qc.invalidateQueries({ queryKey: ['accessory-last-sale'] })
  }

  const createItem = useMutation({
    mutationFn: () => stationApi.createAccessoryItem({
      station: station!.id, item_type: item.item_type, name: item.name.toUpperCase(), brand: item.brand.toUpperCase(),
      lot: item.lot, unit_price: item.unit_price, cost_price: item.cost_price || null, reorder_level: item.reorder_level,
      min_stock: '0', current_stock: '0',
    } as Partial<AccessoryItem>),
    onSuccess: () => { refresh(); setItemOpen(false); toast.success('Item added') },
    onError: (e: any) => toast.error(e?.detail || JSON.stringify(e) || 'Could not add the item'),
  })

  const recordMove = useMutation({
    mutationFn: () => stationApi.createAccessoryTransaction({
      accessory_item: moveFor!.id, date: move.date, time: new Date().toTimeString().slice(0, 8),
      transaction_type: move.type, quantity: move.qty, unit_price: move.price,
      cost_price: moveFor!.cost_price, remarks: move.remarks,
    } as Partial<AccessoryTransaction>),
    onSuccess: () => { refresh(); setMoveFor(null); toast.success('Recorded') },
    onError: (e: any) => toast.error(e?.quantity?.[0] || e?.detail || 'Could not record it'),
  })

  const openMove = (i: AccessoryItem, type: AccessoryTransaction['transaction_type'] = 'sale') => {
    setMoveFor(i)
    setMove({ type, qty: '', price: type === 'sale' ? i.unit_price : (i.cost_price ?? i.unit_price), date: new Date().toISOString().slice(0, 10), remarks: '' })
  }

  if (!station) {
    return <AppLayout><div className="text-center py-12 text-gray-500">
      {stationLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : 'Station not found.'}
    </div></AppLayout>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Package className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Accessories</h1>
              <p className="text-gray-600 text-sm">{station.name} • {items.length} accessories</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant={tab === 'stock' ? 'default' : 'outline'} onClick={() => setTab('stock')}>Stock</Button>
            <Button variant={tab === 'sales' ? 'default' : 'outline'} onClick={() => setTab('sales')}>Sales &amp; movements</Button>
            <Button onClick={() => setReceiving(true)}><Truck className="w-4 h-4 mr-1" />Receive a delivery</Button>
            <Button variant="outline" onClick={() => setItemOpen(true)}><Plus className="w-4 h-4 mr-1" />Add item</Button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card><CardContent className="pt-5"><p className="text-xs text-gray-500">Units in stock</p><p className="text-2xl font-bold">{formatNumber(stock.units)}</p></CardContent></Card>
          <Card><CardContent className="pt-5"><p className="text-xs text-gray-500">Stock at cost</p><p className="text-2xl font-bold">{formatCurrency(stock.atCost)}</p></CardContent></Card>
          <Card><CardContent className="pt-5"><p className="text-xs text-gray-500">Stock at selling price</p><p className="text-2xl font-bold">{formatCurrency(stock.atPrice)}</p></CardContent></Card>
          <Card><CardContent className="pt-5"><p className="text-xs text-gray-500">Sales in {monthName}</p><p className="text-2xl font-bold">{formatCurrency(monthSales.value)}</p>
            <p className="text-xs text-gray-500">margin {formatCurrency(monthSales.value - monthSales.cost)}</p></CardContent></Card>
        </div>

        {tab === 'stock' && (isLoading ? (
          <div className="py-12 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
        ) : items.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-gray-500">No accessories yet. Use “Add item”.</CardContent></Card>
        ) : (
          <Card>
            <CardContent className="overflow-x-auto pt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Brand</TableHead>
                    <TableHead className="text-right">In stock</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Margin</TableHead>
                    <TableHead className="text-right">Value at cost</TableHead>
                    {hq && <TableHead>Bought by HQ as</TableHead>}
                    <TableHead>Last restocked</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lots.map(([group, rows]) => [
                    <TableRow key={group} className="bg-gray-50 hover:bg-gray-50">
                      <TableCell colSpan={10} className="py-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        {group} · {formatNumber(rows.reduce((t, i) => t + n(i.current_stock), 0))} in stock</TableCell>
                    </TableRow>,
                    ...rows.map(i => (
                    <TableRow key={i.id}>
                      <TableCell>
                        <div className="font-medium">{i.name || i.item_type_display}</div>
                        <div className="text-xs text-gray-500">{i.item_type_display}</div>
                      </TableCell>
                      <TableCell>{i.brand || '—'}</TableCell>
                      <TableCell className="text-right font-mono">
                        {formatNumber(n(i.current_stock))}
                        {i.is_low_stock && n(i.reorder_level) > 0 && <AlertTriangle className="inline w-3.5 h-3.5 ml-1 text-amber-500" />}
                      </TableCell>
                      <TableCell className="text-right">{i.cost_price ? formatCurrency(n(i.cost_price)) : '—'}</TableCell>
                      <TableCell className="text-right">{n(i.unit_price) > 0 ? formatCurrency(n(i.unit_price))
                        : <span className="text-amber-600 text-xs">no price yet</span>}</TableCell>
                      <TableCell className="text-right text-sm text-gray-600">{n(i.unit_price) > 0 && i.cost_price
                        ? `${Math.round((1 - n(i.cost_price) / n(i.unit_price)) * 100)}%` : '—'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(n(i.current_stock) * n(i.cost_price))}</TableCell>
                      {hq && <TableCell className="text-sm">{i.catalog_item_name ?? <span className="text-gray-400">Not linked</span>}</TableCell>}
                      <TableCell className="text-sm text-gray-600">{i.last_restocked ? formatDate(i.last_restocked) : '—'}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Button size="sm" onClick={() => openMove(i, 'sale')}><ShoppingCart className="w-3.5 h-3.5 mr-1" />Sell</Button>
                        <Button size="sm" variant="outline" className="ml-1" onClick={() => setEditing(i)}>Edit</Button>
                      </TableCell>
                    </TableRow>
                  ))])}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))}

        {tab === 'sales' && (
          <>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Month</span>
              <Input type="month" value={ym} onChange={e => e.target.value && setMonth(e.target.value)} className="w-44" />
            </div>
            <Card>
              <CardHeader><CardTitle>Sales in {monthName}</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead><TableHead>Lot</TableHead>
                      <TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Sales</TableHead>
                      <TableHead className="text-right">Cost of sold</TableHead><TableHead className="text-right">Margin</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthSales.rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-gray-500 py-6">No sales this month</TableCell></TableRow>}
                    {monthSales.rows.map(r => (
                      <TableRow key={`${r.label}-${r.lot}`}>
                        <TableCell>{r.label}</TableCell><TableCell className="text-sm text-gray-600">{r.lot}</TableCell>
                        <TableCell className="text-right">{formatNumber(r.qty)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(r.value)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(r.cost)}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(r.value - r.cost)}</TableCell>
                      </TableRow>
                    ))}
                    {monthSales.rows.length > 0 && (
                      <TableRow className="font-semibold bg-gray-50">
                        <TableCell colSpan={2}>Total</TableCell>
                        <TableCell className="text-right">{formatNumber(monthSales.qty)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(monthSales.value)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(monthSales.cost)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(monthSales.value - monthSales.cost)}</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Every movement in {ym}</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead><TableHead>Type</TableHead><TableHead>Item</TableHead>
                      <TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Total</TableHead><TableHead>Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tx.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-gray-500 py-6">Nothing recorded this month</TableCell></TableRow>}
                    {tx.map(t => (
                      <TableRow key={t.id}>
                        <TableCell className="whitespace-nowrap">{formatDate(t.date)}</TableCell>
                        <TableCell><Badge variant={t.transaction_type === 'sale' ? 'default' : 'outline'}>{t.transaction_type_display}</Badge></TableCell>
                        <TableCell>{t.accessory_item_label}</TableCell>
                        <TableCell className="text-right">{formatNumber(n(t.quantity))}</TableCell>
                        <TableCell className="text-right">{formatCurrency(n(t.unit_price))}</TableCell>
                        <TableCell className="text-right">{formatCurrency(n(t.total_amount))}</TableCell>
                        <TableCell className="text-xs text-gray-600 max-w-xs truncate" title={t.remarks}>{t.remarks}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <Dialog open={!!moveFor} onOpenChange={o => !o && setMoveFor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{moveFor?.label}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 px-7 pb-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">What happened</label>
              <Select value={move.type} onValueChange={v => setMove({ ...move, type: v as any, price: v === 'sale' ? moveFor!.unit_price : (moveFor!.cost_price ?? moveFor!.unit_price) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{MOVES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><label className="block text-sm font-medium mb-1">Quantity</label>
              <Input type="number" step="0.01" value={move.qty} onChange={e => setMove({ ...move, qty: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">{move.type === 'sale' ? 'Selling price' : 'Unit cost'}</label>
              <Input type="number" step="0.01" value={move.price} onChange={e => setMove({ ...move, price: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Date</label>
              <Input type="date" value={move.date} onChange={e => setMove({ ...move, date: e.target.value })} /></div>
            <div className="flex items-end text-sm text-gray-600">In stock: {formatNumber(n(moveFor?.current_stock))}</div>
            <div className="col-span-2"><label className="block text-sm font-medium mb-1">Remarks</label>
              <Input value={move.remarks} onChange={e => setMove({ ...move, remarks: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveFor(null)}>Cancel</Button>
            <Button onClick={() => recordMove.mutate()} disabled={!move.qty || recordMove.isPending}>Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReceiveAccessoryDelivery stationId={station.id} open={receiving} onClose={() => setReceiving(false)} />
      <EditAccessory item={editing} onClose={() => setEditing(null)} />
      <Dialog open={itemOpen} onOpenChange={setItemOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Add accessory</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 px-7 pb-4">
            <div className="col-span-2"><label className="block text-sm font-medium mb-1">Type</label>
              <Select value={item.item_type} onValueChange={v => setItem({ ...item, item_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{ITEM_TYPES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select></div>
            <div><label className="block text-sm font-medium mb-1">Name</label>
              <Input value={item.name} placeholder="12.5 KG GAS CYLINDER" onChange={e => setItem({ ...item, name: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Brand</label>
              <Input value={item.brand} onChange={e => setItem({ ...item, brand: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Lot</label>
              <Input value={item.lot} onChange={e => setItem({ ...item, lot: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Reorder at</label>
              <Input type="number" value={item.reorder_level} onChange={e => setItem({ ...item, reorder_level: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Cost per unit</label>
              <Input type="number" step="0.01" value={item.cost_price} onChange={e => setItem({ ...item, cost_price: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Selling price</label>
              <Input type="number" step="0.01" value={item.unit_price} onChange={e => setItem({ ...item, unit_price: e.target.value })} /></div>
            <p className="col-span-2 text-xs text-gray-500">Stock arrives on HQ&apos;s deliveries: link the item to the catalogue item HQ buys it as (Edit), then use “Receive a delivery”.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setItemOpen(false)}>Cancel</Button>
            <Button onClick={() => createItem.mutate()} disabled={!item.unit_price || createItem.isPending}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
