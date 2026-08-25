'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { useApiList } from '@/hooks/useApiQuery'
import { formatDate, formatCurrency } from '@/lib/utils'
import { CreditCard, Search, Loader2 } from 'lucide-react'

interface Receipt {
  id: number
  date: string
  customer: string
  sale_amount: number
  lodgement_amount: number
  balance: number
  source: 'trading' | 'peddling' | 'station' | 'lubricant'
  source_id: number
  payment_method?: string
}

const PAGE_SIZE = 20

export default function ReceiptsLodgementsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState<string>('all')

  // Fetch sales with lodgements
  const { data: tradingSales, isLoading: loadingTrading } = useApiList('trading-sales', 'operations/trading/sales/', { page_size: 1000 })
  const { data: peddlingSales, isLoading: loadingPeddling } = useApiList('peddling-sales', 'operations/peddling/sales/', { page_size: 1000 })
  const { data: stationSales, isLoading: loadingStation } = useApiList('station-sales', 'operations/station/sales/', { page_size: 1000 })

  const isLoading = loadingTrading || loadingPeddling || loadingStation

  // Combine all receipts (only sales with lodgements > 0)
  const allReceipts: Receipt[] = useMemo(() => {
    const receipts: Receipt[] = []

    // Add trading receipts
    tradingSales?.results?.forEach((sale: any) => {
      if ((sale.lodgement_amount || 0) > 0) {
        receipts.push({
          id: sale.id,
          date: sale.lodgement_date || sale.created_at,
          customer: sale.customer_name || sale.customer || 'Walk-in Customer',
          sale_amount: sale.total_amount,
          lodgement_amount: sale.lodgement_amount,
          balance: sale.total_amount - sale.lodgement_amount,
          source: 'trading',
          source_id: sale.id,
          payment_method: sale.payment_method,
        })
      }
    })

    // Add peddling receipts
    peddlingSales?.results?.forEach((sale: any) => {
      if ((sale.lodgement_amount || 0) > 0) {
        receipts.push({
          id: sale.id,
          date: sale.lodgement_date || sale.created_at,
          customer: sale.customer_name || sale.customer || 'Walk-in Customer',
          sale_amount: sale.total_amount,
          lodgement_amount: sale.lodgement_amount,
          balance: sale.total_amount - sale.lodgement_amount,
          source: 'peddling',
          source_id: sale.id,
          payment_method: sale.payment_method,
        })
      }
    })

    // Add station receipts
    stationSales?.results?.forEach((sale: any) => {
      if ((sale.lodgement_amount || 0) > 0) {
        receipts.push({
          id: sale.id,
          date: sale.lodgement_date || sale.created_at,
          customer: sale.customer_name || sale.customer || 'Walk-in Customer',
          sale_amount: sale.total_amount,
          lodgement_amount: sale.lodgement_amount,
          balance: sale.total_amount - sale.lodgement_amount,
          source: 'station',
          source_id: sale.id,
          payment_method: sale.payment_method,
        })
      }
    })

    // Sort by date descending
    return receipts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [tradingSales, peddlingSales, stationSales])

  // Apply filters
  const filteredReceipts = useMemo(() => {
    let filtered = allReceipts

    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(receipt =>
        receipt.customer.toLowerCase().includes(searchLower)
      )
    }

    if (sourceFilter !== 'all') {
      filtered = filtered.filter(receipt => receipt.source === sourceFilter)
    }

    return filtered
  }, [allReceipts, search, sourceFilter])

  const totalCount = filteredReceipts.length
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const paginatedReceipts = filteredReceipts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const totalReceived = filteredReceipts.reduce((sum, receipt) => sum + receipt.lodgement_amount, 0)
  const totalSales = filteredReceipts.reduce((sum, receipt) => sum + receipt.sale_amount, 0)
  const totalOutstanding = totalSales - totalReceived

  const getSourceBadge = (source: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      trading: { color: 'bg-blue-600', label: 'Trading' },
      peddling: { color: 'bg-purple-600', label: 'Peddling' },
      station: { color: 'bg-green-600', label: 'Station' },
      lubricant: { color: 'bg-yellow-600', label: 'Lubricant' },
    }
    const config = variants[source] || { color: 'bg-gray-400', label: source }
    return <Badge className={config.color}>{config.label}</Badge>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Receipts & Lodgements</h1>
          <p className="text-gray-600 mt-1">Customer payments and lodgements from all operations.</p>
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
              <div className="text-sm font-medium text-gray-500">Total Received</div>
              <div className="text-2xl font-bold text-[#164E20] mt-2">{formatCurrency(totalReceived)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm font-medium text-gray-500">Still Outstanding</div>
              <div className="text-2xl font-bold text-red-600 mt-2">{formatCurrency(totalOutstanding)}</div>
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
                    placeholder="Search customer..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                    className="pl-10"
                  />
                </div>
                <Select value={sourceFilter} onValueChange={(val) => { setSourceFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources</SelectItem>
                    <SelectItem value="trading">Trading</SelectItem>
                    <SelectItem value="peddling">Peddling</SelectItem>
                    <SelectItem value="station">Station</SelectItem>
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
            ) : paginatedReceipts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <CreditCard className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No receipts found</p>
                <p className="text-sm mt-1">
                  {search || sourceFilter !== 'all'
                    ? 'Try adjusting your filters.'
                    : 'No payments recorded yet.'}
                </p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Sale Amount</TableHead>
                      <TableHead>Amount Received</TableHead>
                      <TableHead>Balance</TableHead>
                      <TableHead>Payment Method</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedReceipts.map((receipt) => (
                      <TableRow key={`${receipt.source}-${receipt.id}`}>
                        <TableCell className="text-sm">{formatDate(receipt.date)}</TableCell>
                        <TableCell className="font-medium">{receipt.customer}</TableCell>
                        <TableCell>{formatCurrency(receipt.sale_amount)}</TableCell>
                        <TableCell className="text-[#164E20] font-semibold">{formatCurrency(receipt.lodgement_amount)}</TableCell>
                        <TableCell className={receipt.balance > 0 ? 'text-red-600' : 'text-gray-500'}>
                          {formatCurrency(receipt.balance)}
                        </TableCell>
                        <TableCell className="text-sm">{receipt.payment_method || '-'}</TableCell>
                        <TableCell>{getSourceBadge(receipt.source)}</TableCell>
                        <TableCell>
                          {receipt.balance === 0 ? (
                            <Badge className="bg-[#164E20]">Fully Paid</Badge>
                          ) : (
                            <Badge className="bg-orange-600">Partial</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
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
