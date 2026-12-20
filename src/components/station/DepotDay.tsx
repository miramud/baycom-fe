'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ArrowDownToLine, ArrowUpFromLine, ChevronLeft, ChevronRight, Droplets, Loader2, Truck, Warehouse } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useStation } from '@/contexts/StationContext'
import stationApi, { type DepotDay as Day, type DepotMonth } from '@/lib/station-api'
import { formatNumber } from '@/lib/utils'
import { CardHead, Checks, CloseDay, Line } from './StationDay'

const MAROON = '#780E20'
const kg = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${formatNumber(Math.round(v))} kg`)
const naira = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `₦${formatNumber(Math.round(v))}`)
const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const KIND: Record<string, string> = {
  pickup: 'Peddler’s truck', dispatch: 'Dispatch', write_off: 'Written off on the sheet — taken by the truck',
  not_on_sheet: 'Pickup not on the sheet', bridge: 'Missing month bridged',
}

/**
 * Kuchikau's day: the bulk store. Supplier trucks discharge into its tank; the
 * peddler's truck (and the units' trucks) load out of it. No customers, no
 * sales. Below, the month: the tank's level a bar a day; a bar opens its day.
 */
export default function DepotDay() {
  const params = useParams()
  const search = useSearchParams()
  const router = useRouter()
  const code = String(params.code || '')
  const fuel = String(params.fuel || '').toLowerCase()
  const station = useStation().getStationByCode(code)
  const base = `/station/${code.toLowerCase()}/${fuel}`
  const date = search.get('date') || undefined
  const { data: day, isLoading } = useQuery({
    queryKey: ['depot-day', station?.id, date],
    queryFn: () => stationApi.getDepotDay(station!.id, date),
    enabled: !!station,
  })
  const shown = day?.date
  const [year, month] = shown ? shown.split('-').map(Number) : [0, 0]
  const { data: strip } = useQuery({
    queryKey: ['depot-month', station?.id, year, month],
    queryFn: () => stationApi.getDepotMonth(station!.id, year, month),
    enabled: !!station && !!year,
  })
  const go = (d: string | null | undefined) => d && router.replace(`${base}?date=${d}`, { scroll: false })

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: `${MAROON}14` }}>
              <Warehouse className="w-6 h-6" style={{ color: MAROON }} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{station?.name ?? 'Depot'}</h1>
              <p className="text-sm text-gray-500">{shown ? `${longDate(shown)} · bulk store` : 'Loading…'}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border border-gray-300 bg-white">
              <button className="p-2 disabled:opacity-30" disabled={!day?.previous_day} onClick={() => go(day?.previous_day)} aria-label="Previous day"><ChevronLeft className="w-4 h-4" /></button>
              <input type="date" className="px-1 py-1.5 text-sm outline-none" value={shown ?? ''} onChange={e => go(e.target.value)} />
              <button className="p-2 disabled:opacity-30" disabled={!day?.next_day} onClick={() => go(day?.next_day)} aria-label="Next day"><ChevronRight className="w-4 h-4" /></button>
            </div>
            <Link href={`${base}/supplier-trucks`}><Button size="sm"><ArrowDownToLine className="w-4 h-4 mr-1.5" />Receive a supplier truck</Button></Link>
            <Link href="/depot-supply"><Button size="sm" variant="outline"><ArrowUpFromLine className="w-4 h-4 mr-1.5" />Load a truck</Button></Link>
          </div>
        </div>

        {(isLoading || !station) && <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>}

        {day && (
          <>
            <Checks checks={day.checks} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <TankCard day={day} base={base} stationId={station!.id} />
              <TrucksIn day={day} />
              <LoadsOut day={day} />
            </div>
          </>
        )}

        {strip && shown && <MonthStrip strip={strip} selected={shown} onPick={go}
          onMonth={(delta) => {
            const d = new Date(year, month - 1 + delta, 1)
            go(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`)
          }} />}
      </div>
    </AppLayout>
  )
}

