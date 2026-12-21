'use client'

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { SuggestInput } from '@/components/memo/SuggestInput'
import { logisticsApi } from '@/lib/logistics-api'
import { formatCurrency } from '@/lib/utils'

export type LineKind = 'maintenance' | 'salary' | 'bonus' | 'other'

export interface RetirementLine {
  id?: number
  date: string
  vehicle: number | null
  vehicle_plate?: string | null
  kind: LineKind
  kind_display?: string
  description: string
  quantity: string
  amount: string
  receipt_number: string
}

export interface Retirement {
  id: number
  number: string
  imprest: number
  imprest_number: string
  imprest_amount: string
  business_unit_name: string | null
  period: string
  fleet: string
  status: 'draft' | 'submitted' | 'approved' | 'rejected'
  status_display: string
  notes: string
  total_amount: string
  lines: RetirementLine[]
  created_by: number | null
  created_by_name: string | null
  submitted_by_name: string | null
  submitted_at: string | null
  approved_by_name: string | null
  approved_at: string | null
  review_notes: string
  replenishment: number | null
  replenishment_number: string | null
}

export const KIND_LABEL: Record<LineKind, string> = {
  maintenance: 'Truck repairs', salary: 'Salary', bonus: 'Bonus', other: 'Other expense',
}

export const blankLine = (date: string, vehicle: number | null = null): RetirementLine => ({
  date, vehicle, kind: vehicle ? 'maintenance' : 'other', description: '', quantity: '', amount: '', receipt_number: '',
})

export function useHaulageTrucks() {
  return useQuery({
    queryKey: ['haulage-trucks'],
    queryFn: () => logisticsApi.getVehicles({ haulage: 1, page_size: 200, ordering: 'plate_number' }),
    staleTime: 5 * 60_000,
  })
}

/**
 * The retirement sheet as the fleet keeps it: truck, date, what was bought, quantity, price.
 * A line on a truck is that truck's repairs (or the driver's salary / bonus); a line with no
 * truck is an "other expense" (airtime, data…).
 */
export function RetirementSheetEditor({ lines, setLines, period }: {
  lines: RetirementLine[]
  setLines: (fn: (prev: RetirementLine[]) => RetirementLine[]) => void
  period: string
}) {
  const { data } = useHaulageTrucks()
  const trucks = useMemo(() => ((data as any)?.results ?? []) as { id: number; registration_number?: string; plate_number?: string; fleet?: string }[], [data])
  const plate = (t: { registration_number?: string; plate_number?: string }) => t.registration_number || t.plate_number || ''
  const total = lines.reduce((s, l) => s + Number(l.amount || 0), 0)
  const set = (i: number, patch: Partial<RetirementLine>) => setLines(prev => prev.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const firstDay = `${period}-01`

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full min-w-[56rem] text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500">
            <tr>
              <th className="px-2 py-2 text-left font-medium">Truck</th>
              <th className="px-2 py-2 text-left font-medium">Date</th>
              <th className="px-2 py-2 text-left font-medium">Description</th>
              <th className="px-2 py-2 text-left font-medium">Quantity</th>
              <th className="px-2 py-2 text-right font-medium">Amount (₦)</th>
              <th className="px-2 py-2 text-left font-medium">Goes to</th>
              <th className="px-2 py-2 text-left font-medium">Receipt</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i} className="border-t border-gray-100 align-top">
                <td className="px-2 py-1.5">
                  <select value={l.vehicle ?? ''} className="h-9 w-36 rounded-md border border-gray-300 bg-white px-2 text-sm"
                    onChange={e => {
                      const v = e.target.value ? Number(e.target.value) : null
                      set(i, { vehicle: v, kind: v ? (l.kind === 'other' ? 'maintenance' : l.kind) : 'other' })
                    }}>
                    <option value="">No truck</option>
                    {trucks.map(t => <option key={t.id} value={t.id}>{plate(t)}</option>)}
                  </select>
                </td>
                <td className="px-2 py-1.5">
                  <input type="date" value={l.date} min={firstDay} onChange={e => set(i, { date: e.target.value })}
                    className="h-9 w-36 rounded-md border border-gray-300 px-2 text-sm" />
                </td>
                <td className="min-w-[14rem] px-2 py-1.5">
                  <SuggestInput value={l.description} placeholder="e.g. Brake lining" onChange={v => set(i, { description: v })}
                    onPick={s => setLines(prev => prev.map((x, j) => (j === i ? { ...x, description: s.description, amount: x.amount || String(Number(s.last_price)) } : x)))} />
                </td>
                <td className="px-2 py-1.5">
                  <input value={l.quantity} placeholder="4 pieces" onChange={e => set(i, { quantity: e.target.value })}
                    className="h-9 w-24 rounded-md border border-gray-300 px-2 text-sm" />
                </td>
                <td className="px-2 py-1.5">
                  <input type="number" value={l.amount} placeholder="0" onChange={e => set(i, { amount: e.target.value })}
                    className="h-9 w-28 rounded-md border border-gray-300 px-2 text-right text-sm tabular-nums" />
                </td>
                <td className="px-2 py-1.5">
                  <select value={l.kind} onChange={e => set(i, { kind: e.target.value as LineKind })}
                    className="h-9 w-32 rounded-md border border-gray-300 bg-white px-2 text-sm">
                    {l.vehicle && <option value="maintenance">Truck repairs</option>}
                    <option value="salary">Salary</option>
                    <option value="bonus">Bonus</option>
                    <option value="other">Other expense</option>
                  </select>
                </td>
                <td className="px-2 py-1.5">
                  <input value={l.receipt_number} placeholder="optional" onChange={e => set(i, { receipt_number: e.target.value })}
                    className="h-9 w-24 rounded-md border border-gray-300 px-2 text-sm" />
                </td>
                <td className="px-1 py-1.5">
                  {lines.length > 1 && (
                    <button type="button" aria-label="Remove line" onClick={() => setLines(prev => prev.filter((_, j) => j !== i))}
                      className="rounded p-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200 font-semibold">
              <td colSpan={4} className="px-2 py-2.5 text-right">Total</td>
              <td className="px-2 py-2.5 text-right tabular-nums">{formatCurrency(total)}</td>
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm"
          onClick={() => setLines(prev => [...prev, blankLine(prev[prev.length - 1]?.date || firstDay, prev[prev.length - 1]?.vehicle ?? null)])}>
          <Plus className="mr-1 h-3.5 w-3.5" /> Add line (same truck)
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setLines(prev => [...prev, blankLine(prev[prev.length - 1]?.date || firstDay)])}>
          <Plus className="mr-1 h-3.5 w-3.5" /> Other expense
        </Button>
      </div>
    </div>
  )
}

