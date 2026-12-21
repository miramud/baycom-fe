'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Check,
  Loader2,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'
import { useOperationParams } from '@/hooks/useOperationParams'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { formatCurrency, formatDate, todayISO } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { useAuthStore } from '@/store/authStore'
import api from '@/lib/api-client'

/** A unit's running cost, from the finance expenses table (stock bought is not an expense). */
interface Expense {
  id: number
  expense_number: string
  category: number
  category_name: string
  total_amount: string
  description: string
  date: string
  payment_method: string
  payment_method_display: string
  vendor_name: string
  status: 'pending' | 'approved' | 'rejected' | 'paid'
  status_display: string
}

interface Category { id: number; name: string; is_active: boolean }

// Recorded automatically, never typed here: stock (procurement) and product issued to
// company trucks / HQ at cost (an internal-use sale)
const NON_OPERATING = ['Cost of Goods (GRN)', 'Supplier Payment']
const AUTOMATIC = [...NON_OPERATING, 'Internal product use']

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'pos', label: 'POS' },
  { value: 'cheque', label: 'Cheque' },
]
// A filling station pays some costs (diesel, POS paper) out of the day's cash before banking it:
// the bank should then get that much less of the day's takings (Station Day's cash card)
const STATION_METHODS = [{ value: 'takings', label: "From the day's takings" }, ...PAYMENT_METHODS]

const STATUS_STYLE: Record<Expense['status'], string> = {
  pending: 'border-amber-300 text-amber-700 bg-amber-50',
  approved: 'border-green-300 text-green-700 bg-green-50',
  paid: 'border-green-300 text-green-700 bg-green-50',
  rejected: 'border-red-300 text-red-700 bg-red-50',
}