function TankCard({ day, base, stationId }: { day: Day; base: string; stationId: number }) {
  const t = day.tank
  const cap = day.capacity_kg || Math.max(t.opening_kg, t.closing_kg, 1)
  const pct = (v: number) => Math.max(0, Math.min(100, (v / cap) * 100))
  const diff = t.difference_kg
  const [closing, setClosing] = useState(false)
  return (
    <Card><CardContent className="pt-5">
      <CardHead icon={Droplets} title="Tank" right={<Link href={`${base}/tanks`} className="text-xs text-gray-500 hover:underline">
        holds {kg(day.capacity_kg)} · tank</Link>} />
      <div className="flex gap-5">
        <div className="relative w-20 h-48 rounded-2xl border-2 border-gray-300 bg-gray-50 overflow-hidden shrink-0">
          <div className="absolute bottom-0 inset-x-0" style={{ height: `${pct(t.closing_kg)}%`, background: `linear-gradient(to top, ${MAROON}, #b3263f)` }} />
          <div className="absolute inset-x-0 border-t-2 border-dashed border-gray-500" style={{ bottom: `${pct(t.opening_kg)}%` }} />
          <div className="absolute inset-x-0 top-1 text-center text-xs font-semibold text-gray-700">{t.fill_pct != null ? `${t.fill_pct}%` : ''}</div>
        </div>
        <div className="flex-1 space-y-1.5 text-sm">
          <Line label="Opened with" value={kg(t.opening_kg)} />
          <Line label="Supplier trucks in" value={`+ ${kg(t.received_kg)}`} tone="text-green-700" />
          <Line label="Loaded onto trucks" value={`− ${kg(t.loaded_kg)}`} tone="text-gray-700" />
          <div className="border-t pt-1.5"><Line label="Closing (book)" value={kg(t.closing_kg)} strong /></div>
          <Line label="Counted at close" value={kg(t.counted_kg)}
            tone={diff == null ? 'text-gray-400' : Math.abs(diff) <= 1 ? 'text-green-700' : diff < 0 ? 'text-red-600' : 'text-blue-700'}
            extra={diff != null && Math.abs(diff) > 1 ? ` (${diff > 0 ? '+' : ''}${formatNumber(Math.round(diff))})` : ''} />
          {t.gauge && <Line label={`Gauge at ${t.gauge.time.slice(0, 5)}`} value={`${t.gauge.pct}% · ${kg(t.gauge.kg)}`} tone="text-gray-500" />}
        </div>
      </div>
      {t.counted_kg == null || closing
        ? <CloseDay stationId={stationId} date={day.date} onDone={() => setClosing(false)} onCancel={t.counted_kg == null ? undefined : () => setClosing(false)} />
        : <button className="mt-3 text-xs text-gray-500 hover:underline" onClick={() => setClosing(true)}>Recount the tank</button>}
    </CardContent></Card>
  )
}

