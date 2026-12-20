'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Banknote, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { useToast } from '@/components/ui/Toast'
import { useStation } from '@/contexts/StationContext'
import stationApi, { type StationMonthDay } from '@/lib/station-api'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { formatNumber } from '@/lib/utils'

const naira = (v: number | null | undefined) => (v === null || v === undefined || v === 0 ? '—' : `₦${formatNumber(Math.round(v))}`)
const SMALL_CHANGE = (expected: number) => Math.max(1000, expected * 0.002)

/**
 * A pump station's cash, a day at a time: what the day's takings should have
 * brought to the bank (gas + accessories − what was paid out of them for
 * expenses), what was lodged on each channel, and what is still short. The
 * station has no named customers, so there is nothing to show per customer.
 */
export default function StationCash() {
  const params = useParams()
  const code = String(params.code || '')
  const fuel = String(params.fuel || '').toLowerCase()
  const station = useStation().getStationByCode(code)
  const base = `/station/${code.toLowerCase()}/${fuel}`
  const qc = useQueryClient()
  const { addToast } = useToast()

  const { data: latest } = useQuery({
    queryKey: ['station-day', station?.id, undefined],
    queryFn: () => stationApi.getStationDay(station!.id),
    enabled: !!station,
  })
  const [picked, setPicked] = useState<[number, number] | null>(null)
  const [year, month] = picked ?? (latest ? latest.date.split('-').slice(0, 2).map(Number) as [number, number] : [0, 0])
  const { data, isLoading } = useQuery({
    queryKey: ['station-month', station?.id, year, month],
    queryFn: () => stationApi.getStationMonth(station!.id, year, month),
    enabled: !!station && !!year,
  })
  const shift = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1)
    setPicked([d.getFullYear(), d.getMonth() + 1])
  }

  // Lodge a deposit against a day
  const [lodging, setLodging] = useState<StationMonthDay | null>(null)
  const [form, setForm] = useState({ amount: '', bank: '', reference: '', lodged_on: '' })
  const [saving, setSaving] = useState(false)
  const open = (d: StationMonthDay) => {
    const short = (d.expected ?? 0) - (d.banked ?? 0)
    setForm({ amount: short > 0 ? String(Math.round(short)) : '', bank: '', reference: '', lodged_on: '' })
    setLodging(d)
  }
  const save = async () => {
    if (!lodging || !station) return
    setSaving(true)
    try {
      await api.post('sales/lodgements/', {
        business_unit: station.business_unit, sales_date: lodging.date, lodgement_date: form.lodged_on || null,
        bank_deposit: form.amount, bank_name: form.bank.trim(), reference: form.reference,
      })
      addToast({ type: 'success', title: 'Deposit recorded', message: `${naira(Number(form.amount))} on ${form.bank}` })
      setLodging(null)
      qc.invalidateQueries({ queryKey: ['station-month', station.id] })
      qc.invalidateQueries({ queryKey: ['station-day', station.id] })
    } catch (e) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not record the deposit.') })
    } finally {
      setSaving(false)
    }
  }

  const channels = data?.channels ?? []
  const t = data?.totals ?? {}
  const days = (data?.days ?? []).filter(d => d.recorded || (d.banked ?? 0) > 0)
  const shortDays = days.filter(d => (d.expected ?? 0) - (d.banked ?? 0) > SMALL_CHANGE(d.expected ?? 0) && d.flag !== 'expenses')

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Banknote className="w-8 h-8 text-[#164E20]" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Cash &amp; lodgements</h1>
              <p className="text-sm text-gray-500">{station?.name}: each day&apos;s takings against what reached the bank</p>
            </div>
          </div>
          <div className="flex items-center rounded-lg border border-gray-300 bg-white">
            <button className="p-2" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft className="w-4 h-4" /></button>
            <span className="px-2 text-sm font-medium w-36 text-center">
              {year ? new Date(year, month - 1, 1).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' }) : '…'}</span>
            <button className="p-2" onClick={() => shift(1)} aria-label="Next month"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>

        {data && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[['Takings to bank', naira(t.expected), `gas ${naira(t.sales)} + accessories ${naira(t.accessories)}${t.paid_out ? ` − paid out ${naira(t.paid_out)}` : ''}`],
              ['Banked', naira(t.banked), channels.join(' · ')],
              ['Short / over', (t.cash_difference ?? 0) < 0 ? `−${naira(-(t.cash_difference ?? 0))}` : naira(t.cash_difference), (t.cash_difference ?? 0) < 0 ? 'less banked than taken' : 'banked in full'],
              ['Days short', String(shortDays.length), shortDays.length ? 'see the red rows' : 'every day banked'],
            ].map(([label, value, sub]) => (
              <Card key={label}><CardContent className="pt-5">
                <p className="text-xs text-gray-500">{label}</p>
                <p className={`text-2xl font-bold ${label === 'Days short' && shortDays.length ? 'text-red-600' : 'text-gray-900'}`}>{value}</p>
                <p className="text-xs text-gray-500 mt-1 truncate">{sub}</p>
              </CardContent></Card>
            ))}
          </div>
        )}

        <Card><CardContent className="pt-5 overflow-x-auto">
          {isLoading || !data ? <div className="py-10 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
            : days.length === 0 ? <p className="py-8 text-center text-gray-500">Nothing recorded this month.</p> : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Day</TableHead>
                <TableHead className="text-right">Gas</TableHead>
                <TableHead className="text-right">Accessories</TableHead>
                <TableHead className="text-right">Paid out</TableHead>
                <TableHead className="text-right font-semibold">To bank</TableHead>
                {channels.map(c => <TableHead key={c} className="text-right border-l first:border-l">{c}</TableHead>)}
                <TableHead className="text-right font-semibold border-l">Banked</TableHead>
                <TableHead className="text-right">Short / over</TableHead>
                <TableHead />
              </TableRow></TableHeader>
              <TableBody>
                {days.map(d => {
                  const diff = (d.banked ?? 0) - (d.expected ?? 0)
                  const short = -diff > SMALL_CHANGE(d.expected ?? 0) && d.flag !== 'expenses'
                  return (
                    <TableRow key={d.date} className={short ? 'bg-red-50' : ''}>
                      <TableCell className="whitespace-nowrap">
                        <Link href={`${base}?date=${d.date}`} className="text-[#780E20] hover:underline">
                          {new Date(`${d.date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })}</Link>
                      </TableCell>
                      <TableCell className="text-right font-mono">{naira(d.sales)}</TableCell>
                      <TableCell className="text-right font-mono">{naira(d.accessories)}</TableCell>
                      <TableCell className="text-right font-mono text-gray-500">{d.paid_out ? `− ${naira(d.paid_out)}` : '—'}</TableCell>
                      <TableCell className="text-right font-mono font-semibold">{naira(d.expected)}</TableCell>
                      {channels.map(c => <TableCell key={c} className="text-right font-mono border-l">{naira(d.channels?.[c])}</TableCell>)}
                      <TableCell className="text-right font-mono font-semibold border-l">{naira(d.banked)}</TableCell>
                      <TableCell className={`text-right font-mono ${short ? 'text-red-600 font-semibold' : 'text-gray-400'}`}
                        title={d.flag === 'expenses' ? "Matches the day's expenses: paid out of the takings" : undefined}>
                        {Math.abs(diff) < 1 ? '—' : `${diff > 0 ? '+' : '−'}₦${formatNumber(Math.round(Math.abs(diff)))}`}
                        {d.flag === 'expenses' && <span className="ml-1 text-[10px] text-slate-500">expenses</span>}
                      </TableCell>
                      <TableCell><Button size="sm" variant={short ? 'default' : 'outline'} onClick={() => open(d)}>Lodge</Button></TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent></Card>
      </div>

      <Dialog open={!!lodging} onOpenChange={o => !o && setLodging(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Lodge the takings of {lodging && new Date(`${lodging.date}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {[...channels, ...(channels.includes('CASH') ? [] : ['CASH'])].map(c => (
                <button key={c} onClick={() => setForm({ ...form, bank: c })}
                  className={`rounded-full border px-3 py-1 text-xs ${form.bank === c ? 'bg-gray-900 text-white' : 'bg-white text-gray-700'}`}>{c}</button>
              ))}
            </div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Bank / channel</label>
              <Input value={form.bank} onChange={e => setForm({ ...form, bank: e.target.value })} placeholder="e.g. MONIEPOINT" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Amount (₦)</label>
                <Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Lodged on</label>
                <Input type="date" value={form.lodged_on} onChange={e => setForm({ ...form, lodged_on: e.target.value })} /></div>
            </div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Teller / reference</label>
              <Input value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} placeholder="Optional" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLodging(null)}>Cancel</Button>
            <Button disabled={!form.amount || !form.bank.trim()} loading={saving} onClick={save}>Record deposit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
