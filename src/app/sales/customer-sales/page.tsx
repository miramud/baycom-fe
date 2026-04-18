'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Plus,
  Search,
  Loader2,
  ShoppingCart,
  Trash2,
} from 'lucide-react'

interface Customer {
  id: number
  name: string
  code: string
}

interface Product {
  id: number
  name: string
  code: string
  selling_price?: number
}

interface SalesItemForm {
  product: number
  quantity: string
  unit_price: string
}

interface SalesOrder {
  id: number
  order_number: string
  customer: number
  customer_name?: string
  customer_detail?: { id: number; name: string }
  total_amount: number
  status: string
  notes: string
  items?: any[]
  created_at: string
}

const PAGE_SIZE = 10

const statusBadge = (status: string) => {
  switch (status) {
    case 'draft':
      return <Badge variant="secondary">Draft</Badge>
    case 'confirmed':
      return <Badge variant="default">Confirmed</Badge>
    case 'delivered':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Delivered</Badge>
    case 'cancelled':
      return <Badge variant="destructive">Cancelled</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

const emptyItem = (): SalesItemForm => ({ product: 0, quantity: '', unit_price: '' })

export default function CustomerSalesPage() {
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<SalesItemForm[]>([emptyItem()])

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])

  const { data, isLoading } = useApiList<SalesOrder>('sales-orders', 'sales/orders/', params)
  const { data: customersData } = useApiList<Customer>('customers-select', 'customers/', { page_size: 200 })
  const { data: productsData } = useApiList<Product>('products-select', 'products/', { page_size: 200 })
  const createMutation = useApiCreate<SalesOrder>('sales/orders/', 'sales-orders')
  const updateMutation = useApiUpdate<SalesOrder>('sales/orders/', 'sales-orders')

  const orders = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const customers = customersData?.results ?? []
  const products = productsData?.results ?? []

  const openCreate = () => {
    setSelectedCustomer('')
    setNotes('')
    setItems([emptyItem()])
    setDialogOpen(true)
  }

  const updateItem = (index: number, field: keyof SalesItemForm, value: any) => {
    const updated = [...items]
    updated[index] = { ...updated[index], [field]: value }
    if (field === 'product') {
      const prod = products.find((p) => p.id === Number(value))
      if (prod?.selling_price) {
        updated[index].unit_price = String(prod.selling_price)
      }
    }
    setItems(updated)
  }

  const addItem = () => setItems([...items, emptyItem()])

  const removeItem = (index: number) => {
    if (items.length === 1) return
    setItems(items.filter((_, i) => i !== index))
  }

  const itemsTotal = items.reduce((sum, item) => {
    return sum + Number(item.quantity || 0) * Number(item.unit_price || 0)
  }, 0)

  const handleSubmit = () => {
    if (!selectedCustomer) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a customer.' })
      return
    }
    const validItems = items.filter((i) => i.product && i.quantity && i.unit_price)
    if (validItems.length === 0) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Add at least one valid line item.' })
      return
    }

    createMutation.mutate(
      {
        customer: Number(selectedCustomer),
        notes,
        items: validItems.map((i) => ({
          product: Number(i.product),
          quantity: i.quantity,
          unit_price: i.unit_price,
        })),
      },
      {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Order Created', message: 'Sales order has been created successfully.' })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create order.') })
        },
      }
    )
  }

  const handleStatusChange = (orderId: number, newStatus: string) => {
    updateMutation.mutate(
      { id: orderId, data: { status: newStatus } },
      {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Status Updated', message: `Order status changed to ${newStatus}.` })
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not update status.') })
        },
      }
    )
  }

  const getCustomerName = (order: SalesOrder) => {
    if (order.customer_name) return order.customer_name
    if (order.customer_detail?.name) return order.customer_detail.name
    const found = customers.find((c) => c.id === order.customer)
    return found?.name || `Customer #${order.customer}`
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Customer Sales</h1>
            <p className="text-gray-600 mt-1">Manage customer sales orders and deliveries.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            New Sale
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Sales Orders</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search orders..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading orders...</span>
              </div>
            ) : orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <ShoppingCart className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No sales orders found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Create your first sales order.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    New Sale
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order #</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead className="text-right">Total Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.order_number}</TableCell>
                        <TableCell>{getCustomerName(order)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(order.total_amount)}</TableCell>
                        <TableCell>{statusBadge(order.status)}</TableCell>
                        <TableCell>{formatDate(order.created_at)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {order.status === 'draft' && (
                              <Button variant="outline" size="sm" onClick={() => handleStatusChange(order.id, 'confirmed')}>
                                Confirm
                              </Button>
                            )}
                            {order.status === 'confirmed' && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-green-500 text-green-700 hover:bg-green-50"
                                onClick={() => handleStatusChange(order.id, 'delivered')}
                              >
                                Deliver
                              </Button>
                            )}
                          </div>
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

        {/* Create Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>New Sales Order</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Customer <span className="text-red-500">*</span>
                </label>
                <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                    <SelectContent>
                      {customers.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name} ({c.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>

              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">
                    Items <span className="text-red-500">*</span>
                  </label>
                  <Button variant="outline" size="sm" onClick={addItem}>
                    <Plus className="w-3 h-3 mr-1" />
                    Add Item
                  </Button>
                </div>
                <div className="space-y-2">
                  {items.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-5">
                        {index === 0 && <span className="text-xs text-gray-500 mb-1 block">Product</span>}
                        <Select
                          value={item.product ? String(item.product) : ''}
                          onValueChange={(val) => updateItem(index, 'product', Number(val))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Product" />
                            <SelectContent>
                              {products.map((p) => (
                                <SelectItem key={p.id} value={String(p.id)}>
                                  {p.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </SelectTrigger>
                        </Select>
                      </div>
                      <div className="col-span-2">
                        {index === 0 && <span className="text-xs text-gray-500 mb-1 block">Quantity</span>}
                        <Input
                          type="number"
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                        />
                      </div>
                      <div className="col-span-3">
                        {index === 0 && <span className="text-xs text-gray-500 mb-1 block">Unit Price</span>}
                        <Input
                          type="number"
                          placeholder="Price"
                          value={item.unit_price}
                          onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                        />
                      </div>
                      <div className="col-span-2 flex items-center gap-1">
                        {index === 0 && <span className="text-xs text-gray-500 mb-1 block invisible">Act</span>}
                        <span className="text-sm font-medium text-gray-700 flex-1 text-right">
                          {formatCurrency(Number(item.quantity || 0) * Number(item.unit_price || 0))}
                        </span>
                        {items.length > 1 && (
                          <Button variant="ghost" size="sm" onClick={() => removeItem(index)} className="h-8 w-8 p-0">
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex justify-end mt-3 pt-3 border-t">
                  <div className="text-right">
                    <span className="text-sm text-gray-500">Total: </span>
                    <span className="text-lg font-bold text-[#780E20]">{formatCurrency(itemsTotal)}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional notes for this order..."
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={createMutation.isPending}>
                Create Order
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
