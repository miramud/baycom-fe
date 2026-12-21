'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { FleetPeriodBar, useFleetPeriod } from '@/components/logistics/FleetPeriodBar'
import { useHaulageTrucks } from '@/components/memo/RetirementSheet'
import { logisticsApi, type FleetExpense } from '@/lib/logistics-api'
import { extractErrorMessage } from '@/lib/errorUtils'
import { formatCurrency } from '@/lib/utils'

const CATEGORIES = [
  { value: 'salary', label: 'Salary' },
  { value: 'bonus', label: 'Bonus' },
  { value: 'other', label: 'Other expense' },
] as const

const today = () => new Date().toISOString().slice(0, 10)

/**
 * General expenses (the drivers' salary and bonus) and other expenses (airtime, data…): fleet
 * costs that belong to no trip. Expenses retired from the imprest land here too.
 */
export default function FleetExpensesPage() {
  const fp = useFleetPeriod()
  const qc = useQueryClient()
  const { addToast } = useToast()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ category: 'salary', vehicle: '', fleet: 'main', date: today(), amount: '', description: '' })
  const { data: trucksPage } = useHaulageTrucks()
  const trucks = ((trucksPage as any)?.results ?? []) as { id: number; registration_number: string; fleet?: string }[]

  const { data, isLoading } = useQuery({
    queryKey: ['fleet-expenses', fp.params],
    queryFn: () => logisticsApi.getFleetExpenses({ ...fp.params, page_size: 1000, ordering: '-date' }),
  })
  const rows: FleetExpense[] = data?.results ?? []
  const sum = (c: string) => rows.filter(r => r.category === c).reduce((t, r) => t + Number(r.amount), 0)

  const create = useMutation({
    mutationFn: () => logisticsApi.createFleetExpense({
      category: form.category as FleetExpense['category'], vehicle: form.vehicle ? Number(form.vehicle) : null,
      fleet: form.fleet as FleetExpense['fleet'], date: form.date, amount: form.amount, description: form.description,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fleet-expenses'] }); qc.invalidateQueries({ queryKey: ['monthlyPL'] })
      setOpen(false); setForm(f => ({ ...f, amount: '', description: '' }))
      addToast({ type: 'success', title: 'Recorded', message: 'The expense is in the fleet’s books.' })
    },
    onError: (e) => addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e, 'Please check the form.') }),
  })
  const remove = useMutation({
    mutationFn: (id: number) => logisticsApi.deleteFleetExpense(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['fleet-expenses'] }); qc.invalidateQueries({ queryKey: ['monthlyPL'] }) },
  })

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Salaries &amp; other expenses</h1>
            <p className="text-sm text-gray-500">Drivers&apos; salary and bonus, and fleet costs that belong to no trip: {fp.label}</p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <FleetPeriodBar fp={fp} />
            <Button className="bg-[#780E20] hover:bg-[#5f0b19]" onClick={() => { if (fp.fleet) setForm(f => ({ ...f, fleet: fp.fleet })); setOpen(true) }}><Plus className="mr-1 h-4 w-4" />Record</Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {CATEGORIES.map(c => (
            <div key={c.value} className="rounded-2xl bg-white p-5 ring-1 ring-gray-200/70">
              <p className="text-sm text-gray-500">{c.value === 'other' ? 'Other expenses' : c.label}</p>
              <p className="mt-2 text-2xl font-bold tabular-nums">{formatCurrency(sum(c.value))}</p>
            </div>
          ))}
        </div>

        <Card><CardContent className="overflow-x-auto pt-5">
          {isLoading ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-gray-400" /> : rows.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">Nothing recorded for {fp.label}.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b text-xs text-gray-500"><tr>
                <th className="py-2 text-left font-medium">Date</th><th className="px-3 py-2 text-left font-medium">Kind</th>
                <th className="px-3 py-2 text-left font-medium">Truck</th><th className="px-3 py-2 text-left font-medium">Fleet</th>
                <th className="px-3 py-2 text-left font-medium">Description</th><th className="py-2 text-right font-medium">Amount</th><th className="w-8" />
              </tr></thead>
              <tbody>{rows.map(r => (
                <tr key={r.id} className="border-b border-gray-50">
                  <td className="py-2 text-gray-600">{new Date(`${r.date}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td className="px-3 py-2">{r.category_display}</td>
                  <td className="px-3 py-2 font-medium">{r.vehicle_registration || '—'}</td>
                  <td className="px-3 py-2 text-gray-500">{r.fleet_display}</td>
                  <td className="px-3 py-2 text-gray-600">{r.description.replace(/^\[[^\]]*\]\s*/, '')}</td>
                  <td className="py-2 text-right font-semibold tabular-nums">{formatCurrency(Number(r.amount))}</td>
                  <td className="py-2 pl-2">
                    {!r.description.startsWith('[') && (
                      <button type="button" aria-label="Delete" className="rounded p-1.5 text-red-500 hover:bg-red-50"
                        onClick={() => remove.mutate(r.id)}><Trash2 className="h-4 w-4" /></button>
                    )}
                  </td>
                </tr>))}
              </tbody>
            </table>
          )}
          <p className="mt-3 text-xs text-gray-400">Lines brought in from the workbooks or posted from an approved imprest retirement are kept as they were posted.</p>
        </CardContent></Card>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Record an expense</DialogTitle></DialogHeader>
            <div className="grid gap-4 px-7 py-4 sm:grid-cols-2">
              <label className="text-sm text-gray-600">Kind
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="mt-1 block h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm">
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </label>
              <label className="text-sm text-gray-600">Truck
                <select value={form.vehicle} onChange={e => {
                  const t = trucks.find(x => String(x.id) === e.target.value)
                  setForm({ ...form, vehicle: e.target.value, fleet: t?.fleet || form.fleet })
                }} className="mt-1 block h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm">
                  <option value="">No truck</option>
                  {trucks.map(t => <option key={t.id} value={t.id}>{t.registration_number}</option>)}
                </select>
              </label>
              {!form.vehicle && (
                <label className="text-sm text-gray-600">Fleet
                  <select value={form.fleet} onChange={e => setForm({ ...form, fleet: e.target.value })} className="mt-1 block h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm">
                    <option value="main">Bayscom trucks</option><option value="chinese">Chinese trucks</option>
                  </select>
                </label>
              )}
              <label className="text-sm text-gray-600">Date
                <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="mt-1 block h-9 w-full rounded-md border border-gray-300 px-2 text-sm" />
              </label>
              <label className="text-sm text-gray-600">Amount (₦)
                <input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} className="mt-1 block h-9 w-full rounded-md border border-gray-300 px-2 text-sm" />
              </label>
              <label className="text-sm text-gray-600 sm:col-span-2">Description
                <input value={form.description} placeholder="e.g. Driver's salary, October" onChange={e => setForm({ ...form, description: e.target.value })} className="mt-1 block h-9 w-full rounded-md border border-gray-300 px-2 text-sm" />
              </label>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button className="bg-[#780E20] hover:bg-[#5f0b19]" disabled={!Number(form.amount) || create.isPending} onClick={() => create.mutate()}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
