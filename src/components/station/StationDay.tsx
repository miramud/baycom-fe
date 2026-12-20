'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle, ArrowRight, Banknote, CheckCircle2, ChevronLeft, ChevronRight, Droplets, Fuel, Gauge,
  Info, Loader2, Package, Receipt, Truck, XCircle,
} from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useStation } from '@/contexts/StationContext'
import stationApi, { type StationCheck, type StationDay as Day, type StationMonthDay } from '@/lib/station-api'
import { formatNumber } from '@/lib/utils'

const MAROON = '#780E20'
const kg = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${formatNumber(Math.round(v))} kg`)
const naira = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `₦${formatNumber(Math.round(v))}`)
const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/**
 * A filling station's day at a glance — Garki: one LPG tank the peddler's truck
 * tops up, four pumps that sell to walk-in customers, the cash that must reach
 * the bank. Below it, the month one bar a day; a bar opens its day.
 */
export default function StationDay() {
  const params = useParams()
  const search = useSearchParams()
  const router = useRouter()
  const code = String(params.code || '')
  const fuel = String(params.fuel || '').toLowerCase()
  const { getStationByCode } = useStation()
  const station = getStationByCode(code)
  const date = search.get('date') || undefined
  const base = `/station/${code.toLowerCase()}/${fuel}`

  const { data: day, isLoading, isError } = useQuery({
    queryKey: ['station-day', station?.id, date],
    queryFn: () => stationApi.getStationDay(station!.id, date),
    enabled: !!station,
  })
  const shown = day?.date
  const [year, month] = shown ? shown.split('-').map(Number) : [0, 0]
  const { data: strip } = useQuery({
    queryKey: ['station-month', station?.id, year, month],
    queryFn: () => stationApi.getStationMonth(station!.id, year, month),
    enabled: !!station && !!year,
  })
  const go = (d: string | null | undefined) => d && router.replace(`${base}?date=${d}`, { scroll: false })

  return (
    <AppLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: `${MAROON}14` }}>
              <Fuel className="w-6 h-6" style={{ color: MAROON }} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{station?.name ?? 'Station'}</h1>
              <p className="text-sm text-gray-500">{shown ? longDate(shown) : 'Loading…'}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border border-gray-300 bg-white">
              <button className="p-2 disabled:opacity-30" disabled={!day?.previous_day} onClick={() => go(day?.previous_day)}
                aria-label="Previous day"><ChevronLeft className="w-4 h-4" /></button>
              <input type="date" className="px-1 py-1.5 text-sm outline-none" value={shown ?? ''}
                onChange={e => go(e.target.value)} />
              <button className="p-2 disabled:opacity-30" disabled={!day?.next_day} onClick={() => go(day?.next_day)}
                aria-label="Next day"><ChevronRight className="w-4 h-4" /></button>
            </div>
            <Link href={`${base}/pump-readings`}><Button size="sm"><Gauge className="w-4 h-4 mr-1.5" />Record pump readings</Button></Link>
            <Link href={`${base}/lodgements`}><Button size="sm" variant="outline"><Banknote className="w-4 h-4 mr-1.5" />Lodge cash</Button></Link>
          </div>
        </div>

        {(isLoading || !station) && <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>}
        {isError && <Card><CardContent className="py-6 text-red-600">Could not load the day.</CardContent></Card>}

        {day && (
          <>
            <Checks checks={day.checks} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <TankCard day={day} base={base} stationId={station!.id} />
              <PumpsCard day={day} base={base} />
              <CashCard day={day} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <DropsCard day={day} />
              <ListCard title="Accessories sold" icon={Package} empty="No accessories sold"
                rows={day.accessories.map(a => ({ label: a.item, sub: `${formatNumber(a.qty)} sold`, value: naira(a.amount) }))}
                href={`${base}/accessories`} />
              <ListCard title="Expenses" icon={Receipt} empty="No expenses"
                rows={day.expenses.map(e => ({ label: e.category, sub: e.description, value: naira(e.amount) }))}
                href={`${base}/expenses`} />
            </div>
          </>
        )}

        {strip && shown && <MonthStrip days={strip.days} totals={strip.totals} selected={shown}
          capacity={strip.capacity_kg} unbanked={strip.days_unbanked} onPick={go}
          onMonth={(delta) => {
            const d = new Date(year, month - 1 + delta, 1)
            go(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`)
          }} label={new Date(year, month - 1, 1).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })} />}
      </div>
    </AppLayout>
  )
}

