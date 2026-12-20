'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { logisticsApi, TripExpense } from '@/lib/logistics-api'
import {
  Route,
  ArrowLeft,
  Truck,
  MapPin,
  ArrowRight,
  Calendar,
  Package,
  Plus,
  Edit2,
  Trash2,
  FileText,
  AlertCircle,
  CheckCircle,
  TrendingUp,
  Loader2,
  PlayCircle,
  XCircle,
  User,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

const EXPENSE_TYPES: { value: TripExpense['expense_type']; label: string }[] = [
  { value: 'fuel', label: 'Fuel' },
  { value: 'driver_allowance', label: 'Driver Allowance' },
  { value: 'tolls_levies', label: 'Tolls & Levies' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'other', label: 'Other' },
]

const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-gray-500', 'in-transit': 'bg-blue-600', completed: 'bg-green-600', cancelled: 'bg-red-600',
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const naira = (v: string | number | null | undefined) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 0 }).format(Number(v) || 0)

const emptyForm = { expense_type: '' as string, amount: '', description: '', receipt_number: '', date: '' }

export default function TripDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = Number(params.id)
  const qc = useQueryClient()
  const { addToast } = useToast()
  const fail = (e: any, fallback: string) => addToast({ type: 'error', title: 'Not done', message: e?.detail || e?.message || fallback })

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<TripExpense | null>(null)
  const [deleting, setDeleting] = useState<TripExpense | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [form, setForm] = useState(emptyForm)

  const { data: trip, isLoading, isError } = useQuery({
    queryKey: ['trip', id],
    queryFn: () => logisticsApi.getTrip(id),
    enabled: !!id,
  })
  const { data: expensesPage } = useQuery({
    queryKey: ['trip-expenses', 'trip', id],
    queryFn: () => logisticsApi.getTripExpenses({ trip: id, page_size: 200 }),
    enabled: !!id,
  })
  const expenses = expensesPage?.results || []

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['trip', id] })
    qc.invalidateQueries({ queryKey: ['trip-expenses'] })
    qc.invalidateQueries({ queryKey: ['trips'] })
  }

  const saveExpense = useMutation({
    mutationFn: () => {
      const body = { trip: id, expense_type: form.expense_type as TripExpense['expense_type'], amount: form.amount,
                     description: form.description, receipt_number: form.receipt_number, date: form.date || today() }
      return editing ? logisticsApi.updateTripExpense(editing.id, body) : logisticsApi.createTripExpense(body)
    },
    onSuccess: () => {
      refresh(); setDialogOpen(false); setEditing(null); setForm(emptyForm)
      addToast({ type: 'success', title: 'Saved', message: editing ? 'Expense updated' : 'Expense added' })
    },
    onError: (e: any) => fail(e, 'Could not save the expense'),
  })
  const removeExpense = useMutation({
    mutationFn: (eid: number) => logisticsApi.deleteTripExpense(eid),
    onSuccess: () => { refresh(); setDeleting(null); addToast({ type: 'success', title: 'Removed', message: 'Expense removed' }) },
    onError: (e: any) => fail(e, 'Could not remove the expense'),
  })
  const move = useMutation({
    mutationFn: (to: 'in-transit' | 'completed' | 'cancelled') =>
      to === 'completed' ? logisticsApi.completeTrip(id)
        : to === 'cancelled' ? logisticsApi.cancelTrip(id, cancelReason)
          : logisticsApi.updateTripStatus(id, to),
    onSuccess: () => { refresh(); setCancelOpen(false); setCancelReason('') },
    onError: (e: any) => fail(e, 'Could not change the trip status'),
  })

  if (isLoading) {
    return <AppLayout><div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div></AppLayout>
  }
  if (isError || !trip) {
    return (
      <AppLayout>
        <div className="p-6 space-y-4">
          <Button variant="outline" onClick={() => router.push('/logistics/trips')}><ArrowLeft className="w-4 h-4 mr-2" />Trips</Button>
          <Card><CardContent className="py-10 text-center text-slate-600">This trip could not be found.</CardContent></Card>
        </div>
      </AppLayout>
    )
  }

  const revenue = Number(trip.total_revenue) || 0
  const totalExpenses = Number(trip.total_expenses) || 0
  const netProfit = Number(trip.net_profit) || 0
  const margin = revenue ? ((netProfit / revenue) * 100).toFixed(1) : '0.0'
  const open = trip.status === 'draft' || trip.status === 'in-transit'
  const unit = trip.quantity_unit === 'tonnes' ? 't' : 'L'

  const startEdit = (e: TripExpense) => {
    setEditing(e)
    setForm({ expense_type: e.expense_type, amount: String(Number(e.amount)), description: e.description || '',
              receipt_number: e.receipt_number || '', date: e.date })
    setDialogOpen(true)
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.push('/logistics/trips')}>
              <ArrowLeft className="w-4 h-4 mr-2" />Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{trip.trip_number}</h1>
              <p className="text-sm text-slate-600 mt-1">
                Hauled for {trip.business_entity === 'AYM-SHAFA' ? 'AYM-SHAFA Holdings' : 'Bayscom Energy'}
                {trip.waybill_number ? ` · Waybill ${trip.waybill_number}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="default" className={STATUS_STYLE[trip.status] || 'bg-gray-500'}>
              {trip.status.replace('-', ' ').toUpperCase()}
            </Badge>
            {trip.status === 'draft' && (
              <Button size="sm" onClick={() => move.mutate('in-transit')} disabled={move.isPending}>
                <PlayCircle className="w-4 h-4 mr-1" />Truck has left
              </Button>
            )}
            {open && (
              <Button size="sm" className="bg-[#164E20] hover:bg-[#0f3a17]" onClick={() => move.mutate('completed')} disabled={move.isPending}>
                <CheckCircle className="w-4 h-4 mr-1" />Delivered
              </Button>
            )}
            {open && (
              <Button size="sm" variant="outline" onClick={() => setCancelOpen(true)}>
                <XCircle className="w-4 h-4 mr-1" />Cancel trip
              </Button>
            )}
          </div>
        </div>

        {/* Trip Summary */}
        <Card className="border-2 border-[#780E20]">
          <CardHeader className="bg-gradient-to-r from-[#780E20] to-[#9a1a30] text-white">
            <CardTitle className="flex items-center gap-2"><Route className="w-5 h-5" />Trip Summary</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500">Truck</p>
                  <p className="font-semibold flex items-center gap-2"><Truck className="w-4 h-4 text-[#780E20]" />{trip.vehicle_registration}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Route</p>
                  <p className="font-semibold flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#780E20]" />{trip.origin_state || trip.origin}
                    <ArrowRight className="w-4 h-4 text-slate-400" />{trip.destination_state || trip.destination}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Product &amp; quantity</p>
                  <p className="font-semibold flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#780E20]" />
                    {trip.product_name || trip.product_code || '—'} · {Number(trip.volume_liters).toLocaleString()}{unit}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Driver</p>
                  <p className="font-semibold flex items-center gap-2">
                    <User className="w-4 h-4 text-[#780E20]" />{trip.driver_name || '—'}
                    {trip.driver_phone ? <span className="text-xs text-slate-500 font-normal">{trip.driver_phone}</span> : null}
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500">Rate</p>
                  <p className="text-xl font-bold text-[#780E20]">{naira(trip.rate_per_liter)}<span className="text-sm text-slate-500">/{unit}</span></p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Trip income</p>
                  <p className="text-2xl font-bold text-slate-900">{naira(revenue)}</p>
                  <p className="text-xs text-slate-500">{Number(trip.volume_liters).toLocaleString()}{unit} × {naira(trip.rate_per_liter)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Trip date</p>
                  <p className="font-semibold flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#780E20]" />
                    {trip.trip_date ? new Date(trip.trip_date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}
                  </p>
                </div>
              </div>
              <div className={`rounded-xl p-5 space-y-3 ${netProfit >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                <div>
                  <p className="text-xs text-slate-600">Total expenses</p>
                  <p className="text-xl font-bold text-red-600">{naira(totalExpenses)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-600">Net profit</p>
                  <p className={`text-3xl font-bold ${netProfit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>{naira(netProfit)}</p>
                </div>
                <Badge variant="default" className={netProfit >= 0 ? 'bg-[#164E20]' : 'bg-red-600'}>
                  <TrendingUp className="w-3 h-3 mr-1" />{margin}% margin
                </Badge>
              </div>
            </div>
            {trip.business_entity === 'AYM-SHAFA' && (
              <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50/50 px-4 py-3 flex flex-wrap items-center gap-6 text-sm">
                <span className="font-semibold text-slate-800">AYM-SHAFA account</span>
                {Number(trip.charged_amount) > 0 ? (
                  <>
                    <span>Charged <b>{naira(trip.charged_amount)}</b></span>
                    <span>Paid <b className="text-green-700">{naira(trip.amount_paid)}</b></span>
                    <span>Owed <b className="text-[#780E20]">{naira(trip.amount_due)}</b></span>
                    <Badge variant="default" className={Number(trip.amount_due) <= 0 ? 'bg-[#164E20]' : Number(trip.amount_paid) > 0 ? 'bg-amber-600' : 'bg-gray-500'}>
                      {Number(trip.amount_due) <= 0 ? 'Paid' : Number(trip.amount_paid) > 0 ? 'Part paid' : 'Unpaid'}
                    </Badge>
                  </>
                ) : (
                  <span className="text-slate-500">Charged to AYM-SHAFA when the trip is delivered.</span>
                )}
              </div>
            )}
            {trip.remarks ? <p className="mt-4 text-sm text-slate-600 whitespace-pre-line">{trip.remarks}</p> : null}
          </CardContent>
        </Card>

        {/* Expenses */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2"><DollarSign className="w-5 h-5" />Trip Expenses</CardTitle>
              <p className="text-sm text-slate-500 mt-1">{expenses.length} expense{expenses.length === 1 ? '' : 's'} recorded</p>
            </div>
            {trip.status !== 'cancelled' && (
              <Button onClick={() => { setEditing(null); setForm({ ...emptyForm, date: trip.trip_date || today() }); setDialogOpen(true) }}>
                <Plus className="w-4 h-4 mr-2" />Add Expense
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {expenses.length === 0 ? (
              <div className="py-10 text-center text-slate-500">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />No expenses recorded for this trip yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Receipt #</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Recorded by</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.map(e => (
                    <TableRow key={e.id}>
                      <TableCell><Badge variant="outline">{e.expense_type_display}</Badge></TableCell>
                      <TableCell className="text-sm">{e.description || '—'}</TableCell>
                      <TableCell className="text-xs font-mono">{e.receipt_number ? <span className="flex items-center gap-1"><FileText className="w-3 h-3" />{e.receipt_number}</span> : '—'}</TableCell>
                      <TableCell className="text-right font-semibold text-red-600">{naira(e.amount)}</TableCell>
                      <TableCell className="text-sm">{e.date}</TableCell>
                      <TableCell className="text-xs text-slate-500">{e.recorded_by_name}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => startEdit(e)}><Edit2 className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleting(e)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-slate-50 font-semibold">
                    <TableCell colSpan={3}>Total</TableCell>
                    <TableCell className="text-right text-red-600">{naira(expenses.reduce((s, e) => s + Number(e.amount), 0))}</TableCell>
                    <TableCell colSpan={3} />
                  </TableRow>
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add / edit expense */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>{editing ? 'Edit expense' : 'Add expense'}</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-4 px-7 pb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                <Select value={form.expense_type} onValueChange={v => setForm({ ...form, expense_type: v })}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    {EXPENSE_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₦) *</label>
                <Input type="number" min="0" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Receipt #</label>
                <Input value={form.receipt_number} onChange={e => setForm({ ...form, receipt_number: e.target.value })} placeholder="Optional" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="e.g. Diesel, Lagos to Abuja" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={() => saveExpense.mutate()}
                      disabled={!form.expense_type || !(Number(form.amount) > 0) || !form.date || saveExpense.isPending}>
                {saveExpense.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : editing ? 'Save' : 'Add expense'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Remove expense */}
        <Dialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Remove expense</DialogTitle></DialogHeader>
            <p className="px-7 pb-4 text-sm text-slate-600">
              Remove the {deleting?.expense_type_display?.toLowerCase()} of {naira(deleting?.amount)} from this trip?
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleting(null)}>Keep it</Button>
              <Button className="bg-red-600 hover:bg-red-700" onClick={() => deleting && removeExpense.mutate(deleting.id)} disabled={removeExpense.isPending}>
                Remove
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Cancel trip */}
        <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Cancel {trip.trip_number}</DialogTitle></DialogHeader>
            <div className="px-7 pb-4 space-y-2">
              <p className="text-sm text-slate-600">A cancelled trip earns nothing and cannot be reopened.</p>
              <Input value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Reason (e.g. customer called off the load)" />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCancelOpen(false)}>Keep trip</Button>
              <Button className="bg-red-600 hover:bg-red-700" onClick={() => move.mutate('cancelled')} disabled={!cancelReason.trim() || move.isPending}>
                Cancel trip
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
