'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import {
  Route,
  ArrowLeft,
  Truck,
  MapPin,
  ArrowRight,
  DollarSign,
  Calendar,
  Package,
  Plus,
  Edit2,
  Trash2,
  FileText,
  AlertCircle,
  CheckCircle,
  TrendingUp,
} from 'lucide-react'

interface TripDetails {
  id: number
  trip_number: string
  truck_registration: string
  truck_id: number
  product_type: string
  origin_state: string
  destination_state: string
  volume_liters: number
  rate_per_liter: number
  total_revenue: number
  trip_date: string
  driver_name: string
  status: 'draft' | 'in-transit' | 'completed'
  created_at: string
}

interface TripExpense {
  id: number
  expense_type: string
  amount: number
  description: string
  receipt_number: string
  created_at: string
}

// Mock data
const mockTrip: TripDetails = {
  id: 1,
  trip_number: 'TRP-2024-001',
  truck_registration: 'ABC-123-XY',
  truck_id: 1,
  product_type: 'AGO',
  origin_state: 'Lagos',
  destination_state: 'Taraba',
  volume_liters: 45000,
  rate_per_liter: 19,
  total_revenue: 855000,
  trip_date: '2024-04-15',
  driver_name: 'John Okafor',
  status: 'completed',
  created_at: '2024-04-10T10:00:00Z',
}

const mockExpenses: TripExpense[] = [
  {
    id: 1,
    expense_type: 'Fuel',
    amount: 180000,
    description: 'Diesel for trip to Taraba',
    receipt_number: 'RCP-001',
    created_at: '2024-04-15T14:00:00Z',
  },
  {
    id: 2,
    expense_type: 'Driver Allowance',
    amount: 50000,
    description: 'Allowance for driver',
    receipt_number: 'RCP-002',
    created_at: '2024-04-15T15:00:00Z',
  },
  {
    id: 3,
    expense_type: 'Tolls & Levies',
    amount: 35000,
    description: 'Road tolls and levies',
    receipt_number: 'RCP-003',
    created_at: '2024-04-15T16:00:00Z',
  },
  {
    id: 4,
    expense_type: 'Maintenance',
    amount: 55000,
    description: 'Tire replacement and servicing',
    receipt_number: 'RCP-004',
    created_at: '2024-04-16T10:00:00Z',
  },
]

const expenseTypes = [
  'Fuel',
  'Driver Allowance',
  'Tolls & Levies',
  'Maintenance',
  'Repairs',
  'Parking',
  'Loading Fees',
  'Security',
  'Other',
]

const emptyExpenseForm = {
  expense_type: '',
  amount: 0,
  description: '',
  receipt_number: '',
}

