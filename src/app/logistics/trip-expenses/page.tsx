'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { logisticsApi, TripExpense, Trip } from '@/lib/logistics-api'
import { fetchAllPages } from '@/lib/fetchAllPages'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Label } from '@/components/ui/Label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/Toast'
import { Plus, Receipt, Loader2, Search, Pencil, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { FleetPeriodBar, useFleetPeriod } from '@/components/logistics/FleetPeriodBar'

// What a trip costs, as the fleet records it. Repairs belong to the truck (Maintenance) and the
// drivers' salary / bonus to Salaries & other expenses, not to a trip.
const EXPENSE_TYPES = [
  { value: 'fuel', label: 'Fuelling' },
  { value: 'feeding', label: 'Feeding' },
  { value: 'admin_charges', label: 'Admin charges' },
  { value: 'other', label: 'Other' },
]


export default function TripExpensesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<TripExpense | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [expenseForm, setExpenseForm] = useState({
    trip: '',
    expense_type: '',
    amount: '',
    description: '',
    receipt_number: '',
    date: format(new Date(), 'yyyy-MM-dd'),
  })

  const queryClient = useQueryClient()
  const { addToast } = useToast()

  // Trips an expense can belong to (newest first; cancelled ones left out)
  const fp = useFleetPeriod()
  const { data: tripsData } = useQuery({
    queryKey: ['trips', 'for-expenses', fp.params],
    queryFn: () => fetchAllPages<Trip>('logistics/trips/', { ...fp.params, ordering: '-trip_date' }),
  })
  const tripsList = (tripsData || []).filter(t => t.status !== 'cancelled')

  // Fetch expenses
  const { data: expensesData, isLoading } = useQuery({
    queryKey: ['trip-expenses', searchTerm, fp.params],
    queryFn: () => logisticsApi.getTripExpenses({ ...fp.params, search: searchTerm, page_size: 1000, ordering: '-date' }),
  })

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: Partial<TripExpense>) => logisticsApi.createTripExpense(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip-expenses'] })
      queryClient.invalidateQueries({ queryKey: ['trips'] })
      addToast({ type: 'success', title: 'Success', message: 'Expense recorded successfully!' })
      setIsDialogOpen(false)
      resetForm()
    },
    onError: (error: any) => {
      addToast({ type: 'error', title: 'Error', message: error?.detail || error?.message || 'Failed to record expense' })
    },
  })

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<TripExpense> }) =>
      logisticsApi.updateTripExpense(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip-expenses'] })
      queryClient.invalidateQueries({ queryKey: ['trips'] })
      addToast({ type: 'success', title: 'Success', message: 'Expense updated successfully!' })
      setIsDialogOpen(false)
      setEditingExpense(null)
      resetForm()
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => logisticsApi.deleteTripExpense(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip-expenses'] })
      queryClient.invalidateQueries({ queryKey: ['trips'] })
      addToast({ type: 'success', title: 'Success', message: 'Expense deleted successfully!' })
    },
  })

  const resetForm = () => {
    setExpenseForm({
      trip: '',
      expense_type: '',
      amount: '',
      description: '',
      receipt_number: '',
      date: format(new Date(), 'yyyy-MM-dd'),
    })
    setEditingExpense(null)
  }

  const handleSubmit = () => {
    if (!expenseForm.trip || !expenseForm.expense_type || !expenseForm.amount || !expenseForm.date) {
      addToast({ type: 'error', title: 'Error', message: 'Please fill in all required fields' })
      return
    }

    const expenseData: Partial<TripExpense> = {
      trip: parseInt(expenseForm.trip),
      expense_type: expenseForm.expense_type as TripExpense['expense_type'],
      amount: expenseForm.amount,
      description: expenseForm.description,
      receipt_number: expenseForm.receipt_number,
      date: expenseForm.date,
    }

    if (editingExpense) {
      updateMutation.mutate({ id: editingExpense.id, data: expenseData })
    } else {
      createMutation.mutate(expenseData)
    }
  }

  const handleEdit = (expense: TripExpense) => {
    setEditingExpense(expense)
    setExpenseForm({
      trip: expense.trip.toString(),
      expense_type: expense.expense_type,
      amount: expense.amount,
      description: expense.description,
      receipt_number: expense.receipt_number,
      date: expense.date,
    })
    setIsDialogOpen(true)
  }

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this expense?')) {
      deleteMutation.mutate(id)
    }
  }

  const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(num)
  }

  const expenses = expensesData?.results || []

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Trip Expenses</h1>
            <p className="text-sm text-slate-600 mt-1">Fuelling, feeding, admin charges and other costs of each trip: {fp.label}</p>
          </div>
          <div className="ml-auto mr-2"><FleetPeriodBar fp={fp} /></div>
          <Button
            className="bg-[#780E20] hover:bg-[#9a1a30]"
            onClick={() => {
              resetForm()
              setIsDialogOpen(true)
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Record Expense
          </Button>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editingExpense ? 'Edit Expense' : 'Record New Expense'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 px-7 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Trip *</Label>
                    <Select value={expenseForm.trip} onValueChange={(value) => setExpenseForm({ ...expenseForm, trip: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose trip" />
                      </SelectTrigger>
                      <SelectContent>
                        {tripsList.length === 0 ? (
                          <div className="p-2 text-xs text-slate-500">No trips yet. Create one under Trip Management.</div>
                        ) : tripsList.map(t => (
                          <SelectItem key={t.id} value={t.id.toString()}>
                            {t.trip_number} · {t.vehicle_registration} · {t.origin_state || t.origin} → {t.destination_state || t.destination}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Expense Type *</Label>
                    <Select value={expenseForm.expense_type} onValueChange={(value) => setExpenseForm({ ...expenseForm, expense_type: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPENSE_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Amount (₦) *</Label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={expenseForm.amount}
                      onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Date *</Label>
                    <Input
                      type="date"
                      value={expenseForm.date}
                      onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label>Receipt Number</Label>
                  <Input
                    placeholder="Optional"
                    value={expenseForm.receipt_number}
                    onChange={(e) => setExpenseForm({ ...expenseForm, receipt_number: e.target.value })}
                  />
                </div>

                <div>
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Add notes..."
                    value={expenseForm.description}
                    onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="bg-[#780E20] hover:bg-[#9a1a30]"
                  >
                    {(createMutation.isPending || updateMutation.isPending) && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    {editingExpense ? 'Update' : 'Record'} Expense
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

        {/* Totals by kind */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[...EXPENSE_TYPES.map(t => [t.label, expenses.filter(e => e.expense_type === t.value)] as const),
            ['Older kinds', expenses.filter(e => !EXPENSE_TYPES.some(t => t.value === e.expense_type))] as const]
            .filter(([, rows], i) => i < 4 || rows.length > 0)
            .map(([label, rows]) => (
              <div key={label} className="rounded-xl bg-white p-4 ring-1 ring-slate-200/70">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-lg font-bold tabular-nums">{formatCurrency(rows.reduce((s, e) => s + Number(e.amount), 0))}</p>
                <p className="text-xs text-slate-400">{rows.length} {rows.length === 1 ? 'line' : 'lines'}</p>
              </div>
            ))}
        </div>

        {/* Search */}
        <Card>
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Search by trip number, receipt number..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Expenses Table */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <CardTitle>All Trip Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Trip</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Receipt #</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Recorded By</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12">
                        <div className="text-slate-400">
                          <Receipt className="w-12 h-12 mx-auto mb-2" />
                          <p className="text-sm">No expenses recorded yet</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    expenses.map((expense) => (
                      <TableRow key={expense.id}>
                        <TableCell>{format(new Date(expense.date), 'MMM dd, yyyy')}</TableCell>
                        <TableCell>
                          <span className="font-mono text-xs">{expense.trip_number}</span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                            {expense.expense_type_display}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-semibold text-red-600">
                          {formatCurrency(expense.amount)}
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-slate-500">{expense.receipt_number || '-'}</span>
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-xs text-slate-600">
                          {expense.description || '-'}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">{expense.recorded_by_name}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(expense)}
                            >
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(expense.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
