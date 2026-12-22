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
import { CreditCard, Search, Loader2 } from 'lucide-react'

/** One lodgement (bank deposit) of GET sales/lodgements/ (amounts arrive as decimal strings). */
interface Lodgement {
  id: number
  business_unit: number
  business_unit_name: string | null
  customer: number | null
  customer_name: string | null
  sales_date: string
  lodgement_date: string | null
  sales_amount: string
  bank_deposit: string
  remaining: string
  bank_name: string
  reference: string
  status: 'pending' | 'partial' | 'completed' | 'discrepancy'
}

interface LodgementSummary {
  total_sales: number
  total_deposited: number
  total_remaining: number
  customers_owe?: number
  cash_not_lodged?: number
}

const PAGE_SIZE = 20

export default function ReceiptsLodgementsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState<string>('all')

  const { data: unitsData } = useApiList<{ id: number; name: string }>('business-units-all', 'business-units/', { page_size: 100 })
  const units = unitsData?.results ?? []

  // Lodgements (bank deposits against a sales day, per customer or whole-day),
  // newest first, filtered and paged on the server.
  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE, ordering: '-sales_date' }
    if (search) p.search = search
    if (unitFilter !== 'all') p.business_unit = unitFilter
    return p
  }, [page, search, unitFilter])
  const { data, isLoading } = useApiList<Lodgement>('receivables-lodgements', 'sales/lodgements/', params)

  // Totals for the selected unit (or all units) - not narrowed by search
  const summaryParams = useMemo(() => (unitFilter !== 'all' ? { business_unit: unitFilter } : {}), [unitFilter])
  const { data: summary } = useQuery<LodgementSummary>({
    queryKey: ['receivables-sales-summary', summaryParams],
    queryFn: () => api.get<LodgementSummary>('sales/lodgements/summary/', summaryParams),
  })

  const lodgements = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const totalSales = Number(summary?.total_sales ?? 0)
  const totalReceived = Number(summary?.total_deposited ?? 0)
  const totalOutstanding = Number(summary?.total_remaining ?? 0)

  const getStatusBadge = (status: Lodgement['status']) => {
    const variants: Record<string, { color: string; label: string }> = {
      completed: { color: 'bg-[#164E20]', label: 'Fully Lodged' },
      partial: { color: 'bg-orange-600', label: 'Partial' },
      pending: { color: 'bg-red-600', label: 'Pending' },
      discrepancy: { color: 'bg-purple-600', label: 'Discrepancy' },
    }
    const config = variants[status] || { color: 'bg-gray-400', label: status }
    return <Badge className={config.color}>{config.label}</Badge>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Receipts & Lodgements</h1>
          <p className="text-gray-600 mt-1">Bank lodgements against each unit's sales days, per customer or for the whole day.</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm font-medium text-gray-500">Total Sales Value</div>
              <div className="text-2xl font-bold text-gray-900 mt-2">{formatCurrency(totalSales)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm font-medium text-gray-500">Total Deposited</div>
              <div className="text-2xl font-bold text-[#164E20] mt-2">{formatCurrency(totalReceived)}</div>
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
              <CardTitle>All Receipts & Lodgements ({totalCount})</CardTitle>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search bank, reference, notes..."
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
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading receipts...</span>
              </div>
            ) : lodgements.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <CreditCard className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No receipts found</p>
                <p className="text-sm mt-1">
                  {search || unitFilter !== 'all'
                    ? 'Try adjusting your filters.'
                    : 'No payments recorded yet.'}
                </p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sales Date</TableHead>
                      <TableHead>Lodged On</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Business Unit</TableHead>
                      <TableHead className="text-right">Sale Amount</TableHead>
                      <TableHead className="text-right">Deposited</TableHead>
                      <TableHead className="text-right">Remaining</TableHead>
                      <TableHead>Bank / Reference</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lodgements.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="text-sm">{formatDate(l.sales_date)}</TableCell>
                        <TableCell className="text-sm">{l.lodgement_date ? formatDate(l.lodgement_date) : '-'}</TableCell>
                        <TableCell className="font-medium">{l.customer_name || 'Whole-day deposit'}</TableCell>
                        <TableCell className="text-sm text-gray-600">{l.business_unit_name || '-'}</TableCell>
                        <TableCell className="text-right">{formatCurrency(Number(l.sales_amount))}</TableCell>
                        <TableCell className="text-right text-[#164E20] font-semibold">{formatCurrency(Number(l.bank_deposit))}</TableCell>
                        <TableCell className={`text-right ${Number(l.remaining) > 0 ? 'text-red-600' : 'text-gray-500'}`}>
                          {formatCurrency(Number(l.remaining))}
                        </TableCell>
                        <TableCell className="text-sm">
                          {l.bank_name || '-'}
                          {l.reference && <span className="block text-xs text-gray-400">{l.reference}</span>}
                        </TableCell>
                        <TableCell>{getStatusBadge(l.status)}</TableCell>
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