export function Checks({ checks }: { checks: StationCheck[] }) {
  const style = {
    ok: ['bg-green-50 text-green-800 border-green-200', CheckCircle2],
    info: ['bg-blue-50 text-blue-800 border-blue-200', Info],
    warn: ['bg-amber-50 text-amber-800 border-amber-200', AlertTriangle],
    bad: ['bg-red-50 text-red-800 border-red-200', XCircle],
  } as const
  return (
    <div className="flex flex-wrap gap-2">
      {checks.map((c, i) => {
        const [cls, Icon] = style[c.level]
        return <span key={i} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${cls}`}>
          <Icon className="w-4 h-4" />{c.text}</span>
      })}
    </div>
  )
}

export function CardHead({ icon: Icon, title, right }: { icon: any; title: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2 text-gray-900 font-semibold"><Icon className="w-4 h-4 text-gray-400" />{title}</div>
      {right}
    </div>
  )
}

function TankCard({ day, base, stationId }: { day: Day; base: string; stationId: number }) {
  const t = day.tank
  const [closing, setClosing] = useState(false)
  const cap = day.capacity_kg || Math.max(t.opening_kg, t.closing_kg, 1)
  const pct = (v: number) => Math.max(0, Math.min(100, (v / cap) * 100))
  const diff = t.difference_kg
  return (
    <Card><CardContent className="pt-5">
      <CardHead icon={Droplets} title="Tank" right={<Link href={`${base}/tanks`} className="text-xs text-gray-500 hover:underline">
        {day.capacity_kg ? `holds ${kg(day.capacity_kg)} · ` : ''}dips &amp; tank</Link>} />
      <div className="flex gap-5">
        {/* the tank, filled to the closing stock; the dashed line is where it opened */}
        <div className="relative w-20 h-48 rounded-2xl border-2 border-gray-300 bg-gray-50 overflow-hidden shrink-0" title={`${t.fill_pct ?? ''}% full`}>
          <div className="absolute bottom-0 inset-x-0 transition-all" style={{ height: `${pct(t.closing_kg)}%`, background: `linear-gradient(to top, ${MAROON}, #b3263f)` }} />
          <div className="absolute inset-x-0 border-t-2 border-dashed border-gray-500" style={{ bottom: `${pct(t.opening_kg)}%` }} />
          <div className="absolute inset-x-0 top-1 text-center text-xs font-semibold text-gray-700">{t.fill_pct != null ? `${t.fill_pct}%` : ''}</div>
        </div>
        <div className="flex-1 space-y-1.5 text-sm">
          <Line label="Opened with" value={kg(t.opening_kg)} />
          <Line label="Drops from the truck" value={`+ ${kg(t.received_kg)}`} tone="text-green-700" />
          <Line label="Sold at the pumps" value={`− ${kg(t.sold_kg)}`} tone="text-gray-700" />
          {t.sent_out_kg > 0 && <Line label="Sent out" value={`− ${kg(t.sent_out_kg)}`} />}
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

/** One entry closes the day: the gauge (or the kg counted) is the tank's closing reading and the day's count. */
export function CloseDay({ stationId, date, onDone, onCancel }: { stationId: number; date: string; onDone: () => void; onCancel?: () => void }) {
  const qc = useQueryClient()
  const [mode, setMode] = useState<'gauge' | 'kg'>('gauge')
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const close = useMutation({
    mutationFn: () => stationApi.closeStationDay(stationId, {
      date, ...(mode === 'gauge' ? { gauge_pct: Number(value) } : { counted_kg: Number(value) }) }),
    onSuccess: (data) => {
      qc.setQueryData(['station-day', stationId, date], data)
      qc.invalidateQueries({ queryKey: ['station-day', stationId] })
      qc.invalidateQueries({ queryKey: ['station-month', stationId] })
      qc.invalidateQueries({ queryKey: ['depot-day', stationId] })        // the depot closes its day the same way
      qc.invalidateQueries({ queryKey: ['depot-month', stationId] })
      setValue(''); setError(''); onDone()
    },
    onError: (e: any) => setError(e?.detail || e?.message || 'Could not close the day.'),
  })
  return (
    <div className="mt-4 rounded-xl border border-dashed border-gray-300 p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-800">Close the day</span>
        <div className="flex text-xs rounded-md border overflow-hidden">
          {(['gauge', 'kg'] as const).map(m => (
            <button key={m} onClick={() => setMode(m)} className={`px-2 py-0.5 ${mode === m ? 'bg-gray-900 text-white' : 'bg-white text-gray-600'}`}>
              {m === 'gauge' ? 'Gauge %' : 'Kg counted'}</button>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <input type="number" inputMode="decimal" min={0} max={mode === 'gauge' ? 100 : undefined} value={value}
          onChange={e => setValue(e.target.value)} placeholder={mode === 'gauge' ? 'e.g. 80' : 'e.g. 4,337'}
          className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm" />
        <Button size="sm" disabled={!value} loading={close.isPending} onClick={() => close.mutate()}>Close</Button>
        {onCancel && <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>}
      </div>
      <p className="text-xs text-gray-500 mt-1.5">The closing gauge is the tank&apos;s reading and the day&apos;s count; any shortage is worked out against the book.</p>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}

export function Line({ label, value, tone = 'text-gray-900', strong, extra = '' }:
  { label: string; value: string; tone?: string; strong?: boolean; extra?: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-gray-500">{label}</span>
      <span className={`font-mono ${tone} ${strong ? 'font-bold' : ''}`}>{value}{extra}</span>
    </div>
  )
}

function PumpsCard({ day, base }: { day: Day; base: string }) {
  const sold = day.tank.sold_kg
  const metered = day.tank.metered_kg
  return (
    <Card><CardContent className="pt-5">
      <CardHead icon={Gauge} title="Pumps" right={<Link href={`${base}/pumps`} className="text-xs text-gray-500 hover:underline">Pumps &amp; meters</Link>} />
      {day.pumps.length === 0 ? <p className="text-sm text-gray-500">No pumps set up.</p> : (
        <div className="grid grid-cols-2 gap-3">
          {day.pumps.map(p => (
            <div key={p.pump} className={`rounded-xl border p-3 ${p.kg ? 'bg-white' : 'bg-gray-50'}`}>
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span className="font-semibold text-gray-700">{p.pump}</span>
                {p.status !== 'active' && <span className="text-amber-600">{p.status}</span>}
              </div>
              <div className="text-xl font-bold mt-1">{p.kg != null ? formatNumber(Math.round(p.kg)) : '—'}<span className="text-xs font-normal text-gray-500"> kg</span></div>
              <div className="text-[11px] text-gray-500 font-mono mt-1">
                {p.opening != null ? `${formatNumber(p.opening)} → ${formatNumber(p.closing ?? 0)}` : 'not read'}
              </div>
              {p.amount != null && <div className="text-xs text-gray-700 mt-0.5">{naira(p.amount)}</div>}
            </div>
          ))}
        </div>
      )}
      <div className={`mt-3 text-sm flex justify-between ${Math.abs(metered - sold) > 1 && metered ? 'text-amber-700' : 'text-gray-600'}`}>
        <span>Meters {kg(metered)}</span><span>Sold {kg(sold)}</span>
      </div>
    </CardContent></Card>
  )
}

function CashCard({ day }: { day: Day }) {
  const c = day.cash
  const short = c.difference < -Math.max(1000, c.expected * 0.002) && !c.paid_from_takings   // small change is not a shortfall
  const max = Math.max(c.expected, c.banked, 1)
  return (
    <Card><CardContent className="pt-5">
      <CardHead icon={Banknote} title="Cash" />
      <div className="space-y-1.5 text-sm">
        <Line label={`Gas ${day.tank.sold_kg ? `${formatNumber(Math.round(day.tank.sold_kg))} kg` : ''}${c.price_per_kg ? ` @ ₦${formatNumber(c.price_per_kg)}` : ''}`} value={naira(c.gas_sales)} />
        {c.accessory_sales > 0 && <Line label="Accessories" value={naira(c.accessory_sales)} />}
        {c.paid_out_of_takings > 0 && <Line label="Paid out for expenses" value={`− ${naira(c.paid_out_of_takings)}`} tone="text-gray-600" />}
        <div className="border-t pt-1.5"><Line label="To bank" value={naira(c.expected)} strong /></div>
      </div>
      <div className="mt-4 space-y-2">
        {c.lodgements.length === 0 && <p className="text-sm text-gray-500">Nothing lodged for this day.</p>}
        {c.lodgements.map((l, i) => (
          <div key={i}>
            <div className="flex justify-between text-xs text-gray-600"><span>{l.bank}{l.reference ? ` · ${l.reference}` : ''}</span><span className="font-mono">{naira(l.amount)}</span></div>
            <div className="h-1.5 rounded bg-gray-100"><div className="h-1.5 rounded bg-[#164E20]" style={{ width: `${(l.amount / max) * 100}%` }} /></div>
          </div>
        ))}
      </div>
      <div className={`mt-4 rounded-lg px-3 py-2 text-sm flex justify-between ${short ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'}`}>
        <span>{short ? 'Not yet banked' : c.paid_from_takings ? `Banked; ${naira(-c.difference)} paid out for expenses`
          : c.difference < -1 ? `Banked (₦${formatNumber(Math.round(-c.difference))} short in change)` : 'Banked'}</span>
        <span className="font-mono font-semibold">{short ? naira(-c.difference) : naira(c.banked)}</span>
      </div>
    </CardContent></Card>
  )
}

function DropsCard({ day }: { day: Day }) {
  return (
    <Card><CardContent className="pt-5">
      <CardHead icon={Truck} title="Drops from the peddler's truck" />
      {day.drops.length === 0 ? <p className="text-sm text-gray-500">No drop today.</p> : (
        <ol className="space-y-3">
          {day.drops.map((d, i) => (
            <li key={i} className="flex gap-3">
              <div className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${d.count_gain ? 'bg-blue-400' : 'bg-green-600'}`} />
              <div className="flex-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{d.count_gain ? 'Found at the count' : `From ${d.from}`}{d.truck ? ` · ${d.truck}` : ''}</span>
                  <span className="font-mono">{kg(d.kg)}</span>
                </div>
                <p className="text-xs text-gray-500">at ₦{formatNumber(d.cost_per_kg)}/kg (Kuchikau&apos;s cost)</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </CardContent></Card>
  )
}

function ListCard({ title, icon, rows, empty, href }:
  { title: string; icon: any; rows: { label: string; sub?: string; value: string }[]; empty: string; href: string }) {
  return (
    <Card><CardContent className="pt-5">
      <CardHead icon={icon} title={title} right={<Link href={href} className="text-xs text-gray-500 hover:underline inline-flex items-center gap-1">Open <ArrowRight className="w-3 h-3" /></Link>} />
      {rows.length === 0 ? <p className="text-sm text-gray-500">{empty}</p> : (
        <ul className="divide-y text-sm max-h-56 overflow-y-auto">
          {rows.map((r, i) => (
            <li key={i} className="py-1.5 flex justify-between gap-3">
              <div className="min-w-0"><div className="truncate">{r.label}</div>{r.sub && <div className="text-xs text-gray-500 truncate">{r.sub}</div>}</div>
              <span className="font-mono shrink-0">{r.value}</span>
            </li>
          ))}
        </ul>
      )}
    </CardContent></Card>
  )
}

function MonthStrip({ days, totals, selected, capacity, unbanked, onPick, onMonth, label }: {
  days: StationMonthDay[]; totals: Record<string, number>; selected: string; capacity: number | null; unbanked: number
  onPick: (d: string) => void; onMonth: (delta: number) => void; label: string
}) {
  const max = useMemo(() => Math.max(1, ...days.map(d => d.sold_kg || 0)), [days])
  return (
    <Card><CardContent className="pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <button onClick={() => onMonth(-1)} className="p-1 rounded hover:bg-gray-100" aria-label="Previous month"><ChevronLeft className="w-4 h-4" /></button>
          <span className="font-semibold text-gray-900 w-40 text-center">{label}</span>
          <button onClick={() => onMonth(1)} className="p-1 rounded hover:bg-gray-100" aria-label="Next month"><ChevronRight className="w-4 h-4" /></button>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <Stat label="Sold" value={kg(totals.sold_kg)} />
          <Stat label="Dropped" value={kg(totals.received_kg)} />
          <Stat label="To bank" value={naira(totals.expected)} />
          <Stat label="Banked" value={naira(totals.banked)} />
          <Stat label="Unbanked days" value={String(unbanked)} tone={unbanked ? 'text-red-600' : 'text-green-700'} />
        </div>
      </div>
      <div className="flex items-end gap-1 h-32">
        {days.map(d => {
          const h = d.recorded ? Math.max(4, ((d.sold_kg || 0) / max) * 100) : 4
          const on = d.date === selected
          const colour = !d.recorded ? 'bg-gray-200' : d.flag === 'unbanked' ? 'bg-red-500' : d.flag === 'count' ? 'bg-amber-500'
            : d.flag === 'expenses' ? 'bg-slate-500' : 'bg-[#780E20]'
          return (
            <button key={d.date} disabled={!d.recorded} onClick={() => onPick(d.date)}
              className={`flex-1 flex flex-col items-center justify-end h-full group ${on ? '' : 'opacity-80 hover:opacity-100'}`}
              title={d.recorded ? `${d.date}: sold ${kg(d.sold_kg)}, dropped ${kg(d.received_kg)}, banked ${naira(d.banked)} of ${naira(d.expected)}` : `${d.date}: nothing recorded`}>
              <div className={`w-full rounded-t ${colour} ${on ? 'ring-2 ring-offset-1 ring-gray-900' : ''}`} style={{ height: `${h}%` }} />
              <span className={`text-[10px] mt-1 ${on ? 'font-bold text-gray-900' : 'text-gray-400'}`}>{Number(d.date.slice(8))}</span>
            </button>
          )
        })}
      </div>
      <div className="flex gap-4 mt-3 text-xs text-gray-500">
        <Legend className="bg-[#780E20]" text="kg sold" />
        <Legend className="bg-red-500" text="takings not fully banked" />
        <Legend className="bg-slate-500" text="expenses paid from takings" />
        <Legend className="bg-amber-500" text="count below the book" />
        {capacity ? <span className="ml-auto">Tank holds {kg(capacity)}</span> : null}
      </div>
    </CardContent></Card>
  )
}

function Stat({ label, value, tone = 'text-gray-900' }: { label: string; value: string; tone?: string }) {
  return <div><span className="text-gray-500">{label} </span><span className={`font-semibold ${tone}`}>{value}</span></div>
}

function Legend({ className, text }: { className: string; text: string }) {
  return <span className="inline-flex items-center gap-1"><span className={`w-2.5 h-2.5 rounded-sm ${className}`} />{text}</span>
}
