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
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate } from '@/hooks/useApiQuery'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { Plus, Loader2, Package, Search, Flame, ShoppingCart, TrendingUp, AlertTriangle } from 'lucide-react'

interface Accessory {
  id: number
  name: string
  brand: string
  category: string
  size?: string
  total_quantity: number
  available_quantity: number
  price: number
  vat_excl_price: number
  cost_price: number
  qty_sold: number
  sales_amount: number
  margin: number
}

const CATEGORIES = [
  { value: 'cylinder', label: 'Gas Cylinder' },
  { value: 'burner', label: 'Burner' },
  { value: 'regulator', label: 'Regulator' },
  { value: 'clips', label: 'Clips' },
  { value: 'hose', label: 'Hose' },
  { value: 'other', label: 'Other' },
]

const CYLINDER_SIZES = ['3KG', '5KG', '6KG', '12.5KG', '25KG', '50KG']

const BRANDS = [
  'DK FLAMEZ',
  'AMAZE',
  'SETRO',
  'SETRO (BIG)',
  'BEST CHOICE',
  'RECKA',
  'COMPACT',
  'Generic',
]

const emptyForm = {
  name: '',
  brand: '',
  category: '',
  size: '',
  total_quantity: '',
  available_quantity: '',
  price: '',
  cost_price: '',
}

const emptySalesForm = {
  accessory_id: '',
  quantity_sold: '',
  selling_price: '',
}

