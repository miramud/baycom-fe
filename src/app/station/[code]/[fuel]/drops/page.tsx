'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Loader2, Truck } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { StationActivityGate } from '@/components/station/StationActivityGate'
import { useStation } from '@/contexts/StationContext'
import stationApi from '@/lib/station-api'
import { formatNumber } from '@/lib/utils'

const kg = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${formatNumber(Math.round(v))} kg`)
const naira = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `₦${formatNumber(Math.round(v))}`)

/**
 * The station's tank intake for a month: every drop the peddler's truck made, what the
 * tank held before and after the day, and gas found at a count. A live delivery from
 * Kuchikau is received on Depot Supply.
 */
function Drops() {
  const params = useParams()
  const code = String(params.code || '')
  const fuel = String(params.fuel || '').toLowerCase()
  const station = useStation().getStationByCode(code)
  const base = `/station/${code.toLowerCase()}/${fuel}`
  // open on the month of the station's latest day
  const { data: latest } = useQuery({
    queryKey: ['station-day', station?.id, undefined],
    queryFn: () => stationApi.getStationDay(station!.id),
    enabled: !!station,
  })
  const [picked, setPicked] = useState<[number, number] | null>(null)
  const [year, month] = picked ?? (latest ? latest.date.split('-').slice(0, 2).map(Number) as [number, number] : [0, 0])
  const { data, isLoading } = useQuery({
    queryKey: ['station-drops', station?.id, year, month],
    queryFn: () => stationApi.getStationDrops(station!.id, year, month),
    enabled: !!station && !!year,
  })
  const shift = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1)
    setPicked([d.getFullYear(), d.getMonth() + 1])
  }
  const t = data?.totals
  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Truck className="w-8 h-8 text-[#780E20]" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Drops received</h1>
              <p className="text-sm text-gray-500">{station?.name}: what the peddler&apos;s truck brought into the tank{data?.capacity_kg ? ` (holds ${kg(data.capacity_kg)})` : ''}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-gray-300 bg-white">
              <button className="p-2" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft className="w-4 h-4" /></button>
              <span className="px-2 text-sm font-medium w-36 text-center">
                {year ? new Date(year, month - 1, 1).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' }) : '…'}</span>
              <button className="p-2" onClick={() => shift(1)} aria-label="Next month"><ChevronRight className="w-4 h-4" /></button>
            </div>
            <Link href="/depot-supply"><Button size="sm" variant="outline">Receive a delivery from Kuchikau</Button></Link>
          </div>
        </div>

        {t && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[['From the truck', kg(t.from_truck_kg), `${t.drops} drops on ${t.days} days`],
              ['Found at the counts', kg(t.found_at_counts_kg), 'gas the book had missed'],
              ['Value at Kuchikau’s cost', naira(t.value), t.cost_per_kg ? `₦${formatNumber(t.cost_per_kg)}/kg on average` : ''],
              ['Other receipts', kg(t.other_receipts_kg), 'e.g. the stock carried in'],
            ].map(([label, value, sub]) => (
              <Card key={label}><CardContent className="pt-5">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
                <p className="text-xs text-gray-500 mt-1">{sub}</p>
              </CardContent></Card>
            ))}
          </div>
        )}

        <Card><CardContent className="pt-5 overflow-x-auto">
          {isLoading || !data ? <div className="py-10 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
            : data.drops.length === 0 ? <p className="py-8 text-center text-gray-500">No drops this month.</p> : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Day</TableHead><TableHead>From</TableHead><TableHead className="text-right">kg</TableHead>
                <TableHead className="text-right">Cost/kg</TableHead><TableHead className="text-right">Value</TableHead>
                <TableHead className="text-right border-l">Tank opened</TableHead><TableHead className="text-right">Sold that day</TableHead>
                <TableHead className="text-right">Closed</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {data.drops.map((d, i) => {
                  const first = i === 0 || data.drops[i - 1].date !== d.date
                  return (
                    <TableRow key={i} className={d.kind === 'count' ? 'bg-blue-50/50' : ''}>
                      <TableCell className="whitespace-nowrap">{first ? (
                        <Link href={`${base}?date=${d.date}`} className="text-[#780E20] hover:underline">
                          {new Date(`${d.date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })}</Link>) : ''}</TableCell>
                      <TableCell>{d.kind === 'count' ? 'Found at the count' : d.kind === 'truck' ? `The truck (${d.from})` : d.from}{d.truck ? ` · ${d.truck}` : ''}</TableCell>
                      <TableCell className="text-right font-mono">{formatNumber(Math.round(d.kg))}</TableCell>
                      <TableCell className="text-right font-mono">₦{formatNumber(d.cost_per_kg)}</TableCell>
                      <TableCell className="text-right font-mono">{naira(d.value)}</TableCell>
                      <TableCell className="text-right font-mono border-l text-gray-500">{first ? kg(d.day_opening_kg) : ''}</TableCell>
                      <TableCell className="text-right font-mono text-gray-500">{first ? kg(d.day_sold_kg) : ''}</TableCell>
                      <TableCell className="text-right font-mono text-gray-500">{first ? kg(d.day_closing_kg) : ''}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent></Card>
      </div>
    </AppLayout>
  )
}

export default function StationDropsPage() {
  return <StationActivityGate><Suspense><Drops /></Suspense></StationActivityGate>
}
