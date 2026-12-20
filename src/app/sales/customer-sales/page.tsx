'use client'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useApiList } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'
import {
  Search,
  Loader2,
  Users,
  Eye,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

// ── Types ────────────────────────────────────────────────────────────────────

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

export default function CustomerSalesPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterBU, setFilterBU] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  // Fetch business units for filter
  const { data: buData } = useApiList<BusinessUnit>('bus-customer-sales', 'business-units/', { page_size: 50 })
  const businessUnits = (buData?.results ?? []).filter(bu => bu.activity_type)

  // Build query params
  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (filterBU) p.business_unit = filterBU
    if (filterStatus) p.payment_status = filterStatus
    return p
  }, [page, search, filterBU, filterStatus])

  // Fetch customer ledger data
  const { data: ledgerData, isLoading } = useQuery<{ count: number; results: CustomerLedger[] }>({
    queryKey: ['customer-ledger', page, search, filterBU, filterStatus],
    queryFn: () => api.get('sales/customer-ledger/', params),
  })

  // Fetch summary stats
  const { data: summary } = useQuery<Summary>({
    queryKey: ['customer-ledger-summary', filterBU],
    queryFn: () => api.get('sales/customer-ledger/summary/', filterBU ? { business_unit: filterBU } : {}),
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
            <h1 className="text-2xl font-bold text-gray-900">Customer Accounts</h1>
            <p className="text-gray-500 text-sm mt-0.5">Customer sales ledger with purchase history and outstanding balances.</p>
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
                <p className="text-lg font-bold text-[#780E20]">{formatCurrency(summary.total_sales)}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-green-100">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-gray-500 uppercase">Collected</p>
                  <CheckCircle className="w-4 h-4 text-green-400" />
                </div>
                <p className="text-lg font-bold text-[#164E20]">{formatCurrency(summary.total_collected)}</p>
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
          <div className="w-48">
            <Select value={filterBU} onValueChange={(v) => { setFilterBU(v); setPage(1) }}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All Business Units" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Business Units</SelectItem>
                {businessUnits.map(bu => (
                  <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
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
          {(search || filterBU || filterStatus) && (
            <Button variant="outline" size="sm" className="h-9" onClick={() => { setSearch(''); setFilterBU(''); setFilterStatus(''); setPage(1) }}>
              Reset
            </Button>
          )}
        </div>

        {/* Customer Ledger Table */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-gray-400" />
              Customer Ledger
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading customer accounts...</span>
              </div>
            ) : customers.length === 0 ? (
              <div className="text-center py-20">
                <Users className="w-14 h-14 mx-auto mb-4 text-gray-200" />
                <p className="text-lg font-medium text-gray-600">No customers found</p>
                <p className="text-sm text-gray-400 mt-1">
                  {search || filterBU || filterStatus ? 'Try adjusting your filters.' : 'Customer accounts will appear here once sales are recorded.'}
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
                        <TableRow key={customer.customer_id} className="hover:bg-gray-50/50">
                          <TableCell>
                            <div>
                              <p className="font-medium text-gray-900">{customer.customer_name}</p>
                              {customer.customer_phone && (
                                <p className="text-xs text-gray-400 mt-0.5">{customer.customer_phone}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className="text-xs">{customer.total_transactions}</Badge>
                          </TableCell>
                          <TableCell className="text-right font-semibold text-sm">
                            {formatCurrency(customer.total_purchases)}
                          </TableCell>
                          <TableCell className="text-right text-sm text-[#164E20] font-medium">
                            {formatCurrency(customer.total_paid)}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {customer.outstanding_balance > 0 ? (
                              <span className="font-semibold text-red-600">{formatCurrency(customer.outstanding_balance)}</span>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {statusBadge(customer.payment_status)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Link href={`/sales/customer-sales/${customer.customer_id}`}>
                              <Button variant="outline" size="sm">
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
                {totalPages > 1 && (
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    totalCount={totalCount}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                    className="mt-4"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
