'use client'

import { useOperationParams } from '@/hooks/useOperationParams'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useApiList } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import {
  Search,
  Loader2,
  Users,
  Eye,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Fuel,
  Wallet,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface CustomerLedger {
  customer_id: number
  customer_name: string
  customer_code: string | null
  customer_phone: string | null
  total_purchases: number
  total_paid: number
  outstanding_balance: number
  total_transactions: number
  last_purchase_date: string | null
  payment_status: 'paid' | 'partial' | 'unpaid'
}

interface BusinessUnit {
  id: number
  name: string
  activity_type: string | null
}

interface Summary {
  total_customers: number
  total_sales: number
  total_collected: number
  total_outstanding: number
  customers_with_balance: number
}

const PAGE_SIZE = 15

export default function CustomerSalesPage() {
  const { type, activity, activityType } = useOperationParams()

  const pageTitle = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  // Fetch business unit for this activity type
  const { data: buData } = useApiList<BusinessUnit>(`bus-${activityType}`, 'business-units/', {
    page_size: 50,
    activity_type: activityType
  })
  const businessUnit = buData?.results?.[0]

  // Build query params
  const queryParams = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (businessUnit) p.business_unit = businessUnit.id
    if (filterStatus) p.payment_status = filterStatus
    return p
  }, [page, search, businessUnit, filterStatus])

  // Fetch customer ledger data
  const { data: ledgerData, isLoading } = useQuery<{ count: number; results: CustomerLedger[] }>({
    queryKey: [`customer-ledger-${activityType}`, page, search, filterStatus, businessUnit?.id],
    queryFn: () => api.get('sales/customer-ledger/', queryParams),
    enabled: !!businessUnit,
  })

  // Fetch summary stats
  const { data: summary } = useQuery<Summary>({
    queryKey: [`customer-ledger-summary-${activityType}`, businessUnit?.id],
    queryFn: () => api.get('sales/customer-ledger/summary/', businessUnit ? { business_unit: businessUnit.id } : {}),
    enabled: !!businessUnit,
  })

  const customers = ledgerData?.results ?? []
  const totalCount = ledgerData?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <Fuel className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900"><span className="block text-sm font-medium text-gray-500">{pageTitle}</span>Customers</h1>
                <p className="text-gray-500 text-sm mt-0.5">Customer sales ledger with purchase history and outstanding balances.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-gray-500 uppercase">Total Customers</p>
                  <Users className="w-4 h-4 text-gray-300" />
                </div>
                <p className="text-lg font-bold text-gray-900">{summary.total_customers}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-gray-500 uppercase">Total Sales</p>
                  <TrendingUp className="w-4 h-4 text-gray-300" />
                </div>
                <p className="text-lg font-bold text-blue-600">{formatCurrency(summary.total_sales)}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-green-100">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-gray-500 uppercase">Collected</p>
                  <CheckCircle className="w-4 h-4 text-green-400" />
                </div>
                <p className="text-lg font-bold text-green-700">{formatCurrency(summary.total_collected)}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-red-100">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-gray-500 uppercase">Outstanding</p>
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </div>
                <p className="text-lg font-bold text-red-600">{formatCurrency(summary.total_outstanding)}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-amber-100">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-gray-500 uppercase">With Balance</p>
                  <DollarSign className="w-4 h-4 text-amber-400" />
                </div>
                <p className="text-lg font-bold text-amber-600">{summary.customers_with_balance}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px] max-w-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                className="pl-9 h-9 text-sm"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search customers..."
              />
            </div>
          </div>
          <div className="w-40">
            <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setPage(1) }}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Status</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
                <SelectItem value="unpaid">Unpaid</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {(search || filterStatus) && (
            <Button variant="outline" size="sm" className="h-9" onClick={() => { setSearch(''); setFilterStatus(''); setPage(1) }}>
              Reset
            </Button>
          )}
        </div>

        {/* Customer Ledger Table */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-gray-400" />
              Customer Ledger ({totalCount})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <span className="ml-3 text-gray-500">Loading customer accounts...</span>
              </div>
            ) : customers.length === 0 ? (
              <div className="text-center py-20">
                <Users className="w-14 h-14 mx-auto mb-4 text-gray-200" />
                <p className="text-lg font-medium text-gray-600">No customers found</p>
                <p className="text-sm text-gray-400 mt-1">
                  {search || filterStatus ? 'Try adjusting your filters.' : 'Customer accounts will appear here once sales are recorded.'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Customer</TableHead>
                        <TableHead className="text-center">Transactions</TableHead>
                        <TableHead className="text-right">Total Purchases</TableHead>
                        <TableHead className="text-right">Total Paid</TableHead>
                        <TableHead className="text-right">Outstanding</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customers.map((customer) => (
                        <TableRow key={customer.customer_id}>
                          <TableCell>
                            <div>
                              <p className="font-medium text-gray-900">{customer.customer_name}</p>
                              {customer.customer_phone && (
                                <p className="text-xs text-gray-400 mt-0.5">{customer.customer_phone}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-center text-sm text-gray-600">
                            {customer.total_transactions}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm">
                            {formatCurrency(customer.total_purchases)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm text-green-600">
                            {formatCurrency(customer.total_paid)}
                          </TableCell>
                          <TableCell className={`text-right font-mono text-sm font-semibold ${Number(customer.outstanding_balance) > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                            {formatCurrency(customer.outstanding_balance)}
                          </TableCell>
                          <TableCell className="text-center">
                            <StatusBadge status={customer.payment_status} type="payment" />
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            {Number(customer.outstanding_balance) > 0 && (
                              <Link href={`/operations/${type}/${activity}/payments?customer=${customer.customer_id}`}>
                                <Button variant="outline" size="sm" className="h-8 mr-1">
                                  <Wallet className="w-3.5 h-3.5 mr-1.5" />
                                  Customer paid
                                </Button>
                              </Link>
                            )}
                            <Link href={`/customers/${customer.customer_id}`}>
                              <Button variant="ghost" size="sm" className="h-8">
                                <Eye className="w-3.5 h-3.5 mr-1.5" />
                                View Details
                              </Button>
                            </Link>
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
      </div>
    </AppLayout>
  )
}
