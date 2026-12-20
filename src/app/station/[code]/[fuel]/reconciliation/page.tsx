'use client'

import { Suspense, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useStation } from '@/contexts/StationContext'
import stationApi, { type PlantMonthExtras, type ReconRow, type ReconStatus } from '@/lib/station-api'
import {
  PlantDaysTable, PlantDealerSales, PlantLodgements, PlantLotsTables, PlantReconSheet, PlantTank, PlantTruckDays,
} from '@/components/station/PlantReconciliation'
import { formatDate, formatNumber } from '@/lib/utils'
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Info, Loader2, XCircle } from 'lucide-react'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const TABS = [
  ['summary', 'Summary'], ['days', 'Day by day'], ['deliveries', 'Deliveries'], ['accessories', 'Accessories'],
  ['expenses', 'Expenses'], ['lots', 'Trucks & lots'], ['sheets', 'Workbook sheets'], ['notes', 'Notes'],
] as const
// The Garki workbook is the whole LPG business's book: Garki's own sheets on one view, the rest
// (Kuchikau's trucks, the peddler's deliveries to the dealers, the month's P&L) on the other
const STATION_TABS = TABS.filter(([k]) => ['summary', 'days', 'accessories', 'expenses', 'sheets', 'notes'].includes(k))
const BUSINESS_TABS = TABS.filter(([k]) => ['summary', 'deliveries', 'lots', 'sheets', 'notes'].includes(k))
// The Kuchikau plant's template, sheet by sheet, plus its tank and where its truck went
const PLANT_TABS = [
  ['summary', 'Summary'], ['days', 'LPG SALES'], ['dealers', 'DEALER SALES'], ['lots', 'PRODUCT PURCHASE'],
  ['inventory', 'INVENTORY ANALYSIS'], ['expenses', 'EXPENSES'], ['lodgement', 'LODGEMENT'],
  ['recon', 'RECONCILIATION'], ['tank', 'Tank gauge'], ['truck', 'Truck deliveries'],
  ['sheets', 'Workbook sheets'], ['notes', 'Notes'],
] as const
type Tab = typeof TABS[number][0] | typeof PLANT_TABS[number][0]
// The summary sections each plant tab shows above its own table
const PLANT_SECTIONS: Partial<Record<Tab, string[]>> = {
  days: ['stock'], dealers: ['dealers'], lots: ['purchases'], inventory: ['inventory'], expenses: ['expenses'],
  lodgement: ['cash'], recon: ['recon'], tank: ['tank'], truck: ['truck'],
}

const fmt = (v: number | null | undefined, unit = '') => {
  if (v === null || v === undefined) return '—'
  const s = formatNumber(Math.round(v * 100) / 100)
  return unit === '₦' ? `₦${s}` : unit ? `${s} ${unit}` : s
}

function StatusIcon({ status }: { status: ReconStatus | boolean | undefined | null }) {
  if (status === 'match' || status === true) return <CheckCircle2 className="w-4 h-4 text-green-600" />
  if (status === 'explained') return <Info className="w-4 h-4 text-amber-500" />
  if (status === 'differs' || status === false) return <XCircle className="w-4 h-4 text-red-600" />
  return <span className="text-gray-300">·</span>
}

