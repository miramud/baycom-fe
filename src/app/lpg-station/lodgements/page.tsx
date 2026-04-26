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
import { Plus, Loader2, CreditCard, Search, AlertCircle, CheckCircle, TrendingUp, Fuel } from 'lucide-react'

interface Lodgement {
  id: number
  sales_date: string
  lodgement_date: string | null
  sales_amount: number
  bank_deposit: number
  total_lodged: number
  remaining: number
  variance: number
  bank_name: string
  account_number: string
  reference: string
  status: string
}

const emptyForm = {
  sales_date: new Date().toISOString().split('T')[0],
  lodgement_date: new Date().toISOString().split('T')[0],
  sales_amount: '',
  bank_deposit: '',
  bank_name: '',
  account_number: '',
  reference: '',
}

const STATUS_COLORS = {
  pending: 'bg-gray-100 text-gray-800 border-gray-200',
  partial: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  completed: 'bg-green-100 text-green-800 border-green-200',
  discrepancy: 'bg-red-100 text-red-800 border-red-200',
}

export default function LPGStationLodgementsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { addToast } = useToast()
  const pageSize = 20
  const currentBusinessUnitId = 1 // Replace with actual LPG station BU ID from context

  const { data, isLoading } = useApiList<Lodgement>(
    'lpg-station-lodgements',
    'sales/lodgements/',
    { page, search, page_size: pageSize, business_unit: currentBusinessUnitId }
  )
  const createMutation = useApiCreate<Lodgement>('sales/lodgements/', 'lpg-station-lodgements')

  const lodgements = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)

  const summary = useMemo(() => {
    let totalSales = 0
    let totalLodged = 0
    let totalVariance = 0
    let pendingCount = 0
    let completedCount = 0

    lodgements.forEach((l) => {
      totalSales += l.sales_amount
      totalLodged += l.total_lodged
      totalVariance += l.variance
      if (l.status === 'completed') completedCount++
      else if (l.status === 'pending' || l.status === 'partial') pendingCount++
    })

    return { totalSales, totalLodged, totalVariance, pendingCount, completedCount }
  }, [lodgements])

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const salesAmount = parseFloat(form.sales_amount)
    const bankDeposit = parseFloat(form.bank_deposit)

    const payload = {
      business_unit: currentBusinessUnitId,
      sales_date: form.sales_date,
      lodgement_date: form.lodgement_date,
      sales_amount: salesAmount,
      bank_deposit: bankDeposit,
      total_lodged: bankDeposit,
      remaining: salesAmount - bankDeposit,
      variance: bankDeposit - salesAmount,
      bank_name: form.bank_name,
      account_number: form.account_number,
      reference: form.reference,
      status: bankDeposit >= salesAmount ? 'completed' : bankDeposit > 0 ? 'partial' : 'pending',
    }

    try {
      await createMutation.mutateAsync(payload)
      addToast({ type: 'success', title: 'Lodgement recorded successfully' })
      setDialogOpen(false)
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  const getStatusBadge = (status: string) => {
    const colorClass = STATUS_COLORS[status as keyof typeof STATUS_COLORS] || STATUS_COLORS.pending
    return <Badge className={colorClass}>{status.toUpperCase()}</Badge>
  }

  const getVarianceBadge = (variance: number) => {
    if (variance === 0) {
      return <Badge className="bg-green-100 text-green-800 border-green-200 flex items-center gap-1">
        <CheckCircle className="w-3 h-3" /> Balanced
      </Badge>
    }
    if (variance > 0) {
      return <Badge className="bg-blue-100 text-blue-800 border-blue-200 flex items-center gap-1">
        <TrendingUp className="w-3 h-3" /> Over
      </Badge>
    }
    return <Badge className="bg-red-100 text-red-800 border-red-200 flex items-center gap-1">
      <AlertCircle className="w-3 h-3" /> Under
    </Badge>
  }

  const computedVariance = useMemo(() => {
    const sales = parseFloat(form.sales_amount) || 0
    const deposit = parseFloat(form.bank_deposit) || 0
    return deposit - sales
  }, [form.sales_amount, form.bank_deposit])

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Fuel className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">LPG Station - Lodgements</h1>
              <p className="text-gray-600 mt-1">Track daily sales and bank deposits</p>
            </div>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Record Lodgement
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Sales</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(summary.totalSales)}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <CreditCard className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Lodged</p>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.totalLodged)}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Variance</p>
                  <p className={`text-2xl font-bold ${summary.totalVariance < 0 ? 'text-red-600' : summary.totalVariance > 0 ? 'text-blue-600' : 'text-green-600'}`}>
                    {formatCurrency(Math.abs(summary.totalVariance))}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {summary.totalVariance < 0 ? 'Under' : summary.totalVariance > 0 ? 'Over' : 'Balanced'}
                  </p>
                </div>
                <div className={`p-3 rounded-lg ${summary.totalVariance < 0 ? 'bg-red-100' : summary.totalVariance > 0 ? 'bg-blue-100' : 'bg-green-100'}`}>
                  <AlertCircle className={`w-6 h-6 ${summary.totalVariance < 0 ? 'text-red-600' : summary.totalVariance > 0 ? 'text-blue-600' : 'text-green-600'}`} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Status</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.completedCount} / {lodgements.length}</p>
                  <p className="text-xs text-gray-500 mt-1">{summary.pendingCount} pending</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Lodgement Records ({totalCount})</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search lodgements..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : lodgements.length === 0 ? (
              <div className="text-center py-12">
                <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No lodgements found.</p>
                <Button onClick={openCreate} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Record First Lodgement
                </Button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sales Date</TableHead>
                        <TableHead>Lodgement Date</TableHead>
                        <TableHead className="text-right">Sales Amount</TableHead>
                        <TableHead className="text-right">Bank Deposit</TableHead>
                        <TableHead className="text-right">Variance</TableHead>
                        <TableHead>Bank</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead>Variance Status</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lodgements.map((lodgement) => (
                        <TableRow key={lodgement.id}>
                          <TableCell className="font-medium">{formatDate(lodgement.sales_date)}</TableCell>
                          <TableCell>{lodgement.lodgement_date ? formatDate(lodgement.lodgement_date) : '-'}</TableCell>
                          <TableCell className="text-right">{formatCurrency(lodgement.sales_amount)}</TableCell>
                          <TableCell className="text-right font-medium text-green-600">
                            {formatCurrency(lodgement.bank_deposit)}
                          </TableCell>
                          <TableCell className="text-right">
                            <span className={lodgement.variance < 0 ? 'text-red-600 font-medium' : lodgement.variance > 0 ? 'text-blue-600 font-medium' : 'text-green-600'}>
                              {lodgement.variance > 0 ? '+' : ''}{formatCurrency(lodgement.variance)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{lodgement.bank_name}</p>
                              {lodgement.account_number && (
                                <p className="text-xs text-gray-500">{lodgement.account_number}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">{lodgement.reference || '-'}</TableCell>
                          <TableCell>{getVarianceBadge(lodgement.variance)}</TableCell>
                          <TableCell>{getStatusBadge(lodgement.status)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {totalPages > 1 && (
                  <div className="mt-4">
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      totalCount={totalCount}
                      pageSize={pageSize}
                      onPageChange={setPage}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Record Lodgement</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sales Date *</label>
                <Input
                  type="date"
                  value={form.sales_date}
                  onChange={(e) => setForm({ ...form, sales_date: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Lodgement Date *</label>
                <Input
                  type="date"
                  value={form.lodgement_date}
                  onChange={(e) => setForm({ ...form, lodgement_date: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sales Amount (₦) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.sales_amount}
                  onChange={(e) => setForm({ ...form, sales_amount: e.target.value })}
                  placeholder="Total sales for the day"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bank Deposit (₦) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.bank_deposit}
                  onChange={(e) => setForm({ ...form, bank_deposit: e.target.value })}
                  placeholder="Amount deposited"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name *</label>
                <Select value={form.bank_name} onValueChange={(val) => setForm({ ...form, bank_name: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select bank" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TAJ">TAJ</SelectItem>
                    <SelectItem value="First Bank">First Bank</SelectItem>
                    <SelectItem value="GTBank">GTBank</SelectItem>
                    <SelectItem value="Access Bank">Access Bank</SelectItem>
                    <SelectItem value="UBA">UBA</SelectItem>
                    <SelectItem value="Zenith Bank">Zenith Bank</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Account Number</label>
                <Input
                  value={form.account_number}
                  onChange={(e) => setForm({ ...form, account_number: e.target.value })}
                  placeholder="Optional"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Reference / Teller ID</label>
                <Input
                  value={form.reference}
                  onChange={(e) => setForm({ ...form, reference: e.target.value })}
                  placeholder="Deposit slip reference"
                />
              </div>

              {/* Computed Variance */}
              {form.sales_amount && form.bank_deposit && (
                <div className="col-span-2 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Variance</p>
                      <p className={`text-2xl font-bold ${computedVariance < 0 ? 'text-red-600' : computedVariance > 0 ? 'text-blue-600' : 'text-green-600'}`}>
                        {computedVariance > 0 ? '+' : ''}{formatCurrency(computedVariance)}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {computedVariance < 0 ? 'Under-lodged' : computedVariance > 0 ? 'Over-lodged' : 'Balanced'}
                      </p>
                    </div>
                    {getVarianceBadge(computedVariance)}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Recording...
                  </>
                ) : (
                  'Record Lodgement'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
