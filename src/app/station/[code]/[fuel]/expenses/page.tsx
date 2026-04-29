'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import stationApi, { StationExpense } from '@/lib/station-api'
import {
  Fuel,
  Flame,
  Droplets,
  Plus,
  DollarSign,
  Edit,
  Trash2,
  CheckCircle,
  Clock,
  XCircle,
  FileText,
  Loader2,
  CheckCheck,
  Ban,
} from 'lucide-react'

const FUEL_ICONS: Record<string, any> = {
  pms: Fuel,
  ago: Fuel,
  lpg: Flame,
  dpk: Droplets,
}

const FUEL_NAMES: Record<string, string> = {
  pms: 'PMS (Petrol)',
  ago: 'AGO (Diesel)',
  lpg: 'LPG (Gas)',
  dpk: 'DPK (Kerosene)',
}

const FUEL_COLORS: Record<string, string> = {
  pms: 'from-[#164E20] to-[#1a5f28]',
  ago: 'from-[#D6892E] to-[#c47a24]',
  lpg: 'from-[#3b82f6] to-[#2563eb]',
  dpk: 'from-[#780E20] to-[#9a1a30]',
}

const EXPENSE_CATEGORIES = [
  { value: 'utilities', label: 'Utilities (Power, Water)', color: 'bg-blue-100 text-blue-700' },
  { value: 'maintenance', label: 'Maintenance & Repairs', color: 'bg-orange-100 text-orange-700' },
  { value: 'salaries', label: 'Salaries & Wages', color: 'bg-purple-100 text-purple-700' },
  { value: 'supplies', label: 'Office Supplies', color: 'bg-gray-100 text-gray-700' },
  { value: 'fuel', label: 'Fuel & Transportation', color: 'bg-green-100 text-green-700' },
  { value: 'security', label: 'Security Services', color: 'bg-red-100 text-red-700' },
  { value: 'cleaning', label: 'Cleaning Services', color: 'bg-teal-100 text-teal-700' },
  { value: 'other', label: 'Other Expenses', color: 'bg-yellow-100 text-yellow-700' },
]

