'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  ArrowLeft,
  Loader2,
  User,
  Phone,
  Calendar,
  ShoppingCart,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Banknote,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

// ── Types ────────────────────────────────────────────────────────────────────

interface CustomerInfo {
  customer_id: number
  customer_name: string
  customer_code: string | null
  customer_phone: string | null
  total_purchases: number
  total_paid: number
  outstanding_balance: number
  total_transactions: number
  first_purchase_date: string | null
  last_purchase_date: string | null
  payment_status: 'paid' | 'partial' | 'unpaid'
}

interface SaleEntry {
  id: number
  date: string
  activity_type: string
  activity_display: string
  business_unit_name: string | null
  quantity: number
  unit_price: number
  total_amount: number
  amount_paid: number
  balance: number
  payment_status: 'paid' | 'partial' | 'unpaid'
  depot_name: string | null
  batch_number: string | null
  vehicle_plate: string | null
}

interface Payment {
  id: number
  date: string
  amount: number
  payment_method: string
  reference: string
  notes: string
  created_at: string
}

const PAGE_SIZE = 20

const statusBadge = (status: string) => {
  switch (status) {
    case 'paid':
      return <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-green-300 text-green-700 bg-green-50"><CheckCircle className="w-3 h-3 mr-1" />Paid</Badge>
    case 'partial':
      return <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-amber-300 text-amber-700 bg-amber-50"><AlertTriangle className="w-3 h-3 mr-1" />Partial</Badge>
    case 'unpaid':
      return <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-red-300 text-red-700 bg-red-50"><AlertTriangle className="w-3 h-3 mr-1" />Unpaid</Badge>
    default:
      return <Badge variant="secondary" className="text-[10px]">{status}</Badge>
  }
}