function TrucksIn({ day }: { day: Day }) {
  return (
    <Card><CardContent className="pt-5">
      <CardHead icon={ArrowDownToLine} title="Supplier trucks in" />
      {day.trucks_in.length === 0 ? <p className="text-sm text-gray-500">No supplier truck today.</p> : (
        <ol className="space-y-3">
          {day.trucks_in.map((r, i) => (
            <li key={i} className="rounded-xl border p-3">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{r.kind === 'truck' ? r.supplier : r.kind === 'found' ? 'Found at the count'
                  : r.kind === 'bridge' ? 'Missing month bridged' : 'Opening stock'}</span>
                <span className="font-mono font-semibold">{kg(r.kg)}</span>
              </div>
              {r.kind === 'truck' && (
                <div className="mt-1 text-xs text-gray-500 flex flex-wrap gap-x-3">
                  <span>waybill {kg(r.waybill_kg)}</span>
                  <span className={r.transit_loss_kg > 0 ? 'text-amber-700' : ''}>lost on the road {kg(r.transit_loss_kg)}</span>
                  <span>₦{formatNumber(r.cost_per_kg)}/kg · {naira(r.value)}</span>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </CardContent></Card>
  )
}

function LoadsOut({ day }: { day: Day }) {
  return (
    <Card><CardContent className="pt-5">
      <CardHead icon={Truck} title="Loaded out" />
      {day.loads.length === 0 ? <p className="text-sm text-gray-500">Nothing loaded today.</p> : (
        <ol className="space-y-3">
          {day.loads.map((x, i) => (
            <li key={i} className="flex gap-3">
              <div className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${x.kind === 'pickup' || x.kind === 'dispatch' ? 'bg-[#780E20]' : 'bg-amber-500'}`} />
              <div className="flex-1">
                <div className="flex justify-between text-sm"><span className="font-medium">To {x.to}{x.truck ? ` · ${x.truck}` : ''}</span>
                  <span className="font-mono">{kg(x.kg)}</span></div>
                <p className="text-xs text-gray-500">{KIND[x.kind] ?? x.kind} · at ₦{formatNumber(x.cost_per_kg)}/kg (cost){x.status === 'in_transit' ? ' · on the road' : ''}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </CardContent></Card>
  )
}

function MonthStrip({ strip, selected, onPick, onMonth }:
  { strip: DepotMonth; selected: string; onPick: (d: string) => void; onMonth: (delta: number) => void }) {
  const cap = strip.capacity_kg || Math.max(1, ...strip.days.map(d => d.closing_kg || 0))
  const t = strip.totals
  const label = useMemo(() => new Date(strip.year, strip.month - 1, 1).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' }), [strip])
  return (
    <Card><CardContent className="pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <button onClick={() => onMonth(-1)} className="p-1 rounded hover:bg-gray-100" aria-label="Previous month"><ChevronLeft className="w-4 h-4" /></button>
          <span className="font-semibold text-gray-900 w-40 text-center">{label}</span>
          <button onClick={() => onMonth(1)} className="p-1 rounded hover:bg-gray-100" aria-label="Next month"><ChevronRight className="w-4 h-4" /></button>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <span><span className="text-gray-500">Trucks in </span><b>{formatNumber(t.trucks || 0)}</b> · <b>{kg(t.received_kg)}</b></span>
          <span><span className="text-gray-500">Lost on the road </span><b>{kg(t.transit_loss_kg)}</b></span>
          <span><span className="text-gray-500">Loaded out </span><b>{kg(t.loaded_kg)}</b></span>
          {(t.off_sheet_kg ?? 0) > 0 && <span><span className="text-gray-500">Not on the sheet </span><b className="text-amber-700">{kg(t.off_sheet_kg)}</b></span>}
        </div>
      </div>
      <div className="relative flex items-end gap-1 h-32">
        {strip.days.map(d => {
          const on = d.date === selected
          const h = d.recorded && d.closing_kg != null ? Math.max(3, Math.min(100, (d.closing_kg / cap) * 100)) : 3
          return (
            <button key={d.date} disabled={!d.recorded} onClick={() => onPick(d.date)} className="flex-1 flex flex-col items-center justify-end h-full"
              title={d.recorded ? `${d.date}: closed ${kg(d.closing_kg)}, in ${kg(d.received_kg)}, out ${kg(d.loaded_kg)}` : `${d.date}: nothing recorded`}>
              {(d.received_kg ?? 0) > 0 && <span className="text-[9px] text-green-700 leading-none mb-0.5">▼</span>}
              <div className={`w-full rounded-t ${d.recorded ? 'bg-[#780E20]' : 'bg-gray-200'} ${on ? 'ring-2 ring-offset-1 ring-gray-900' : 'opacity-80'}`} style={{ height: `${h}%` }} />
              <span className={`text-[10px] mt-1 ${on ? 'font-bold text-gray-900' : 'text-gray-400'}`}>{Number(d.date.slice(8))}</span>
            </button>
          )
        })}
      </div>
      <div className="flex gap-4 mt-3 text-xs text-gray-500">
        <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#780E20]" />tank at the close</span>
        <span className="inline-flex items-center gap-1"><span className="text-green-700">▼</span>a supplier truck came in</span>
        <span className="ml-auto">Depot holds {kg(strip.capacity_kg)}</span>
      </div>
    </CardContent></Card>
  )
}