export default function ExpensesPage() {
  const params = useParams()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingExpense, setEditingExpense] = useState<StationExpense | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const FuelIcon = FUEL_ICONS[fuelType.toLowerCase()] || Fuel
  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const fuelColor = FUEL_COLORS[fuelType.toLowerCase()] || 'from-gray-600 to-gray-700'

  // Get station ID
  const { data: stationsData } = useQuery({
    queryKey: ['stations', stationCode],
    queryFn: () => stationApi.getStations({ station_code: stationCode }),
  })

  const stationId = stationsData?.results?.[0]?.id

  // Fetch expenses
  const { data: expensesData, isLoading: expensesLoading } = useQuery({
    queryKey: ['expenses', stationId, selectedCategory],
    queryFn: () =>
      stationApi.getExpenses({
        station: stationId,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        ordering: '-date',
        page_size: 100,
      }),
    enabled: !!stationId,
  })

  const expenses = expensesData?.results || []

  // Calculate stats
  const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0)
  const approvedExpenses = expenses
    .filter((e) => e.status === 'approved' || e.status === 'paid')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0)
  const pendingExpenses = expenses
    .filter((e) => e.status === 'pending')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0)
  const expenseCount = expenses.length

  // Form state
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    expense_type: 'direct' as 'direct' | 'memo',
    category: '',
    description: '',
    amount: '',
    receipt_number: '',
    memo_reference: '',
    payment_method: '',
    remarks: '',
  })

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: Partial<StationExpense>) => stationApi.createExpense(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      toast.success('Expense recorded successfully')
      setShowForm(false)
      setFormData({
        date: new Date().toISOString().split('T')[0],
        expense_type: 'direct',
        category: '',
        description: '',
        amount: '',
        receipt_number: '',
        memo_reference: '',
        payment_method: '',
        remarks: '',
      })
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to record expense')
    },
  })

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<StationExpense> }) =>
      stationApi.updateExpense(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      toast.success('Expense updated successfully')
      setEditingExpense(null)
      setShowForm(false)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to update expense')
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => stationApi.deleteExpense(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      toast.success('Expense deleted successfully')
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to delete expense')
    },
  })

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: (id: number) => stationApi.approveExpense(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      toast.success('Expense approved successfully')
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to approve expense')
    },
  })

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: ({ id, remarks }: { id: number; remarks: string }) =>
      stationApi.rejectExpense(id, remarks),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      toast.success('Expense rejected')
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to reject expense')
    },
  })

  // Mark as paid mutation
  const markPaidMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number
      data: { payment_method?: string; payment_date?: string; payment_reference?: string }
    }) => stationApi.markExpensePaid(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      toast.success('Expense marked as paid')
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to mark expense as paid')
    },
  })

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const submitData = {
      station: stationId,
      expense_type: formData.expense_type,
      category: formData.category,
      description: formData.description,
      amount: formData.amount,
      date: formData.date,
      receipt_number: formData.receipt_number,
      memo_reference: formData.memo_reference,
      payment_method: formData.payment_method,
      remarks: formData.remarks,
    }

    if (editingExpense) {
      updateMutation.mutate({ id: editingExpense.id, data: submitData })
    } else {
      createMutation.mutate(submitData)
    }
  }

  const handleEdit = (expense: StationExpense) => {
    setEditingExpense(expense)
    setFormData({
      date: expense.date,
      expense_type: expense.expense_type,
      category: expense.category,
      description: expense.description,
      amount: expense.amount,
      receipt_number: expense.receipt_number || '',
      memo_reference: expense.memo_reference || '',
      payment_method: expense.payment_method || '',
      remarks: expense.remarks || '',
    })
    setShowForm(true)
  }

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this expense?')) {
      deleteMutation.mutate(id)
    }
  }

  const handleApprove = (id: number) => {
    if (confirm('Are you sure you want to approve this expense?')) {
      approveMutation.mutate(id)
    }
  }

  const handleReject = (id: number) => {
    const remarks = prompt('Enter rejection remarks:')
    if (remarks) {
      rejectMutation.mutate({ id, remarks })
    }
  }

  const handleMarkPaid = (id: number) => {
    const paymentMethod = prompt('Enter payment method (cash/bank_transfer/cheque):')
    const paymentDate = prompt('Enter payment date (YYYY-MM-DD):')
    const paymentReference = prompt('Enter payment reference (optional):')

    if (paymentMethod && paymentDate) {
      markPaidMutation.mutate({
        id,
        data: {
          payment_method: paymentMethod,
          payment_date: paymentDate,
          payment_reference: paymentReference || undefined,
        },
      })
    }
  }

  if (expensesLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-lg bg-gradient-to-r ${fuelColor}`}>
              <FuelIcon className="w-8 h-8 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold text-gray-900">Expenses</h1>
              </div>
              <p className="text-gray-600 mt-1">
                {stationCode} • {fuelName}
              </p>
            </div>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4 mr-2" />
            New Expense
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Expenses</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{totalExpenses.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Approved</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{approvedExpenses.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{pendingExpenses.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Records</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{expenseCount}</p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* New Expense Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>
                {editingExpense ? 'Edit Expense' : 'Record New Expense'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expense Type
                  </label>
                  <select
                    value={formData.expense_type}
                    onChange={(e) =>
                      setFormData({ ...formData, expense_type: e.target.value as 'direct' | 'memo' })
                    }
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="direct">Direct Station Expense</option>
                    <option value="memo">Memo-Based Expense</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Direct expenses are auto-approved, memo-based require approval
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select category</option>
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                {formData.expense_type === 'memo' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Memo Reference *
                    </label>
                    <input
                      type="text"
                      value={formData.memo_reference}
                      onChange={(e) => setFormData({ ...formData, memo_reference: e.target.value })}
                      required={formData.expense_type === 'memo'}
                      placeholder="e.g., MEMO-2026-04-015"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                    placeholder="Enter expense description"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount (₦)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Receipt Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.receipt_number}
                    onChange={(e) => setFormData({ ...formData, receipt_number: e.target.value })}
                    placeholder="e.g., RCP-2026-001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Method
                  </label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select method</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                    <option value="pos">POS</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Remarks (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    placeholder="Add any additional notes"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowForm(false)
                      setEditingExpense(null)
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                  >
                    {createMutation.isPending || updateMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : editingExpense ? (
                      'Update Expense'
                    ) : (
                      'Save Expense'
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Expenses Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Expense Records</CardTitle>
              <div className="flex items-center gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Categories</option>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                      Date
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                      Type
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                      Category
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                      Description
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                      Amount
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                      Ref/Memo
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                      Status
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-gray-500">
                        No expenses found
                      </td>
                    </tr>
                  ) : (
                    expenses.map((expense) => {
                      const category = EXPENSE_CATEGORIES.find((c) => c.value === expense.category)

                      return (
                        <tr key={expense.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div>{expense.date}</div>
                            <div className="text-xs text-gray-500">
                              By {expense.recorded_by_name}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <Badge
                              variant={
                                expense.expense_type === 'direct' ? 'default' : 'secondary'
                              }
                              className="capitalize"
                            >
                              {expense.expense_type_display}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${category?.color}`}
                            >
                              {expense.category_display}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div>{expense.description}</div>
                            {expense.remarks && (
                              <div className="text-xs text-gray-500 italic mt-1">
                                {expense.remarks}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                            ₦{parseFloat(expense.amount).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600">
                            {expense.is_memo_based && expense.memo_reference ? (
                              <div>
                                <div className="font-medium text-blue-600">
                                  {expense.memo_reference}
                                </div>
                                {expense.receipt_number && (
                                  <div className="text-xs text-gray-500">
                                    {expense.receipt_number}
                                  </div>
                                )}
                              </div>
                            ) : (
                              expense.receipt_number || '-'
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <Badge
                                variant={
                                  expense.status === 'approved' || expense.status === 'paid'
                                    ? 'default'
                                    : expense.status === 'rejected'
                                    ? 'destructive'
                                    : 'secondary'
                                }
                                className="capitalize"
                              >
                                {expense.status === 'approved' && (
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                )}
                                {expense.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                                {expense.status === 'rejected' && <XCircle className="w-3 h-3 mr-1" />}
                                {expense.status === 'paid' && <CheckCheck className="w-3 h-3 mr-1" />}
                                {expense.status_display}
                              </Badge>
                              {expense.approved_by_name && (
                                <div className="text-xs text-gray-500">
                                  By {expense.approved_by_name}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              {expense.status === 'pending' && (
                                <>
                                  <button
                                    onClick={() => handleApprove(expense.id)}
                                    className="p-1 hover:bg-green-100 rounded"
                                    title="Approve"
                                  >
                                    <CheckCircle className="w-4 h-4 text-green-600" />
                                  </button>
                                  <button
                                    onClick={() => handleReject(expense.id)}
                                    className="p-1 hover:bg-red-100 rounded"
                                    title="Reject"
                                  >
                                    <Ban className="w-4 h-4 text-red-600" />
                                  </button>
                                </>
                              )}
                              {expense.status === 'approved' && (
                                <button
                                  onClick={() => handleMarkPaid(expense.id)}
                                  className="p-1 hover:bg-blue-100 rounded"
                                  title="Mark as Paid"
                                >
                                  <CheckCheck className="w-4 h-4 text-blue-600" />
                                </button>
                              )}
                              <button
                                onClick={() => handleEdit(expense)}
                                className="p-1 hover:bg-gray-200 rounded"
                              >
                                <Edit className="w-4 h-4 text-gray-600" />
                              </button>
                              <button
                                onClick={() => handleDelete(expense.id)}
                                className="p-1 hover:bg-red-100 rounded"
                                disabled={deleteMutation.isPending}
                              >
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
                {expenses.length > 0 && (
                  <tfoot className="bg-gray-50">
                    <tr className="font-semibold">
                      <td colSpan={4} className="py-3 px-4 text-sm text-gray-900">
                        Total
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 text-right">
                        ₦
                        {expenses
                          .reduce((sum, e) => sum + parseFloat(e.amount), 0)
                          .toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </td>
                      <td colSpan={3} className="py-3 px-4"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
