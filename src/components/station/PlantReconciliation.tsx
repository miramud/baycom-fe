'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import type { PlantReconDay, PlantMonthExtras } from '@/lib/station-api'
import { formatDate, formatNumber } from '@/lib/utils'
import { CheckCircle2, XCircle } from 'lucide-react'

const fmt = (v: number | null | undefined, unit = '') => {
  if (v === null || v === undefined) return '—'
  const s = formatNumber(Math.round(v * 100) / 100)
  return unit === '₦' ? `₦${s}` : unit ? `${s} ${unit}` : s
}
const dash = (v: number | null | undefined, unit = '') => (v ? fmt(v, unit) : '—')
const sum = <T,>(xs: T[], f: (x: T) => number | null | undefined) => xs.reduce((a, x) => a + (f(x) || 0), 0)

function Mark({ match }: { match: boolean | null | undefined }) {
  if (match === true) return <CheckCircle2 className="w-4 h-4 text-green-600" />
  if (match === false) return <XCircle className="w-4 h-4 text-red-600" />
  return <span className="text-gray-300">·</span>
}

const num = 'text-right font-mono text-xs'

/** LPG SALES, day by day: the plant's sheet next to its daily book. */
export function PlantDaysTable({ days, code, fuel }: { days: PlantReconDay[]; code: string; fuel: string }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">LPG SALES, day by day</CardTitle></CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead rowSpan={2} />
              <TableHead rowSpan={2}>Date</TableHead>
              <TableHead colSpan={10} className="text-center border-l">Workbook</TableHead>
              <TableHead colSpan={8} className="text-center border-l">System</TableHead>
            </TableRow>
            <TableRow>
              {['Opening', 'Received', 'Truck', 'Sold', 'Over/(short)', 'Closing', 'Gauge', 'Price', 'Value', 'Takings'].map((h, i) => (
                <TableHead key={h} className={`text-right text-xs ${i === 0 ? 'border-l' : ''}`}>{h}</TableHead>
              ))}
              {['Opening', 'Received', 'Sent out', 'Sold', 'Counted', 'Gauge', 'Value', 'Lodged'].map((h, i) => (
                <TableHead key={`s-${h}`} className={`text-right text-xs ${i === 0 ? 'border-l' : ''}`}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {days.map(d => {
              const w = d.workbook, s = d.system
              const takings = w ? (w.pos || 0) + (w.cash || 0) + (w.transfer || 0) : null
              return (
                <TableRow key={d.date} className={d.match === false ? 'bg-red-50' : ''}>
                  <TableCell><Mark match={d.match} /></TableCell>
                  <TableCell className="whitespace-nowrap">
                    {s?.activity_id
                      ? <Link className="text-blue-600 hover:underline" href={`/station/${code.toLowerCase()}/${fuel}/day/${s.activity_id}`}>{formatDate(d.date)}</Link>
                      : formatDate(d.date)}
                    {w?.remarks && <div className="text-xs text-gray-500">{w.remarks}</div>}
                  </TableCell>
                  <TableCell className={`${num} border-l`}>{fmt(w?.opening)}</TableCell>
                  <TableCell className={num}>{dash(w?.received)}</TableCell>
                  <TableCell className={num}>{dash(w?.truck)}</TableCell>
                  <TableCell className={num}>{dash(w ? w.sold + w.dealers : null)}</TableCell>
                  <TableCell className={`${num} ${w?.adjustment && w.adjustment < 0 ? 'text-red-600' : ''}`}>{dash(w?.adjustment)}</TableCell>
                  <TableCell className={num}>{fmt(w?.closing)}</TableCell>
                  <TableCell className={num} title={w?.gauge_pct ? `${w.gauge_pct}%` : ''}>{dash(w?.gauge_kg)}</TableCell>
                  <TableCell className={num}>{dash(w?.price)}</TableCell>
                  <TableCell className={num}>{dash(w?.value, '₦')}</TableCell>
                  <TableCell className={num}>{dash(takings, '₦')}</TableCell>
                  <TableCell className={`${num} border-l`}
                             title={s && s.book_opening !== s.opening ? `Book ${fmt(s.book_opening)} kg: the system's book carries earlier shortages; shown here from the last count, as the sheet does` : ''}>
                    {fmt(s?.opening)}{s && s.book_opening !== s.opening ? '*' : ''}
                  </TableCell>
                  <TableCell className={num} title={s?.transit_loss ? `${fmt(s.transit_loss)} kg in-transit loss on the waybill` : ''}>
                    {dash(s?.received)}{s?.transit_loss ? '†' : ''}
                  </TableCell>
                  <TableCell className={num}>{dash(s?.sent_out)}</TableCell>
                  <TableCell className={num}>{dash(s?.sold)}</TableCell>
                  <TableCell className={num} title={s?.shortage ? `Book − count: ${fmt(s.shortage)} kg` : ''}>
                    {s?.physical === null || s?.physical === undefined ? '—' : fmt(s.physical)}
                  </TableCell>
                  <TableCell className={num}>{dash(d.gauge?.kg)}</TableCell>
                  <TableCell className={num}>{dash(s?.value, '₦')}</TableCell>
                  <TableCell className={num}>{dash(s?.lodged, '₦')}</TableCell>
                </TableRow>
              )
            })}
            {days.length === 0 && <TableRow><TableCell colSpan={20} className="text-center text-gray-500 py-6">No days to show</TableCell></TableRow>}
          </TableBody>
        </Table>
        <p className="text-xs text-gray-500 mt-2">
          Truck = TRUCK (ZAKARI) pickups, to the Garki plant and dealers; the system books them as stock sent out.
          Takings = POS + cash + transfer. * The system&apos;s book carries earlier shortages forward and records each
          count&apos;s difference; its opening is shown from the last count, the way the sheet carries it.
          † the load that used a lot up: the lot&apos;s in-transit loss is on its waybill.
        </p>
      </CardContent>
    </Card>
  )
}

/** PRODUCT PURCHASE as on the sheet, the lots walked against the loads that arrived, and the batches. */
export function PlantLotsTables({ data }: { data: PlantMonthExtras }) {
  const walk = data.lot_walk ?? []
  return (
    <>
      <Card>
        <CardHeader><CardTitle className="text-base">PRODUCT PURCHASE{data.report?.purchases_title ? ` — '${data.report.purchases_title}'` : ''}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Kg</TableHead>
              <TableHead className="text-right">Price</TableHead><TableHead className="text-right">Amount</TableHead><TableHead />
            </TableRow></TableHeader>
            <TableBody>
              {data.purchases.map((p, i) => (
                <TableRow key={i} className={p.day ? '' : 'text-gray-400'}>
                  <TableCell>{p.day ? formatDate(p.day) : p.raw_date || '—'}</TableCell>
                  <TableCell>{p.description}</TableCell>
                  <TableCell className="text-right font-mono">{fmt(p.kg)}</TableCell>
                  <TableCell className="text-right">{fmt(p.price, '₦')}</TableCell>
                  <TableCell className="text-right font-mono">{fmt(p.amount, '₦')}</TableCell>
                  <TableCell>{!p.day && <Badge variant="secondary">another month</Badge>}</TableCell>
                </TableRow>
              ))}
              {data.purchases.length > 0 && (
                <TableRow className="font-semibold border-t-2">
                  <TableCell /><TableCell>Total</TableCell>
                  <TableCell className="text-right font-mono">{fmt(sum(data.purchases, p => p.kg))}</TableCell><TableCell />
                  <TableCell className="text-right font-mono">{fmt(sum(data.purchases, p => p.amount), '₦')}</TableCell><TableCell />
                </TableRow>
              )}
              {data.purchases.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-gray-500 py-4">No lots on the sheet</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">The lots against the loads that arrived</CardTitle>
          {data.lots_source && <p className="text-xs text-gray-500">Lots from {data.lots_source}</p>}
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Lot</TableHead><TableHead className="text-right">Price</TableHead><TableHead className="text-right">Bought</TableHead>
              <TableHead className="text-right">Arrived</TableHead><TableHead className="text-right">In-transit loss</TableHead>
              <TableHead className="text-right">Still to arrive</TableHead><TableHead>Loads (QTY RECEIVED)</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {walk.map((u, i) => (
                <TableRow key={i}>
                  <TableCell className="text-sm">{u.description}{u.day && <span className="text-xs text-gray-500"> · {formatDate(u.day)}</span>}</TableCell>
                  <TableCell className="text-right">{fmt(u.price, '₦')}</TableCell>
                  <TableCell className="text-right font-mono">{fmt(u.kg)}</TableCell>
                  <TableCell className="text-right font-mono">{fmt(u.arrived)}</TableCell>
                  <TableCell className={`text-right font-mono ${u.loss ? 'text-amber-700' : ''}`}>{dash(u.loss)}</TableCell>
                  <TableCell className="text-right font-mono">{dash(u.open)}</TableCell>
                  <TableCell className="text-xs text-gray-600">{u.loads.map(([d, kg]) => `${formatDate(d)}: ${fmt(kg)} kg`).join(' · ') || '—'}</TableCell>
                </TableRow>
              ))}
              {walk.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-gray-500 py-4">No loads costed this month</TableCell></TableRow>}
            </TableBody>
          </Table>
          <p className="text-xs text-gray-500 mt-2">
            Loads are taken from the lots in order. A lot left with under 2,500 kg when its loads stop is used up — the
            rest is in-transit loss (25,000 kg bought, 24,600 kg arrived).
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">In the system — batches received this month</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Received</TableHead><TableHead>Batch</TableHead><TableHead>From</TableHead>
              <TableHead className="text-right">Waybill</TableHead><TableHead className="text-right">Kg</TableHead>
              <TableHead className="text-right">Cost/kg</TableHead><TableHead className="text-right">Value</TableHead>
              <TableHead className="text-right">Left</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {data.batches.map(b => (
                <TableRow key={b.id}>
                  <TableCell>{formatDate(b.received_date)}</TableCell>
                  <TableCell className="font-mono text-xs">{b.batch_number}</TableCell>
                  <TableCell className="text-xs">{b.supplier}</TableCell>
                  <TableCell className={`text-right font-mono ${b.waybill && b.waybill > b.kg ? 'text-amber-700' : 'text-gray-400'}`}>{fmt(b.waybill)}</TableCell>
                  <TableCell className="text-right font-mono">{fmt(b.kg)}</TableCell>
                  <TableCell className="text-right">{fmt(b.cost, '₦')}</TableCell>
                  <TableCell className="text-right font-mono">{fmt(b.value, '₦')}</TableCell>
                  <TableCell className="text-right font-mono">{fmt(b.remaining)}</TableCell>
                </TableRow>
              ))}
              {data.batches.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-gray-500 py-4">No batches this month</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}

/** DEALER SALES: the dealers' kg at the plant, priced, day by day. */
export function PlantDealerSales({ data }: { data: PlantMonthExtras }) {
  const rows = data.dealer_days ?? []
  const busy = rows.filter(r => r.workbook.kg || r.workbook.value || r.system.kg || r.system.value)
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">DEALER SALES, day by day</CardTitle></CardHeader>
      <CardContent className="overflow-x-auto">
        {rows.length === 0 ? <p className="text-gray-500 py-4">No DEALER SALES sheet for this month.</p> : busy.length === 0 ? (
          <p className="text-gray-600 py-2 text-sm">
            No dealer sales at the plant this month: all {rows.length} days on the sheet are 0 kg
            {data.dealer_price ? ` (at ₦${formatNumber(data.dealer_price)}/kg)` : ''}, and the system has none.
            The dealers Kuchikau supplies are reached by its truck — see the Truck deliveries tab.
          </p>
        ) : (
          <Table>
            <TableHeader><TableRow>
              <TableHead /><TableHead>Date</TableHead>
              <TableHead className="text-right border-l">Kg</TableHead><TableHead className="text-right">Price</TableHead><TableHead className="text-right">Value</TableHead>
              <TableHead className="text-right border-l">Kg (system)</TableHead><TableHead className="text-right">Value (system)</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {busy.map(r => (
                <TableRow key={r.date} className={r.match ? '' : 'bg-red-50'}>
                  <TableCell><Mark match={r.match} /></TableCell>
                  <TableCell>{formatDate(r.date)}</TableCell>
                  <TableCell className={`${num} border-l`}>{fmt(r.workbook.kg)}</TableCell>
                  <TableCell className={num}>{fmt(r.workbook.price)}</TableCell>
                  <TableCell className={num}>{fmt(r.workbook.value, '₦')}</TableCell>
                  <TableCell className={`${num} border-l`}>{fmt(r.system.kg)}</TableCell>
                  <TableCell className={num}>{fmt(r.system.value, '₦')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

/** LODGEMENT: the day's sales, the deposits (cash with teller and bank, POS), total lodged and the difference. */
export function PlantLodgements({ data }: { data: PlantMonthExtras }) {
  const rows = data.lodgement_days ?? []
  const busy = rows.filter(r => r.workbook.sales || r.workbook.lodged || r.system.expected || r.system.lodged)
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">LODGEMENT, day by day{data.lodgement_bank ? ` — bank ${data.lodgement_bank}` : ''}</CardTitle></CardHeader>
      <CardContent className="overflow-x-auto">
        {rows.length === 0 ? <p className="text-gray-500 py-4">No LODGEMENT sheet for this month.</p> : busy.length === 0 ? (
          <p className="text-gray-600 py-2 text-sm">
            Nothing to lodge this month: the plant made no sales of its own, so all {rows.length} days on the sheet show
            ₦0 sales, ₦0 lodged and no difference — and the system has no lodgements for Kuchikau. What the truck takes
            to Garki and the dealers is paid for through the Kuchikau vs Garki book, not lodged here.
          </p>
        ) : (
          <Table>
            <TableHeader><TableRow>
              <TableHead /><TableHead>Date</TableHead>
              <TableHead className="text-right border-l">Sales</TableHead><TableHead>Deposits (sheet)</TableHead>
              <TableHead className="text-right">Lodged</TableHead><TableHead className="text-right">Diff</TableHead>
              <TableHead className="text-right border-l">Sales (system)</TableHead><TableHead>Lodgements (system)</TableHead>
              <TableHead className="text-right">Lodged (system)</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {busy.map(r => (
                <TableRow key={r.date} className={r.match ? '' : 'bg-red-50'}>
                  <TableCell><Mark match={r.match} /></TableCell>
                  <TableCell>{formatDate(r.date)}</TableCell>
                  <TableCell className={`${num} border-l`}>{fmt(r.workbook.sales, '₦')}</TableCell>
                  <TableCell className="text-xs">{r.workbook.deposits.map((d, i) => (
                    <div key={i}>{d.kind === 'pos' ? 'POS' : d.bank}{d.teller ? ` · ${d.teller}` : ''}: {fmt(d.amount, '₦')}</div>
                  ))}</TableCell>
                  <TableCell className={num}>{fmt(r.workbook.lodged, '₦')}</TableCell>
                  <TableCell className={`${num} ${r.workbook.diff ? 'text-red-600' : ''}`}>{fmt(r.workbook.diff, '₦')}</TableCell>
                  <TableCell className={`${num} border-l`}>{fmt(r.system.expected, '₦')}</TableCell>
                  <TableCell className="text-xs">{r.system.deposits.map((d, i) => (
                    <div key={i}>{d.bank}{d.reference ? ` · ${d.reference}` : ''}: {fmt(d.amount, '₦')}</div>
                  ))}</TableCell>
                  <TableCell className={num}>{fmt(r.system.lodged, '₦')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

/** RECONCILIATION as on the sheet: its purchase/sales lines and the P&L summary below them. */
export function PlantReconSheet({ data }: { data: PlantMonthExtras }) {
  const rows = data.recon_rows ?? []
  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-2">
        <CardHeader><CardTitle className="text-base">RECONCILIATION — the sheet&apos;s lines</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Product</TableHead><TableHead className="text-right">Volume</TableHead><TableHead className="text-right">Cost</TableHead>
              <TableHead className="text-right">Purchase value</TableHead><TableHead>Through</TableHead>
              <TableHead className="text-right">Sold</TableHead><TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Sales value</TableHead><TableHead className="text-right">Margin</TableHead>
              <TableHead className="text-right">Short kg</TableHead><TableHead className="text-right">Short ₦</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {rows.map(r => (
                <TableRow key={r.row} className={r.product?.trim().toUpperCase() === 'TOTAL' ? 'font-semibold border-t-2' : ''}>
                  <TableCell className="text-xs">{r.product}</TableCell>
                  <TableCell className={num}>{fmt(r.volume)}</TableCell>
                  <TableCell className={num}>{fmt(r.cost)}</TableCell>
                  <TableCell className={num}>{fmt(r.purchase_value, '₦')}</TableCell>
                  <TableCell className="text-xs">{r.supplier}</TableCell>
                  <TableCell className={num}>{fmt(r.sold)}</TableCell>
                  <TableCell className={num}>{fmt(r.price)}</TableCell>
                  <TableCell className={num}>{fmt(r.value, '₦')}</TableCell>
                  <TableCell className={num}>{fmt(r.margin, '₦')}</TableCell>
                  <TableCell className={num}>{fmt(r.short_kg)}</TableCell>
                  <TableCell className={num}>{fmt(r.short_cash, '₦')}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && <TableRow><TableCell colSpan={11} className="text-center text-gray-500 py-4">No RECONCILIATION sheet</TableCell></TableRow>}
            </TableBody>
          </Table>
          <p className="text-xs text-gray-500 mt-2">
            The cost and sales prices on the LPG lines are the template&apos;s; no volume is entered against them, so the
            sheet&apos;s P&amp;L is nil. &quot;LPG for truck&quot; is the month&apos;s TRUCK (ZAKARI) total.
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">The sheet&apos;s summary</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableBody>
              {(data.summary ?? []).filter(([label]) => !/^NOTE/i.test(label)).map(([label, v], i) => (
                <TableRow key={i}>
                  <TableCell className="text-sm">{label}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{v === null ? '' : fmt(v, '₦')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

/** The plant's one tank and its gauge, day by day (LPG SALES H% of 50,000 kg). */
export function PlantTank({ data }: { data: PlantMonthExtras }) {
  const t = data.tank
  const rows = data.gauge_days ?? []
  return (
    <>
      {t && (
        <Card>
          <CardContent className="py-4 text-sm text-gray-700 flex flex-wrap gap-x-6 gap-y-1">
            <span><strong>Tank:</strong> {t.tank_number}</span>
            <span><strong>Capacity:</strong> {fmt(t.capacity)} kg (100 % on the gauge)</span>
            <span><strong>Level now:</strong> {fmt(t.current_level)} kg</span>
            <span><strong>Status:</strong> {t.status}</span>
            {t.others.length > 0 && (
              <span className="text-gray-500">Other tanks: {t.others.map(o => `${o.tank_number} ${fmt(o.capacity)} kg (${o.status})`).join(', ')}</span>
            )}
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle className="text-base">Gauge readings, day by day</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead /><TableHead>Date</TableHead>
              <TableHead className="text-right border-l">Gauge %</TableHead><TableHead className="text-right">Kg (50,000 × %)</TableHead>
              <TableHead className="text-right">Book opening</TableHead><TableHead className="text-right">Opening − gauge</TableHead>
              <TableHead className="border-l">Tank</TableHead><TableHead className="text-right">Reading %</TableHead><TableHead className="text-right">Reading kg</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {rows.map(r => (
                <TableRow key={r.date} className={r.match ? '' : 'bg-red-50'}>
                  <TableCell><Mark match={r.match} /></TableCell>
                  <TableCell>{formatDate(r.date)}</TableCell>
                  <TableCell className={`${num} border-l`}>{r.workbook ? `${r.workbook.pct}%` : '—'}</TableCell>
                  <TableCell className={num}>{fmt(r.workbook?.kg)}</TableCell>
                  <TableCell className={num}>{fmt(r.workbook?.opening)}</TableCell>
                  <TableCell className={num}>{fmt(r.workbook?.variance)}</TableCell>
                  <TableCell className="text-xs border-l">{r.system?.tank ?? '—'}</TableCell>
                  <TableCell className={num}>{r.system ? `${r.system.pct}%` : '—'}</TableCell>
                  <TableCell className={num}>{fmt(r.system?.kg)}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && <TableRow><TableCell colSpan={9} className="text-center text-gray-500 py-4">No gauge readings this month</TableCell></TableRow>}
            </TableBody>
          </Table>
          <p className="text-xs text-gray-500 mt-2">
            The sheet reads the gauge as a % of one 50,000 kg tank (READING IN KG = 50,000 × %), on the days it records
            one; &quot;Opening − gauge&quot; is the sheet&apos;s own variance column.
          </p>
        </CardContent>
      </Card>
    </>
  )
}

/** Where the truck's pickups went: the Garki plant's receipts and the dealer deliveries (LPG Trading), day by day. */
export function PlantTruckDays({ data }: { data: PlantMonthExtras }) {
  const rows = data.truck_days ?? []
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Truck (ZAKARI) deliveries, day by day</CardTitle></CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead /><TableHead>Date</TableHead>
            <TableHead className="text-right border-l">Truck (sheet)</TableHead><TableHead className="text-right">Sent out (system)</TableHead>
            <TableHead className="text-right border-l">Garki took in</TableHead><TableHead className="text-right">Dealer lots</TableHead>
            <TableHead className="text-right">Delivered to dealers</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.map(r => (
              <TableRow key={r.date} className={r.match === false ? 'bg-red-50' : ''}>
                <TableCell><Mark match={r.match} /></TableCell>
                <TableCell>{formatDate(r.date)}</TableCell>
                <TableCell className={`${num} border-l`}>{dash(r.truck)}</TableCell>
                <TableCell className={num}>{dash(r.sent_out)}</TableCell>
                <TableCell className={`${num} border-l`}>{dash(r.to_garki)}</TableCell>
                <TableCell className={num}>{dash(r.to_dealers)}</TableCell>
                <TableCell className={num}>{dash(r.dealers_delivered)}</TableCell>
              </TableRow>
            ))}
            {rows.length > 0 && (
              <TableRow className="font-semibold border-t-2">
                <TableCell /><TableCell>Total</TableCell>
                <TableCell className={`${num} border-l`}>{fmt(sum(rows, r => r.truck))}</TableCell>
                <TableCell className={num}>{fmt(sum(rows, r => r.sent_out))}</TableCell>
                <TableCell className={`${num} border-l`}>{fmt(sum(rows, r => r.to_garki))}</TableCell>
                <TableCell className={num}>{fmt(sum(rows, r => r.to_dealers))}</TableCell>
                <TableCell className={num}>{fmt(sum(rows, r => r.dealers_delivered))}</TableCell>
              </TableRow>
            )}
            {rows.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-gray-500 py-4">No truck movements this month</TableCell></TableRow>}
          </TableBody>
        </Table>
        <p className="text-xs text-gray-500 mt-2">
          A load picked up late in the day is often taken in the next day. The Garki workbook dated its January–May dealer
          deliveries at the month end, so for those months compare the totals.
        </p>
      </CardContent>
    </Card>
  )
}
