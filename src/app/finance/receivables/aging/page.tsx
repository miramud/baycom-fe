'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'
import { BarChart3, Loader2, AlertTriangle } from 'lucide-react'

type Money = number | string

/** One debtor row of GET reports/debtors/ (amounts arrive as decimal strings). */
interface DebtorRow {
  customer_id: number | null
  customer: string
  outstanding: Money
  current: Money       // 0-30 days
  days_31_60: Money
  days_61_90: Money
  over_90: Money
}

interface DebtorsResponse {
  count: number
  results: DebtorRow[]
  as_of: string
  totals: { debtors: number; outstanding: Money; current: Money; days_31_60: Money; days_61_90: Money; over_90: Money }
}

interface AgingBucket {
  customer: string
  current: number  // 0-30 days
  days30: number   // 31-60 days
  days60: number   // 61-90 days
  days90: number   // 90+ days
  total: number
}

const PAGE_SIZE = 20

const toBucket = (r: { current: Money; days_31_60: Money; days_61_90: Money; over_90: Money; outstanding: Money }) => ({
  current: Number(r.current) || 0,
  days30: Number(r.days_31_60) || 0,
  days60: Number(r.days_61_90) || 0,
  days90: Number(r.over_90) || 0,
  total: Number(r.outstanding) || 0,
})

export default function CustomerAgingPage() {
  const [page, setPage] = useState(1)

  // Debtors with ageing, every unit, paged on the server (largest balance
  // first). ``totals`` covers every debtor, not just this page.
  const { data, isLoading } = useQuery<DebtorsResponse>({
    queryKey: ['receivables-aging', page],
    queryFn: () => api.get<DebtorsResponse>('reports/debtors/', { page, page_size: PAGE_SIZE }),
  })

  const agingData: AgingBucket[] = (data?.results ?? []).map(r => ({ customer: r.customer || 'Walk-in Customer', ...toBucket(r) }))
  const totals = data?.totals
    ? toBucket(data.totals)
    : { current: 0, days30: 0, days60: 0, days90: 0, total: 0 }
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Customer Aging Report</h1>
          <p className="text-gray-600 mt-1">View accounts receivable aging analysis - Outstanding customer balances by age.</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">Current (0-30)</div>
              <div className="text-xl font-bold text-[#164E20] mt-2">{formatCurrency(totals.current)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">31-60 Days</div>
              <div className="text-xl font-bold text-blue-600 mt-2">{formatCurrency(totals.days30)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">61-90 Days</div>
              <div className="text-xl font-bold text-orange-600 mt-2">{formatCurrency(totals.days60)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">90+ Days</div>
              <div className="text-xl font-bold text-red-600 mt-2">{formatCurrency(totals.days90)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">Total Outstanding</div>
              <div className="text-xl font-bold text-gray-900 mt-2">{formatCurrency(totals.total)}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Aging Breakdown by Customer</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading aging data...</span>
              </div>
            ) : agingData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <BarChart3 className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No outstanding balances</p>
                <p className="text-sm mt-1">All customer sales are fully paid.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Current (0-30)</TableHead>
                    <TableHead className="text-right">31-60 Days</TableHead>
                    <TableHead className="text-right">61-90 Days</TableHead>
                    <TableHead className="text-right">90+ Days</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agingData.map((row, index) => (
                    <TableRow key={`${row.customer}-${index}`}>
                      <TableCell className="font-medium">{row.customer}</TableCell>
                      <TableCell className="text-right text-[#164E20]">{formatCurrency(row.current)}</TableCell>
                      <TableCell className="text-right text-blue-600">{formatCurrency(row.days30)}</TableCell>
                      <TableCell className="text-right text-orange-600">{formatCurrency(row.days60)}</TableCell>
                      <TableCell className="text-right text-red-600 font-semibold">
                        {row.days90 > 0 && <AlertTriangle className="w-4 h-4 inline mr-1" />}
                        {formatCurrency(row.days90)}
                      </TableCell>
                      <TableCell className="text-right font-bold">{formatCurrency(row.total)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-gray-50 font-bold">
                    <TableCell>TOTAL (all {totalCount} debtors)</TableCell>
                    <TableCell className="text-right text-[#164E20]">{formatCurrency(totals.current)}</TableCell>
                    <TableCell className="text-right text-blue-600">{formatCurrency(totals.days30)}</TableCell>
                    <TableCell className="text-right text-orange-600">{formatCurrency(totals.days60)}</TableCell>
                    <TableCell className="text-right text-red-600">{formatCurrency(totals.days90)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.total)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            )}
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
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