/** Read-only, grouped by truck with a subtotal each, then the other expenses: as their sheet. */
export function RetirementSheetView({ lines }: { lines: RetirementLine[] }) {
  const groups = useMemo(() => {
    const m = new Map<string, RetirementLine[]>()
    for (const l of lines) {
      const k = l.vehicle_plate || ''
      m.set(k, [...(m.get(k) || []), l])
    }
    return Array.from(m.entries()).sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
  }, [lines])
  const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-NG', { day: '2-digit', month: '2-digit', year: 'numeric' })
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b text-xs text-gray-500">
          <tr>
            <th className="py-2 text-left font-medium">Truck</th><th className="px-2 py-2 text-left font-medium">Date</th>
            <th className="px-2 py-2 text-left font-medium">Description</th><th className="px-2 py-2 text-left font-medium">Quantity</th>
            <th className="px-2 py-2 text-right font-medium">Price</th><th className="py-2 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {groups.map(([truck, rows]) => (
            rows.map((l, i) => (
              <tr key={`${truck}-${i}`} className={i === rows.length - 1 ? 'border-b border-gray-200' : ''}>
                <td className="py-1.5 font-medium text-gray-900">{i === 0 ? (truck || 'Other expenses') : ''}</td>
                <td className="px-2 py-1.5 text-gray-500">{i === 0 || l.date !== rows[i - 1].date ? fmtDay(l.date) : ''}</td>
                <td className="px-2 py-1.5">{l.description}
                  {l.kind !== 'maintenance' && truck && <span className="ml-2 text-xs text-gray-400">{KIND_LABEL[l.kind]}</span>}
                  {l.receipt_number && <span className="ml-2 text-xs text-gray-400">#{l.receipt_number}</span>}
                </td>
                <td className="px-2 py-1.5 text-gray-500">{l.quantity}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{formatCurrency(Number(l.amount))}</td>
                <td className="py-1.5 text-right font-semibold tabular-nums">
                  {i === rows.length - 1 ? formatCurrency(rows.reduce((s, r) => s + Number(r.amount), 0)) : ''}
                </td>
              </tr>
            ))
          ))}
        </tbody>
        <tfoot>
          <tr className="font-bold">
            <td colSpan={5} className="py-3 text-right">Grand total</td>
            <td className="py-3 text-right tabular-nums">{formatCurrency(lines.reduce((s, l) => s + Number(l.amount), 0))}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
