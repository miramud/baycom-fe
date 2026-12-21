'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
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
import { useQuery } from '@tanstack/react-query'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { Plus, Loader2, Package, Search, Fuel } from 'lucide-react'

interface InventoryBatch {
  id: number
  product: number
  product_name?: string
  business_unit: number
  business_unit_name?: string
  batch_number: string
  quantity_received: number
  remaining_quantity: number
  cost_per_unit: number
  total_cost: number
  received_date: string
}

interface Product {
  id: number
  name: string
}

interface BusinessUnit {
  id: number
  name: string
  activity_type: string | null
}

const emptyForm = {
  product: '',
  batch_number: '',
  quantity_received: '',
  cost_per_unit: '',
  received_date: '',
}

export default function AgoTradingBatchTrackingPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { addToast } = useToast()
  const pageSize = 20

  // Fetch AGO Trading business unit
  const { data: buData } = useApiList<BusinessUnit>('bus-ago-trading', 'business-units/', {
    page_size: 50,
    activity_type: 'ago_trading'
  })
  const agoTradingBU = buData?.results?.[0]

  // Build query params
  const listParams = useMemo(() => {
    const params: Record<string, any> = { page, page_size: pageSize }
    if (search) params.search = search
    if (agoTradingBU) params.business_unit = agoTradingBU.id
    return params
  }, [page, search, agoTradingBU])

  const { data, isLoading } = useApiList<InventoryBatch>(
    'inventory-batches-ago-trading', '/inventory/batches/', listParams
  )
  const { data: productsData } = useQuery({
    queryKey: ['products-list', 'all'],
    queryFn: () => fetchAllAsPage<Product>('products/'),
  })
  const createMutation = useApiCreate<InventoryBatch>('/inventory/batches/', 'inventory-batches-ago-trading')

  const batches = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)
  const products = productsData?.results || []

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agoTradingBU) {
      addToast({ type: 'error', title: 'Error', message: 'AGO Trading business unit not found' })
      return
    }
    const qtyReceived = parseFloat(form.quantity_received)
    const costPerUnit = parseFloat(form.cost_per_unit)
    const payload = {
      product: Number(form.product),
      business_unit: agoTradingBU.id,
      batch_number: form.batch_number,
      quantity_received: qtyReceived,
      remaining_quantity: qtyReceived,
      cost_per_unit: costPerUnit,
      total_cost: qtyReceived * costPerUnit,
      received_date: form.received_date,
    }
    try {
      await createMutation.mutateAsync(payload)
      addToast({ type: 'success', title: 'Batch received successfully' })
      setDialogOpen(false)
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  const getProgressPercent = (remaining: number, received: number) => {
    if (received === 0) return 0
    return Math.round((remaining / received) * 100)
  }

  const getStatusBadge = (remaining: number, received: number) => {
    const pct = getProgressPercent(remaining, received)
    if (pct === 0) return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Depleted</Badge>
    if (pct <= 25) return <Badge className="bg-red-100 text-red-800 border-red-200">Low</Badge>
    if (pct <= 50) return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Partial</Badge>
    return <Badge className="bg-green-100 text-green-800 border-green-200">In Stock</Badge>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-lg bg-[#780E20]/10 flex items-center justify-center">
                <Fuel className="w-5 h-5 text-[#780E20]" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900"><span className="block text-sm font-medium text-gray-500">AGO Trading</span>Batch Tracking</h1>
                <p className="text-gray-500 text-sm mt-0.5">Track inventory batches, costs, and remaining quantities.</p>
              </div>
            </div>
          </div>
          {/* Batches are received on the Batch Report, through the receipt service that posts the stock */}
          <Link href="/operations/trading/ago/batch-report" className="text-sm font-medium text-[#780E20] hover:underline">
            Receive a batch on the Batch Report →
          </Link>
        </div>

        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Inventory Batches ({totalCount})</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search batches..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading batches...</span>
              </div>
            ) : batches.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No batches found.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Batch #</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Qty Received</TableHead>
                        <TableHead>Remaining</TableHead>
                        <TableHead>Cost/Unit</TableHead>
                        <TableHead>Total Cost</TableHead>
                        <TableHead>Received</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {batches.map((batch) => {
                        const pct = getProgressPercent(batch.remaining_quantity, batch.quantity_received)
                        return (
                          <TableRow key={batch.id}>
                            <TableCell className="font-mono text-sm font-medium">{batch.batch_number}</TableCell>
                            <TableCell className="font-medium">{batch.product_name || `Product #${batch.product}`}</TableCell>
                            <TableCell>{formatNumber(batch.quantity_received)}</TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-sm">
                                  <span>{formatNumber(batch.remaining_quantity)}</span>
                                  <span className="text-gray-400 text-xs">{pct}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full transition-all ${
                                      pct > 50 ? 'bg-green-500' : pct > 25 ? 'bg-yellow-500' : 'bg-red-500'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>{formatCurrency(batch.cost_per_unit)}</TableCell>
                            <TableCell className="font-medium">{formatCurrency(batch.total_cost)}</TableCell>
                            <TableCell className="whitespace-nowrap">{formatDate(batch.received_date)}</TableCell>
                            <TableCell>{getStatusBadge(batch.remaining_quantity, batch.quantity_received)}</TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
                {totalPages > 1 && (
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    totalCount={totalCount}
                    pageSize={pageSize}
                    onPageChange={setPage}
                    className="mt-4"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Receive Batch Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#780E20]/10 flex items-center justify-center">
                <Package className="w-5 h-5 text-[#780E20]" />
              </div>
              <div>
                <DialogTitle>Receive New Batch</DialogTitle>
                <p className="text-sm text-gray-500 mt-0.5">AGO Trading</p>
              </div>
            </div>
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Batch Number *</label>
                <Input
                  required
                  value={form.batch_number}
                  onChange={(e) => setForm({ ...form, batch_number: e.target.value })}
                  placeholder="e.g. BATCH-2026-001"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity Received *</label>
                  <Input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.quantity_received}
                    onChange={(e) => setForm({ ...form, quantity_received: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cost per Unit *</label>
                  <Input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost_per_unit}
                    onChange={(e) => setForm({ ...form, cost_per_unit: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>

              {form.quantity_received && form.cost_per_unit && (
                <div className="bg-[#780E20]/5 p-3 rounded-lg border border-[#780E20]/10">
                  <p className="text-sm text-gray-600">Total Cost</p>
                  <p className="text-lg font-bold text-[#780E20]">
                    {formatCurrency(parseFloat(form.quantity_received || '0') * parseFloat(form.cost_per_unit || '0'))}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Received Date *</label>
                <Input
                  required
                  type="date"
                  value={form.received_date}
                  onChange={(e) => setForm({ ...form, received_date: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={createMutation.isPending}>
                Receive Batch
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