export default function CustomerDetailPage() {
  const params = useParams()
  const router = useRouter()
  const customerId = params.id as string

  const [salesPage, setSalesPage] = useState(1)
  const [paymentsPage, setPaymentsPage] = useState(1)

  // Fetch customer info
  const { data: customerInfo, isLoading: loadingInfo } = useQuery<CustomerInfo>({
    queryKey: ['customer-info', customerId],
    queryFn: () => api.get(`sales/customer-ledger/${customerId}/`),
  })

  // Fetch sales history
  const { data: salesData, isLoading: loadingSales } = useQuery<{ count: number; results: SaleEntry[] }>({
    queryKey: ['customer-sales-history', customerId, salesPage],
    queryFn: () => api.get(`sales/customer-ledger/${customerId}/sales/`, { page: salesPage, page_size: PAGE_SIZE }),
  })

  // Fetch payment history
  const { data: paymentsData, isLoading: loadingPayments } = useQuery<{ count: number; results: Payment[] }>({
    queryKey: ['customer-payment-history', customerId, paymentsPage],
    queryFn: () => api.get(`sales/customer-ledger/${customerId}/payments/`, { page: paymentsPage, page_size: PAGE_SIZE }),
  })

  const sales = salesData?.results ?? []
  const salesTotalCount = salesData?.count ?? 0
  const salesTotalPages = Math.ceil(salesTotalCount / PAGE_SIZE)

  const payments = paymentsData?.results ?? []
  const paymentsTotalCount = paymentsData?.count ?? 0
  const paymentsTotalPages = Math.ceil(paymentsTotalCount / PAGE_SIZE)

  const isLoading = loadingInfo || loadingSales

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading customer details...</span>
        </div>
      </AppLayout>
    )
  }

  if (!customerInfo) {
    return (
      <AppLayout>
        <div className="text-center py-20">
          <User className="w-14 h-14 mx-auto mb-4 text-gray-200" />
          <p className="text-lg font-medium text-gray-600">Customer not found</p>
          <Button className="mt-4" onClick={() => router.push('/sales/customer-sales')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Customer Accounts
          </Button>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => router.push('/sales/customer-sales')}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{customerInfo.customer_name}</h1>
              <div className="flex items-center gap-3 mt-1">
                {customerInfo.customer_phone && (
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    {customerInfo.customer_phone}
                  </p>
                )}
                {customerInfo.customer_code && (
                  <Badge variant="outline" className="text-xs">{customerInfo.customer_code}</Badge>
                )}
              </div>
            </div>
          </div>
          <div>
            {statusBadge(customerInfo.payment_status)}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Total Purchases</p>
                <TrendingUp className="w-4 h-4 text-gray-300" />
              </div>
              <p className="text-lg font-bold text-[#780E20]">{formatCurrency(customerInfo.total_purchases)}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-green-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Total Paid</p>
                <CheckCircle className="w-4 h-4 text-green-400" />
              </div>
              <p className="text-lg font-bold text-[#164E20]">{formatCurrency(customerInfo.total_paid)}</p>
            </CardContent>
          </Card>
          <Card className={`border-0 shadow-sm ring-1 ${customerInfo.outstanding_balance > 0 ? 'ring-red-100' : 'ring-green-100'}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Outstanding</p>
                {customerInfo.outstanding_balance > 0 ? (
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                ) : (
                  <CheckCircle className="w-4 h-4 text-green-400" />
                )}
              </div>
              <p className={`text-lg font-bold ${customerInfo.outstanding_balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatCurrency(customerInfo.outstanding_balance)}
              </p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Transactions</p>
                <ShoppingCart className="w-4 h-4 text-gray-300" />
              </div>
              <p className="text-lg font-bold text-gray-900">{customerInfo.total_transactions}</p>
              {customerInfo.last_purchase_date && (
                <p className="text-[10px] text-gray-400 mt-1">Last: {formatDate(customerInfo.last_purchase_date)}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sales History */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-gray-400" />
              Purchase History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingSales ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
              </div>
            ) : sales.length === 0 ? (
              <div className="text-center py-16 text-gray-500">
                <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                <p>No purchase history found</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Activity</TableHead>
                        <TableHead>Business Unit</TableHead>
                        <TableHead className="text-right">Quantity</TableHead>
                        <TableHead className="text-right">Unit Price</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead className="text-right">Paid</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sales.map((sale) => (
                        <TableRow key={sale.id}>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              <span className="text-sm">{formatDate(sale.date)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">{sale.activity_display}</Badge>
                          </TableCell>
                          <TableCell className="text-sm text-gray-600">{sale.business_unit_name || '—'}</TableCell>
                          <TableCell className="text-right font-mono text-sm">{sale.quantity}</TableCell>
                          <TableCell className="text-right text-sm">{formatCurrency(sale.unit_price)}</TableCell>
                          <TableCell className="text-right font-semibold text-sm">{formatCurrency(sale.total_amount)}</TableCell>
                          <TableCell className="text-right text-sm text-[#164E20] font-medium">
                            {sale.amount_paid > 0 ? formatCurrency(sale.amount_paid) : <span className="text-gray-300">—</span>}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {sale.balance > 0 ? (
                              <span className="font-semibold text-red-600">{formatCurrency(sale.balance)}</span>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {statusBadge(sale.payment_status)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {salesTotalPages > 1 && (
                  <Pagination
                    currentPage={salesPage}
                    totalPages={salesTotalPages}
                    totalCount={salesTotalCount}
                    pageSize={PAGE_SIZE}
                    onPageChange={setSalesPage}
                    className="mt-4"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Payment History */}
        {payments.length > 0 && (
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Banknote className="w-4 h-4 text-gray-400" />
                Payment History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingPayments ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Method</TableHead>
                          <TableHead>Reference</TableHead>
                          <TableHead>Notes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {payments.map((payment) => (
                          <TableRow key={payment.id}>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                <span className="text-sm">{formatDate(payment.date)}</span>
                              </div>
                            </TableCell>
                            <TableCell className="font-semibold text-[#164E20]">{formatCurrency(payment.amount)}</TableCell>
                            <TableCell className="text-sm">{payment.payment_method}</TableCell>
                            <TableCell className="text-sm text-gray-600">{payment.reference || '—'}</TableCell>
                            <TableCell className="text-sm text-gray-500">{payment.notes || '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  {paymentsTotalPages > 1 && (
                    <Pagination
                      currentPage={paymentsPage}
                      totalPages={paymentsTotalPages}
                      totalCount={paymentsTotalCount}
                      pageSize={PAGE_SIZE}
                      onPageChange={setPaymentsPage}
                      className="mt-4"
                    />
                  )}
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
