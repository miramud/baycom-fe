'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { Plus, Loader2, DollarSign, Search, Flame, TrendingDown, Calendar, Upload, Download, AlertCircle } from 'lucide-react'
import Papa from 'papaparse'

interface Expense {
  id: number
  date: string
  description: string
  category: string
  amount: number
  payment_method: string
  reference: string
  notes: string
}

const EXPENSE_CATEGORIES = [
  'Diesel',
  'Filling Valve',
  'Engineer Workmanship',
  'POS Paper',
  'Allowance',
  'Rubber',
  'Maintenance',
  'Utilities',
  'Salaries',
  'Transportation',
  'Office Supplies',
  'Other',
]

const PAYMENT_METHODS = [
  'Cash',
  'Bank Transfer',
  'POS',
  'Cheque',
]

const emptyForm = {
  date: new Date().toISOString().split('T')[0],
  description: '',
  category: '',
  amount: '',
  payment_method: 'Cash',
  reference: '',
  notes: '',
}

export default function AGOStationExpensesPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [dateFrom, setDateFrom] = useState(new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0])
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0])
  const [filterCategory, setFilterCategory] = useState('')
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [csvData, setCsvData] = useState<any[]>([])
  const [csvErrors, setCsvErrors] = useState<string[]>([])
  const [importing, setImporting] = useState(false)

  const { addToast } = useToast()
  const pageSize = 20

  // Mock data - replace with actual API
  const mockExpenses: Expense[] = [
    { id: 1, date: '2025-06-02', description: 'DIESEL', category: 'Diesel', amount: 83160, payment_method: 'Cash', reference: '', notes: '' },
    { id: 2, date: '2025-06-06', description: 'DIESEL', category: 'Diesel', amount: 226000, payment_method: 'Cash', reference: '', notes: '' },
    { id: 3, date: '2025-06-09', description: 'DIESEL', category: 'Diesel', amount: 81160, payment_method: 'Cash', reference: '', notes: '' },
    { id: 4, date: '2025-06-11', description: 'FILLING VALVE', category: 'Maintenance', amount: 15000, payment_method: 'Cash', reference: '', notes: '' },
    { id: 5, date: '2025-06-13', description: 'ENGINEER WORKMANSHIP', category: 'Engineer Workmanship', amount: 11000, payment_method: 'Cash', reference: '', notes: '' },
    { id: 6, date: '2025-06-17', description: 'DIESEL', category: 'Diesel', amount: 84700, payment_method: 'Cash', reference: '', notes: '' },
    { id: 7, date: '2025-06-23', description: 'POS PAPER', category: 'Office Supplies', amount: 35000, payment_method: 'Cash', reference: '', notes: '' },
    { id: 8, date: '2025-06-23', description: 'DIESEL', category: 'Diesel', amount: 86250, payment_method: 'Cash', reference: '', notes: '' },
    { id: 9, date: '2025-06-25', description: 'ALLOWANCE', category: 'Allowance', amount: 30000, payment_method: 'Cash', reference: '', notes: '' },
    { id: 10, date: '2025-06-26', description: 'RUBBER', category: 'Maintenance', amount: 31000, payment_method: 'Cash', reference: '', notes: '' },
    { id: 11, date: '2025-06-30', description: 'DIESEL', category: 'Diesel', amount: 86240, payment_method: 'Cash', reference: '', notes: '' },
  ]

  const filteredExpenses = useMemo(() => {
    let result = mockExpenses
    if (search) {
      result = result.filter((e) =>
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        e.category.toLowerCase().includes(search.toLowerCase())
      )
    }
    if (filterCategory) {
      result = result.filter((e) => e.category === filterCategory)
    }
    return result
  }, [search, filterCategory])

  const summary = useMemo(() => {
    let totalExpenses = 0
    const byCategory: Record<string, number> = {}

    filteredExpenses.forEach((e) => {
      totalExpenses += e.amount
      if (!byCategory[e.category]) byCategory[e.category] = 0
      byCategory[e.category] += e.amount
    })

    const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0]

    return {
      totalExpenses,
      byCategory,
      topCategory: topCategory ? { name: topCategory[0], amount: topCategory[1] } : null,
      count: filteredExpenses.length,
    }
  }, [filteredExpenses])

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: Implement API call
    addToast({ type: 'success', title: 'Success', message: 'Expense recorded successfully' })
    setDialogOpen(false)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const errors: string[] = []
        const validData: any[] = []

        results.data.forEach((row: any, index) => {
          const rowErrors = validateCsvRow(row, index + 1)
          if (rowErrors.length > 0) {
            errors.push(...rowErrors)
          } else {
            validData.push({
              date: row.date || row.Date,
              description: row.description || row.Description,
              category: row.category || row.Category,
              amount: parseFloat(row.amount || row.Amount),
              payment_method: row.payment_method || row['Payment Method'] || 'Cash',
              reference: row.reference || row.Reference || '',
              notes: row.notes || row.Notes || '',
            })
          }
        })

        setCsvData(validData)
        setCsvErrors(errors)
      },
      error: (error) => {
        addToast({ type: 'error', title: 'Error', message: `Failed to parse CSV: ${error.message}` })
      },
    })
  }

  const validateCsvRow = (row: any, rowNumber: number): string[] => {
    const errors: string[] = []

    // Check required fields
    const date = row.date || row.Date
    const description = row.description || row.Description
    const category = row.category || row.Category
    const amount = row.amount || row.Amount

    if (!date) errors.push(`Row ${rowNumber}: Missing date`)
    if (!description) errors.push(`Row ${rowNumber}: Missing description`)
    if (!category) errors.push(`Row ${rowNumber}: Missing category`)
    if (!amount || isNaN(parseFloat(amount))) errors.push(`Row ${rowNumber}: Invalid amount`)

    // Validate category
    if (category && !EXPENSE_CATEGORIES.includes(category)) {
      errors.push(`Row ${rowNumber}: Invalid category "${category}". Must be one of: ${EXPENSE_CATEGORIES.join(', ')}`)
    }

    return errors
  }

  const handleImportCsv = async () => {
    if (csvData.length === 0) {
      addToast({ type: 'error', title: 'Error', message: 'No valid data to import' })
      return
    }

    setImporting(true)
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'}/finance/expenses/bulk-create/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''}`
        },
        body: JSON.stringify({ expenses: csvData })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to import expenses')
      }

      addToast({
        type: 'success',
        title: 'Success',
        message: `Successfully imported ${data.created} expenses`
      })
      setImportDialogOpen(false)
      setCsvData([])
      setCsvErrors([])
    } catch (error: any) {
      addToast({ type: 'error', title: 'Error', message: error.message || 'Failed to import expenses' })
    } finally {
      setImporting(false)
    }
  }

  const downloadTemplate = () => {
    const template = [
      {
        date: '2025-06-01',
        description: 'DIESEL',
        category: 'Diesel',
        amount: '50000',
        payment_method: 'Cash',
        reference: 'REF-001',
        notes: 'Sample expense',
      },
    ]

    const csv = Papa.unparse(template)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'expenses_template.csv'
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      Diesel: 'bg-blue-100 text-blue-800 border-blue-200',
      Maintenance: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      Salaries: 'bg-purple-100 text-purple-800 border-purple-200',
      Utilities: 'bg-green-100 text-green-800 border-green-200',
      'Office Supplies': 'bg-pink-100 text-pink-800 border-pink-200',
      Allowance: 'bg-orange-100 text-orange-800 border-orange-200',
    }
    return <Badge className={colors[category] || 'bg-gray-100 text-gray-800 border-gray-200'}>{category}</Badge>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Flame className="w-8 h-8 text-orange-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">AGO Peddling - Expenses</h1>
              <p className="text-gray-600 mt-1">Track and manage station expenses</p>
            </div>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Expenses</p>
                  <p className="text-2xl font-bold text-red-600">{formatCurrency(summary.totalExpenses)}</p>
                  <p className="text-xs text-gray-500 mt-1">{summary.count} transactions</p>
                </div>
                <div className="p-3 bg-red-100 rounded-lg">
                  <TrendingDown className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          {summary.topCategory && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Top Category</p>
                    <p className="text-xl font-bold text-gray-900">{summary.topCategory.name}</p>
                    <p className="text-sm text-gray-500 mt-1">{formatCurrency(summary.topCategory.amount)}</p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <DollarSign className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Date Range</p>
                  <p className="text-sm font-bold text-gray-900">{formatDate(dateFrom)}</p>
                  <p className="text-xs text-gray-500">to {formatDate(dateTo)}</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Calendar className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search expenses..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  placeholder="From date"
                />
              </div>
              <div>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  placeholder="To date"
                />
              </div>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Expenses by Category */}
        <Card>
          <CardHeader>
            <CardTitle>Expenses by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(summary.byCategory).map(([category, amount]) => (
                <div key={category} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-600">{category}</p>
                  <p className="text-xl font-bold text-gray-900">{formatCurrency(amount)}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {((amount / summary.totalExpenses) * 100).toFixed(1)}% of total
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Expenses Table */}
        <Card>
          <CardHeader>
            <CardTitle>Expense Records ({filteredExpenses.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Payment Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredExpenses.map((expense) => (
                    <TableRow key={expense.id}>
                      <TableCell className="font-medium">{formatDate(expense.date)}</TableCell>
                      <TableCell>{expense.description}</TableCell>
                      <TableCell>{getCategoryBadge(expense.category)}</TableCell>
                      <TableCell className="text-right font-bold text-red-600">
                        {formatCurrency(expense.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{expense.payment_method}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{expense.reference || '-'}</TableCell>
                      <TableCell className="text-sm text-gray-500">{expense.notes || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Record Expense</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                <Select value={form.category} onValueChange={(val) => setForm({ ...form, category: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                <Input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="e.g. DIESEL for generator"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Amount (₦) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method *</label>
                <Select value={form.payment_method} onValueChange={(val) => setForm({ ...form, payment_method: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method} value={method}>
                        {method}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Reference</label>
                <Input
                  value={form.reference}
                  onChange={(e) => setForm({ ...form, reference: e.target.value })}
                  placeholder="Receipt number, voucher ID, etc."
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                <Input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Additional notes (optional)"
                />
              </div>

              {form.amount && (
                <div className="col-span-2 p-4 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-red-600 font-medium">Total Expense</p>
                      <p className="text-2xl font-bold text-red-600">{formatCurrency(parseFloat(form.amount) || 0)}</p>
                    </div>
                    <TrendingDown className="w-8 h-8 text-red-600" />
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                Record Expense
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CSV Import Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import Expenses from CSV</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Instructions */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">CSV Format Instructions:</h3>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>Required columns: <strong>date, description, category, amount</strong></li>
                <li>Optional columns: payment_method, reference, notes</li>
                <li>Valid categories: {EXPENSE_CATEGORIES.join(', ')}</li>
                <li>Date format: YYYY-MM-DD (e.g., 2025-06-01)</li>
                <li>Amount should be a number without currency symbols</li>
              </ul>
              <Button
                variant="link"
                size="sm"
                onClick={downloadTemplate}
                className="mt-2 p-0 h-auto text-blue-600"
              >
                <Download className="w-4 h-4 mr-1" />
                Download CSV Template
              </Button>
            </div>

            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select CSV File</label>
              <Input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="cursor-pointer"
              />
            </div>

            {/* Errors */}
            {csvErrors.length > 0 && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-red-900">Validation Errors:</h3>
                    <ul className="text-sm text-red-800 space-y-1 mt-2">
                      {csvErrors.map((error, idx) => (
                        <li key={idx}>{error}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Preview */}
            {csvData.length > 0 && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Preview ({csvData.length} expenses ready to import)
                </h3>
                <div className="border rounded-lg overflow-hidden">
                  <div className="max-h-96 overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead>Payment Method</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {csvData.map((row, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-mono text-sm">{row.date}</TableCell>
                            <TableCell>{row.description}</TableCell>
                            <TableCell>{getCategoryBadge(row.category)}</TableCell>
                            <TableCell className="text-right font-bold text-red-600">
                              {formatCurrency(row.amount)}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{row.payment_method}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Summary */}
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-600">Total to Import</p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatCurrency(csvData.reduce((sum, row) => sum + row.amount, 0))}
                      </p>
                      <p className="text-xs text-green-600 mt-1">{csvData.length} expenses</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => {
              setImportDialogOpen(false)
              setCsvData([])
              setCsvErrors([])
            }}>
              Cancel
            </Button>
            <Button
              onClick={handleImportCsv}
              disabled={csvData.length === 0 || csvErrors.length > 0 || importing}
            >
              {importing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Import {csvData.length} Expenses
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