function SectionTable({ rows }: { rows: ReconRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-8" />
          <TableHead>Item</TableHead>
          <TableHead className="text-right">Workbook</TableHead>
          <TableHead className="text-right">System</TableHead>
          <TableHead className="text-right">Difference</TableHead>
          <TableHead>Note</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r, i) => (
          <TableRow key={i} className={r.status === 'differs' ? 'bg-red-50' : r.status === 'explained' ? 'bg-amber-50/50' : ''}>
            <TableCell><StatusIcon status={r.status} /></TableCell>
            <TableCell className="font-medium">{r.label}</TableCell>
            <TableCell className="text-right font-mono">{fmt(r.workbook, r.unit)}</TableCell>
            <TableCell className="text-right font-mono">{fmt(r.system, r.unit)}</TableCell>
            <TableCell className={`text-right font-mono ${r.diff && Math.abs(r.diff) > 1 ? 'text-red-600' : 'text-gray-400'}`}>
              {r.diff === null ? '' : fmt(r.diff, r.unit)}
            </TableCell>
            <TableCell className="text-xs text-gray-600 max-w-md">{r.note}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** The station's monthly workbook (docs/lpg) side by side with what the system holds, sheet by sheet. */
function StationReconciliationPage() {
  const params = useParams()
  const code = String(params.code)
  const fuel = String(params.fuel).toLowerCase()
  const { getStationByCode, isLoading: stationLoading } = useStation()
  const station = getStationByCode(code)
  const [picked, setPicked] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('summary')
  const [sheet, setSheet] = useState<string | null>(null)
  const [onlyDiff, setOnlyDiff] = useState(false)
  const search = useSearchParams()
  const router = useRouter()
  const part: 'station' | 'business' = search.get('view') === 'business' ? 'business' : 'station'
  const setPart = (p: 'station' | 'business') =>
    router.replace(`/station/${code}/${fuel}/reconciliation${p === 'business' ? '?view=business' : ''}`, { scroll: false })

  const { data: months, isLoading: monthsLoading } = useQuery({
    queryKey: ['station-months', station?.id],
    queryFn: () => stationApi.getMonthReports(station!.id),
    enabled: !!station,
  })
  // the latest month with its own workbook (not a carried-forward copy), else the latest
  const latest = months?.find(m => m.source_file && !m.carried_forward && m.has_sales)
    ?? months?.find(m => m.source_file && !m.carried_forward) ?? months?.find(m => m.source_file) ?? months?.[0]
  const period = picked ?? (latest ? `${latest.year}-${latest.month}` : null)
  const [year, month] = period ? period.split('-').map(Number) : [0, 0]

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['station-month-recon', station?.id, year, month, tab === 'sheets', part],
    queryFn: () => stationApi.getMonthReconciliation(station!.id, year, month, tab === 'sheets', part),
    enabled: !!station && !!year,
  })

  const sheetNames = useMemo(() => Object.keys(data?.sheets ?? {}), [data])
  const currentSheet = sheet && data?.sheets?.[sheet] ? sheet : sheetNames[0]
  const sheetRows = (currentSheet && data?.sheets?.[currentSheet]) || []
  const sheetCols = useMemo(() => {
    const set = new Set<string>()
    sheetRows.forEach(([, cells]) => Object.keys(cells).forEach(c => set.add(c)))
    return Array.from(set).sort((a, b) => a.length - b.length || a.localeCompare(b))
  }, [sheetRows])

  if (!station) {
    return <AppLayout><div className="text-center py-12 text-gray-500">
      {stationLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : `No station with code ${code.toUpperCase()}.`}
    </div></AppLayout>
  }

  const t = data?.totals
  const plant = data?.kind === 'plant' ? (data as unknown as PlantMonthExtras) : null
  const tabs: readonly (readonly [Tab, string])[] = plant ? PLANT_TABS : part === 'business' ? BUSINESS_TABS : STATION_TABS
  const activeTab: Tab = tabs.some(([k]) => k === tab) ? tab : 'summary'
  const days = (plant ? [] : (data?.days ?? [])).filter(d => !onlyDiff || d.match === false)

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-8 h-8 text-[#164E20]" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Workbook history</h1>
              <p className="text-gray-600 text-sm">
                {plant || part === 'station' ? `${station.name} • ${fuel.toUpperCase()}` : 'The LPG business — Kuchikau, the peddler, Garki'}
                {' '}• the old monthly workbook against the system</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!plant && station.activity_type === 'lpg_retail' && (
              <div className="flex rounded-lg border border-gray-300 overflow-hidden text-sm">
                {([['station', station.name], ['business', 'The LPG business']] as const).map(([k, label]) => (
                  <button key={k} onClick={() => setPart(k)}
                    className={`px-3 py-1.5 ${part === k ? 'bg-[#780E20] text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}>{label}</button>
                ))}
              </div>
            )}
            <Select value={period ?? ''} onValueChange={setPicked}>
              <SelectTrigger className="w-56"><SelectValue placeholder={monthsLoading ? 'Loading…' : 'No months yet'} /></SelectTrigger>
              <SelectContent>
                {(months ?? []).map(m => (
                  <SelectItem key={`${m.year}-${m.month}`} value={`${m.year}-${m.month}`}>
                    {MONTHS[m.month - 1]} {m.year}{m.source_file ? '' : ' (no workbook)'}{m.carried_forward ? ' — carried forward' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {!station.activity_type && (
          <Card><CardContent className="py-6 text-amber-700 flex gap-2"><AlertTriangle className="w-5 h-5" />
            {station.name} has no sales activity yet, so there is nothing to reconcile.</CardContent></Card>
        )}

        {months && months.length === 0 && station.activity_type && (
          <Card><CardContent className="py-10 text-center text-gray-500">
            No workbook has been imported for {station.name} and it has no sales yet. Months appear here as they are recorded.
          </CardContent></Card>
        )}

        {isLoading && <div className="py-12 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>}
        {isError && <Card><CardContent className="py-6 text-red-600">{(error as any)?.detail || 'Could not load the reconciliation.'}</CardContent></Card>}

        {data && !data.error && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card><CardContent className="pt-5">
                <p className="text-xs text-gray-500">Figures that agree</p>
                <p className="text-2xl font-bold text-green-700">{t?.matched} / {t?.compared}</p>
              </CardContent></Card>
              <Card><CardContent className="pt-5">
                <p className="text-xs text-gray-500">Differ — the sheet works it out another way</p>
                <p className="text-2xl font-bold text-amber-600">{t?.explained}</p>
              </CardContent></Card>
              <Card><CardContent className="pt-5">
                <p className="text-xs text-gray-500">Differ — to look into</p>
                <p className={`text-2xl font-bold ${t?.differs ? 'text-red-600' : 'text-gray-400'}`}>{t?.differs}</p>
              </CardContent></Card>
              {(plant || part === 'station') && <Card><CardContent className="pt-5">
                <p className="text-xs text-gray-500">Days that agree</p>
                <p className="text-2xl font-bold">{t?.days_matched} / {t?.days_compared}</p>
              </CardContent></Card>}
            </div>

            <Card>
              <CardContent className="py-4 text-sm text-gray-700 flex flex-wrap gap-x-6 gap-y-1">
                {data.report ? (
                  <>
                    <span><strong>Workbook:</strong> {data.report.source_file}</span>
                    {data.report.title && <span><strong>Title:</strong> {data.report.title}</span>}
                    {data.report.prepared_by && <span><strong>Prepared by:</strong> {data.report.prepared_by}</span>}
                    <span><strong>Imported:</strong> {formatDate(data.report.imported_at)}</span>
                    {plant?.report?.days_of && (plant.report.days_of[0] !== year || plant.report.days_of[1] !== month) && (
                      <span className="text-amber-700 flex items-center gap-1"><AlertTriangle className="w-4 h-4" />
                        This file&apos;s LPG SALES sheet is {MONTHS[plant.report.days_of[1] - 1]} {plant.report.days_of[0]}&apos;s — a copy of
                        another month, so its days are not loaded. The month&apos;s net movement is bridged on its last day.</span>
                    )}
                    {data.report.carried_forward && (
                      <span className="text-amber-700 flex items-center gap-1"><AlertTriangle className="w-4 h-4" />
                        This file is the previous month carried forward: only its deliveries and expenses are this month&apos;s.</span>
                    )}
                  </>
                ) : (
                  <span className="text-gray-500">No workbook for this month — system figures only.</span>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-2">
              {tabs.map(([k, label]) => (
                <Button key={k} size="sm" variant={activeTab === k ? 'default' : 'outline'} onClick={() => setTab(k)}>{label}</Button>
              ))}
            </div>

            {(activeTab === 'summary' ? data.sections
              : plant ? data.sections.filter(sec => PLANT_SECTIONS[activeTab]?.includes(sec.key)) : []).map(sec => (
              <Card key={sec.key}>
                <CardHeader><CardTitle className="text-base">{sec.title}</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto"><SectionTable rows={sec.rows} /></CardContent>
              </Card>
            ))}

            {activeTab === 'days' && plant && (
              <>
                <label className="text-sm flex items-center gap-2">
                  <input type="checkbox" checked={onlyDiff} onChange={e => setOnlyDiff(e.target.checked)} />Only days that differ
                </label>
                <PlantDaysTable days={plant.days.filter(d => !onlyDiff || d.match === false)} code={code} fuel={fuel} />
              </>
            )}
            {activeTab === 'dealers' && plant && <PlantDealerSales data={plant} />}
            {activeTab === 'lots' && plant && <PlantLotsTables data={plant} />}
            {activeTab === 'lodgement' && plant && <PlantLodgements data={plant} />}
            {activeTab === 'recon' && plant && <PlantReconSheet data={plant} />}
            {activeTab === 'tank' && plant && <PlantTank data={plant} />}
            {activeTab === 'truck' && plant && <PlantTruckDays data={plant} />}

            {activeTab === 'days' && !plant && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">DAILY SALES 2 and LODGEMENT, day by day</CardTitle>
                  <label className="text-sm flex items-center gap-2">
                    <input type="checkbox" checked={onlyDiff} onChange={e => setOnlyDiff(e.target.checked)} />Only days that differ
                  </label>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead rowSpan={2} />
                        <TableHead rowSpan={2}>Date</TableHead>
                        <TableHead colSpan={9} className="text-center border-l">Workbook</TableHead>
                        <TableHead colSpan={6} className="text-center border-l">System</TableHead>
                      </TableRow>
                      <TableRow>
                        {['Opening', 'Received', 'Sold', 'Price', 'Value', 'Pumps', 'Gauge', 'Over/(short)', 'Lodged'].map((h, i) => (
                          <TableHead key={h} className={`text-right text-xs ${i === 0 ? 'border-l' : ''}`}>{h}</TableHead>
                        ))}
                        {['Received', 'Sold', 'Value', 'Pumps', 'Gauge', 'Lodged'].map((h, i) => (
                          <TableHead key={`s-${h}`} className={`text-right text-xs ${i === 0 ? 'border-l' : ''}`}>{h}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {days.map(d => {
                        const w = d.workbook, s = d.system
                        return (
                          <TableRow key={d.date} className={d.match === false ? 'bg-red-50' : ''}>
                            <TableCell><StatusIcon status={d.match} /></TableCell>
                            <TableCell className="whitespace-nowrap">
                              {s.activity_id
                                ? <Link className="text-blue-600 hover:underline" href={`/station/${code.toLowerCase()}/${fuel}/day/${s.activity_id}`}>{formatDate(d.date)}</Link>
                                : formatDate(d.date)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs border-l">{fmt(w?.opening)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(w?.received)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(w?.sold)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(w?.price)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(w?.value)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(w?.pump_kg)}</TableCell>
                            <TableCell className="text-right font-mono text-xs" title={w?.gauge_pct ? `${w.gauge_pct}%` : ''}>{fmt(w?.gauge_kg)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{w?.overage ? fmt(w.overage) : '—'}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(w?.lodged)}</TableCell>
                            <TableCell className="text-right font-mono text-xs border-l" title={s.count_gain ? `incl. ${s.count_gain} kg taken in at the month-end count` : ''}>
                              {fmt(s.received)}{s.count_gain ? '*' : ''}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(s.sold)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(s.value)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(s.pump_kg)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(s.gauge_kg)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(s.lodged)}</TableCell>
                          </TableRow>
                        )
                      })}
                      {days.length === 0 && <TableRow><TableCell colSpan={17} className="text-center text-gray-500 py-6">No days to show</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                  <p className="text-xs text-gray-500 mt-2">* includes stock taken in at the month-end count (next month&apos;s opening above the book).</p>
                </CardContent>
              </Card>
            )}

            {activeTab === 'deliveries' && !plant && (
              <Card>
                <CardHeader><CardTitle className="text-base">DELIVERY — {data.deliveries.length} dealer deliveries (LPG Peddling)</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                  {data.deliveries.length === 0 ? <p className="text-gray-500 py-4">No deliveries this month.</p> : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead /><TableHead>Date</TableHead><TableHead>Dealer</TableHead>
                          <TableHead className="text-right">Bought</TableHead><TableHead className="text-right">Cost</TableHead>
                          <TableHead className="text-right">Delivered</TableHead><TableHead className="text-right">Price</TableHead>
                          <TableHead className="text-right">Value</TableHead><TableHead className="text-right">Margin</TableHead>
                          <TableHead>Sheet</TableHead><TableHead className="text-right">Owed (sheet)</TableHead>
                          <TableHead className="text-right">Owed (system)</TableHead><TableHead>Remark</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.deliveries.map((d, i) => (
                          <TableRow key={i} className={d.match ? '' : 'bg-red-50'}>
                            <TableCell><StatusIcon status={d.match} /></TableCell>
                            <TableCell className="whitespace-nowrap">{formatDate(d.day)}</TableCell>
                            <TableCell>{d.dealer}{d.system && d.system.customer !== d.dealer && <div className="text-xs text-gray-500">{d.system.customer}</div>}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(d.bought)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(d.cost)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(d.sold)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(d.price)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(d.value, '₦')}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(d.margin, '₦')}</TableCell>
                            <TableCell className="text-xs">
                              {d.paid_flag === true && <Badge variant="outline">PAID</Badge>}
                              {d.paid_flag === false && <Badge variant="outline" className="text-red-600">not paid</Badge>}
                              {d.product_short > 0 && <span className="ml-1 text-amber-700">short {d.product_short} kg</span>}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(d.workbook_owed, '₦')}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(d.system?.balance, '₦')}</TableCell>
                            <TableCell className="text-xs text-gray-600">{d.remark}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                  {!!data.unmatched_deliveries?.length && (
                    <p className="text-sm text-red-600 mt-3">{data.unmatched_deliveries.length} delivery(ies) in the system are not on the sheet.</p>
                  )}
                </CardContent>
              </Card>
            )}

            {activeTab === 'accessories' && (
              <Card>
                <CardHeader><CardTitle className="text-base">ACCESSORIES and ACCESSORIES UPDATED</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                  {data.accessories.length === 0 ? <p className="text-gray-500 py-4">No accessories sheet this month.</p> : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead /><TableHead>Lot</TableHead><TableHead>Item</TableHead><TableHead>Brand</TableHead>
                          <TableHead className="text-right">Stock</TableHead><TableHead className="text-right">Cost</TableHead>
                          <TableHead className="text-right">Price</TableHead><TableHead className="text-right">Sold (sheet)</TableHead>
                          <TableHead className="text-right">Sold (system)</TableHead><TableHead className="text-right">Sales value</TableHead>
                          <TableHead className="text-right">Left (sheet)</TableHead><TableHead className="text-right">Left (system)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.accessories.map((a, i) => (
                          <TableRow key={i} className={a.match ? '' : 'bg-red-50'}>
                            <TableCell><StatusIcon status={a.match} /></TableCell>
                            <TableCell className="text-xs text-gray-600">{a.lot}</TableCell>
                            <TableCell>{a.name}</TableCell><TableCell>{a.brand || '—'}</TableCell>
                            <TableCell className="text-right">{fmt(a.stock)}</TableCell>
                            <TableCell className="text-right">{fmt(a.cost, '₦')}</TableCell>
                            <TableCell className="text-right">{fmt(a.price, '₦')}</TableCell>
                            <TableCell className="text-right">{fmt(a.sold)}</TableCell>
                            <TableCell className="text-right">{fmt(a.system?.sold)}</TableCell>
                            <TableCell className="text-right">{fmt(a.sales_value, '₦')}</TableCell>
                            <TableCell className="text-right">{fmt(a.left)}</TableCell>
                            <TableCell className="text-right">{fmt(a.system?.left)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            )}

            {activeTab === 'expenses' && (
              <div className="grid lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader><CardTitle className="text-base">EXPENSES sheet ({data.expenses.workbook.length})</CardTitle></CardHeader>
                  <CardContent className="overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {data.expenses.workbook.map((e, i) => (
                          <TableRow key={i}>
                            <TableCell className="whitespace-nowrap">{e.day ? formatDate(e.day) : <span className="text-gray-400">no date</span>}</TableCell>
                            <TableCell>{e.description}</TableCell>
                            <TableCell className="text-right font-mono">{fmt(e.amount, '₦')}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-base">In the system ({data.expenses.system.length})</CardTitle></CardHeader>
                  <CardContent className="overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Category</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {data.expenses.system.map(e => (
                          <TableRow key={e.id}>
                            <TableCell className="whitespace-nowrap">{formatDate(e.date)}</TableCell>
                            <TableCell className="text-xs">{e.category}</TableCell>
                            <TableCell className="text-sm">{e.description.replace('[LPG import] ', '')}</TableCell>
                            <TableCell className="text-right font-mono">{fmt(e.amount, '₦')}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'lots' && !plant && (
              <>
                <Card>
                  <CardHeader><CardTitle className="text-base">PRODUCT PURCHASE — trucks bought</CardTitle></CardHeader>
                  <CardContent className="overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Stated kg</TableHead><TableHead className="text-right">Kg (GARKI)</TableHead><TableHead className="text-right">Price</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Remark</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {data.purchases.map((p, i) => (
                          <TableRow key={i}>
                            <TableCell>{p.day ? formatDate(p.day) : '—'}</TableCell><TableCell>{p.description}</TableCell>
                            <TableCell className="text-right font-mono">{fmt(p.stated_kg)}</TableCell>
                            <TableCell className="text-right font-mono">{fmt(p.kg)}</TableCell>
                            <TableCell className="text-right">{fmt(p.price, '₦')}</TableCell>
                            <TableCell className="text-right font-mono">{fmt(p.amount, '₦')}</TableCell>
                            <TableCell className="text-xs">{p.remark}</TableCell>
                          </TableRow>
                        ))}
                        {data.purchases.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-gray-500 py-4">No trucks on the sheet</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-base">RECONCILIATION — purchase lots and the sales at each price</CardTitle></CardHeader>
                  <CardContent className="overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>Product</TableHead><TableHead className="text-right">Lot kg</TableHead><TableHead className="text-right">Cost</TableHead>
                        <TableHead className="text-right">Purchase value</TableHead><TableHead className="text-right">Sold kg</TableHead>
                        <TableHead className="text-right">Price</TableHead><TableHead className="text-right">Value</TableHead>
                        <TableHead className="text-right">Lot sales</TableHead><TableHead className="text-right">Margin</TableHead>
                        <TableHead className="text-right">Short kg</TableHead><TableHead className="text-right">Short ₦</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {data.recon_rows.map(r => (
                          <TableRow key={r.row} className={r.volume ? 'border-t-2' : ''}>
                            <TableCell className="text-xs">{r.volume ? r.product : ''}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.volume)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.cost)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.purchase_value, '₦')}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.sold)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.price)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.value, '₦')}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.total_value, '₦')}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.margin, '₦')}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.short_kg)}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{fmt(r.short_cash, '₦')}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </>
            )}

            {activeTab === 'sheets' && (
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <CardTitle className="text-base">Every cell, as imported</CardTitle>
                  <div className="flex flex-wrap gap-1">
                    {sheetNames.map(n => (
                      <Button key={n} size="sm" variant={n === currentSheet ? 'default' : 'outline'} onClick={() => setSheet(n)}>{n}</Button>
                    ))}
                  </div>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  {!data.sheets ? <Loader2 className="w-5 h-5 animate-spin text-gray-400" /> : sheetRows.length === 0 ? (
                    <p className="text-gray-500 py-4">No workbook stored for this month.</p>
                  ) : (
                    <table className="text-xs border-collapse">
                      <thead>
                        <tr>
                          <th className="sticky left-0 bg-gray-100 border px-2 py-1">#</th>
                          {sheetCols.map(c => <th key={c} className="bg-gray-100 border px-2 py-1 font-mono">{c}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {sheetRows.map(([r, cells]) => (
                          <tr key={r}>
                            <td className="sticky left-0 bg-gray-50 border px-2 py-1 font-mono text-gray-500">{r}</td>
                            {sheetCols.map(c => {
                              const v = cells[c]
                              const isNum = typeof v === 'number'
                              return (
                                <td key={c} className={`border px-2 py-1 whitespace-nowrap ${isNum ? 'text-right font-mono' : ''}`}>
                                  {v === undefined ? '' : isNum ? formatNumber(Math.round((v as number) * 100) / 100)
                                    : String(v).replace(/T00:00:00$/, '')}
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </CardContent>
              </Card>
            )}

            {activeTab === 'notes' && (
              <Card>
                <CardHeader><CardTitle className="text-base">What the import noted for this month</CardTitle></CardHeader>
                <CardContent>
                  {(data.report?.notes ?? []).length === 0 ? <p className="text-gray-500">No notes.</p> : (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-gray-700">
                      {data.report!.notes.map((n, i) => <li key={i}>{n}</li>)}
                    </ul>
                  )}
                </CardContent>
              </Card>
            )}
          </>
        )}
        {data?.error && <Card><CardContent className="py-6 text-amber-700">{data.error}</CardContent></Card>}
      </div>
    </AppLayout>
  )
}

export default function StationReconciliation() {
  return <Suspense><StationReconciliationPage /></Suspense>
}
