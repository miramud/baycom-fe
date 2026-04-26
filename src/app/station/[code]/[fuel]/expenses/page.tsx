'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useStation } from '@/contexts/StationContext'
import {
  Fuel,
  Flame,
  Droplets,
  Plus,
  Calendar,
  DollarSign,
  TrendingUp,
  FileText,
  Edit,
  Trash2,
  CheckCircle,
  Clock,
  XCircle,
  Upload,
} from 'lucide-react'
import { CsvImportDialog } from '@/components/expenses/CsvImportDialog'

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

interface Expense {
  id: string
  date: string
  category: string
  description: string
  amount: number
  receiptNumber?: string
  paymentMethod: string
  requestedBy: string
  approvedBy?: string
  status: 'approved' | 'pending' | 'rejected'
  remarks?: string
}

// Mock data for demonstration
const mockExpenses: Expense[] = [
  {
    id: '1',
    date: '2026-04-24',
    category: 'utilities',
    description: 'Electricity bill - April 2026',
    amount: 145000,
    receiptNumber: 'EKEDC-2026-04-001',
    paymentMethod: 'bank_transfer',
    requestedBy: 'John Doe',
    approvedBy: 'Manager Smith',
    status: 'approved',
  },
  {
    id: '2',
    date: '2026-04-25',
    category: 'maintenance',
    description: 'Pump 2 motor repair',
    amount: 85000,
    receiptNumber: 'MNT-2026-04-002',
    paymentMethod: 'cash',
    requestedBy: 'Jane Smith',
    approvedBy: 'Manager Smith',
    status: 'approved',
    remarks: 'Emergency repair',
  },
  {
    id: '3',
    date: '2026-04-26',
    category: 'cleaning',
    description: 'Monthly cleaning service',
    amount: 35000,
    paymentMethod: 'cash',
    requestedBy: 'John Doe',
    status: 'pending',
  },
  {
    id: '4',
    date: '2026-04-26',
    category: 'supplies',
    description: 'Receipt rolls and stationery',
    amount: 12500,
    receiptNumber: 'SUP-2026-04-003',
    paymentMethod: 'cash',
    requestedBy: 'Jane Smith',
    status: 'pending',
  },
  {
    id: '5',
    date: '2026-04-25',
    category: 'fuel',
    description: 'Generator diesel',
    amount: 25000,
    paymentMethod: 'cash',
    requestedBy: 'John Doe',
    status: 'rejected',
    remarks: 'Requires additional documentation',
  },
]

export default function ExpensesPage() {
  const params = useParams()
  const { getStationByCode } = useStation()
  const [showForm, setShowForm] = useState(false)
  const [expenses, setExpenses] = useState<Expense[]>(mockExpenses)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [importDialogOpen, setImportDialogOpen] = useState(false)

  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const station = getStationByCode(stationCode)
  const FuelIcon = FUEL_ICONS[fuelType.toLowerCase()] || Fuel
  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const fuelColor = FUEL_COLORS[fuelType.toLowerCase()] || 'from-gray-600 to-gray-700'

  if (!station) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900">Station Not Found</h2>
          <p className="text-gray-600 mt-2">The station could not be found.</p>
        </div>
      </AppLayout>
    )
  }

  if (!station.products.includes(fuelType.toUpperCase())) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900">Product Not Available</h2>
          <p className="text-gray-600 mt-2">{station.name} does not sell {fuelName}.</p>
        </div>
      </AppLayout>
    )
  }

  const filteredExpenses = selectedCategory === 'all'
    ? expenses
    : expenses.filter(e => e.category === selectedCategory)

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)
  const approvedExpenses = expenses
    .filter(e => e.status === 'approved')
    .reduce((sum, e) => sum + e.amount, 0)
  const pendingExpenses = expenses
    .filter(e => e.status === 'pending')
    .reduce((sum, e) => sum + e.amount, 0)
  const expenseCount = expenses.length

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
                {station.name} • {fuelName}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportDialogOpen(true)}>
              <Upload className="w-4 h-4 mr-2" />
              Import CSV
            </Button>
            <Button onClick={() => setShowForm(!showForm)}>
              <Plus className="w-4 h-4 mr-2" />
              New Expense
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Expenses</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{totalExpenses.toLocaleString()}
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
                    ₦{approvedExpenses.toLocaleString()}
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
                    ₦{pendingExpenses.toLocaleString()}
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
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {expenseCount}
                  </p>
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
              <CardTitle>Record New Expense</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date
                  </label>
                  <input
                    type="date"
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select category</option>
                    {EXPENSE_CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <input
                    type="text"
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
                    placeholder="e.g., RCP-2026-001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Method
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select method</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                    <option value="pos">POS</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Requested By
                  </label>
                  <input
                    type="text"
                    placeholder="Enter staff name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Remarks (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Add any additional notes"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    Save Expense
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
                  {EXPENSE_CATEGORIES.map(cat => (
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
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Category</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Receipt</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Payment</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-gray-500">
                        No expenses found
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((expense) => {
                      const category = EXPENSE_CATEGORIES.find(c => c.value === expense.category)

                      return (
                        <tr key={expense.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div>{expense.date}</div>
                            <div className="text-xs text-gray-500">By {expense.requestedBy}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${category?.color}`}>
                              {category?.label || expense.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div>{expense.description}</div>
                            {expense.remarks && (
                              <div className="text-xs text-gray-500 italic mt-1">{expense.remarks}</div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                            ₦{expense.amount.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600">
                            {expense.receiptNumber || '-'}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 capitalize">
                            {expense.paymentMethod.replace('_', ' ')}
                          </td>
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <Badge
                                variant={
                                  expense.status === 'approved' ? 'default' :
                                  expense.status === 'rejected' ? 'destructive' : 'secondary'
                                }
                                className="capitalize"
                              >
                                {expense.status === 'approved' && <CheckCircle className="w-3 h-3 mr-1" />}
                                {expense.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                                {expense.status === 'rejected' && <XCircle className="w-3 h-3 mr-1" />}
                                {expense.status}
                              </Badge>
                              {expense.approvedBy && (
                                <div className="text-xs text-gray-500">By {expense.approvedBy}</div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button className="p-1 hover:bg-gray-200 rounded">
                                <Edit className="w-4 h-4 text-gray-600" />
                              </button>
                              <button className="p-1 hover:bg-red-100 rounded">
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
                {filteredExpenses.length > 0 && (
                  <tfoot className="bg-gray-50">
                    <tr className="font-semibold">
                      <td colSpan={3} className="py-3 px-4 text-sm text-gray-900">Total</td>
                      <td className="py-3 px-4 text-sm text-gray-900 text-right">
                        ₦{filteredExpenses.reduce((sum, e) => sum + e.amount, 0).toLocaleString()}
                      </td>
                      <td colSpan={4} className="py-3 px-4"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </CardContent>
        </Card>

        {/* CSV Import Dialog */}
        <CsvImportDialog
          open={importDialogOpen}
          onOpenChange={setImportDialogOpen}
          expenseCategories={EXPENSE_CATEGORIES.map(c => c.label)}
          getCategoryBadge={(category: string) => (
            <Badge className={EXPENSE_CATEGORIES.find(c => c.label === category)?.color}>
              {category}
            </Badge>
          )}
        />
      </div>
    </AppLayout>
  )
}
