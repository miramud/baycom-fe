'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { useQuery } from '@tanstack/react-query'
import { useApiList } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { formatDate, formatCurrency } from '@/lib/utils'
import { ShoppingCart, Search, Loader2 } from 'lucide-react'

/** One sale of GET sales/lodgements/pending-sales/ (amounts arrive as numbers). */
interface Sale {
  sale_entry_id: number
  date: string
  business_unit_id: number
  business_unit_name: string
  customer_name: string | null
  sale_type: string
  total_amount: number
  paid_at_sale: number
  already_lodged: number
  settled: number
  outstanding: number
  payment_status: 'completed' | 'partial' | 'pending'
}

interface SalesSummary {
  total_sales: number
  total_lodged_against_sales: number
  total_settled: number
  total_remaining: number
  customers_owe?: number
  cash_not_lodged?: number
}

const PAGE_SIZE = 20

export default function CustomerSalesPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState<string>('all')
  const [paymentFilter, setPaymentFilter] = useState<string>('all')

  const { data: unitsData } = useApiList<{ id: number; name: string }>('business-units-all', 'business-units/', { page_size: 100 })
  const units = unitsData?.results ?? []

  // Every customer sale with what was lodged / settled against it, filtered
  // and paged on the server.
  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (unitFilter !== 'all') p.business_unit = unitFilter
    if (paymentFilter !== 'all') p.payment_status = paymentFilter
    return p
  }, [page, search, unitFilter, paymentFilter])
  const { data, isLoading } = useApiList<Sale>('receivables-sales', 'sales/lodgements/pending-sales/', params)

  // Totals for the selected unit (or all units) - not narrowed by search/status
  const summaryParams = useMemo(() => (unitFilter !== 'all' ? { business_unit: unitFilter } : {}), [unitFilter])
  const { data: summary } = useQuery<SalesSummary>({
    queryKey: ['receivables-sales-summary', summaryParams],
    queryFn: () => api.get<SalesSummary>('sales/lodgements/summary/', summaryParams),
  })

  const sales = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const totalSales = Number(summary?.total_sales ?? 0)
  const totalPaid = Number(summary?.total_lodged_against_sales ?? 0) + Number(summary?.total_settled ?? 0)
  const totalOutstanding = Number(summary?.total_remaining ?? 0)

  const getPaymentStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      completed: { color: 'bg-[#164E20]', label: 'Paid' },
      partial: { color: 'bg-orange-600', label: 'Partial' },
      pending: { color: 'bg-red-600', label: 'Unpaid' },
    }
    const config = variants[status] || { color: 'bg-gray-400', label: status }
    return <Badge className={config.color}>{config.label}</Badge>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Customer Sales</h1>
          <p className="text-gray-600 mt-1">Customer sales from every unit, with what has been lodged or settled against them.</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm font-medium text-gray-500">Total Sales</div>
              <div className="text-2xl font-bold text-gray-900 mt-2">{formatCurrency(totalSales)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm font-medium text-gray-500">Total Paid</div>
              <div className="text-2xl font-bold text-[#164E20] mt-2">{formatCurrency(totalPaid)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm font-medium text-gray-500">Customers owe</div>
              <div className="text-2xl font-bold text-red-600 mt-2">{formatCurrency(Number(summary?.customers_owe ?? totalOutstanding))}</div>
              {Number(summary?.cash_not_lodged || 0) > 0 && (
                <div className="text-xs text-gray-500 mt-1">
                  Also {formatCurrency(Number(summary?.cash_not_lodged))} cash taken but not yet banked
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Customer Sales ({totalCount})</CardTitle>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search customer, phone..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                    className="pl-10"
                  />
                </div>
                <Select value={unitFilter} onValueChange={(val) => { setUnitFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Business unit" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Units</SelectItem>
                    {units.map(u => (
                      <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={paymentFilter} onValueChange={(val) => { setPaymentFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Payment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Paid</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="pending">Unpaid</SelectItem>
                    <SelectItem value="outstanding">Not fully paid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading sales...</span>
              </div>
            ) : sales.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <ShoppingCart className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No sales found</p>
                <p className="text-sm mt-1">
                  {search || unitFilter !== 'all' || paymentFilter !== 'all'
                    ? 'Try adjusting your filters.'
                    : 'No sales recorded yet.'}
                </p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Business Unit</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Outstanding</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sales.map((sale) => (
                      <TableRow key={sale.sale_entry_id}>
                        <TableCell className="text-sm">{formatDate(sale.date)}</TableCell>
                        <TableCell className="font-medium">{sale.customer_name || 'Walk-in Customer'}</TableCell>
                        <TableCell className="text-sm text-gray-600">{sale.business_unit_name}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(sale.total_amount)}</TableCell>
                        <TableCell className="text-right text-[#164E20]">{formatCurrency(sale.already_lodged + sale.settled)}</TableCell>
                        <TableCell className={`text-right ${sale.outstanding > 0 ? 'text-red-600' : 'text-gray-500'}`}>{formatCurrency(sale.outstanding)}</TableCell>
                        <TableCell>{getPaymentStatusBadge(sale.payment_status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {totalPages > 1 && <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  className="mt-4"
                />}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
