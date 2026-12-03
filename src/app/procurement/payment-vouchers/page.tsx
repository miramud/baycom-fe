'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  Search,
  Loader2,
  CreditCard,
  CheckCircle,
  Clock,
  AlertTriangle,
  Eye,
  FileText,
  User,
  Banknote,
  ArrowRight,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

const PAGE_SIZE = 15

interface PaymentVoucher {
  id: number
  voucher_number: string
  memo: number
  memo_number: string | null
  memo_title: string | null
  supplier: number | null
  supplier_name: string | null
  business_unit: number | null
  business_unit_name: string | null
  payee_name: string
  amount: string | number
  payment_method: string
  bank_name: string
  bank_account_number: string
  description: string
  payment_reference: string
  status: string
  paid_by_name: string | null
  paid_at: string | null
  created_at: string
  created_by_name: string | null
}

interface BusinessUnit {
  id: number
  name: string
  activity_type: string | null
}

const statusBadge = (s: string) => {
  switch (s) {
    case 'paid':
      return (
        <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-green-400 text-green-700 bg-green-50">
          <CheckCircle className="w-3 h-3 mr-1" />Paid
        </Badge>
      )
    case 'cancelled':
      return (
        <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-red-400 text-red-700 bg-red-50">
          <AlertTriangle className="w-3 h-3 mr-1" />Cancelled
        </Badge>
      )
    default:
      return (
        <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-gray-300 text-gray-700 bg-gray-50">
          <Clock className="w-3 h-3 mr-1" />Draft
        </Badge>
      )
  }
}

const fmtMethod = (m: string) =>
  m ? m.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : '—'

export default function PaymentVouchersPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterBU, setFilterBU] = useState('')

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE, ordering: '-created_at' }
    if (search) p.search = search
    if (filterStatus) p.status = filterStatus
    if (filterBU) p.business_unit = filterBU
    return p
  }, [page, search, filterStatus, filterBU])

  const { data, isLoading } = useApiList<PaymentVoucher>(
    'payment-vouchers',
    'payment-vouchers/',
    params,
  )
  const vouchers = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const { data: buData } = useApiList<BusinessUnit>('bus-vouchers', 'business-units/', { page_size: 50 })
  const businessUnits = (buData?.results ?? []).filter(b => b.activity_type)

  // Stats (calculated on current page — for totals across all pages, a backend summary would be better)
  const totalVouchers = totalCount
  const paidCount = vouchers.filter(v => v.status === 'paid').length
  const pendingCount = vouchers.filter(v => v.status === 'draft').length
  const totalOutstanding = vouchers
    .filter(v => v.status === 'draft')
    .reduce((s, v) => s + Number(v.amount || 0), 0)
  const totalPaid = vouchers
    .filter(v => v.status === 'paid')
    .reduce((s, v) => s + Number(v.amount || 0), 0)

  const hasFilters = !!search || !!filterStatus || !!filterBU

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Payment Vouchers</h1>
            <p className="text-gray-500 text-sm mt-0.5">
              Auto-generated when a memo is approved. Review, mark as paid, and download each voucher.
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Total Vouchers</p>
                <CreditCard className="w-4 h-4 text-gray-300" />
              </div>
              <p className="text-xl font-bold text-gray-900">{totalVouchers}</p>
              <p className="text-[10px] text-gray-400 mt-1">
                {paidCount} paid &middot; {pendingCount} draft
              </p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-green-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Amount Paid</p>
                <CheckCircle className="w-4 h-4 text-green-400" />
              </div>
              <p className="text-xl font-bold text-[#164E20]">{formatCurrency(totalPaid)}</p>
              <p className="text-[10px] text-gray-400 mt-1">On this page</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-amber-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Outstanding</p>
                <Banknote className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-xl font-bold text-amber-700">{formatCurrency(totalOutstanding)}</p>
              <p className="text-[10px] text-gray-400 mt-1">Pending payment</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Finance Created</p>
                <FileText className="w-4 h-4 text-gray-300" />
              </div>
              <p className="text-xl font-bold text-gray-900">From approved memos</p>
              <p className="text-[10px] text-gray-400 mt-1">Finance creates PVs from approved memos</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px] max-w-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                className="pl-9 h-9 text-sm"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search by voucher #, payee, memo #..."
              />
            </div>
          </div>
          <div className="w-40">
            <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setPage(1) }}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All statuses" />
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
          <div className="w-48">
            <Select value={filterBU} onValueChange={(v) => { setFilterBU(v); setPage(1) }}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All business units" />
                <SelectContent>
                  <SelectItem value="">All business units</SelectItem>
                  {businessUnits.map(bu => (
                    <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                  ))}
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
          {hasFilters && (
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => { setSearch(''); setFilterStatus(''); setFilterBU(''); setPage(1) }}
            >
              Reset
            </Button>
          )}
        </div>

        {/* Table */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
              </div>
            ) : vouchers.length === 0 ? (
              <div className="text-center py-20 text-gray-500">
                <CreditCard className="w-14 h-14 mx-auto mb-3 text-gray-200" />
                <p className="text-lg font-medium text-gray-600">No vouchers yet</p>
                <p className="text-sm mt-1">
                  {hasFilters
                    ? 'Try clearing your filters to see all vouchers.'
                    : 'Vouchers are created automatically when a memo is approved.'}
                </p>
                {!hasFilters && (
                  <Link href="/procurement/memos">
                    <Button variant="outline" className="mt-4">
                      Go to Memos
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Voucher #</TableHead>
                      <TableHead>Memo</TableHead>
                      <TableHead>Payee</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vouchers.map(v => (
                      <TableRow key={v.id} className="hover:bg-gray-50">
                        <TableCell className="font-medium font-mono text-sm">{v.voucher_number}</TableCell>
                        <TableCell>
                          <Link
                            href={`/procurement/memos/${v.memo}`}
                            className="text-[#780E20] hover:underline text-sm font-medium"
                          >
                            {v.memo_number || '—'}
                          </Link>
                          {v.memo_title && (
                            <p className="text-xs text-gray-400 truncate max-w-[180px]">{v.memo_title}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span className="text-sm">{v.payee_name || '—'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-[#164E20]">
                          {formatCurrency(Number(v.amount))}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">{fmtMethod(v.payment_method)}</TableCell>
                        <TableCell>{statusBadge(v.status)}</TableCell>
                        <TableCell className="text-sm">
                          <p>{formatDate(v.created_at)}</p>
                          {v.created_by_name && (
                            <p className="text-xs text-gray-400">{v.created_by_name}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Link href={`/procurement/payment-vouchers/${v.id}`}>
                            <Button variant="outline" size="sm">
                              <Eye className="w-3.5 h-3.5 mr-1" />
                              Open
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {totalPages > 1 && (
              <div className="p-4">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
