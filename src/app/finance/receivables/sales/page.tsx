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
import { ShoppingCart, Search, Loader2 } from 'lucide-react'

interface Sale {
  id: number
  date: string
  customer: string
  product: string
  quantity: number
  unit_price: number
  total_amount: number
  payment_status: 'paid' | 'partial' | 'unpaid'
  source: 'trading' | 'peddling' | 'station' | 'lubricant'
  source_id: number
  lodgement_amount?: number
}

const PAGE_SIZE = 20

export default function CustomerSalesPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState<string>('all')
  const [paymentFilter, setPaymentFilter] = useState<string>('all')

  // Fetch sales from different sources
  const { data: tradingSales, isLoading: loadingTrading } = useApiList('trading-sales', 'operations/trading/sales/', { page_size: 1000 })
  const { data: peddlingSales, isLoading: loadingPeddling } = useApiList('peddling-sales', 'operations/peddling/sales/', { page_size: 1000 })
  const { data: stationSales, isLoading: loadingStation } = useApiList('station-sales', 'operations/station/sales/', { page_size: 1000 })

  const isLoading = loadingTrading || loadingPeddling || loadingStation

  // Combine all sales
  const allSales: Sale[] = useMemo(() => {
    const sales: Sale[] = []

    // Add trading sales
    tradingSales?.results?.forEach((sale: any) => {
      sales.push({
        id: sale.id,
        date: sale.sale_date || sale.created_at,
        customer: sale.customer_name || sale.customer || 'Walk-in Customer',
        product: sale.product_name || sale.product,
        quantity: sale.quantity,
        unit_price: sale.unit_price,
        total_amount: sale.total_amount,
        payment_status: sale.lodgement_amount >= sale.total_amount ? 'paid' : sale.lodgement_amount > 0 ? 'partial' : 'unpaid',
        source: 'trading',
        source_id: sale.id,
        lodgement_amount: sale.lodgement_amount || 0,
      })
    })

    // Add peddling sales
    peddlingSales?.results?.forEach((sale: any) => {
      sales.push({
        id: sale.id,
        date: sale.sale_date || sale.created_at,
        customer: sale.customer_name || sale.customer || 'Walk-in Customer',
        product: sale.product_name || sale.product,
        quantity: sale.quantity,
        unit_price: sale.unit_price,
        total_amount: sale.total_amount,
        payment_status: sale.lodgement_amount >= sale.total_amount ? 'paid' : sale.lodgement_amount > 0 ? 'partial' : 'unpaid',
        source: 'peddling',
        source_id: sale.id,
        lodgement_amount: sale.lodgement_amount || 0,
      })
    })

    // Add station sales
    stationSales?.results?.forEach((sale: any) => {
      sales.push({
        id: sale.id,
        date: sale.sale_date || sale.created_at,
        customer: sale.customer_name || sale.customer || 'Walk-in Customer',
        product: sale.product_name || sale.product,
        quantity: sale.quantity,
        unit_price: sale.unit_price,
        total_amount: sale.total_amount,
        payment_status: sale.lodgement_amount >= sale.total_amount ? 'paid' : sale.lodgement_amount > 0 ? 'partial' : 'unpaid',
        source: 'station',
        source_id: sale.id,
        lodgement_amount: sale.lodgement_amount || 0,
      })
    })

    // Sort by date descending
    return sales.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [tradingSales, peddlingSales, stationSales])

  // Apply filters
  const filteredSales = useMemo(() => {
    let filtered = allSales

    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(sale =>
        sale.customer.toLowerCase().includes(searchLower) ||
        sale.product.toLowerCase().includes(searchLower)
      )
    }

    if (sourceFilter !== 'all') {
      filtered = filtered.filter(sale => sale.source === sourceFilter)
    }

    if (paymentFilter !== 'all') {
      filtered = filtered.filter(sale => sale.payment_status === paymentFilter)
    }

    return filtered
  }, [allSales, search, sourceFilter, paymentFilter])

  const totalCount = filteredSales.length
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const paginatedSales = filteredSales.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const totalSales = filteredSales.reduce((sum, sale) => sum + sale.total_amount, 0)
  const totalPaid = filteredSales.reduce((sum, sale) => sum + (sale.lodgement_amount || 0), 0)
  const totalOutstanding = totalSales - totalPaid

  const getPaymentStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      paid: { color: 'bg-[#164E20]', label: 'Paid' },
      partial: { color: 'bg-orange-600', label: 'Partial' },
      unpaid: { color: 'bg-red-600', label: 'Unpaid' },
    }
    const config = variants[status] || { color: 'bg-gray-400', label: status }
    return <Badge className={config.color}>{config.label}</Badge>
  }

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
          <h1 className="text-3xl font-bold text-gray-900">Customer Sales</h1>
          <p className="text-gray-600 mt-1">All sales from Trading, Peddling, Stations, and Lubricants.</p>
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
              <div className="text-sm font-medium text-gray-500">Outstanding</div>
              <div className="text-2xl font-bold text-red-600 mt-2">{formatCurrency(totalOutstanding)}</div>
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
                    placeholder="Search customer, product..."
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
                <Select value={paymentFilter} onValueChange={(val) => { setPaymentFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Payment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="unpaid">Unpaid</SelectItem>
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
            ) : paginatedSales.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <ShoppingCart className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No sales found</p>
                <p className="text-sm mt-1">
                  {search || sourceFilter !== 'all' || paymentFilter !== 'all'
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
                      <TableHead>Product</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Paid</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedSales.map((sale) => (
                      <TableRow key={`${sale.source}-${sale.id}`}>
                        <TableCell className="text-sm">{formatDate(sale.date)}</TableCell>
                        <TableCell className="font-medium">{sale.customer}</TableCell>
                        <TableCell>{sale.product}</TableCell>
                        <TableCell>{sale.quantity.toLocaleString()}</TableCell>
                        <TableCell>{formatCurrency(sale.unit_price)}</TableCell>
                        <TableCell className="font-semibold">{formatCurrency(sale.total_amount)}</TableCell>
                        <TableCell className="text-[#164E20]">{formatCurrency(sale.lodgement_amount || 0)}</TableCell>
                        <TableCell>{getSourceBadge(sale.source)}</TableCell>
                        <TableCell>{getPaymentStatusBadge(sale.payment_status)}</TableCell>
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
