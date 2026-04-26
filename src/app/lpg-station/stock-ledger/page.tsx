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
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { Plus, Loader2, Package, Search, Truck, AlertTriangle, Fuel } from 'lucide-react'

interface InventoryBatch {
  id: number
  product: number
  product_name?: string
  batch_number: string
  quantity_ordered: number
  quantity_received: number
  transit_loss: number
  cost_per_unit: number
  total_cost: number
  supplier_name: string
  received_date: string
}

interface Product {
  id: number
  name: string
  code: string
}

interface Supplier {
  id: number
  name: string
}

const emptyForm = {
  product: '',
  batch_number: '',
  quantity_ordered: '',
  quantity_received: '',
  cost_per_unit: '',
  supplier_name: '',
  truck_number: '',
  received_date: new Date().toISOString().split('T')[0],
}

export default function LPGStationStockReceiptsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { addToast } = useToast()
  const pageSize = 20
  const currentBusinessUnitId = 1 // Replace with actual LPG station BU ID from context

  const { data, isLoading } = useApiList<InventoryBatch>(
    'lpg-station-batches',
    'inventory/batches/',
    { page, search, page_size: pageSize, business_unit: currentBusinessUnitId }
  )
  const { data: productsData } = useApiList<Product>('products-pms', 'products/', {
    page_size: 200,
    product_type: 'fuel' // Filter for fuel products only
  })
  const { data: suppliersData } = useApiList<Supplier>('suppliers', 'procurement/suppliers/', { page_size: 100 })
  const createMutation = useApiCreate<InventoryBatch>('inventory/batches/', 'lpg-station-batches')

  const batches = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)
  const products = productsData?.results || []
  const suppliers = suppliersData?.results || []

  const summary = useMemo(() => {
    let totalOrdered = 0
    let totalReceived = 0
    let totalTransitLoss = 0
    batches.forEach((b) => {
      totalOrdered += b.quantity_ordered || 0
      totalReceived += b.quantity_received || 0
      totalTransitLoss += b.transit_loss || 0
    })
    return { totalOrdered, totalReceived, totalTransitLoss }
  }, [batches])

  const openCreate = () => {
    setForm({
      ...emptyForm,
      batch_number: `RCP-${Date.now()}`, // Auto-generate batch number
    })
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const qtyOrdered = parseFloat(form.quantity_ordered)
    const qtyReceived = parseFloat(form.quantity_received)
    const costPerUnit = parseFloat(form.cost_per_unit)

    const payload = {
      product: Number(form.product),
      business_unit: currentBusinessUnitId,
      batch_number: form.batch_number,
      quantity_ordered: qtyOrdered,
      quantity_received: qtyReceived,
      remaining_quantity: qtyReceived,
      cost_per_unit: costPerUnit,
      total_cost: qtyReceived * costPerUnit,
      supplier_name: form.supplier_name,
      received_date: form.received_date,
    }

    try {
      await createMutation.mutateAsync(payload)
      const transitLoss = qtyOrdered - qtyReceived
      const message = transitLoss > 0
        ? `Stock received successfully. Transit loss: ${formatNumber(transitLoss)} L`
        : 'Stock received successfully'
      addToast({ type: 'success', title: 'Success', message })
      setDialogOpen(false)
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  const getTransitLossPercentage = (ordered: number, received: number): string => {
    if (!ordered || ordered === 0) return '0.00'
    const loss = ordered - received
    return ((loss / ordered) * 100).toFixed(2)
  }

  const getTransitLossBadge = (ordered: number, received: number) => {
    const loss = ordered - received
    if (loss === 0) {
      return <Badge className="bg-green-100 text-green-800 border-green-200">No Loss</Badge>
    }
    const pct = parseFloat(getTransitLossPercentage(ordered, received))
    if (pct > 2) {
      return <Badge className="bg-red-100 text-red-800 border-red-200">High Loss</Badge>
    }
    return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Normal Loss</Badge>
  }

  const computedTransitLoss = useMemo(() => {
    const ordered = parseFloat(form.quantity_ordered) || 0
    const received = parseFloat(form.quantity_received) || 0
    return ordered - received
  }, [form.quantity_ordered, form.quantity_received])

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Fuel className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">LPG Station - Stock Receipts</h1>
              <p className="text-gray-600 mt-1">Record truck deliveries and track transit losses</p>
            </div>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Record Receipt
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Ordered</p>
                  <p className="text-2xl font-bold text-gray-900">{formatNumber(summary.totalOrdered)} L</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Truck className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Received</p>
                  <p className="text-2xl font-bold text-green-600">{formatNumber(summary.totalReceived)} L</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <Package className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Transit Loss</p>
                  <p className="text-2xl font-bold text-red-600">{formatNumber(summary.totalTransitLoss)} L</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {summary.totalOrdered > 0 ? ((summary.totalTransitLoss / summary.totalOrdered) * 100).toFixed(2) : 0}%
                  </p>
                </div>
                <div className="p-3 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Stock Receipts ({totalCount})</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search receipts..."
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
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : batches.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No stock receipts found.</p>
                <Button onClick={openCreate} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Record First Receipt
                </Button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Batch #</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead className="text-right">Ordered</TableHead>
                        <TableHead className="text-right">Received</TableHead>
                        <TableHead className="text-right">Transit Loss</TableHead>
                        <TableHead className="text-right">Unit Price</TableHead>
                        <TableHead className="text-right">Total Cost</TableHead>
                        <TableHead>Supplier</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {batches.map((batch) => (
                        <TableRow key={batch.id}>
                          <TableCell className="font-medium">{formatDate(batch.received_date)}</TableCell>
                          <TableCell className="font-mono text-sm">{batch.batch_number}</TableCell>
                          <TableCell>{batch.product_name}</TableCell>
                          <TableCell className="text-right">{formatNumber(batch.quantity_ordered)} L</TableCell>
                          <TableCell className="text-right font-medium text-green-600">
                            {formatNumber(batch.quantity_received)} L
                          </TableCell>
                          <TableCell className="text-right">
                            <span className={batch.transit_loss > 0 ? 'text-red-600 font-medium' : 'text-gray-600'}>
                              {formatNumber(batch.transit_loss)} L
                              {batch.quantity_ordered > 0 && (
                                <span className="text-xs ml-1">
                                  ({getTransitLossPercentage(batch.quantity_ordered, batch.quantity_received)}%)
                                </span>
                              )}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">{formatCurrency(batch.cost_per_unit)}</TableCell>
                          <TableCell className="text-right font-medium">{formatCurrency(batch.total_cost)}</TableCell>
                          <TableCell>{batch.supplier_name}</TableCell>
                          <TableCell>{getTransitLossBadge(batch.quantity_ordered, batch.quantity_received)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {totalPages > 1 && (
                  <div className="mt-4">
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      totalCount={totalCount}
                      pageSize={pageSize}
                      onPageChange={setPage}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Record Stock Receipt</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Product *</label>
                <Select value={form.product} onValueChange={(val) => setForm({ ...form, product: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name} ({p.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Received Date *</label>
                <Input
                  type="date"
                  value={form.received_date}
                  onChange={(e) => setForm({ ...form, received_date: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Batch Number</label>
                <Input
                  value={form.batch_number}
                  onChange={(e) => setForm({ ...form, batch_number: e.target.value })}
                  placeholder="Auto-generated"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Supplier *</label>
                <Input
                  value={form.supplier_name}
                  onChange={(e) => setForm({ ...form, supplier_name: e.target.value })}
                  placeholder="Enter supplier name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Waybill Quantity (Ordered) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.quantity_ordered}
                  onChange={(e) => setForm({ ...form, quantity_ordered: e.target.value })}
                  placeholder="Liters"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Quantity Received *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.quantity_received}
                  onChange={(e) => setForm({ ...form, quantity_received: e.target.value })}
                  placeholder="Liters"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Unit Price (₦) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.cost_per_unit}
                  onChange={(e) => setForm({ ...form, cost_per_unit: e.target.value })}
                  placeholder="Price per liter"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Truck Number</label>
                <Input
                  value={form.truck_number}
                  onChange={(e) => setForm({ ...form, truck_number: e.target.value })}
                  placeholder="Optional"
                />
              </div>

              {/* Computed Fields */}
              {form.quantity_ordered && form.quantity_received && (
                <div className="col-span-2 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Transit Loss</p>
                      <p className={`text-lg font-bold ${computedTransitLoss > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {formatNumber(computedTransitLoss)} L
                        {parseFloat(form.quantity_ordered) > 0 && (
                          <span className="text-sm ml-2">
                            ({getTransitLossPercentage(parseFloat(form.quantity_ordered), parseFloat(form.quantity_received))}%)
                          </span>
                        )}
                      </p>
                    </div>
                    {form.cost_per_unit && (
                      <div>
                        <p className="text-sm text-gray-600">Total Cost</p>
                        <p className="text-lg font-bold text-gray-900">
                          {formatCurrency((parseFloat(form.quantity_received) || 0) * (parseFloat(form.cost_per_unit) || 0))}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Recording...
                  </>
                ) : (
                  'Record Receipt'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