export default function TripDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { addToast } = useToast()
  const [trip] = useState(mockTrip)
  const [expenses, setExpenses] = useState(mockExpenses)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<TripExpense | null>(null)
  const [deletingExpense, setDeletingExpense] = useState<TripExpense | null>(null)
  const [expenseForm, setExpenseForm] = useState(emptyExpenseForm)

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)
  const netProfit = trip.total_revenue - totalExpenses
  const profitMargin = ((netProfit / trip.total_revenue) * 100).toFixed(1)

  const handleAddExpense = () => {
    setEditingExpense(null)
    setExpenseForm(emptyExpenseForm)
    setDialogOpen(true)
  }

  const handleEditExpense = (expense: TripExpense) => {
    setEditingExpense(expense)
    setExpenseForm({
      expense_type: expense.expense_type,
      amount: expense.amount,
      description: expense.description,
      receipt_number: expense.receipt_number,
    })
    setDialogOpen(true)
  }

  const handleSubmitExpense = () => {
    if (editingExpense) {
      // Update existing expense
      setExpenses(prev => prev.map(e =>
        e.id === editingExpense.id
          ? {
              ...e,
              expense_type: expenseForm.expense_type,
              amount: expenseForm.amount,
              description: expenseForm.description,
              receipt_number: expenseForm.receipt_number,
            }
          : e
      ))
      addToast({ type: 'success', title: 'Success', message: 'Expense updated successfully!' })
    } else {
      // Add new expense
      const newExpense: TripExpense = {
        id: Math.max(...expenses.map(e => e.id)) + 1,
        ...expenseForm,
        created_at: new Date().toISOString(),
      }
      setExpenses([...expenses, newExpense])
      addToast({ type: 'success', title: 'Success', message: 'Expense added successfully!' })
    }
    setDialogOpen(false)
    setExpenseForm(emptyExpenseForm)
    setEditingExpense(null)
  }

  const handleDeleteClick = (expense: TripExpense) => {
    setDeletingExpense(expense)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = () => {
    if (deletingExpense) {
      setExpenses(prev => prev.filter(e => e.id !== deletingExpense.id))
      addToast({ type: 'success', title: 'Success', message: 'Expense deleted successfully!' })
      setDeleteDialogOpen(false)
      setDeletingExpense(null)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-600'
      case 'in-transit':
        return 'bg-blue-600'
      case 'draft':
        return 'bg-gray-500'
      default:
        return 'bg-gray-500'
    }
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{trip.trip_number}</h1>
              <p className="text-sm text-slate-600 mt-1">Trip Details & Expenses</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="default" className={getStatusColor(trip.status)}>
              {trip.status.replace('-', ' ').toUpperCase()}
            </Badge>
            {trip.status === 'completed' && (
              <Badge variant="default" className="bg-[#164E20]">
                <CheckCircle className="w-3 h-3 mr-1" />
                Trip Completed
              </Badge>
            )}
          </div>
        </div>

        {/* Trip Summary Card */}
        <Card className="border-2 border-[#780E20]">
          <CardHeader className="bg-gradient-to-r from-[#780E20] to-[#9a1a30] text-white">
            <CardTitle className="flex items-center gap-2">
              <Route className="w-5 h-5" />
              Trip Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Route Info */}
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1">Truck</p>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-slate-400" />
                    <p className="text-sm font-semibold text-slate-900">{trip.truck_registration}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1">Route</p>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium">{trip.origin_state}</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium">{trip.destination_state}</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1">Product & Volume</p>
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-slate-400" />
                    <p className="text-sm font-semibold text-slate-900">
                      {trip.product_type} - {trip.volume_liters.toLocaleString()}L
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1">Driver</p>
                  <p className="text-sm font-semibold text-slate-900">{trip.driver_name}</p>
                </div>
              </div>

              {/* Financial Info */}
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1">Rate per Liter</p>
                  <p className="text-2xl font-bold text-[#780E20]">{formatCurrency(trip.rate_per_liter)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1">Total Revenue</p>
                  <p className="text-2xl font-bold text-slate-900">{formatCurrency(trip.total_revenue)}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {trip.volume_liters.toLocaleString()}L × {formatCurrency(trip.rate_per_liter)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1">Trip Date</p>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <p className="text-sm font-medium text-slate-900">
                      {new Date(trip.trip_date).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Profit Summary */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-lg border border-green-200">
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-slate-600">Total Expenses</p>
                    <p className="text-xl font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
                  </div>
                  <div className="pt-3 border-t border-green-200">
                    <p className="text-xs font-medium text-slate-600">Net Profit</p>
                    <p className="text-3xl font-bold text-green-600">{formatCurrency(netProfit)}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge
                        variant="default"
                        className={parseFloat(profitMargin) >= 50 ? 'bg-green-600' : 'bg-amber-600'}
                      >
                        {profitMargin}% Margin
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Expenses Section */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Trip Expenses</CardTitle>
                <p className="text-sm text-slate-600 mt-1">{expenses.length} expense(s) recorded</p>
              </div>
              <Button onClick={handleAddExpense} className="bg-[#780E20] hover:bg-[#9a1a30]">
                <Plus className="w-4 h-4 mr-2" />
                Add Expense
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {expenses.length === 0 ? (
              <div className="py-12 text-center">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600">No expenses recorded yet</p>
                <p className="text-sm text-slate-500 mt-1">Add expenses to track trip profitability</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Expense Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Receipt #</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expenses.map((expense) => (
                      <TableRow key={expense.id}>
                        <TableCell>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                            {expense.expense_type}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <p className="text-sm text-slate-700 truncate">{expense.description}</p>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-xs text-slate-600">
                            <FileText className="w-3 h-3" />
                            {expense.receipt_number}
                          </div>
                        </TableCell>
                        <TableCell className="font-bold text-red-600">
                          {formatCurrency(expense.amount)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-xs text-slate-600">
                            <Calendar className="w-3 h-3" />
                            {new Date(expense.created_at).toLocaleDateString('en-GB')}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => handleEditExpense(expense)}>
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteClick(expense)}>
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Totals */}
                <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-700">Total Expenses</p>
                      <p className="text-xs text-slate-500 mt-0.5">{expenses.length} item(s)</p>
                    </div>
                    <p className="text-2xl font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Add/Edit Expense Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingExpense ? 'Edit Expense' : 'Add Trip Expense'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Expense Type <span className="text-red-500">*</span>
                </label>
                <Select
                  value={expenseForm.expense_type}
                  onValueChange={(v) => setExpenseForm({ ...expenseForm, expense_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select expense type" />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount (₦) <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  placeholder="50000"
                  value={expenseForm.amount || ''}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: parseFloat(e.target.value) })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="Enter expense description"
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Receipt Number
                </label>
                <Input
                  placeholder="RCP-001"
                  value={expenseForm.receipt_number}
                  onChange={(e) => setExpenseForm({ ...expenseForm, receipt_number: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmitExpense} className="bg-[#780E20] hover:bg-[#9a1a30]">
                {editingExpense ? 'Update Expense' : 'Add Expense'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Delete Expense</DialogTitle>
            </DialogHeader>
            <div className="px-6 py-4">
              <p className="text-sm text-slate-600">
                Are you sure you want to delete the expense{' '}
                <span className="font-semibold">{deletingExpense?.expense_type}</span> for{' '}
                <span className="font-semibold">{deletingExpense && formatCurrency(deletingExpense.amount)}</span>?
                This action cannot be undone.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleDeleteConfirm} className="bg-red-600 hover:bg-red-700">
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
