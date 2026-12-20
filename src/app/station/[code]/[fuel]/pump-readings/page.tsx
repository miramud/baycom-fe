'use client'

import { useMemo, useState } from 'react'
import { isFuelProduct } from '@/lib/fuel'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Papa from 'papaparse'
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
import stationApi, { type Product, type PumpReading } from '@/lib/station-api'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { formatCurrency, formatDate, formatNumber, todayISO } from '@/lib/utils'
import { Activity, Download, Edit, Flame, Fuel, Loader2, Plus, Trash2, Upload } from 'lucide-react'

const FUEL_UNITS: Record<string, string> = { pms: 'L', ago: 'L', lpg: 'kg', dpk: 'L' }

// Local dates: toISOString() is UTC, a day behind just after midnight in Lagos
const thisMonth = () => todayISO().slice(0, 7)
const monthBounds = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return { from: `${ym}-01`, to: `${ym}-${String(last).padStart(2, '0')}`, days: last }
}

interface ReadingForm {
  pump_number: string
  date: string
  opening_meter: string
  closing_meter: string
  unit_price: string
}

/**
 * Daily pump readings, laid out like the DAILY SALES sheet: a row per day,
 * opening / closing / difference for each pump, the day's quantity, price and
 * value. Readings live on the station's business unit and name their pump.
 */