// Local dates (Lagos is UTC+1: toISOString would give yesterday just after midnight)
const today = () => todayISO()
const monthStart = () => `${todayISO().slice(0, 7)}-01`
const monthEnd = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`
}
const emptyForm = () => ({ date: today(), category: '', amount: '', description: '', vendor_name: '', payment_method: 'cash' })

export default function ExpensesPage() {
  const { type, activity, activityType } = useOperationParams()
  const pageTitle = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user) as any
  const canApprove = !!user && (user.is_superuser || ['admin', 'coo'].includes(user.role))

  // Open on the unit's latest recorded month, as the Dashboard and Monthly Report do,
  // not on an empty current month
  const { data: opening, isFetched: openingKnown } = useQuery<{ yesterday_date?: string | null }>({
    queryKey: ['opening-info', activityType],
    queryFn: () => api.get('sales/daily-activities/opening-stock/', { activity_type: activityType }),
    enabled: !!activityType,
  })
  const latest = opening?.yesterday_date?.slice(0, 7)
  const defaultFrom = latest && latest < todayISO().slice(0, 7) ? `${latest}-01` : monthStart()
  const defaultTo = latest && latest < todayISO().slice(0, 7) ? monthEnd(latest) : today()
  const [pickedFrom, setDateFrom] = useState<string | null>(null)
  const [pickedTo, setDateTo] = useState<string | null>(null)
  const dateFrom = pickedFrom ?? defaultFrom
  const dateTo = pickedTo ?? defaultTo
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const [rejecting, setRejecting] = useState<Expense | null>(null)
  const [reason, setReason] = useState('')

  const { data: catData } = useQuery({
    queryKey: ['expense-categories', 'all'],
    queryFn: () => fetchAllAsPage<Category>('expense-categories/'),
  })
  const allCategories = (catData?.results ?? []).filter((c) => c.is_active !== false && !NON_OPERATING.includes(c.name))
  const categories = allCategories.filter((c) => !AUTOMATIC.includes(c.name))   // what can be typed

  const queryKey = ['unit-expenses', activityType, dateFrom, dateTo]
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => fetchAllAsPage<Expense>('expenses/', {
      activity: activityType, operating: 1, date_from: dateFrom, date_to: dateTo,
    }),
    enabled: !!activityType && openingKnown,
  })
  const expenses = data?.results ?? []

  const shown = useMemo(() => expenses.filter((e) =>
    (filterCategory === 'all' || String(e.category) === filterCategory)
    && (!search || `${e.description} ${e.vendor_name} ${e.category_name}`.toLowerCase().includes(search.toLowerCase()))
  ), [expenses, filterCategory, search])

  const summary = useMemo(() => {
    const counted = shown.filter((e) => e.status !== 'rejected')
    const byCategory: Record<string, number> = {}
    counted.forEach((e) => { byCategory[e.category_name] = (byCategory[e.category_name] || 0) + Number(e.total_amount) })
    return {
      total: counted.reduce((s, e) => s + Number(e.total_amount), 0),
      pending: shown.filter((e) => e.status === 'pending').reduce((s, e) => s + Number(e.total_amount), 0),
      byCategory: Object.entries(byCategory).sort((a, b) => b[1] - a[1]),
    }
  }, [shown])

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['unit-expenses'] })
  const fail = (title: string) => (e: any) => addToast({ type: 'error', title, message: extractErrorMessage(e, 'Please try again.') })

  const create = useMutation({
    mutationFn: () => api.post('expenses/', {
      activity: activityType, category: Number(form.category), amount: form.amount, date: form.date,
      description: form.description, vendor_name: form.vendor_name, payment_method: form.payment_method,
    }),
    onSuccess: () => {
      refresh(); setDialogOpen(false); setForm(emptyForm())
      addToast({ type: 'success', title: 'Expense recorded', message: 'It counts in the P&L once HQ approves it.' })
    },
    onError: fail('Could not record expense'),
  })
  const approve = useMutation({ mutationFn: (e: Expense) => api.post(`expenses/${e.id}/approve/`, {}), onSuccess: refresh, onError: fail('Could not approve') })
  const reject = useMutation({
    mutationFn: () => api.post(`expenses/${rejecting!.id}/reject/`, { reason }),
    onSuccess: () => { refresh(); setRejecting(null); setReason('') },
    onError: fail('Could not reject'),
  })
  const remove = useMutation({ mutationFn: (e: Expense) => api.delete(`expenses/${e.id}/`), onSuccess: refresh, onError: fail('Could not remove') })

  const canSave = form.category && Number(form.amount) > 0 && form.date

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900"><span className="block text-sm font-medium text-gray-500">{pageTitle}</span>Expenses</h1>
            <p className="text-gray-600 mt-1">Running costs of the unit. They count in the P&amp;L once HQ approves them; stock bought is not an expense.</p>
          </div>
          <Button onClick={() => { setForm(emptyForm()); setDialogOpen(true) }}>
            <Plus className="w-4 h-4 mr-2" /> Record Expense
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card><CardContent className="p-5 flex items-center justify-between">
            <div><p className="text-sm text-gray-500">Total (excl. rejected)</p><p className="text-2xl font-bold text-[#780E20]">{formatCurrency(summary.total)}</p></div>
            <TrendingDown className="w-6 h-6 text-[#780E20]" />
          </CardContent></Card>
          <Card><CardContent className="p-5 flex items-center justify-between">
            <div><p className="text-sm text-gray-500">Awaiting HQ approval</p><p className="text-2xl font-bold text-amber-600">{formatCurrency(summary.pending)}</p></div>
            <DollarSign className="w-6 h-6 text-amber-600" />
          </CardContent></Card>
          <Card><CardContent className="p-5">
            <p className="text-sm text-gray-500 mb-1">By category</p>
            {summary.byCategory.length === 0 ? <p className="text-sm text-gray-400">No expenses in this period</p> :
              summary.byCategory.slice(0, 4).map(([name, amt]) => (
                <div key={name} className="flex justify-between text-sm"><span className="text-gray-600">{name}</span><span className="font-medium">{formatCurrency(amt)}</span></div>
              ))}
          </CardContent></Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
              <CardTitle className="text-base">Expenses ({shown.length})</CardTitle>
              <div className="flex flex-wrap gap-2">
                <div className="relative"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <Input className="pl-9 w-56" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-40" />
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-40" />
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-48"><SelectValue placeholder="All categories" />
                    <SelectContent>
                      <SelectItem value="all">All categories</SelectItem>
                      {allCategories.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12 text-gray-500"><Loader2 className="w-6 h-6 animate-spin mr-2" />Loading…</div>
            ) : shown.length === 0 ? (
              <p className="text-center text-gray-500 py-12">No expenses recorded for this period.</p>
            ) : (
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Date</TableHead><TableHead>Category</TableHead><TableHead>Description</TableHead>
                  <TableHead>Paid to</TableHead><TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead><TableHead />
                </TableRow></TableHeader>
                <TableBody>
                  {shown.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="whitespace-nowrap">{formatDate(e.date)}</TableCell>
                      <TableCell>{e.category_name}</TableCell>
                      <TableCell className="max-w-xs text-sm text-gray-700 whitespace-pre-line">{e.description || '—'}</TableCell>
                      <TableCell className="text-sm">{e.vendor_name || '—'}</TableCell>
                      <TableCell className="text-sm">{e.payment_method_display}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{formatCurrency(Number(e.total_amount))}</TableCell>
                      <TableCell><Badge variant="outline" className={STATUS_STYLE[e.status]}>{e.status_display}</Badge></TableCell>
                      <TableCell>
                        {e.status === 'pending' && (
                          <div className="flex justify-end gap-1">
                            {canApprove && <Button size="sm" variant="ghost" title="Approve" loading={approve.isPending} onClick={() => approve.mutate(e)}><Check className="w-4 h-4 text-green-700" /></Button>}
                            {canApprove && <Button size="sm" variant="ghost" title="Reject" onClick={() => { setReason(''); setRejecting(e) }}><X className="w-4 h-4 text-red-600" /></Button>}
                            <Button size="sm" variant="ghost" title="Remove" onClick={() => remove.mutate(e)}><Trash2 className="w-4 h-4 text-gray-500" /></Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Record expense: {pageTitle}</DialogTitle></DialogHeader>
            <div className="px-7 pb-4 grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                <Input type="date" value={form.date} max={today()} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Amount (₦) *</label>
                <Input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" /></div>
              <div className="col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue placeholder="Choose category" />
                    <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
                  </SelectTrigger>
                </Select></div>
              <div className="col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Diesel for JJJ347YK" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Paid to</label>
                <Input value={form.vendor_name} onChange={(e) => setForm({ ...form, vendor_name: e.target.value })} placeholder="Optional" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Payment method</label>
                <Select value={form.payment_method} onValueChange={(v) => setForm({ ...form, payment_method: v })}>
                  <SelectTrigger><SelectValue />
                    <SelectContent>{(activityType.endsWith('_retail') ? STATION_METHODS : PAYMENT_METHODS).map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                  </SelectTrigger>
                </Select></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button disabled={!canSave} loading={create.isPending} onClick={() => create.mutate()}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Reject expense</DialogTitle></DialogHeader>
            <div className="px-7 pb-4">
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (the unit will see it)" />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
              <Button disabled={!reason.trim()} loading={reject.isPending} onClick={() => reject.mutate()}>Reject</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
