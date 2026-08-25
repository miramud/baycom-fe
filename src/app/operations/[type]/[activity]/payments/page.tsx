'use client'

import { useState, useMemo } from 'react'
import { useParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import { PAYMENT_TYPES, PAYMENT_METHODS, PAYMENT_STATUS_OPTIONS, PaymentStatus } from '@/constants/payments'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Plus, Loader2, Banknote, Search, DollarSign, CreditCard, Building, TrendingUp } from 'lucide-react'

interface Payment {
  id: number
  date: string
  payment_type: string
  payment_method: string
  amount: number
  recipient: string
  description: string
  reference: string
  status: PaymentStatus
}

interface BusinessUnit {
  id: number
  name: string
  activity_type: string | null
}

const emptyForm = {
  date: new Date().toISOString().split('T')[0],
  payment_type: '',
  payment_method: '',
  amount: '',
  recipient: '',
  description: '',
  reference: '',
  status: 'pending' as PaymentStatus,
}

export default function PaymentsPage() {
  const params = useParams()
  const type = params.type as string // operation type: peddling, trading, station
  const activity = params.activity as string // fuel type: ago, pms, dpk, lpg, lubricant

  // Construct activity type from URL params
  const activityType = `${activity}_${type}`
  const pageTitle = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { addToast } = useToast()
  const pageSize = 20

  // Fetch business unit for this activity type
  const { data: buData } = useApiList<BusinessUnit>(`bus-${activityType}`, 'business-units/', {
    page_size: 50,
    activity_type: activityType
  })
  const businessUnit = buData?.results?.[0]

  const { data, isLoading } = useApiList<Payment>(
    `${activityType}-payments`,
    'finance/payments/',
    {
      page,
      search,
      page_size: pageSize,
      business_unit: businessUnit?.id,
      enabled: !!businessUnit
    }
  )
  const createMutation = useApiCreate<Payment>('finance/payments/', `${activityType}-payments`)

  const payments = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)

  const summary = useMemo(() => {
    let totalPaid = 0
    let pendingCount = 0
    let completedCount = 0
    let totalPending = 0

    payments.forEach((p) => {
      if (p.status === 'completed') {
        totalPaid += p.amount
        completedCount++
      } else if (p.status === 'pending') {
        totalPending += p.amount
        pendingCount++
      }
    })

    return { totalPaid, pendingCount, completedCount, totalPending }
  }, [payments])

  const openCreate = () => {
    setForm({
      ...emptyForm,
      reference: `PAY-${Date.now()}`,
    })
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!businessUnit) {
      addToast({ type: 'error', title: 'Error', message: 'Business unit not found' })
      return
    }

    const payload = {
      date: form.date,
      payment_type: form.payment_type,
      payment_method: form.payment_method,
      amount: parseFloat(form.amount),
      recipient: form.recipient,
      description: form.description,
      reference: form.reference,
      status: form.status,
      business_unit: businessUnit.id,
    }

    try {
      await createMutation.mutateAsync(payload)
      addToast({ type: 'success', title: 'Success', message: 'Payment recorded successfully' })
      setDialogOpen(false)
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Banknote className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{pageTitle} - Payments</h1>
              <p className="text-gray-600 mt-1">Track all payment transactions and expenses</p>
            </div>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Record Payment
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Paid</p>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.totalPaid)}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <DollarSign className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pending Amount</p>
                  <p className="text-2xl font-bold text-yellow-600">{formatCurrency(summary.totalPending)}</p>
                </div>
                <div className="p-3 bg-yellow-100 rounded-lg">
                  <CreditCard className="w-6 h-6 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.completedCount}</p>
                  <p className="text-xs text-gray-500 mt-1">transactions</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Building className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.pendingCount}</p>
                  <p className="text-xs text-gray-500 mt-1">transactions</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Payments Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Payment Transactions ({totalCount})</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search payments..."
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
            ) : payments.length === 0 ? (
              <div className="text-center py-12">
                <Banknote className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No payments found.</p>
                <Button onClick={openCreate} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Record First Payment
                </Button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Recipient</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell className="font-medium">{formatDate(payment.date)}</TableCell>
                          <TableCell className="font-mono text-sm">{payment.reference}</TableCell>
                          <TableCell>{payment.payment_type}</TableCell>
                          <TableCell>{payment.recipient}</TableCell>
                          <TableCell className="max-w-xs truncate">{payment.description}</TableCell>
                          <TableCell>{payment.payment_method}</TableCell>
                          <TableCell className="text-right font-bold">{formatCurrency(payment.amount)}</TableCell>
                          <TableCell><StatusBadge status={payment.status} type="payment" /></TableCell>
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

      {/* Create Payment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Record New Payment</DialogTitle>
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
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Type *</label>
                <Select value={form.payment_type} onValueChange={(val) => setForm({ ...form, payment_type: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method *</label>
                <Select value={form.payment_method} onValueChange={(val) => setForm({ ...form, payment_method: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select method" />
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

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Recipient *</label>
                <Input
                  value={form.recipient}
                  onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                  placeholder="Name of recipient"
                  required
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                <Input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Payment details"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Reference</label>
                <Input
                  value={form.reference}
                  onChange={(e) => setForm({ ...form, reference: e.target.value })}
                  placeholder="Auto-generated"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status *</label>
                <Select value={form.status} onValueChange={(val) => setForm({ ...form, status: val as PaymentStatus })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_STATUS_OPTIONS.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
                  'Record Payment'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
