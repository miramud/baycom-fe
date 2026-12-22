'use client'

import { Fragment, useState, useMemo } from 'react'
import { useCan } from '@/lib/permissions'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useQuery } from '@tanstack/react-query'
import { useApiList, useApiCreate, useApiUpdate } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { formatCurrency, formatDate, todayISO } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Plus,
  Search,
  Loader2,
  Receipt,
  CheckCircle,
  Clock,
  Calendar,
  Truck,
  Trash2,
  ChevronDown,
  ChevronUp,
  Upload,
} from 'lucide-react'
import { CsvImportDialog } from '@/components/expenses/CsvImportDialog'

// ── Types ────────────────────────────────────────────────────────────────────

interface ExpenseCategory {
  id: number
  name: string
}

interface Vehicle {
  id: number
  plate_number: string
  vehicle_type: string
  activity: string | null
  status: string
}

interface ExpenseLineItemResponse {
  id: number
  description: string
  unit_cost: number
  quantity: number
  total_amount: number
}

interface ExpenseVehicleResponse {
  id: number
  vehicle: number
  plate_number: string
  line_items: ExpenseLineItemResponse[]
}

interface Expense {
  id: number
  expense_number: string
  category: number
  category_name?: string
  activity: string | null
  activity_display?: string | null
  total_amount: number
  description: string
  date: string
  payment_method: string
  vendor_name: string
  status: string
  vehicle_entries?: ExpenseVehicleResponse[]
  created_at: string
}

// ── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10

const VEHICLE_ACTIVITIES = [
  { value: 'ago_peddling', label: 'AGO Peddling' },
  { value: 'ago_trading', label: 'AGO Trading' },
  { value: 'pms_peddling', label: 'PMS Peddling' },
  { value: 'pms_trading', label: 'PMS Trading' },
  { value: 'dpk_peddling', label: 'DPK Peddling' },
  { value: 'dpk_trading', label: 'DPK Trading' },
  { value: 'lpg_peddling', label: 'LPG Peddling' },
  { value: 'lpg_trading', label: 'LPG Trading' },
  { value: 'lubricant_peddling', label: 'Lubricant Peddling' },
  { value: 'lubricant_trading', label: 'Lubricant Trading' },
  { value: 'general', label: 'General' },
]

const ACTIVITY_MAP = Object.fromEntries(VEHICLE_ACTIVITIES.map(a => [a.value, a.label]))

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'pos', label: 'POS' },
  { value: 'internal_settlement', label: 'Internal settlement' },
]

// ── Form types ───────────────────────────────────────────────────────────────

interface LineItemForm {
  description: string
  unit_cost: string
  quantity: string
}

interface VehicleEntryForm {
  vehicle: string
  line_items: LineItemForm[]
  collapsed: boolean
}

const emptyLineItem = (): LineItemForm => ({
  description: '',
  unit_cost: '',
  quantity: '1',
})

const emptyVehicleEntry = (): VehicleEntryForm => ({
  vehicle: '',
  line_items: [emptyLineItem()],
  collapsed: false,
})

// ── Helpers ──────────────────────────────────────────────────────────────────

