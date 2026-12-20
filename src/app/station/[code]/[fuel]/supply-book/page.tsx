'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import stationApi, { type SupplyBookMonth } from '@/lib/station-api'
import { formatNumber } from '@/lib/utils'
import { AlertTriangle, ArrowLeftRight, History, Loader2 } from 'lucide-react'
import Link from 'next/link'

const kg = (v: number | null | undefined) => (v === null || v === undefined ? '—' : v ? formatNumber(Math.round(v)) : '—')
const naira = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `₦${formatNumber(Math.round(v))}`)

function DiffCell({ v }: { v: number }) {
  const off = Math.abs(v) > 1
  return <TableCell className={`text-right font-mono text-xs ${off ? (v > 0 ? 'text-amber-700' : 'text-red-600') : 'text-gray-400'}`}>
    {off ? (v > 0 ? '+' : '') + formatNumber(Math.round(v)) : '0'}
  </TableCell>
}

/**
 * The Kuchikau plant supplies the Garki plant and dealers at its cost: the cost of
 * what they sell is due back to Kuchikau, the margin above it stays with the seller.
 */
export default function SupplyBookPage() {
  const thisYear = new Date().getFullYear()
  const [year, setYear] = useState(thisYear)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['supply-book', year],
    queryFn: () => stationApi.getSupplyBook(year),
  })
  const months: SupplyBookMonth[] = data?.months ?? []
  const t = data?.totals ?? {}

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <ArrowLeftRight className="w-8 h-8 text-[#164E20]" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Kuchikau vs Garki{data?.operations_start ? ' (history)' : ''}</h1>
              <p className="text-gray-600 text-sm">What the Kuchikau plant supplied, what Garki and the dealers sold, and the cost due back to Kuchikau</p>
            </div>
          </div>
          <Select value={String(year)} onValueChange={v => setYear(Number(v))}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[thisYear, thisYear - 1].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="py-4 text-sm text-gray-700 space-y-1">
            <p>The peddler&apos;s truck (LPG Peddling) picks up at Kuchikau, delivers to the dealers and tops up the Garki plant. The stock moves at Kuchikau&apos;s cost:
              when Garki or a dealer delivery sells it, the cost price of what was sold is due back to Kuchikau and the margin above it stays with the seller.</p>
            <p className="text-gray-500">Bought by Kuchikau at ₦1,000/kg and sold by Garki at ₦1,200/kg: ₦1,000 is Kuchikau&apos;s, ₦200 Garki&apos;s.
              &ldquo;Picked up − taken in&rdquo; is what stayed on the truck that month.</p>
          </CardContent>
        </Card>

        {data?.operations_start && (
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="py-4 text-sm text-blue-900 flex flex-wrap items-center gap-2">
              <History className="w-5 h-5" />
              <span>
                This is the workbook history. From {data.operations_start} Kuchikau is an internal depot: it supplies Garki and
                LPG Peddling through Depot Supply, and what they owe is on the depot statements.
              </span>
              <Link href="/depot-supply/statements" className="font-semibold underline">Depot statements</Link>
            </CardContent>
          </Card>
        )}

        {isLoading && <div className="py-12 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>}
        {isError && <Card><CardContent className="py-6 text-red-600">Could not load the book.</CardContent></Card>}
        {data?.error && <Card><CardContent className="py-6 text-amber-700 flex gap-2"><AlertTriangle className="w-5 h-5" />{data.error}</CardContent></Card>}

        {data && !data.error && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card><CardContent className="pt-5">
                <p className="text-xs text-gray-500">Due to Kuchikau ({year})</p>
                <p className="text-2xl font-bold text-[#164E20]">{naira(t.due_to_kuchikau)}</p>
                <p className="text-xs text-gray-500 mt-1">cost of what Garki and the dealers sold</p>
              </CardContent></Card>
              <Card><CardContent className="pt-5">
                <p className="text-xs text-gray-500">Kept by Garki</p>
                <p className="text-2xl font-bold">{naira(t.garki_margin)}</p>
                <p className="text-xs text-gray-500 mt-1">{kg(t.garki_sold_kg)} kg sold for {naira(t.garki_sales)}</p>
              </CardContent></Card>
              <Card><CardContent className="pt-5">
                <p className="text-xs text-gray-500">Kept on dealer deliveries</p>
                <p className="text-2xl font-bold">{naira(t.dealer_margin)}</p>
                <p className="text-xs text-gray-500 mt-1">{kg(t.dealer_sold_kg)} kg sold for {naira(t.dealer_sales)}</p>
              </CardContent></Card>
              <Card><CardContent className="pt-5">
                <p className="text-xs text-gray-500">Truck pickups at Kuchikau</p>
                <p className="text-2xl font-bold">{kg(t.dispatched_kg)} kg</p>
                <p className="text-xs text-gray-500 mt-1">{naira(t.dispatched_value)} at Kuchikau&apos;s cost</p>
              </CardContent></Card>
            </div>

            <Card>
              <CardHeader><CardTitle className="text-base">The truck: picked up at Kuchikau, taken in by Garki and the dealers (kg)</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Month</TableHead>
                    <TableHead className="text-right">Kuchikau received</TableHead>
                    <TableHead className="text-right">Picked up</TableHead>
                    <TableHead className="text-right">At Kuchikau&apos;s cost</TableHead>
                    <TableHead className="text-right border-l">Into Garki</TableHead>
                    <TableHead className="text-right">To dealers</TableHead>
                    <TableHead className="text-right">Picked up − taken in</TableHead>
                    <TableHead>Note</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {months.map(m => {
                      const gains = m.garki.received_by_source.filter(x => !x.from_truck && x.source !== 'SHAFA')
                      const notes = [
                        m.kuchikau.missing_workbook_kg !== null && `No Kuchikau daily sheet: net ${m.kuchikau.missing_workbook_kg > 0 ? '+' : ''}${formatNumber(Math.round(m.kuchikau.missing_workbook_kg))} kg bridged`,
                        m.kuchikau.not_on_sheet_kg > 0 && `${formatNumber(Math.round(m.kuchikau.not_on_sheet_kg))} kg picked up not on Kuchikau's sheet`,
                        m.kuchikau.written_off_kg > 0 && `${formatNumber(Math.round(m.kuchikau.written_off_kg))} kg written off at Kuchikau, taken by the truck`,
                        gains.length > 0 && `Garki incl. ${gains.map(g => `${formatNumber(Math.round(g.kg))} kg ${g.source.toLowerCase()}`).join(', ')}`,
                      ].filter(Boolean)
                      return (
                        <TableRow key={m.label}>
                          <TableCell className="font-medium whitespace-nowrap">{m.label}</TableCell>
                          <TableCell className="text-right font-mono text-xs">{kg(m.kuchikau.received_kg)}</TableCell>
                          <TableCell className="text-right font-mono text-xs">{kg(m.truck.picked_up_kg)}</TableCell>
                          <TableCell className="text-right font-mono text-xs" title={m.kuchikau.dispatched_cost_per_kg ? `₦${m.kuchikau.dispatched_cost_per_kg}/kg` : ''}>{naira(m.kuchikau.dispatched_value || null)}</TableCell>
                          <TableCell className="text-right font-mono text-xs border-l">{kg(m.truck.to_garki_kg)}</TableCell>
                          <TableCell className="text-right font-mono text-xs">{kg(m.truck.to_dealers_kg)}</TableCell>
                          <DiffCell v={m.truck.difference_kg} />
                          <TableCell className="text-xs text-gray-600 max-w-xs">{notes.join(' · ')}</TableCell>
                        </TableRow>
                      )
                    })}
                    <TableRow className="font-semibold border-t-2">
                      <TableCell>Total</TableCell>
                      <TableCell className="text-right font-mono text-xs">{kg(t.plant_received_kg)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{kg(t.dispatched_kg)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{naira(t.dispatched_value)}</TableCell>
                      <TableCell className="text-right font-mono text-xs border-l">{kg(t.garki_received_kg)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{kg(t.dealer_received_kg)}</TableCell>
                      <DiffCell v={t.truck_difference_kg ?? 0} />
                      <TableCell />
                    </TableRow>
                  </TableBody>
                </Table>
                <p className="text-xs text-gray-500 mt-2">
                  Picked up − taken in: above zero, product left Kuchikau that neither Garki nor the dealer deliveries took in;
                  below zero, more was taken in than the Kuchikau sheet shows leaving (a month with no Kuchikau or Garki sheet shows as one-sided).
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">What was sold, the cost due to Kuchikau and the margin kept</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead rowSpan={2}>Month</TableHead>
                      <TableHead colSpan={4} className="text-center border-l">Garki plant</TableHead>
                      <TableHead colSpan={4} className="text-center border-l">Dealer deliveries</TableHead>
                      <TableHead colSpan={2} className="text-center border-l">Due to Kuchikau</TableHead>
                    </TableRow>
                    <TableRow>
                      {['Sold kg', 'Sales', 'At Kuchikau cost', 'Garki keeps'].map((h, i) => <TableHead key={`g${h}`} className={`text-right text-xs ${i === 0 ? 'border-l' : ''}`}>{h}</TableHead>)}
                      {['Sold kg', 'Sales', 'At Kuchikau cost', 'Margin'].map((h, i) => <TableHead key={`d${h}`} className={`text-right text-xs ${i === 0 ? 'border-l' : ''}`}>{h}</TableHead>)}
                      <TableHead className="text-right text-xs border-l">Month</TableHead>
                      <TableHead className="text-right text-xs">To date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {months.map(m => (
                      <TableRow key={m.label}>
                        <TableCell className="font-medium whitespace-nowrap">{m.label}</TableCell>
                        <TableCell className="text-right font-mono text-xs border-l">{kg(m.garki.sold_kg)}</TableCell>
                        <TableCell className="text-right font-mono text-xs">{naira(m.garki.sales_value || null)}</TableCell>
                        <TableCell className="text-right font-mono text-xs">{naira(m.garki.cost_of_sales || null)}</TableCell>
                        <TableCell className="text-right font-mono text-xs font-semibold">{naira(m.garki.margin || null)}</TableCell>
                        <TableCell className="text-right font-mono text-xs border-l">{kg(m.dealers.sold_kg)}</TableCell>
                        <TableCell className="text-right font-mono text-xs">{naira(m.dealers.sales_value || null)}</TableCell>
                        <TableCell className="text-right font-mono text-xs">{naira(m.dealers.cost_of_sales || null)}</TableCell>
                        <TableCell className="text-right font-mono text-xs font-semibold">{naira(m.dealers.margin || null)}</TableCell>
                        <TableCell className="text-right font-mono text-xs border-l font-semibold text-[#164E20]">{naira(m.due_to_kuchikau)}</TableCell>
                        <TableCell className="text-right font-mono text-xs">{naira(m.due_to_kuchikau_to_date)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-semibold border-t-2">
                      <TableCell>Total</TableCell>
                      <TableCell className="text-right font-mono text-xs border-l">{kg(t.garki_sold_kg)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{naira(t.garki_sales)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{naira(t.garki_cost)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{naira(t.garki_margin)}</TableCell>
                      <TableCell className="text-right font-mono text-xs border-l">{kg(t.dealer_sold_kg)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{naira(t.dealer_sales)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{naira(t.dealer_cost)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{naira(t.dealer_margin)}</TableCell>
                      <TableCell className="text-right font-mono text-xs border-l text-[#164E20]">{naira(t.due_to_kuchikau)}</TableCell>
                      <TableCell />
                    </TableRow>
                  </TableBody>
                </Table>
                <p className="text-xs text-gray-500 mt-2">
                  &quot;At Kuchikau cost&quot; is the cost of what was sold, drawn first-in first-out from the lots Garki and the dealers
                  took in — each lot at the price Kuchikau paid for it.
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  )
}
