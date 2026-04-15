'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import {
  ArrowDownCircle, ArrowUpCircle, RefreshCw, BookOpen, Loader2,
  TrendingUp, TrendingDown, Activity, BarChart3,
} from 'lucide-react'

interface InventoryTransaction {
  id: number
  product: number
  product_name?: string
  business_unit: number
  business_unit_name?: string
  transaction_type: string
  quantity: number
  unit_cost: number
  reference_type: string
  notes: string
  created_at: string
}

interface Product {
  id: number
  name: string
}

interface BusinessUnit {
  id: number
  name: string
}

export default function StockLedgerPage() {
  const [page, setPage] = useState(1)
  const [businessUnit, setBusinessUnit] = useState('')
  const [product, setProduct] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const pageSize = 25

  const params: Record<string, any> = { page, page_size: pageSize }
  if (businessUnit) params.business_unit = businessUnit
  if (product) params.product = product
  if (dateFrom) params.created_at_after = dateFrom
  if (dateTo) params.created_at_before = dateTo

  const { data, isLoading } = useApiList<InventoryTransaction>(
    'inventory-transactions', '/inventory/transactions/', params
  )
  const { data: productsData } = useApiList<Product>('products-list', '/products/', { page_size: 200 })
  const { data: buData } = useApiList<BusinessUnit>('business-units-list', '/business-units/', { page_size: 50 })

  const transactions = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)
  const products = productsData?.results || []
  const businessUnits = buData?.results || []

  const summary = useMemo(() => {
    let totalReceipts = 0
    let totalSales = 0
    let totalAdjustments = 0
    transactions.forEach((t) => {
      const qty = Math.abs(t.quantity)
      if (t.transaction_type === 'receipt') totalReceipts += qty
      else if (t.transaction_type === 'sale') totalSales += qty
      else totalAdjustments += qty
    })
    return {
      totalReceipts,
      totalSales,
      totalAdjustments,
      netMovement: totalReceipts - totalSales + totalAdjustments,
    }
  }, [transactions])

  const getTransactionBadge = (type: string) => {
    switch (type) {
      case 'receipt':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Receipt</Badge>
      case 'sale':
        return <Badge className="bg-red-100 text-red-800 border-red-200">Sale</Badge>
      case 'adjustment':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Adjustment</Badge>
      default:
        return <Badge variant="secondary">{type}</Badge>
    }
  }

  const clearFilters = () => {
    setBusinessUnit('')
    setProduct('')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const summaryCards = [
    { title: 'Total Receipts', value: formatNumber(summary.totalReceipts), icon: ArrowDownCircle, color: 'text-green-600', bg: 'bg-green-50' },
    { title: 'Total Sales', value: formatNumber(summary.totalSales), icon: ArrowUpCircle, color: 'text-red-600', bg: 'bg-red-50' },
    { title: 'Total Adjustments', value: formatNumber(summary.totalAdjustments), icon: RefreshCw, color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { title: 'Net Movement', value: formatNumber(summary.netMovement), icon: summary.netMovement >= 0 ? TrendingUp : TrendingDown, color: summary.netMovement >= 0 ? 'text-green-600' : 'text-red-600', bg: summary.netMovement >= 0 ? 'bg-green-50' : 'bg-red-50' },
  ]

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stock Ledger</h1>
          <p className="text-gray-600 mt-1">View stock movement history and bin card for all products.</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryCards.map((card) => {
            const Icon = card.icon
            return (
              <Card key={card.title}>
                <CardContent className="flex items-center gap-4 py-4">
                  <div className={`p-3 rounded-lg ${card.bg}`}>
                    <Icon className={`w-5 h-5 ${card.color}`} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{card.title}</p>
                    <p className="text-xl font-bold text-gray-900">{card.value}</p>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="py-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="w-48">
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Unit</label>
                <Select value={businessUnit} onValueChange={(v) => { setBusinessUnit(v); setPage(1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Units" />
                    <SelectContent>
                      <SelectItem value="">All Units</SelectItem>
                      {businessUnits.map((bu) => (
                        <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
              <div className="w-48">
                <label className="block text-sm font-medium text-gray-700 mb-1">Product</label>
                <Select value={product} onValueChange={(v) => { setProduct(v); setPage(1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Products" />
                    <SelectContent>
                      <SelectItem value="">All Products</SelectItem>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
              <div className="w-44">
                <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
                />
              </div>
              <div className="w-44">
                <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
                />
              </div>
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Stock Ledger ({totalCount} entries)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No transactions found.</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Business Unit</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit Cost</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((txn) => (
                      <TableRow key={txn.id}>
                        <TableCell className="whitespace-nowrap">{formatDate(txn.created_at)}</TableCell>
                        <TableCell className="font-medium">{txn.product_name || `Product #${txn.product}`}</TableCell>
                        <TableCell>{txn.business_unit_name || `Unit #${txn.business_unit}`}</TableCell>
                        <TableCell>{getTransactionBadge(txn.transaction_type)}</TableCell>
                        <TableCell>
                          <span className={txn.transaction_type === 'sale' ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
                            {txn.transaction_type === 'sale' ? '-' : '+'}{formatNumber(Math.abs(txn.quantity))}
                          </span>
                        </TableCell>
                        <TableCell>{formatCurrency(txn.unit_cost)}</TableCell>
                        <TableCell className="text-gray-500 text-xs">{txn.reference_type || '-'}</TableCell>
                        <TableCell className="text-gray-500 max-w-xs truncate">{txn.notes || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {totalPages > 1 && (
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    totalCount={totalCount}
                    pageSize={pageSize}
                    onPageChange={setPage}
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
