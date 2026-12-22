'use client'

import { useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/ui/Toast'
import { extractErrorMessage } from '@/lib/errorUtils'
import { useRouter, useParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import api from '@/lib/api-client'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import {
  ArrowLeft,
  Users,
  Phone,
  Mail,
  FileText,
  MapPin,
  CreditCard,
  Calendar,
  Receipt,
  Download,
  ArrowUpRight,
  ArrowDownLeft,
  AlertCircle,
  Loader2,
  Fuel,
  Droplets,
  TrendingUp,
  Building,
  Hash,
  Tag,
  CheckCircle,
  Filter,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

// ── Types ────────────────────────────────────────────────────────────────────

type CustomerType = 'peddling' | 'lubricant' | 'trading'

interface CustomerCategory {
  id: number
  name: string
  is_active: boolean
}

interface Customer {
  id: number
  customer_type: CustomerType
  customer_type_display: string
  name: string
  code: string
  phone: string
  email: string
  tin?: string
  supplier?: number | null
  supplier_account?: { id: number; name: string; code: string; tin: string; balance: number | string; net: number | string } | null
  address: string
  categories: CustomerCategory[]
  credit_limit: number
  current_balance: number
  status: string
  status_display: string
  is_active: boolean
  created_at: string
  updated_at: string
  created_by: number | null
  updated_by: number | null
}

interface CustomerTransaction {
  id: number
  customer: number
  customer_name: string
  transaction_type: string
  transaction_type_display: string
  amount: number
  balance_before: number
  balance_after: number
  reference: string
  description: string
  business_unit: number | null
  created_at: string
  created_by: number | null
}

// ── Constants ────────────────────────────────────────────────────────────────

const CUSTOMER_TYPE_CONFIG: Record<CustomerType, {
  label: string
  icon: typeof Fuel
  color: string
  bgColor: string
  borderColor: string
  gradientFrom: string
}> = {
  peddling: {
    label: 'Peddling',
    icon: Fuel,
    color: 'text-[#D6892E]',
    bgColor: 'bg-[#D6892E]/10',
    borderColor: 'border-[#D6892E]',
    gradientFrom: 'from-[#D6892E]',
  },
  lubricant: {
    label: 'Lubricant',
    icon: Droplets,
    color: 'text-[#164E20]',
    bgColor: 'bg-[#164E20]/10',
    borderColor: 'border-[#164E20]',
    gradientFrom: 'from-[#164E20]',
  },
  trading: {
    label: 'Trading',
    icon: TrendingUp,
    color: 'text-[#780E20]',
    bgColor: 'bg-[#780E20]/10',
    borderColor: 'border-[#780E20]',
    gradientFrom: 'from-[#780E20]',
  },
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const getStatusBadge = (status: string) => {
  const config: Record<string, string> = {
    active: 'bg-green-100 text-green-800 border-green-200',
    inactive: 'bg-gray-100 text-gray-700 border-gray-200',
    suspended: 'bg-amber-100 text-amber-800 border-amber-200',
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${config[status] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
      {status === 'active' && <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

const getTransactionTypeBadge = (type: string) => {
  const config: Record<string, string> = {
    sale: 'bg-[#780E20]/10 text-[#780E20] border-[#780E20]/20',
    payment: 'bg-green-100 text-green-800 border-green-200',
    credit: 'bg-blue-100 text-blue-800 border-blue-200',
    debit: 'bg-red-100 text-red-800 border-red-200',
    adjustment: 'bg-amber-100 text-amber-800 border-amber-200',
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${config[type] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
      {type.charAt(0).toUpperCase() + type.slice(1)}
    </span>
  )
}

// ── Page Component ───────────────────────────────────────────────────────────

export default function CustomerDetailPage() {
  const router = useRouter()
  const params = useParams()
  const customerId = params.id as string
  const [filterType, setFilterType] = useState('all')
  const [txnPage, setTxnPage] = useState(1)
  const [salesPage, setSalesPage] = useState(1)
  const TXN_PAGE_SIZE = 15
  const SALES_PAGE_SIZE = 15

  // Fetch customer details
  const { data: customer, isLoading: customerLoading } = useQuery<Customer>({
    queryKey: ['customer-detail', customerId],
    queryFn: () => api.get<Customer>(`customers/${customerId}/`),
  })

  // Fetch customer transactions — one page at a time, type filter applied server-side
  const { data: transactionsData, isLoading: transactionsLoading } = useQuery<{
    results: CustomerTransaction[]
    count: number
  }>({
    queryKey: ['customer-transactions', customerId, txnPage, filterType],
    queryFn: () => api.get(`customers/transactions/`, {
      customer: customerId, page: txnPage, page_size: TXN_PAGE_SIZE,
      ...(filterType !== 'all' ? { transaction_type: filterType } : {}),
    }),
    enabled: !!customerId,
    placeholderData: keepPreviousData,
  })

  // Total transaction count regardless of the type filter (count only)
  const { data: transactionTotal } = useQuery<{ count: number }>({
    queryKey: ['customer-transactions-count', customerId],
    queryFn: () => api.get(`customers/transactions/`, { customer: customerId, page_size: 1 }),
    enabled: !!customerId,
  })

  // Fetch sales summary: one page of entries plus the summary over all of them
  const { data: salesSummary } = useQuery<{
    count: number
    summary: { total_sales: number; total_paid: number; total_balance: number; total_entries: number; payment_rate_pct: number }
    results: {
      id: number; date: string; activity_type: string; activity_type_display: string
      customer_name: string; quantity: number; unit_price: number; total: number
      cost_price: number | null; profit: number; amount_paid: number; balance: number
      payment_status: string; recorded_by_name: string | null; created_at: string
    }[]
  }>({
    queryKey: ['customer-sales-summary', customerId, salesPage],
    queryFn: () => api.get(`customers/${customerId}/sales-summary/`, { page: salesPage, page_size: SALES_PAGE_SIZE }),
    enabled: !!customerId,
    placeholderData: keepPreviousData,
  })

  const filteredTransactions = transactionsData?.results ?? []
  const filteredTransactionCount = transactionsData?.count ?? 0
  const transactionCount = transactionTotal?.count ?? 0
  const txnTotalPages = Math.ceil(filteredTransactionCount / TXN_PAGE_SIZE)

  const paginatedSalesEntries = salesSummary?.results ?? []
  const salesEntryCount = salesSummary?.count ?? 0
  const salesTotalPages = Math.ceil(salesEntryCount / SALES_PAGE_SIZE)

  // The sales summary covers every sale entry, not just the page shown
  const totalSales = salesSummary?.summary.total_sales ?? 0
  const totalPayments = salesSummary?.summary.total_paid ?? 0

  // Loading state
  if (customerLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          {/* Skeleton header */}
          <div className="flex items-center gap-4">
            <div className="w-20 h-10 bg-gray-200 rounded-lg animate-pulse" />
            <div className="space-y-2">
              <div className="w-48 h-7 bg-gray-200 rounded animate-pulse" />
              <div className="w-72 h-5 bg-gray-100 rounded animate-pulse" />
            </div>
          </div>
          {/* Skeleton cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-64 bg-gray-100 rounded-xl animate-pulse" />
            <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </AppLayout>
    )
  }

  // Not found state
  if (!customer) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-24 text-gray-500">
          <AlertCircle className="w-16 h-16 mb-4 text-gray-300" />
          <h2 className="text-2xl font-bold text-gray-900">Customer Not Found</h2>
          <p className="text-gray-500 mt-2">The customer you&apos;re looking for doesn&apos;t exist.</p>
          <Button variant="outline" onClick={() => router.back()} className="mt-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </div>
      </AppLayout>
    )
  }

  const typeConfig = CUSTOMER_TYPE_CONFIG[customer.customer_type] || CUSTOMER_TYPE_CONFIG.trading
  const TypeIcon = typeConfig.icon
  const availableCredit = Math.max(0, customer.credit_limit - customer.current_balance)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Customer Details</h1>
              <p className="text-gray-500 text-sm mt-0.5">Complete profile and transaction history</p>
            </div>
          </div>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export Statement
          </Button>
        </div>

        {/* Customer Profile + Financial Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Customer Profile Card */}
          <Card className="lg:col-span-2 overflow-hidden">
            {/* Gradient accent bar */}
            <div className={`h-1.5 bg-gradient-to-r ${typeConfig.gradientFrom} to-[#D6892E]`} />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <Users className="w-5 h-5 text-[#780E20]" />
                Customer Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-5">
                {/* Avatar */}
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 ${typeConfig.bgColor} ring-2 ring-white shadow-sm`}>
                  <TypeIcon className={`w-8 h-8 ${typeConfig.color}`} />
                </div>

                <div className="flex-1 min-w-0">
                  {/* Name + Badges */}
                  <div className="flex flex-wrap items-center gap-2.5 mb-4">
                    <h2 className="text-xl font-bold text-gray-900">{customer.name}</h2>
                    {getStatusBadge(customer.status)}
                    <Badge variant="outline" className={`${typeConfig.borderColor} ${typeConfig.color} ${typeConfig.bgColor} gap-1.5 font-medium`}>
                      <TypeIcon className="w-3 h-3" />
                      {typeConfig.label}
                    </Badge>
                  </div>

                  {/* Details grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm">
                    <div className="flex items-center gap-2.5">
                      <Hash className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-500">Code:</span>
                      <span className="font-mono font-semibold text-[#780E20]">{customer.code}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-500">Email:</span>
                      <span className="font-medium text-gray-900">{customer.email || 'Not provided'}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-500">TIN:</span>
                      <TinField customerId={customerId} tin={customer.tin || ''} />
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-500">Phone:</span>
                      <span className="font-medium text-gray-900">{customer.phone || 'Not provided'}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-500">Member Since:</span>
                      <span className="font-medium text-gray-900">{formatDate(customer.created_at)}</span>
                    </div>
                    <div className="flex items-start gap-2.5 md:col-span-2">
                      <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-500">Address:</span>
                      <span className="font-medium text-gray-900">{customer.address || 'Not provided'}</span>
                    </div>
                    {customer.categories.length > 0 && (
                      <div className="flex items-start gap-2.5 md:col-span-2">
                        <Tag className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-500">Categories:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {customer.categories.map((cat) => (
                            <Badge key={cat.id} variant="outline" className="text-xs border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5">
                              {cat.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Financial Summary Card */}
          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-[#164E20] to-[#D6892E]" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <DollarSign className="w-5 h-5 text-[#164E20]" />
                Financial Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 text-sm">Credit Limit</span>
                  <span className="font-bold text-lg text-gray-900">{formatCurrency(customer.credit_limit)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 text-sm">Current Balance</span>
                  <span className={`font-bold text-lg ${customer.current_balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {formatCurrency(customer.current_balance)}
                  </span>
                </div>

                <div className="border-t border-gray-100 pt-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 text-sm">Available Credit</span>
                    <span className="font-semibold text-green-600">{formatCurrency(availableCredit)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 text-sm">Total Transactions</span>
                    <span className="font-semibold text-gray-900">{transactionCount}</span>
                  </div>
                </div>

                {/* Credit usage bar */}
                {customer.credit_limit > 0 && (
                  <div className="pt-2">
                    <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                      <span>Credit Usage</span>
                      <span>{Math.round((customer.current_balance / customer.credit_limit) * 100)}%</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          customer.current_balance / customer.credit_limit > 0.8
                            ? 'bg-red-500'
                            : customer.current_balance / customer.credit_limit > 0.5
                            ? 'bg-amber-500'
                            : 'bg-[#164E20]'
                        }`}
                        style={{ width: `${Math.min(100, (customer.current_balance / customer.credit_limit) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <SupplierLink customerId={customerId} customer={customer} />

        {/* Transaction Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-[#780E20]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Total Sales</p>
                  <p className="text-2xl font-bold text-[#780E20] mt-1">{formatCurrency(totalSales)}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#780E20]/10 flex items-center justify-center">
                  <ArrowUpRight className="w-6 h-6 text-[#780E20]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-[#164E20]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Total Payments</p>
                  <p className="text-2xl font-bold text-[#164E20] mt-1">{formatCurrency(totalPayments)}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#164E20]/10 flex items-center justify-center">
                  <ArrowDownLeft className="w-6 h-6 text-[#164E20]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-[#D6892E]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Net Balance</p>
                  <p className={`text-2xl font-bold mt-1 ${(totalSales - totalPayments) > 0 ? 'text-red-600' : 'text-[#164E20]'}`}>
                    {formatCurrency(totalSales - totalPayments)}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#D6892E]/10 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-[#D6892E]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-slate-400">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Transactions</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{transactionCount}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                  <Receipt className="w-6 h-6 text-slate-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Sales Entries & Reconciliation ──────────────────────────── */}
        {salesSummary && salesEntryCount > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <CardTitle className="flex items-center gap-2 text-gray-800">
                  <Fuel className="w-5 h-5 text-[#D6892E]" />
                  Sales & Payment Reconciliation
                </CardTitle>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-gray-500">Total: <span className="font-bold text-gray-900">{formatCurrency(salesSummary.summary.total_sales)}</span></span>
                  <span className="text-gray-500">Paid: <span className="font-bold text-[#164E20]">{formatCurrency(salesSummary.summary.total_paid)}</span></span>
                  {salesSummary.summary.total_balance > 0 && (
                    <span className="text-gray-500">Owing: <span className="font-bold text-red-600">{formatCurrency(salesSummary.summary.total_balance)}</span></span>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Payment rate bar */}
              <div className="mb-4 p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-gray-500">Payment Rate</span>
                  <span className="text-xs font-bold text-gray-700">{salesSummary.summary.payment_rate_pct}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div className="h-2.5 rounded-full transition-all" style={{
                    width: `${Math.min(salesSummary.summary.payment_rate_pct, 100)}%`,
                    backgroundColor: salesSummary.summary.payment_rate_pct >= 90 ? '#164E20' : salesSummary.summary.payment_rate_pct >= 50 ? '#D6892E' : '#dc2626',
                  }} />
                </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Operation</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedSalesEntries.map((e) => (
                      <TableRow key={e.id}>
                        <TableCell className="text-sm">{formatDate(e.date)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">{e.activity_type_display}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm">{new Intl.NumberFormat('en-NG').format(e.quantity)}</TableCell>
                        <TableCell className="text-right text-sm">{formatCurrency(e.unit_price)}</TableCell>
                        <TableCell className="text-right font-semibold text-sm">{formatCurrency(e.total)}</TableCell>
                        <TableCell className="text-right text-sm text-[#164E20]">{e.amount_paid > 0 ? formatCurrency(e.amount_paid) : <span className="text-gray-300">—</span>}</TableCell>
                        <TableCell className="text-right text-sm">
                          {e.balance > 0 ? (
                            <span className="text-red-600 font-semibold">{formatCurrency(e.balance)}</span>
                          ) : (
                            <span className="text-green-600 font-semibold">{formatCurrency(0)}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {e.payment_status === 'paid' ? (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-green-300 text-green-700 bg-green-50">Paid</Badge>
                          ) : e.payment_status === 'partial' ? (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-300 text-amber-700 bg-amber-50">Partial</Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-red-300 text-red-700 bg-red-50">Unpaid</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {/* Totals */}
                    <TableRow className="border-t-2 border-gray-200 bg-gray-50/50 font-semibold">
                      <TableCell colSpan={4} className="text-gray-700">{salesSummary.summary.total_entries} sales</TableCell>
                      <TableCell className="text-right text-[#780E20]">{formatCurrency(salesSummary.summary.total_sales)}</TableCell>
                      <TableCell className="text-right text-[#164E20]">{formatCurrency(salesSummary.summary.total_paid)}</TableCell>
                      <TableCell className="text-right">
                        {salesSummary.summary.total_balance > 0 ? (
                          <span className="text-red-600">{formatCurrency(salesSummary.summary.total_balance)}</span>
                        ) : (
                          <span className="text-green-600">{formatCurrency(0)}</span>
                        )}
                      </TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
              {salesTotalPages > 1 && (
                <Pagination currentPage={salesPage} totalPages={salesTotalPages} totalCount={salesEntryCount} pageSize={SALES_PAGE_SIZE} onPageChange={setSalesPage} className="mt-4" />
              )}
            </CardContent>
          </Card>
        )}

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <Receipt className="w-5 h-5 text-[#780E20]" />
                Transaction History
              </CardTitle>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#780E20]/20 focus:border-[#780E20]"
                  value={filterType}
                  onChange={(e) => { setFilterType(e.target.value); setTxnPage(1) }}
                >
                  <option value="all">All Types</option>
                  <option value="sale">Sales</option>
                  <option value="payment">Payments</option>
                  <option value="credit">Credits</option>
                  <option value="debit">Debits</option>
                  <option value="adjustment">Adjustments</option>
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {transactionsLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-7 h-7 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading transactions...</span>
              </div>
            ) : filteredTransactions.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                    <TableHead className="text-right">Balance After</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.map((transaction) => {
                    const amount = parseFloat(String(transaction.amount)) || 0
                    const isDebit = transaction.transaction_type === 'sale' || transaction.transaction_type === 'debit'
                    const isCredit = transaction.transaction_type === 'payment' || transaction.transaction_type === 'credit'
                    const balanceAfter = parseFloat(String(transaction.balance_after)) || 0

                    return (
                      <TableRow key={transaction.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            <span className="text-sm">{formatDate(transaction.created_at)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getTransactionTypeBadge(transaction.transaction_type)}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-gray-900 text-sm">{transaction.description || 'N/A'}</p>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-xs text-[#780E20]">{transaction.reference || '-'}</span>
                        </TableCell>
                        <TableCell className="text-right">
                          {isDebit ? (
                            <span className="font-semibold text-red-600">{formatCurrency(amount)}</span>
                          ) : (
                            <span className="text-gray-300">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {isCredit ? (
                            <span className="font-semibold text-green-600">{formatCurrency(amount)}</span>
                          ) : (
                            <span className="text-gray-300">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={`font-semibold ${balanceAfter > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {formatCurrency(balanceAfter)}
                          </span>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Receipt className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No transactions found</p>
                <p className="text-sm mt-1">
                  {filterType !== 'all' ? 'Try changing the filter type.' : 'This customer has no transaction history yet.'}
                </p>
              </div>
            )}
            {txnTotalPages > 1 && (
              <Pagination currentPage={txnPage} totalPages={txnTotalPages} totalCount={filteredTransactionCount} pageSize={TXN_PAGE_SIZE} onPageChange={setTxnPage} className="mt-4" />
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}

/** The customer's TIN, editable in place: NRS clears a business customer's invoices against it. Blank is fine. */
function TinField({ customerId, tin }: { customerId: string; tin: string }) {
  const qc = useQueryClient()
  const { addToast } = useToast()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(tin)
  const [saving, setSaving] = useState(false)
  const save = async () => {
    setSaving(true)
    try {
      await api.patch(`customers/${customerId}/`, { tin: value.trim() })
      await qc.invalidateQueries({ queryKey: ['customer-detail', customerId] })
      qc.invalidateQueries({ queryKey: ['einv-missing-tins'] })
      addToast({ type: 'success', title: 'TIN saved', message: value.trim() || 'Cleared' })
      setEditing(false)
    } catch (e) {
      addToast({ type: 'error', title: 'TIN not saved', message: extractErrorMessage(e) })
    } finally { setSaving(false) }
  }
  if (!editing) {
    return (
      <span className="flex items-center gap-2">
        <span className="font-medium text-gray-900">{tin || 'Not provided'}</span>
        <button onClick={() => { setValue(tin); setEditing(true) }} className="text-xs font-medium text-[#780E20] hover:underline">
          {tin ? 'Change' : 'Add TIN'}</button>
      </span>
    )
  }
  return (
    <span className="flex items-center gap-2">
      <input autoFocus value={value} onChange={e => setValue(e.target.value)} placeholder="e.g. 12345678-0001"
        onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }}
        className="h-8 w-40 rounded border border-gray-300 px-2 text-sm" />
      <button onClick={save} disabled={saving} className="text-xs font-medium text-[#780E20] hover:underline disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button>
      <button onClick={() => setEditing(false)} className="text-xs text-gray-500 hover:underline">Cancel</button>
    </span>
  )
}

/**
 * A company we both sell to and buy from (SHAFA Holdings: our haulage client and LPG supplier).
 * Linked, the two records share one TIN, and this shows what each side owes and the net.
 */
function SupplierLink({ customerId, customer }: { customerId: string; customer: Customer }) {
  const qc = useQueryClient()
  const { addToast } = useToast()
  const [picking, setPicking] = useState(false)
  const [choice, setChoice] = useState('')
  const { data: suppliers } = useQuery<{ results: { id: number; name: string; code: string; customer_account: { id: number } | null }[] }>({
    queryKey: ['suppliers-for-link'], queryFn: () => api.get('suppliers/', { page_size: 500 }), enabled: picking })
  const link = async (supplier: number | null) => {
    try {
      await api.patch(`customers/${customerId}/`, { supplier })
      await qc.invalidateQueries({ queryKey: ['customer-detail', customerId] })
      addToast({ type: 'success', title: supplier ? 'Linked' : 'Unlinked', message: supplier ? 'Customer and supplier are one company' : 'Supplier link removed' })
      setPicking(false)
    } catch (e) {
      addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e) })
    }
  }
  const sup = customer.supplier_account
  if (!sup && !picking) {
    return (
      <p className="text-sm text-gray-500">Do we also buy from {customer.name}?{' '}
        <button onClick={() => setPicking(true)} className="font-medium text-[#780E20] hover:underline">Link its supplier record</button></p>
    )
  }
  if (!sup) {
    const free = (suppliers?.results ?? []).filter(x => !x.customer_account)
    return (
      <Card><CardContent className="pt-6 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-gray-700">Same company as supplier:</span>
        <select value={choice} onChange={e => setChoice(e.target.value)} className="h-9 rounded border border-gray-300 px-2 text-sm min-w-64">
          <option value="">Choose a supplier…</option>
          {free.map(x => <option key={x.id} value={x.id}>{x.name} ({x.code})</option>)}
        </select>
        <Button size="sm" disabled={!choice} onClick={() => link(Number(choice))}>Link</Button>
        <Button size="sm" variant="outline" onClick={() => setPicking(false)}>Cancel</Button>
        <span className="basis-full text-xs text-gray-500">Linked records share one TIN. If both already have a TIN, they must match.</span>
      </CardContent></Card>
    )
  }
  const net = Number(sup.net)
  return (
    <Card className="overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-[#164E20] to-[#780E20]" />
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-gray-800 text-base">Also our supplier: {sup.name}</CardTitle>
        <button onClick={() => link(null)} className="text-xs text-gray-500 hover:underline">Unlink</button>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div><p className="text-gray-500">They owe us</p><p className="text-lg font-semibold text-gray-900">{formatCurrency(customer.current_balance)}</p></div>
          <div><p className="text-gray-500">We owe them <span className="text-xs">(supplier {sup.code})</span></p><p className="text-lg font-semibold text-gray-900">{formatCurrency(Number(sup.balance))}</p></div>
          <div><p className="text-gray-500">Net</p><p className={`text-lg font-bold ${net >= 0 ? 'text-[#164E20]' : 'text-[#780E20]'}`}>
            {formatCurrency(Math.abs(net))} <span className="text-xs font-normal text-gray-500">{net > 0 ? 'in our favour' : net < 0 ? 'in their favour' : ''}</span></p></div>
        </div>
        <p className="mt-3 text-xs text-gray-500">Each side is invoiced and paid separately; this is only the overall position. The TIN is shared with the supplier record.</p>
      </CardContent>
    </Card>
  )
}
