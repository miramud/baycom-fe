'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { formatDate, formatNumber } from '@/lib/utils'
import {
  Plus, Loader2, ClipboardList, Package, TrendingDown, TrendingUp, BarChart3,
} from 'lucide-react'

interface DailyStockControl {
  id: number
  product: number
  product_name?: string
  business_unit: number
  business_unit_name?: string
  date: string
  opening_stock: number
  receipts: number
  sales: number
  book_closing: number
  physical_closing: number
  variance: number
}

interface Product {
  id: number
  name: string
}

interface BusinessUnit {
  id: number
  name: string
}

const emptyForm = {
  product: '',
  business_unit: '',
  date: '',
  opening_stock: '',
  receipts: '',
  sales: '',
  physical_closing: '',
}

export default function DailyStockPage() {
  const [page, setPage] = useState(1)
  const [filterDate, setFilterDate] = useState('')
  const [filterBU, setFilterBU] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { addToast } = useToast()
  const pageSize = 25

  const params: Record<string, any> = { page, page_size: pageSize }
  if (filterDate) params.date = filterDate
  if (filterBU) params.business_unit = filterBU

  const { data, isLoading } = useApiList<DailyStockControl>(
    'daily-stock-control', '/inventory/daily-stock/', params
  )
  const { data: productsData } = useApiList<Product>('products-list', '/products/', { page_size: 200 })
  const { data: buData } = useApiList<BusinessUnit>('business-units-list', '/business-units/', { page_size: 50 })
  const createMutation = useApiCreate<DailyStockControl>('/inventory/daily-stock/', 'daily-stock-control')

  const records = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)
  const products = productsData?.results || []
  const businessUnits = buData?.results || []

  const summary = useMemo(() => {
    let tracked = records.length
    let shortages = 0
    let overages = 0
    records.forEach((r) => {
      if (r.variance < 0) shortages += Math.abs(r.variance)
      else if (r.variance > 0) overages += r.variance
    })
    return { tracked, shortages, overages }
  }, [records])

  const bookClosing = useMemo(() => {
    const opening = parseFloat(form.opening_stock || '0')
    const receipts = parseFloat(form.receipts || '0')
    const sales = parseFloat(form.sales || '0')
    return opening + receipts - sales
  }, [form.opening_stock, form.receipts, form.sales])

  const calculatedVariance = useMemo(() => {
    const physical = parseFloat(form.physical_closing || '0')
    return physical - bookClosing
  }, [form.physical_closing, bookClosing])

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const opening = parseFloat(form.opening_stock)
    const receipts = parseFloat(form.receipts)
    const sales = parseFloat(form.sales)
    const physicalClosing = parseFloat(form.physical_closing)
    const bookClose = opening + receipts - sales
    const variance = physicalClosing - bookClose

    const payload = {
      product: Number(form.product),
      business_unit: Number(form.business_unit),
      date: form.date,
      opening_stock: opening,
      receipts,
      sales,
      book_closing: bookClose,
      physical_closing: physicalClosing,
      variance,
    }
    try {
      await createMutation.mutateAsync(payload)
      addToast({ type: 'success', title: 'Stock record created successfully' })
      setDialogOpen(false)
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: err?.message || 'Something went wrong' })
    }
  }

  const summaryCards = [
    { title: 'Products Tracked', value: formatNumber(summary.tracked), icon: Package, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Total Shortages', value: formatNumber(summary.shortages), icon: TrendingDown, color: 'text-red-600', bg: 'bg-red-50' },
    { title: 'Total Overages', value: formatNumber(summary.overages), icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
  ]

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Daily Stock Control</h1>
            <p className="text-gray-600 mt-1">Daily stock reconciliation: opening, receipts, sales, book vs physical.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Record Stock
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <div className="w-44">
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <Input
                  type="date"
                  value={filterDate}
                  onChange={(e) => { setFilterDate(e.target.value); setPage(1) }}
                />
              </div>
              <div className="w-48">
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Unit</label>
                <Select value={filterBU} onValueChange={(v) => { setFilterBU(v); setPage(1) }}>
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
              <Button variant="outline" onClick={() => { setFilterDate(''); setFilterBU(''); setPage(1) }}>
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stock Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5" />
              Daily Stock Records ({totalCount})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No stock records found.</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Business Unit</TableHead>
                      <TableHead className="text-right">Opening</TableHead>
                      <TableHead className="text-right">Receipts</TableHead>
                      <TableHead className="text-right">Sales</TableHead>
                      <TableHead className="text-right">Book Closing</TableHead>
                      <TableHead className="text-right">Physical</TableHead>
                      <TableHead className="text-right">Variance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="whitespace-nowrap">{formatDate(record.date)}</TableCell>
                        <TableCell className="font-medium">{record.product_name || `Product #${record.product}`}</TableCell>
                        <TableCell>{record.business_unit_name || `Unit #${record.business_unit}`}</TableCell>
                        <TableCell className="text-right">{formatNumber(record.opening_stock)}</TableCell>
                        <TableCell className="text-right text-green-600">+{formatNumber(record.receipts)}</TableCell>
                        <TableCell className="text-right text-red-600">-{formatNumber(record.sales)}</TableCell>
                        <TableCell className="text-right font-medium">{formatNumber(record.book_closing)}</TableCell>
                        <TableCell className="text-right font-medium">{formatNumber(record.physical_closing)}</TableCell>
                        <TableCell className="text-right">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              record.variance < 0
                                ? 'text-red-600'
                                : record.variance > 0
                                  ? 'text-green-600'
                                  : 'text-gray-500'
                            }`}
                          >
                            {record.variance < 0 ? (
                              <TrendingDown className="w-3.5 h-3.5" />
                            ) : record.variance > 0 ? (
                              <TrendingUp className="w-3.5 h-3.5" />
                            ) : null}
                            {record.variance > 0 ? '+' : ''}{formatNumber(record.variance)}
                          </span>
                        </TableCell>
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

      {/* Record Stock Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Daily Stock</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="px-6 pb-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
                <Select value={form.product} onValueChange={(v) => setForm({ ...form, product: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Unit *</label>
                <Select value={form.business_unit} onValueChange={(v) => setForm({ ...form, business_unit: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select business unit" />
                    <SelectContent>
                      {businessUnits.map((bu) => (
                        <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                <Input
                  required
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Opening Stock *</label>
                  <Input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.opening_stock}
                    onChange={(e) => setForm({ ...form, opening_stock: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Receipts *</label>
                  <Input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.receipts}
                    onChange={(e) => setForm({ ...form, receipts: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sales *</label>
                  <Input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.sales}
                    onChange={(e) => setForm({ ...form, sales: e.target.value })}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Book Closing (auto-calculated)</p>
                <p className="text-lg font-bold text-gray-900">
                  {formatNumber(bookClosing)}
                </p>
                <p className="text-xs text-gray-400 mt-1">Opening + Receipts - Sales</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Physical Closing *</label>
                <Input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.physical_closing}
                  onChange={(e) => setForm({ ...form, physical_closing: e.target.value })}
                  placeholder="0"
                />
              </div>

              {form.physical_closing && (
                <div className={`p-3 rounded-lg ${calculatedVariance < 0 ? 'bg-red-50 border border-red-200' : calculatedVariance > 0 ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
                  <p className="text-sm text-gray-600">Variance</p>
                  <p className={`text-lg font-bold ${calculatedVariance < 0 ? 'text-red-600' : calculatedVariance > 0 ? 'text-green-600' : 'text-gray-900'}`}>
                    {calculatedVariance > 0 ? '+' : ''}{formatNumber(calculatedVariance)}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">Physical - Book Closing</p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={createMutation.isPending}>
                Record Stock
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