export default function LPGAccessoriesPage() {
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [salesDialogOpen, setSalesDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [salesForm, setSalesForm] = useState(emptySalesForm)
  const [filterCategory, setFilterCategory] = useState('')

  const { addToast } = useToast()

  // Fetch accessories from API
  const { data: accessoriesData, isLoading, refetch } = useApiList<any>('accessories-items', 'accessories/items/', {
    station: 1  // TODO: Get actual station ID from context/route
  })

  const createAccessoryMutation = useApiCreate('accessories/items/', 'accessories-items')
  const createTransactionMutation = useApiCreate('accessories/transactions/', 'accessories-transactions')

  const accessories: Accessory[] = (accessoriesData?.results || []).map((item: any) => ({
    id: item.id,
    name: item.get_item_type_display || item.item_type,
    brand: 'N/A',
    category: item.item_type?.includes('cylinder') ? 'cylinder' : 'other',
    size: item.item_type,
    total_quantity: item.current_stock,
    available_quantity: item.current_stock,
    price: parseFloat(item.unit_price || 0),
    vat_excl_price: parseFloat(item.unit_price || 0),
    cost_price: 0,
    qty_sold: 0,
    sales_amount: 0,
    margin: 0,
  }))

  // Old mock data - removed
  const mockAccessories_OLD: Accessory[] = [
    {
      id: 1,
      name: '12.5 KG GAS CYLINDER',
      brand: 'DK FLAMEZ',
      category: 'cylinder',
      size: '12.5KG',
      total_quantity: 0,
      available_quantity: 0,
      price: 20500,
      vat_excl_price: 0,
      cost_price: 0,
      qty_sold: 30000,
      sales_amount: 0,
      margin: 0,
    },
    {
      id: 2,
      name: '12.5 KG GAS CYLINDER',
      brand: 'AMAZE',
      category: 'cylinder',
      size: '12.5KG',
      total_quantity: 13,
      available_quantity: 13,
      price: 12500,
      vat_excl_price: 37209.30,
      cost_price: 422500,
      qty_sold: 40000,
      sales_amount: 0,
      margin: 0,
    },
    {
      id: 3,
      name: '12.5 KG GAS CYLINDER',
      brand: 'SETRO',
      category: 'cylinder',
      size: '12.5KG',
      total_quantity: 22,
      available_quantity: 22,
      price: 14500,
      vat_excl_price: 39069.77,
      cost_price: 759000,
      qty_sold: 42000,
      sales_amount: 0,
      margin: 0,
    },
    {
      id: 4,
      name: '6 KG GAS CYLINDER',
      brand: 'BEST CHOICE/ SETRO',
      category: 'cylinder',
      size: '6KG',
      total_quantity: 24,
      available_quantity: 24,
      price: 20000,
      vat_excl_price: 25116.28,
      cost_price: 480000,
      qty_sold: 27000,
      sales_amount: 0,
      margin: 0,
    },
    {
      id: 5,
      name: '5KG GAS CYLINDER',
      brand: 'SETRO (BIG)',
      category: 'cylinder',
      size: '5KG',
      total_quantity: 55,
      available_quantity: 52,
      price: 18000,
      vat_excl_price: 23255.81,
      cost_price: 990000,
      qty_sold: 25000,
      sales_amount: 75000,
      margin: 54000,
    },
    {
      id: 6,
      name: '3 KG GAS CYLINDER',
      brand: 'SETRO',
      category: 'cylinder',
      size: '3KG',
      total_quantity: 38,
      available_quantity: 36,
      price: 16000,
      vat_excl_price: 22325.58,
      cost_price: 608000,
      qty_sold: 24000,
      sales_amount: 48000,
      margin: 32000,
    },
    {
      id: 7,
      name: 'CAMPING BURNER',
      brand: '',
      category: 'burner',
      total_quantity: 254,
      available_quantity: 254,
      price: 3500,
      vat_excl_price: 4651.16,
      cost_price: 889000,
      qty_sold: 5000,
      sales_amount: 0,
      margin: 0,
    },
    {
      id: 8,
      name: 'REGULATOR',
      brand: 'RECKA',
      category: 'regulator',
      total_quantity: 93,
      available_quantity: 93,
      price: 9000,
      vat_excl_price: 11162.79,
      cost_price: 837000,
      qty_sold: 12000,
      sales_amount: 0,
      margin: 0,
    },
    {
      id: 9,
      name: 'REGULATOR',
      brand: 'COMPACT',
      category: 'regulator',
      total_quantity: 187,
      available_quantity: 187,
      price: 5500,
      vat_excl_price: 7441.86,
      cost_price: 1028500,
      qty_sold: 8000,
      sales_amount: 0,
      margin: 0,
    },
    {
      id: 10,
      name: '6KG IRON BURNER AND CONTROL',
      brand: '',
      category: 'burner',
      total_quantity: 86,
      available_quantity: 86,
      price: 4500,
      vat_excl_price: 6511.63,
      cost_price: 387000,
      qty_sold: 7000,
      sales_amount: 0,
      margin: 0,
    },
    {
      id: 11,
      name: '3KG IRON BURNER AND CONTROL',
      brand: '',
      category: 'burner',
      total_quantity: 148,
      available_quantity: 145,
      price: 3500,
      vat_excl_price: 5116.28,
      cost_price: 518000,
      qty_sold: 5500,
      sales_amount: 16500,
      margin: 10500,
    },
    {
      id: 12,
      name: 'CLIPS',
      brand: '',
      category: 'clips',
      total_quantity: 1048,
      available_quantity: 1048,
      price: 70,
      vat_excl_price: 279.07,
      cost_price: 73360,
      qty_sold: 300,
      sales_amount: 0,
      margin: 0,
    },
    {
      id: 13,
      name: 'HOSE',
      brand: '',
      category: 'hose',
      total_quantity: 418.5,
      available_quantity: 418.5,
      price: 410,
      vat_excl_price: 651.16,
      cost_price: 171585,
      qty_sold: 700,
      sales_amount: 0,
      margin: 0,
    },
  ]

  const filteredAccessories = useMemo(() => {
    let result = accessories
    if (search) {
      result = result.filter((a) =>
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.brand.toLowerCase().includes(search.toLowerCase())
      )
    }
    if (filterCategory) {
      result = result.filter((a) => a.category === filterCategory)
    }
    return result
  }, [accessories, search, filterCategory])

  const summary = useMemo(() => {
    let totalValue = 0
    let totalSold = 0
    let totalMargin = 0
    let lowStock = 0

    filteredAccessories.forEach((a) => {
      totalValue += a.available_quantity * a.price
      totalSold += a.sales_amount
      totalMargin += a.margin
      if (a.available_quantity < 10 && a.category === 'cylinder') lowStock++
    })

    return { totalValue, totalSold, totalMargin, lowStock }
  }, [filteredAccessories])

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openSales = (accessory: Accessory) => {
    setSalesForm({
      accessory_id: String(accessory.id),
      quantity_sold: '',
      selling_price: String(accessory.price),
    })
    setSalesDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!form.name || !form.category || !form.price || !form.total_quantity) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please fill in all required fields' })
      return
    }

    const payload = {
      station: 1, // TODO: Get from context/route
      item_type: form.category,
      current_stock: parseInt(form.total_quantity),
      min_stock: 5,
      reorder_level: 10,
      unit_price: form.price,
    }

    createAccessoryMutation.mutate(payload, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Success', message: 'Accessory added successfully' })
        setDialogOpen(false)
        setForm(emptyForm)
        refetch()
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Error', message: extractErrorMessage(error, 'Failed to add accessory') })
      }
    })
  }

  const handleSalesSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!salesForm.accessory_id || !salesForm.quantity_sold || !salesForm.selling_price) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please fill in all fields' })
      return
    }

    const now = new Date()
    const payload = {
      accessory_item: parseInt(salesForm.accessory_id),
      transaction_type: 'sale',
      date: now.toISOString().split('T')[0],
      time: now.toTimeString().split(' ')[0],
      quantity: parseInt(salesForm.quantity_sold),
      unit_price: salesForm.selling_price,
      total_amount: parseInt(salesForm.quantity_sold) * parseFloat(salesForm.selling_price),
      deposit_amount: 0,
      remarks: '',
      recorded_by: 1, // TODO: Get from auth context
    }

    createTransactionMutation.mutate(payload, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Success', message: 'Sale recorded successfully' })
        setSalesDialogOpen(false)
        setSalesForm(emptySalesForm)
        refetch()
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Error', message: extractErrorMessage(error, 'Failed to record sale') })
      }
    })
  }

  const getStockBadge = (qty: number, category: string) => {
    if (category !== 'cylinder') return null
    if (qty === 0) {
      return <Badge className="bg-red-100 text-red-800 border-red-200">Out of Stock</Badge>
    }
    if (qty < 10) {
      return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Low Stock</Badge>
    }
    return <Badge className="bg-green-100 text-green-800 border-green-200">In Stock</Badge>
  }

  const computedVATExcl = useMemo(() => {
    const price = parseFloat(form.price) || 0
    return price / 1.075 // Assuming 7.5% VAT
  }, [form.price])

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Flame className="w-8 h-8 text-orange-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">LPG Accessories Inventory</h1>
              <p className="text-gray-600 mt-1">Manage cylinders, burners, regulators, and other accessories</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setSalesDialogOpen(true)}>
              <ShoppingCart className="w-4 h-4 mr-2" />
              Record Sale
            </Button>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-2" />
              Add Accessory
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Inventory Value</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(summary.totalValue)}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Package className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Sales</p>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.totalSold)}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <ShoppingCart className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Gross Margin</p>
                  <p className="text-2xl font-bold text-purple-600">{formatCurrency(summary.totalMargin)}</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
                  <p className="text-2xl font-bold text-red-600">{summary.lowStock}</p>
                  <p className="text-xs text-gray-500 mt-1">Cylinders &lt; 10</p>
                </div>
                <div className="p-3 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search accessories..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Accessories Inventory ({filteredAccessories.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Accessory</TableHead>
                    <TableHead>Brand</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Total Qty</TableHead>
                    <TableHead className="text-right">Available</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Total Value</TableHead>
                    <TableHead className="text-right">Qty Sold</TableHead>
                    <TableHead className="text-right">Sales Amount</TableHead>
                    <TableHead className="text-right">Margin</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-orange-600 mx-auto" />
                        <p className="text-sm text-gray-500 mt-2">Loading accessories...</p>
                      </TableCell>
                    </TableRow>
                  ) : filteredAccessories.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center py-12">
                        <Package className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">No accessories found</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAccessories.map((accessory) => (
                    <TableRow key={accessory.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{accessory.name}</p>
                          {accessory.size && (
                            <p className="text-xs text-gray-500">{accessory.size}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{accessory.brand || '-'}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize">
                          {accessory.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatNumber(accessory.total_quantity)}</TableCell>
                      <TableCell className="text-right font-medium">{formatNumber(accessory.available_quantity)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(accessory.price)}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(accessory.available_quantity * accessory.price)}
                      </TableCell>
                      <TableCell className="text-right">{formatNumber(accessory.qty_sold)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(accessory.sales_amount)}</TableCell>
                      <TableCell className="text-right">
                        <span className={accessory.margin > 0 ? 'text-green-600 font-medium' : 'text-gray-600'}>
                          {formatCurrency(accessory.margin)}
                        </span>
                      </TableCell>
                      <TableCell>{getStockBadge(accessory.available_quantity, accessory.category)}</TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openSales(accessory)}
                          disabled={accessory.available_quantity === 0}
                        >
                          Sell
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Accessory Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Accessory</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Accessory Name *</label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. 12.5 KG GAS CYLINDER"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
                <Select value={form.brand} onValueChange={(val) => setForm({ ...form, brand: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select brand" />
                  </SelectTrigger>
                  <SelectContent>
                    {BRANDS.map((brand) => (
                      <SelectItem key={brand} value={brand}>
                        {brand}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                <Select value={form.category} onValueChange={(val) => setForm({ ...form, category: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {form.category === 'cylinder' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Size</label>
                  <Select value={form.size} onValueChange={(val) => setForm({ ...form, size: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select size" />
                    </SelectTrigger>
                    <SelectContent>
                      {CYLINDER_SIZES.map((size) => (
                        <SelectItem key={size} value={size}>
                          {size}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Total Quantity *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.total_quantity}
                  onChange={(e) => setForm({ ...form, total_quantity: e.target.value, available_quantity: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Selling Price (₦) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Cost Price (₦) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.cost_price}
                  onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
                  required
                />
              </div>

              {form.price && (
                <div className="col-span-2 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">VAT Excl. Price</p>
                      <p className="text-lg font-bold text-gray-900">{formatCurrency(computedVATExcl)}</p>
                    </div>
                    {form.total_quantity && (
                      <div>
                        <p className="text-sm text-gray-600">Total Value</p>
                        <p className="text-lg font-bold text-gray-900">
                          {formatCurrency((parseFloat(form.total_quantity) || 0) * (parseFloat(form.price) || 0))}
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
              <Button type="submit">
                Add Accessory
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Sales Dialog */}
      <Dialog open={salesDialogOpen} onOpenChange={setSalesDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Accessory Sale</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSalesSubmit}>
            <div className="space-y-4 py-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Accessory *</label>
                <Select value={salesForm.accessory_id} onValueChange={(val) => setSalesForm({ ...salesForm, accessory_id: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select accessory" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredAccessories.filter(a => a.available_quantity > 0).map((acc) => (
                      <SelectItem key={acc.id} value={String(acc.id)}>
                        {acc.name} {acc.brand && `(${acc.brand})`} - Available: {acc.available_quantity}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Quantity Sold *</label>
                <Input
                  type="number"
                  step="1"
                  value={salesForm.quantity_sold}
                  onChange={(e) => setSalesForm({ ...salesForm, quantity_sold: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Selling Price (₦) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={salesForm.selling_price}
                  onChange={(e) => setSalesForm({ ...salesForm, selling_price: e.target.value })}
                  required
                />
              </div>

              {salesForm.quantity_sold && salesForm.selling_price && (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-600">Total Sale Amount</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency((parseFloat(salesForm.quantity_sold) || 0) * (parseFloat(salesForm.selling_price) || 0))}
                  </p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSalesDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                Record Sale
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