const statusBadge = (status: string) => {
  switch (status) {
    case 'pending':
      return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50">Pending</Badge>
    case 'approved':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Approved</Badge>
    case 'rejected':
      return <Badge variant="destructive">Rejected</Badge>
    case 'paid':
      return <Badge variant="default" className="bg-[#164E20]">Paid</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

const activityBadge = (activity: string | null) => {
  if (!activity) return <span className="text-gray-400 text-sm">-</span>
  return (
    <Badge variant="outline" className="border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5 font-medium text-xs">
      {ACTIVITY_MAP[activity] || activity}
    </Badge>
  )
}

// ── Page Component ───────────────────────────────────────────────────────────

export default function ExpensesPage() {
  const { addToast } = useToast()

  // List state
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [expandedExpense, setExpandedExpense] = useState<number | null>(null)

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [formActivity, setFormActivity] = useState('')
  const [formPaymentMethod, setFormPaymentMethod] = useState('cash')
  const [formDescription, setFormDescription] = useState('')
  const [formVendor, setFormVendor] = useState('')
  const [formCategory, setFormCategory] = useState('')
  const [formDate, setFormDate] = useState(todayISO())
  const [vehicleEntries, setVehicleEntries] = useState<VehicleEntryForm[]>([emptyVehicleEntry()])

  // API
  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])

  const { data, isLoading } = useApiList<Expense>('expenses', 'expenses/', params)
  const { data: categoriesData } = useApiList<ExpenseCategory>('expense-categories', 'expense-categories/', { page_size: 100 })
  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles-all', 'all'],
    queryFn: () => fetchAllAsPage<Vehicle>('logistics/vehicles/'),
  })
  const createMutation = useApiCreate<Expense>('expenses/', 'expenses')
  const updateMutation = useApiUpdate<Expense>('expenses/', 'expenses')

  // Auto-computed summary from backend
  const { data: summaryData } = useQuery<{
    total_expenses: number; auto_tracked: number; manual_expenses: number
    by_category: { id: number; name: string; amount: number }[]
  }>({
    queryKey: ['expenses-summary'],
    queryFn: () => api.get('expenses/summary/'),
  })

  const expenses = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const expenseCategories = categoriesData?.results ?? []
  const allVehicles = vehiclesData?.results ?? []

  // Determine if selected category is vehicle expenses
  const selectedCategory = expenseCategories.find(c => String(c.id) === formCategory)
  const isVehicleCategory = selectedCategory?.name?.toLowerCase().includes('vehicle') ?? false

  // Filter vehicles by selected activity
  const filteredVehicles = useMemo(() => {
    if (!formActivity) return allVehicles.filter(v => v.status === 'active')
    return allVehicles.filter(
      v => v.activity === formActivity && v.status === 'active'
    )
  }, [formActivity, allVehicles])

  // Summary stats from backend
  const monthTotal = summaryData?.total_expenses ?? 0
  const autoTracked = summaryData?.auto_tracked ?? 0
  const manualExpenses = summaryData?.manual_expenses ?? 0
  const pendingTotal = expenses.filter(e => e.status === 'pending').reduce((s, e) => s + Number(e.total_amount), 0)

  // Grand total for dialog form
  const lineTotal = (li: LineItemForm) => Number(li.unit_cost || 0) * Number(li.quantity || 0)
  const formGrandTotal = vehicleEntries.reduce((sum, ve) =>
    sum + ve.line_items.reduce((s, li) => s + lineTotal(li), 0)
  , 0)

  // ── Vehicle entry handlers ─────────────────────────────────────────────────

  const addVehicleEntry = () => setVehicleEntries(prev => [...prev, emptyVehicleEntry()])

  const removeVehicleEntry = (veIdx: number) => {
    if (vehicleEntries.length === 1) return
    setVehicleEntries(prev => prev.filter((_, i) => i !== veIdx))
  }

  const updateVehicleField = (veIdx: number, field: string, value: any) => {
    setVehicleEntries(prev => {
      const copy = [...prev]
      copy[veIdx] = { ...copy[veIdx], [field]: value }
      return copy
    })
  }

  const toggleVehicleCollapse = (veIdx: number) => {
    setVehicleEntries(prev => {
      const copy = [...prev]
      copy[veIdx] = { ...copy[veIdx], collapsed: !copy[veIdx].collapsed }
      return copy
    })
  }

  // ── Line item handlers ─────────────────────────────────────────────────────

  const addLineItem = (veIdx: number) => {
    setVehicleEntries(prev => {
      const copy = [...prev]
      copy[veIdx] = {
        ...copy[veIdx],
        line_items: [...copy[veIdx].line_items, emptyLineItem()],
      }
      return copy
    })
  }

  const removeLineItem = (veIdx: number, liIdx: number) => {
    setVehicleEntries(prev => {
      const copy = [...prev]
      if (copy[veIdx].line_items.length === 1) return prev
      copy[veIdx] = {
        ...copy[veIdx],
        line_items: copy[veIdx].line_items.filter((_, i) => i !== liIdx),
      }
      return copy
    })
  }

  const updateLineItem = (veIdx: number, liIdx: number, field: keyof LineItemForm, value: string) => {
    setVehicleEntries(prev => {
      const copy = [...prev]
      const liCopy = [...copy[veIdx].line_items]
      liCopy[liIdx] = { ...liCopy[liIdx], [field]: value }
      copy[veIdx] = { ...copy[veIdx], line_items: liCopy }
      return copy
    })
  }

  // ── Submit ─────────────────────────────────────────────────────────────────

  const openCreate = () => {
    setFormActivity('')
    setFormPaymentMethod('cash')
    setFormDescription('')
    setFormVendor('')
    setFormCategory('')
    setFormDate(todayISO())
    setVehicleEntries([emptyVehicleEntry()])
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!formCategory) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a category.' })
      return
    }
    if (!formDate || formDate > todayISO()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Expense date cannot be empty or in the future.' })
      return
    }

    // Validate vehicle entries only if vehicle category
    if (isVehicleCategory) {
      for (let i = 0; i < vehicleEntries.length; i++) {
        const ve = vehicleEntries[i]
        if (!ve.vehicle) {
          addToast({ type: 'error', title: 'Validation Error', message: `Vehicle #${i + 1}: please select a vehicle.` })
          return
        }
        const validLines = ve.line_items.filter(li => li.description && li.unit_cost)
        if (validLines.length === 0) {
          addToast({ type: 'error', title: 'Validation Error', message: `Vehicle #${i + 1}: add at least one expense line.` })
          return
        }
      }
    }

    const payload: Record<string, any> = {
      category: Number(formCategory),
      activity: isVehicleCategory && formActivity ? formActivity : null,
      description: formDescription,
      payment_method: formPaymentMethod,
      vendor_name: formVendor,
      date: formDate,
    }

    if (isVehicleCategory) {
      payload.vehicle_entries = vehicleEntries.map(ve => ({
        vehicle: Number(ve.vehicle),
        line_items: ve.line_items
          .filter(li => li.description && li.unit_cost)
          .map(li => ({
            description: li.description,
            unit_cost: li.unit_cost,
            quantity: li.quantity || '1',
          })),
      }))
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Expense Recorded', message: 'Expense has been saved.' })
        setDialogOpen(false)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not save expense.') })
      },
    })
  }

  const canApprove = useCan()('finance.approve_expenses')
  const handleApprove = (expenseId: number) => {
    updateMutation.mutate(
      { id: expenseId, data: { status: 'approved' } },
      {
        onSuccess: () => addToast({ type: 'success', title: 'Expense Approved' }),
        onError: (error: any) => addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error) }),
      }
    )
  }

  const getCategoryName = (expense: Expense) => {
    if (expense.category_name) return expense.category_name
    const found = expenseCategories.find(c => c.id === expense.category)
    return found?.name || `#${expense.category}`
  }

  const getCategoryBadge = (categoryName: string) => {
    const colors: Record<string, string> = {
      Diesel: 'bg-blue-100 text-blue-800 border-blue-200',
      Maintenance: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      Salaries: 'bg-purple-100 text-purple-800 border-purple-200',
      Utilities: 'bg-green-100 text-green-800 border-green-200',
      'Office Supplies': 'bg-pink-100 text-pink-800 border-pink-200',
      Allowance: 'bg-orange-100 text-orange-800 border-orange-200',
    }
    return <Badge className={colors[categoryName] || 'bg-gray-100 text-gray-800 border-gray-200'}>{categoryName}</Badge>
  }

  const getVehiclePlate = (vehicleId: string) => {
    const v = allVehicles.find(v => v.id === Number(vehicleId))
    return v?.plate_number || ''
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Expenses</h1>
            <p className="text-gray-600 mt-1">Track and manage operational expenses.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportDialogOpen(true)}>
              <Upload className="w-4 h-4 mr-2" />
              Import CSV
            </Button>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-2" />
              Record Expense
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-gray-500 mb-1">Total This Month</p>
              <p className="text-base font-bold text-[#780E20]">{formatCurrency(monthTotal)}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-gray-500 mb-1">Auto-Tracked</p>
              <p className="text-base font-bold text-[#D6892E]">{formatCurrency(autoTracked)}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">Supplier + GRN + Trips</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-gray-500 mb-1">Manual Expenses</p>
              <p className="text-base font-bold text-gray-900">{formatCurrency(manualExpenses)}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-amber-100">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-gray-500 mb-1">Pending Approval</p>
              <p className="text-base font-bold text-amber-600">{formatCurrency(pendingTotal)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Expenses</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search expenses..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading expenses...</span>
              </div>
            ) : expenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Receipt className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No expenses found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Record your first vehicle expense.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    Record Expense
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Expense #</TableHead>
                      <TableHead>Activity</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Vehicles</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expenses.map((expense) => {
                      const isExpanded = expandedExpense === expense.id
                      const vehicleCount = expense.vehicle_entries?.length || 0

                      return (
                        <Fragment key={expense.id}>
                          <TableRow
                            className={isExpanded ? 'bg-gray-50/50' : 'cursor-pointer hover:bg-gray-50/50'}
                            onClick={() => setExpandedExpense(isExpanded ? null : expense.id)}
                          >
                            <TableCell className="font-mono text-sm font-medium text-[#780E20]">{expense.expense_number}</TableCell>
                            <TableCell>{activityBadge(expense.activity)}</TableCell>
                            <TableCell className="text-right font-semibold">{formatCurrency(expense.total_amount)}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <Truck className="w-3.5 h-3.5 text-gray-400" />
                                <span className="text-sm">{vehicleCount} vehicle{vehicleCount !== 1 ? 's' : ''}</span>
                              </div>
                            </TableCell>
                            <TableCell>{formatDate(expense.date)}</TableCell>
                            <TableCell>{statusBadge(expense.status)}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                {expense.status === 'pending' && canApprove && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="border-green-500 text-green-700 hover:bg-green-50"
                                    onClick={(e) => { e.stopPropagation(); handleApprove(expense.id) }}
                                  >
                                    <CheckCircle className="w-3.5 h-3.5 mr-1" />
                                    Approve
                                  </Button>
                                )}
                                <button
                                  className="p-1.5 rounded text-gray-400 hover:text-gray-600 transition-colors"
                                  onClick={(e) => { e.stopPropagation(); setExpandedExpense(isExpanded ? null : expense.id) }}
                                >
                                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>
                              </div>
                            </TableCell>
                          </TableRow>
                          {isExpanded && expense.vehicle_entries && expense.vehicle_entries.length > 0 && (
                            <TableRow key={`${expense.id}-detail`}>
                              <TableCell colSpan={7} className="bg-gray-50/80 p-0">
                                <div className="px-6 py-4 space-y-3">
                                  {expense.vehicle_entries.map((ve) => (
                                    <div key={ve.id} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                                      <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
                                        <Truck className="w-4 h-4 text-[#780E20]" />
                                        <span className="font-semibold text-sm text-gray-800">{ve.plate_number}</span>
                                        <span className="text-xs text-gray-400 ml-auto">
                                          {ve.line_items.length} line{ve.line_items.length !== 1 ? 's' : ''}
                                        </span>
                                      </div>
                                      <div className="divide-y divide-gray-100">
                                        {ve.line_items.map((li) => (
                                          <div key={li.id} className="px-4 py-2 flex items-center justify-between text-sm">
                                            <span className="text-gray-700">{li.description}</span>
                                            <div className="flex items-center gap-4 text-xs text-gray-400">
                                              <span>{formatCurrency(li.unit_cost)} x {li.quantity}</span>
                                              <span className="font-semibold text-gray-900 text-sm">{formatCurrency(li.total_amount)}</span>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      )
                    })}
                  </TableBody>
                </Table>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  className="mt-4"
                />
              </>
            )}
          </CardContent>
        </Card>

        {/* ── Create Dialog ─────────────────────────────────────────────────── */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Record Expense</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-5">
              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category <span className="text-red-500">*</span>
                </label>
                <Select
                  value={formCategory}
                  onValueChange={(val) => {
                    setFormCategory(val)
                    // Reset activity and vehicles when category changes
                    setFormActivity('')
                    setVehicleEntries([emptyVehicleEntry()])
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                    <SelectContent>
                      {expenseCategories.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>

              {/* Activity — only shown for vehicle expense category */}
              {isVehicleCategory && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Activity
                  </label>
                  <Select
                    value={formActivity}
                    onValueChange={(val) => {
                      setFormActivity(val)
                      // Reset vehicle selections when activity changes
                      setVehicleEntries(prev => prev.map(ve => ({ ...ve, vehicle: '' })))
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select activity (optional: filters vehicles)" />
                      <SelectContent>
                        {VEHICLE_ACTIVITIES.map((a) => (
                          <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                  {formActivity && (
                    <p className="text-xs text-gray-400 mt-1">
                      {filteredVehicles.length} vehicle{filteredVehicles.length !== 1 ? 's' : ''} available for this activity
                    </p>
                  )}
                </div>
              )}

              {/* Date */}
              <div>
                <label htmlFor="expense-date" className="block text-sm font-medium text-gray-700 mb-1">
                  Expense Date <span className="text-red-500">*</span>
                </label>
                <Input
                  id="expense-date"
                  type="date"
                  value={formDate}
                  max={todayISO()}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="max-w-[12rem]"
                />
                <p className="text-xs text-gray-400 mt-1">The day the money was spent. Change it to record a past expense.</p>
              </div>

              {/* Payment Method + Vendor */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                  <Select value={formPaymentMethod} onValueChange={setFormPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue />
                      <SelectContent>
                        {PAYMENT_METHODS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Vendor</label>
                  <Input value={formVendor} onChange={(e) => setFormVendor(e.target.value)} placeholder="Optional" />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="General notes for this expense..."
                  rows={2}
                />
              </div>

              {/* ── Vehicle Entries (only for vehicle expense category) ───── */}
              {isVehicleCategory && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-semibold text-gray-800">
                    Vehicles & Expense Lines <span className="text-red-500">*</span>
                  </label>
                  <Button variant="outline" size="sm" onClick={addVehicleEntry}>
                    <Truck className="w-3.5 h-3.5 mr-1" />
                    Add Vehicle
                  </Button>
                </div>

                <div className="space-y-4">
                    {vehicleEntries.map((ve, veIdx) => {
                      const veSubtotal = ve.line_items.reduce((s, li) => s + lineTotal(li), 0)

                      return (
                        <div key={veIdx} className="border-2 border-gray-200 rounded-xl overflow-hidden">
                          {/* Vehicle header */}
                          <div className="bg-gradient-to-r from-gray-50 to-white px-4 py-3 flex items-center gap-3 border-b border-gray-100">
                            <div className="w-8 h-8 rounded-lg bg-[#780E20]/10 flex items-center justify-center flex-shrink-0">
                              <Truck className="w-4 h-4 text-[#780E20]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <Select
                                value={ve.vehicle}
                                onValueChange={(val) => updateVehicleField(veIdx, 'vehicle', val)}
                              >
                                <SelectTrigger className="border-0 bg-transparent shadow-none p-0 h-auto font-semibold text-gray-800">
                                  <SelectValue placeholder="Select vehicle" />
                                  <SelectContent>
                                    {filteredVehicles.map((v) => (
                                      <SelectItem key={v.id} value={String(v.id)}>
                                        {v.plate_number}: {v.vehicle_type}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </SelectTrigger>
                              </Select>
                            </div>
                            <span className="text-sm font-bold text-[#780E20]">{formatCurrency(veSubtotal)}</span>
                            <button
                              type="button"
                              onClick={() => toggleVehicleCollapse(veIdx)}
                              className="p-1 rounded text-gray-400 hover:text-gray-600"
                            >
                              {ve.collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                            </button>
                            {vehicleEntries.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeVehicleEntry(veIdx)}
                                className="p-1 rounded text-red-400 hover:text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          {/* Line items */}
                          {!ve.collapsed && (
                            <div className="p-4 space-y-2">
                              {/* Column headers */}
                              <div className="grid grid-cols-12 gap-2 text-xs text-gray-500 font-medium px-1">
                                <span className="col-span-4">Description</span>
                                <span className="col-span-2">Unit Cost</span>
                                <span className="col-span-2">Qty</span>
                                <span className="col-span-3 text-right">Total</span>
                                <span className="col-span-1"></span>
                              </div>

                              {ve.line_items.map((li, liIdx) => (
                                <div key={liIdx} className="grid grid-cols-12 gap-2 items-center">
                                  <div className="col-span-4">
                                    <Input
                                      value={li.description}
                                      onChange={(e) => updateLineItem(veIdx, liIdx, 'description', e.target.value)}
                                      placeholder="e.g. Fuel filter, Engine oil..."
                                      className="text-sm"
                                    />
                                  </div>
                                  <div className="col-span-2">
                                    <Input
                                      type="number"
                                      value={li.unit_cost}
                                      onChange={(e) => updateLineItem(veIdx, liIdx, 'unit_cost', e.target.value)}
                                      placeholder="0.00"
                                      className="text-sm"
                                    />
                                  </div>
                                  <div className="col-span-2">
                                    <Input
                                      type="number"
                                      value={li.quantity}
                                      onChange={(e) => updateLineItem(veIdx, liIdx, 'quantity', e.target.value)}
                                      placeholder="1"
                                      className="text-sm"
                                    />
                                  </div>
                                  <div className="col-span-3 text-right">
                                    <span className="text-sm font-semibold text-gray-800">
                                      {formatCurrency(lineTotal(li))}
                                    </span>
                                  </div>
                                  <div className="col-span-1 flex justify-center">
                                    {ve.line_items.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => removeLineItem(veIdx, liIdx)}
                                        className="p-1 rounded text-red-400 hover:text-red-600"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => addLineItem(veIdx)}
                                className="text-[#780E20] hover:text-[#9a1a30] hover:bg-[#780E20]/5 mt-1"
                              >
                                <Plus className="w-3 h-3 mr-1" />
                                Add Line
                              </Button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>

                {/* Grand total */}
                {vehicleEntries.length > 0 && formGrandTotal > 0 && (
                  <div className="flex justify-end mt-4 pt-4 border-t border-gray-200">
                    <div className="text-right">
                      <span className="text-sm text-gray-500">Grand Total: </span>
                      <span className="text-xl font-bold text-[#780E20]">{formatCurrency(formGrandTotal)}</span>
                    </div>
                  </div>
                )}
              </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={createMutation.isPending}>
                Save Expense
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* CSV Import Dialog */}
        <CsvImportDialog
          open={importDialogOpen}
          onOpenChange={setImportDialogOpen}
          expenseCategories={expenseCategories.map(c => c.name)}
          getCategoryBadge={getCategoryBadge}
        />
      </div>
    </AppLayout>
  )
}
