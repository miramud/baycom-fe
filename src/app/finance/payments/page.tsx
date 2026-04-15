'use client'

import { useState, useMemo } from 'react'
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
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  Plus,
  Search,
  Loader2,
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  TrendingUp,
  TrendingDown,
  Activity,
  Eye,
  CreditCard,
} from 'lucide-react'

interface Payment {
  id: number
  supplier: number | null
  supplier_name?: string
  customer: number | null
  customer_name?: string
  amount: number
  payment_method: string
  reference: string
  date: string
  description: string
  payment_type: string
  status: string
}

interface Supplier {
  id: number
  name: string
}

interface Customer {
  id: number
  name: string
}

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'pos', label: 'POS' },
]

const PAGE_SIZE = 10

const statusBadge = (status: string) => {
  switch (status) {
    case 'pending':
      return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50">Pending</Badge>
    case 'cleared':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Cleared</Badge>
    case 'bounced':
      return <Badge variant="destructive">Bounced</Badge>
    case 'cancelled':
      return <Badge variant="outline" className="border-gray-400 text-gray-600 bg-gray-50">Cancelled</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

const typeBadge = (type: string) => {
  if (type === 'incoming') {
    return (
      <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">
        <ArrowDownCircle className="w-3 h-3 mr-1" />
        Incoming
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="border-red-500 text-red-700 bg-red-50">
      <ArrowUpCircle className="w-3 h-3 mr-1" />
      Outgoing
    </Badge>
  )
}

const methodLabel = (method: string) => {
  const found = PAYMENT_METHODS.find((m) => m.value === method)
  return found?.label || method
}

const emptyForm = {
  payment_type: 'incoming',
  supplier: '',
  customer: '',
  amount: '',
  payment_method: 'cash',
  date: new Date().toISOString().split('T')[0],
  reference: '',
  description: '',
}

export default function PaymentsPage() {
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])

  const { data, isLoading } = useApiList<Payment>('payments', 'payments/', params)
  const { data: suppliersData } = useApiList<Supplier>('suppliers-list', 'suppliers/', { page_size: 100 })
  const { data: customersData } = useApiList<Customer>('customers-list', 'customers/', { page_size: 100 })
  const createMutation = useApiCreate<Payment>('payments/', 'payments')

  const payments = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const suppliers = suppliersData?.results ?? []
  const customers = customersData?.results ?? []

  // Summary calculations
  const totalIncoming = payments
    .filter((p) => p.payment_type === 'incoming')
    .reduce((sum, p) => sum + Number(p.amount), 0)
  const totalOutgoing = payments
    .filter((p) => p.payment_type === 'outgoing')
    .reduce((sum, p) => sum + Number(p.amount), 0)
  const netCashFlow = totalIncoming - totalOutgoing

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.amount || !form.payment_method || !form.date) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Amount, payment method, and date are required.' })
      return
    }

    const payload: Record<string, any> = {
      payment_type: form.payment_type,
      amount: form.amount,
      payment_method: form.payment_method,
      date: form.date,
      reference: form.reference,
      description: form.description,
    }

    if (form.payment_type === 'outgoing' && form.supplier) {
      payload.supplier = Number(form.supplier)
    }
    if (form.payment_type === 'incoming' && form.customer) {
      payload.customer = Number(form.customer)
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Payment Recorded', message: 'Payment has been saved successfully.' })
        setDialogOpen(false)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Failed', message: error?.message || 'Could not save payment.' })
      },
    })
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
            <p className="text-gray-600 mt-1">Manage supplier and customer payments.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Record Payment
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-green-50">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Incoming</p>
                <p className="text-2xl font-bold text-green-700">{formatCurrency(totalIncoming)}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-red-50">
                <TrendingDown className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Outgoing</p>
                <p className="text-2xl font-bold text-red-700">{formatCurrency(totalOutgoing)}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg" style={{ backgroundColor: netCashFlow >= 0 ? '#164E2010' : '#780E2010' }}>
                <Activity className="w-6 h-6" style={{ color: netCashFlow >= 0 ? '#164E20' : '#780E20' }} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Net Cash Flow</p>
                <p className="text-2xl font-bold" style={{ color: netCashFlow >= 0 ? '#164E20' : '#780E20' }}>
                  {formatCurrency(netCashFlow)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Payments</CardTitle>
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
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading payments...</span>
              </div>
            ) : payments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <CreditCard className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No payments found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Record your first payment.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    Record Payment
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Supplier / Customer</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>{formatDate(payment.date)}</TableCell>
                          <TableCell>{typeBadge(payment.payment_type)}</TableCell>
                          <TableCell>
                            {payment.payment_type === 'outgoing'
                              ? payment.supplier_name || (payment.supplier ? `Supplier #${payment.supplier}` : '-')
                              : payment.customer_name || (payment.customer ? `Customer #${payment.customer}` : '-')}
                          </TableCell>
                          <TableCell className="text-right font-semibold">{formatCurrency(payment.amount)}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">{methodLabel(payment.payment_method)}</Badge>
                          </TableCell>
                          <TableCell className="font-mono text-sm">{payment.reference || '-'}</TableCell>
                          <TableCell>{statusBadge(payment.status)}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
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

        {/* Create Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Type <span className="text-red-500">*</span>
                </label>
                <Select
                  value={form.payment_type}
                  onValueChange={(val) => setForm({ ...form, payment_type: val, supplier: '', customer: '' })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                    <SelectContent>
                      <SelectItem value="incoming">Incoming</SelectItem>
                      <SelectItem value="outgoing">Outgoing</SelectItem>
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>

              {form.payment_type === 'outgoing' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
                  <Select value={form.supplier} onValueChange={(val) => setForm({ ...form, supplier: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select supplier" />
                      <SelectContent>
                        {suppliers.map((s) => (
                          <SelectItem key={s.id} value={String(s.id)}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              )}

              {form.payment_type === 'incoming' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
                  <Select value={form.customer} onValueChange={(val) => setForm({ ...form, customer: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select customer" />
                      <SelectContent>
                        {customers.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Method <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.payment_method} onValueChange={(val) => setForm({ ...form, payment_method: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select method" />
                      <SelectContent>
                        {PAYMENT_METHODS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reference</label>
                  <Input
                    value={form.reference}
                    onChange={(e) => setForm({ ...form, reference: e.target.value })}
                    placeholder="e.g. CHQ-001234"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Payment description..."
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={createMutation.isPending}>
                Save Payment
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