export default function PumpReadingsPage() {
  const params = useParams()
  const qc = useQueryClient()
  const { getStationByCode, isLoading: stationLoading } = useStation()
  const stationCode = String(params.code)
  const fuel = String(params.fuel).toLowerCase()
  const fuelUpper = fuel.toUpperCase()
  const unit = FUEL_UNITS[fuel] || 'L'
  const station = getStationByCode(stationCode)
  const FuelIcon = fuel === 'lpg' ? Flame : Fuel

  const [month, setMonth] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PumpReading | null>(null)
  const [form, setForm] = useState<ReadingForm>({ pump_number: '', date: '', opening_meter: '', closing_meter: '', unit_price: '' })
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null)

  const { data: productsData } = useQuery({
    queryKey: ['products', 'all'],
    queryFn: () => fetchAllAsPage<Product>('products/'),
  })
  const product = productsData?.results?.find(p => isFuelProduct(p, fuelUpper))

  const { data: pumpsData } = useQuery({
    queryKey: ['pumps', station?.id, product?.id],
    queryFn: () => stationApi.getPumps({ station: station!.id, product: product!.id, page_size: 100 }),
    enabled: !!station && !!product,
  })
  const pumps = useMemo(
    () => [...(pumpsData?.results ?? [])].sort((a, b) => a.pump_number.localeCompare(b.pump_number)),
    [pumpsData],
  )

  const { data: usage } = useQuery({
    queryKey: ['pump-usage', station?.id],
    queryFn: () => stationApi.getPumpUsage(station!.id),
    enabled: !!station,
  })
  // Open on the latest month that has readings (the imported months end before today)
  const latestMonth = useMemo(() => {
    const last = (usage ?? []).map(u => u.last).sort().pop()
    return last ? last.slice(0, 7) : thisMonth()
  }, [usage])
  const ym = month ?? latestMonth
  const bounds = monthBounds(ym)

  const { data: readingsData, isLoading } = useQuery({
    queryKey: ['pump-readings', station?.business_unit, product?.id, ym],
    // the whole month (every pump, every day) — read page by page so a busy month is never cut short
    queryFn: () => fetchAllAsPage<PumpReading>('sales/pump-readings/', {
      business_unit: station!.business_unit, product: product!.id,
      date__gte: bounds.from, date__lte: bounds.to, ordering: 'date',
    }),
    enabled: !!station && !!product,
  })
  const readings = readingsData?.results ?? []

  // Pump columns: the station's pumps plus any number that only appears in readings
  const pumpNumbers = useMemo(() => {
    const set = new Set(pumps.map(p => p.pump_number))
    readings.forEach(r => set.add(r.pump_number))
    return Array.from(set).sort()
  }, [pumps, readings])

  const grid = useMemo(() => {
    const byDay: Record<string, Record<string, PumpReading[]>> = {}
    for (const r of readings) {
      ((byDay[r.date] ??= {})[r.pump_number] ??= []).push(r)
    }
    const rows = []
    for (let d = 1; d <= bounds.days; d++) {
      const date = `${ym}-${String(d).padStart(2, '0')}`
      const day = byDay[date] ?? {}
      const all = Object.values(day).flat()
      const qty = all.reduce((s, r) => s + Number(r.volume_sold), 0)
      const value = all.reduce((s, r) => s + Number(r.total_amount), 0)
      const prices = Array.from(new Set(all.map(r => Number(r.unit_price))))
      rows.push({ date, day, qty, value, prices, count: all.length })
    }
    return rows
  }, [readings, ym, bounds.days])

  const totals = useMemo(() => {
    const perPump: Record<string, number> = {}
    readings.forEach(r => { perPump[r.pump_number] = (perPump[r.pump_number] ?? 0) + Number(r.volume_sold) })
    return {
      perPump,
      qty: readings.reduce((s, r) => s + Number(r.volume_sold), 0),
      value: readings.reduce((s, r) => s + Number(r.total_amount), 0),
      days: grid.filter(g => g.count > 0).length,
    }
  }, [readings, grid])

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['pump-readings'] })
    qc.invalidateQueries({ queryKey: ['pump-usage'] })
    qc.invalidateQueries({ queryKey: ['pumps'] })
  }

  const save = useMutation({
    mutationFn: (f: ReadingForm) => {
      const payload = {
        business_unit: station!.business_unit, product: product!.id, pump_number: f.pump_number, date: f.date,
        opening_meter: f.opening_meter, closing_meter: f.closing_meter, unit_price: f.unit_price,
      }
      return editing
        ? stationApi.updatePumpReading(editing.id, payload as Partial<PumpReading>)
        : stationApi.createPumpReading(payload as Partial<PumpReading>)
    },
    onSuccess: () => {
      invalidate()
      toast.success(editing ? 'Reading updated' : 'Reading recorded')
      setFormOpen(false)
      setEditing(null)
    },
    onError: (e: any) => toast.error(e?.detail || e?.message || 'Could not save the reading'),
  })

  const remove = useMutation({
    mutationFn: (id: number) => stationApi.deletePumpReading(id),
    onSuccess: () => { invalidate(); toast.success('Reading deleted') },
    onError: (e: any) => toast.error(e?.detail || 'Could not delete the reading'),
  })

  const lastClosing = (pumpNumber: string) => {
    const u = usage?.find(x => x.pump_number === pumpNumber)
    const pump = pumps.find(p => p.pump_number === pumpNumber)
    return u?.last_closing_meter ?? pump?.current_meter_reading ?? ''
  }

  const openNew = (date?: string, pumpNumber?: string) => {
    const pn = pumpNumber ?? pumps.find(p => p.status === 'active')?.pump_number ?? pumps[0]?.pump_number ?? ''
    // the pump price is the product's retail price; the last reading's price if none is set
    const lastPrice = product?.retail_price?.price ?? (readings.length ? readings[readings.length - 1].unit_price : '')
    setEditing(null)
    setForm({ pump_number: pn, date: date ?? todayISO(),
              opening_meter: String(lastClosing(pn) || ''), closing_meter: '', unit_price: String(lastPrice) })
    setFormOpen(true)
  }

  const openEdit = (r: PumpReading) => {
    setEditing(r)
    setForm({ pump_number: r.pump_number, date: r.date, opening_meter: r.opening_meter,
              closing_meter: r.closing_meter, unit_price: r.unit_price })
    setFormOpen(true)
  }

  const downloadTemplate = () => {
    const first = pumps[0]?.pump_number ?? `${fuelUpper}-P01`
    const csv = `date,pump_number,opening_meter,closing_meter,unit_price\n${todayISO()},${first},1000,1500,1350\n`
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `pump-readings-${stationCode}-${fuel}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const upload = () => {
    if (!uploadFile || !station || !product) return
    Papa.parse(uploadFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (res: any) => {
        const rows = res.data as Record<string, string>[]
        const known = new Set(pumpNumbers.map(p => p.toLowerCase()))
        const errors: string[] = []
        setUploading({ done: 0, total: rows.length })
        for (let i = 0; i < rows.length; i++) {
          const r = rows[i]
          try {
            if (!known.has((r.pump_number || '').toLowerCase())) throw new Error(`pump "${r.pump_number}" is not on this station`)
            await stationApi.createPumpReading({
              business_unit: station.business_unit, product: product.id,
              pump_number: pumpNumbers.find(p => p.toLowerCase() === r.pump_number.toLowerCase())!,
              date: r.date, opening_meter: r.opening_meter, closing_meter: r.closing_meter, unit_price: r.unit_price,
            } as Partial<PumpReading>)
          } catch (e: any) {
            errors.push(`Row ${i + 2}: ${e?.detail || e?.message || 'failed'}`)
          }
          setUploading({ done: i + 1, total: rows.length })
        }
        setUploading(null)
        invalidate()
        if (errors.length) {
          toast.error(`${rows.length - errors.length} saved, ${errors.length} failed — ${errors.slice(0, 3).join('; ')}`)
        } else {
          toast.success(`${rows.length} readings saved`)
          setUploadOpen(false)
          setUploadFile(null)
        }
      },
    })
  }

  if (!station) {
    return (
      <AppLayout>
        <div className="text-center py-12 text-gray-500">
          {stationLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : `No station with code ${stationCode.toUpperCase()}.`}
        </div>
      </AppLayout>
    )
  }

  const dayReadings = selectedDay ? readings.filter(r => r.date === selectedDay) : []

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-gradient-to-r from-[#3b82f6] to-[#2563eb]">
              <FuelIcon className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Daily Pump Readings</h1>
              <p className="text-gray-600 text-sm">{station.name} • {fuelUpper} • {pumps.length} pumps</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <Input type="month" value={ym} onChange={e => e.target.value && setMonth(e.target.value)} className="w-44" />
            <Button variant="outline" onClick={() => setUploadOpen(true)}><Upload className="w-4 h-4 mr-2" />Bulk upload</Button>
            <Button onClick={() => openNew()} disabled={!pumps.length || !product}><Plus className="w-4 h-4 mr-2" />Record reading</Button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card><CardContent className="pt-5">
            <p className="text-xs text-gray-500">Dispensed in {ym}</p>
            <p className="text-2xl font-bold">{formatNumber(totals.qty)} {unit}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-5">
            <p className="text-xs text-gray-500">Value at pump price</p>
            <p className="text-2xl font-bold">{formatCurrency(totals.value)}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-5">
            <p className="text-xs text-gray-500">Days with readings</p>
            <p className="text-2xl font-bold">{totals.days} / {bounds.days}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-5">
            <p className="text-xs text-gray-500">Pumps read this month</p>
            <p className="text-2xl font-bold">{Object.keys(totals.perPump).length} / {pumpNumbers.length}</p>
          </CardContent></Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Activity className="w-5 h-5" />Meters by day, {ym ? new Date(`${ym}-01T12:00:00`).toLocaleDateString("en-NG", { month: "long", year: "numeric" }) : ""}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-12 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead rowSpan={2} className="align-bottom">Date</TableHead>
                      {pumpNumbers.map(pn => (
                        <TableHead key={pn} colSpan={3} className="text-center border-l">{pn}</TableHead>
                      ))}
                      <TableHead rowSpan={2} className="text-right align-bottom border-l">Qty ({unit})</TableHead>
                      <TableHead rowSpan={2} className="text-right align-bottom">Price</TableHead>
                      <TableHead rowSpan={2} className="text-right align-bottom">Value</TableHead>
                    </TableRow>
                    <TableRow>
                      {pumpNumbers.flatMap(pn => [
                        <TableHead key={`${pn}-o`} className="text-right border-l text-xs">Opening</TableHead>,
                        <TableHead key={`${pn}-c`} className="text-right text-xs">Closing</TableHead>,
                        <TableHead key={`${pn}-d`} className="text-right text-xs">Diff</TableHead>,
                      ])}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {grid.map(g => (
                      <TableRow key={g.date}
                                className={`cursor-pointer ${selectedDay === g.date ? 'bg-blue-50' : g.count ? '' : 'text-gray-300'}`}
                                onClick={() => setSelectedDay(selectedDay === g.date ? null : g.date)}>
                        <TableCell className="whitespace-nowrap">{formatDate(g.date)}</TableCell>
                        {pumpNumbers.flatMap(pn => {
                          const rs = g.day[pn] ?? []
                          const open = rs.length ? Math.min(...rs.map(r => Number(r.opening_meter))) : null
                          const close = rs.length ? Math.max(...rs.map(r => Number(r.closing_meter))) : null
                          const diff = rs.reduce((s, r) => s + Number(r.volume_sold), 0)
                          return [
                            <TableCell key={`${pn}-o`} className="text-right font-mono text-xs border-l">{open !== null ? formatNumber(open) : '—'}</TableCell>,
                            <TableCell key={`${pn}-c`} className="text-right font-mono text-xs">{close !== null ? formatNumber(close) : '—'}</TableCell>,
                            <TableCell key={`${pn}-d`} className="text-right font-mono text-xs font-medium">{rs.length ? formatNumber(diff) : '—'}</TableCell>,
                          ]
                        })}
                        <TableCell className="text-right font-semibold border-l">{g.count ? formatNumber(g.qty) : '—'}</TableCell>
                        <TableCell className="text-right text-xs">{g.prices.map(p => formatNumber(p)).join(' / ') || '—'}</TableCell>
                        <TableCell className="text-right">{g.count ? formatCurrency(g.value) : '—'}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-semibold bg-gray-50">
                      <TableCell>Total</TableCell>
                      {pumpNumbers.flatMap(pn => [
                        <TableCell key={`${pn}-o`} className="border-l" />,
                        <TableCell key={`${pn}-c`} />,
                        <TableCell key={`${pn}-d`} className="text-right font-mono text-xs">{formatNumber(totals.perPump[pn] ?? 0)}</TableCell>,
                      ])}
                      <TableCell className="text-right border-l">{formatNumber(totals.qty)}</TableCell>
                      <TableCell />
                      <TableCell className="text-right">{formatCurrency(totals.value)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            )}
            <p className="text-xs text-gray-500 mt-3">Click a day to see, add, edit or delete its readings.</p>
          </CardContent>
        </Card>

        {selectedDay && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Readings on {formatDate(selectedDay)}</CardTitle>
              <Button size="sm" onClick={() => openNew(selectedDay)}><Plus className="w-4 h-4 mr-1" />Add</Button>
            </CardHeader>
            <CardContent>
              {dayReadings.length === 0 ? (
                <p className="text-gray-500 text-sm py-4">No readings on this day.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pump</TableHead>
                      <TableHead className="text-right">Opening</TableHead>
                      <TableHead className="text-right">Closing</TableHead>
                      <TableHead className="text-right">Qty ({unit})</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Value</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dayReadings.map(r => (
                      <TableRow key={r.id}>
                        <TableCell><Badge variant="outline">{r.pump_number}</Badge>{r.shift && <span className="ml-2 text-xs text-gray-500">{r.shift}</span>}</TableCell>
                        <TableCell className="text-right font-mono">{formatNumber(Number(r.opening_meter))}</TableCell>
                        <TableCell className="text-right font-mono">{formatNumber(Number(r.closing_meter))}</TableCell>
                        <TableCell className="text-right font-mono">{formatNumber(Number(r.volume_sold))}</TableCell>
                        <TableCell className="text-right">{formatNumber(Number(r.unit_price))}</TableCell>
                        <TableCell className="text-right">{formatCurrency(Number(r.total_amount))}</TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <Button size="sm" variant="outline" onClick={() => openEdit(r)}><Edit className="w-3.5 h-3.5" /></Button>
                          <Button size="sm" variant="outline" className="ml-1 text-red-600"
                                  onClick={() => confirm(`Delete ${r.pump_number} on ${formatDate(r.date)}?`) && remove.mutate(r.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? 'Edit reading' : 'Record reading'}</DialogTitle></DialogHeader>
          <form onSubmit={e => { e.preventDefault(); save.mutate(form) }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4 px-7 pb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pump</label>
                <Select value={form.pump_number}
                        onValueChange={v => setForm({ ...form, pump_number: v, opening_meter: editing ? form.opening_meter : String(lastClosing(v) || '') })}>
                  <SelectTrigger><SelectValue placeholder="Pump" /></SelectTrigger>
                  <SelectContent>
                    {pumpNumbers.map(pn => <SelectItem key={pn} value={pn}>{pn}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Opening meter</label>
                <Input type="number" step="0.01" value={form.opening_meter} onChange={e => setForm({ ...form, opening_meter: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Closing meter</label>
                <Input type="number" step="0.01" value={form.closing_meter} onChange={e => setForm({ ...form, closing_meter: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price per {unit}</label>
                <Input type="number" step="0.01" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: e.target.value })} required />
              </div>
              <div className="flex items-end text-sm text-gray-600">
                {form.closing_meter && form.opening_meter && (
                  <span>{formatNumber(Number(form.closing_meter) - Number(form.opening_meter))} {unit} ·{' '}
                    {formatCurrency((Number(form.closing_meter) - Number(form.opening_meter)) * Number(form.unit_price || 0))}</span>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{editing ? 'Save' : 'Record'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Bulk upload readings</DialogTitle></DialogHeader>
          <div className="space-y-4 px-7 pb-4 text-sm">
            <p className="text-gray-600">CSV columns: <code>date, pump_number, opening_meter, closing_meter, unit_price</code>.
              Pump numbers must be this station&apos;s ({pumpNumbers.join(', ') || 'none yet'}).</p>
            <Button variant="outline" size="sm" onClick={downloadTemplate}><Download className="w-4 h-4 mr-2" />Template</Button>
            <Input type="file" accept=".csv" onChange={e => setUploadFile(e.target.files?.[0] ?? null)} />
            {uploading && <p className="text-gray-600">Saving {uploading.done} / {uploading.total}…</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button onClick={upload} disabled={!uploadFile || !!uploading}>Upload</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
