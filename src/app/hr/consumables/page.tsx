'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate } from '@/hooks/useApiQuery'
import { formatCurrency } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import {
  Plus,
  Search,
  Loader2,
  Package,
  Edit,
  AlertTriangle,
} from 'lucide-react'

interface Consumable {
  id: number
  item_code: string
  name: string
  category_name: string
  description: string
  unit: string
  current_stock: number
  reorder_level: number
  max_stock_level: number
  unit_cost: number
  is_active: boolean
}

interface ConsumableCategory {
  id: number
  name: string
}

interface ConsumableForm {
  name: string
  category: string
  description: string
  unit: string
  current_stock: string
  reorder_level: string
  max_stock_level: string
  unit_cost: string
}

const PAGE_SIZE = 10

const emptyForm: ConsumableForm = {
  name: '',
  category: '',
  description: '',
  unit: 'pieces',
  current_stock: '0',
  reorder_level: '0',
  max_stock_level: '0',
  unit_cost: '0',
}

export default function ConsumablesPage() {
  const router = useRouter()
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Consumable | null>(null)
  const [form, setForm] = useState<ConsumableForm>(emptyForm)
  const [categories, setCategories] = useState<ConsumableCategory[]>([])
  const [loadingCategories, setLoadingCategories] = useState(false)

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (categoryFilter !== 'all') p.category = categoryFilter
    if (lowStockOnly) p.low_stock = 'true'
    return p
  }, [page, search, categoryFilter, lowStockOnly])

  const { data, isLoading, refetch } = useApiList<Consumable>('consumables', 'hr/consumables/', params)
  const createMutation = useApiCreate<Consumable>('hr/consumables/', 'consumables')
  const updateMutation = useApiUpdate<Consumable>('hr/consumables/', 'consumables')

  const consumables = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true)
      const response: any = await api.get('hr/consumable-categories/', { params: { page_size: 100 } })
      setCategories(response.data.results || [])
    } catch (error) {
      addToast({ type: 'error', title: 'Failed to load categories' })
    } finally {
      setLoadingCategories(false)
    }
  }

  const handleOpenDialog = (consumable?: Consumable) => {
    if (consumable) {
      setEditing(consumable)
      setForm({
        name: consumable.name,
        category: consumable.category_name, // Note: We'll need the category ID in practice
        description: consumable.description,
        unit: consumable.unit,
        current_stock: consumable.current_stock.toString(),
        reorder_level: consumable.reorder_level.toString(),
        max_stock_level: consumable.max_stock_level.toString(),
        unit_cost: consumable.unit_cost.toString(),
      })
    } else {
      setEditing(null)
      setForm(emptyForm)
    }
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.name || !form.category) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fill in all required fields.',
      })
      return
    }

    const payload = {
      name: form.name,
      category: parseInt(form.category),
      description: form.description,
      unit: form.unit,
      current_stock: parseFloat(form.current_stock),
      reorder_level: parseFloat(form.reorder_level),
      max_stock_level: parseFloat(form.max_stock_level),
      unit_cost: parseFloat(form.unit_cost),
    }

    if (editing) {
      updateMutation.mutate(
        { id: editing.id, data: payload },
        {
          onSuccess: () => {
            addToast({
              type: 'success',
              title: 'Consumable Updated',
              message: 'Consumable has been updated successfully.',
            })
            setDialogOpen(false)
            setEditing(null)
            setForm(emptyForm)
            refetch()
          },
          onError: (error: any) => {
            const message = extractErrorMessage(error)
            addToast({
              type: 'error',
              title: 'Error',
              message: message || 'Failed to update consumable.',
            })
          },
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          addToast({
            type: 'success',
            title: 'Consumable Created',
            message: 'Consumable has been created successfully.',
          })
          setDialogOpen(false)
          setForm(emptyForm)
          refetch()
        },
        onError: (error: any) => {
          const message = extractErrorMessage(error)
          addToast({
            type: 'error',
            title: 'Error',
            message: message || 'Failed to create consumable.',
          })
        },
      })
    }
  }

  const getStockBadge = (consumable: Consumable) => {
    if (consumable.current_stock <= 0) {
      return <Badge className="bg-red-600">Out of Stock</Badge>
    }
    if (consumable.current_stock <= consumable.reorder_level) {
      return <Badge className="bg-orange-600">Low Stock</Badge>
    }
    return <Badge className="bg-[#164E20]">In Stock</Badge>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Consumables Inventory</h1>
            <p className="text-gray-600 mt-1">Manage office supplies and consumable items.</p>
          </div>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="w-4 h-4 mr-2" />
            Add Consumable
          </Button>
        </div>

        {/* Filters & Search */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Consumables</CardTitle>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search consumables..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                    className="pl-10"
                  />
                </div>
                <Select value={categoryFilter} onValueChange={(val) => { setCategoryFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant={lowStockOnly ? 'default' : 'outline'}
                  onClick={() => { setLowStockOnly(!lowStockOnly); setPage(1) }}
                >
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Low Stock
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading consumables...</span>
              </div>
            ) : consumables.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Package className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No consumables found</p>
                <p className="text-sm mt-1">
                  {search || categoryFilter !== 'all' || lowStockOnly
                    ? 'Try adjusting your filters.'
                    : 'Add your first consumable.'}
                </p>
                {!search && categoryFilter === 'all' && !lowStockOnly && (
                  <Button className="mt-4" onClick={() => handleOpenDialog()}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Consumable
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item Code</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Current Stock</TableHead>
                      <TableHead>Reorder Level</TableHead>
                      <TableHead>Unit Cost</TableHead>
                      <TableHead>Stock Value</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {consumables.map((consumable) => (
                      <TableRow key={consumable.id}>
                        <TableCell className="font-mono text-xs text-gray-500">
                          {consumable.item_code}
                        </TableCell>
                        <TableCell className="font-medium">
                          {consumable.name}
                          {consumable.description && (
                            <>
                              <br />
                              <span className="text-xs text-gray-500">{consumable.description}</span>
                            </>
                          )}
                        </TableCell>
                        <TableCell>{consumable.category_name}</TableCell>
                        <TableCell>
                          <span className={consumable.current_stock <= consumable.reorder_level ? 'text-orange-600 font-semibold' : ''}>
                            {consumable.current_stock} {consumable.unit}
                          </span>
                        </TableCell>
                        <TableCell>
                          {consumable.reorder_level} {consumable.unit}
                        </TableCell>
                        <TableCell>{formatCurrency(consumable.unit_cost)}</TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrency(consumable.current_stock * consumable.unit_cost)}
                        </TableCell>
                        <TableCell>{getStockBadge(consumable)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenDialog(consumable)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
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

        {/* Create/Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit Consumable' : 'New Consumable'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., A4 Paper, Staples, Toner Cartridge"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.category} onValueChange={(val) => setForm({ ...form, category: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder={loadingCategories ? 'Loading...' : 'Select category'} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Unit</label>
                  <Select value={form.unit} onValueChange={(val) => setForm({ ...form, unit: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pieces">Pieces</SelectItem>
                      <SelectItem value="packs">Packs</SelectItem>
                      <SelectItem value="boxes">Boxes</SelectItem>
                      <SelectItem value="reams">Reams</SelectItem>
                      <SelectItem value="liters">Liters</SelectItem>
                      <SelectItem value="cartons">Cartons</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief description..."
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Current Stock</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.current_stock}
                    onChange={(e) => setForm({ ...form, current_stock: e.target.value })}
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Reorder Level</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.reorder_level}
                    onChange={(e) => setForm({ ...form, reorder_level: e.target.value })}
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Max Stock Level</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.max_stock_level}
                    onChange={(e) => setForm({ ...form, max_stock_level: e.target.value })}
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Unit Cost (₦)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.unit_cost}
                    onChange={(e) => setForm({ ...form, unit_cost: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="ghost"
                onClick={() => {
                  setDialogOpen(false)
                  setEditing(null)
                  setForm(emptyForm)
                }}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                {editing ? 'Update' : 'Create'} Consumable
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
