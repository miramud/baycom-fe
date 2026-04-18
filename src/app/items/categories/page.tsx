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
import { Textarea } from '@/components/ui/Textarea'
import { Pagination } from '@/components/ui/Pagination'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate, useApiDelete } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/lib/errorUtils'
import { Plus, Pencil, Trash2, Fuel, Wrench, ShoppingBag, Loader2, Tag } from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

interface Category {
  id: number
  name: string
  category_type: string
  description: string
  is_active: boolean
}

// ── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 20

const CATEGORY_TYPES = [
  { value: 'fuel', label: 'Fuel', icon: Fuel, color: 'bg-orange-100 text-orange-800 border-orange-200', cardBg: 'bg-orange-50 border-orange-200' },
  { value: 'accessories', label: 'Accessories', icon: Wrench, color: 'bg-blue-100 text-blue-800 border-blue-200', cardBg: 'bg-blue-50 border-blue-200' },
  { value: 'consumables', label: 'Consumables', icon: ShoppingBag, color: 'bg-green-100 text-green-800 border-green-200', cardBg: 'bg-green-50 border-green-200' },
]

const emptyForm = {
  name: '',
  category_type: '',
  description: '',
  is_active: true,
}

// ── Page Component ───────────────────────────────────────────────────────────

export default function ItemCategoriesPage() {
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)

  const { data, isLoading } = useApiList<Category>('item-categories', 'items/categories/', { page, page_size: PAGE_SIZE })
  const createMutation = useApiCreate<Category>('items/categories/', 'item-categories')
  const updateMutation = useApiUpdate<Category>('items/categories/', 'item-categories')
  const deleteMutation = useApiDelete('items/categories/', 'item-categories')

  const categories = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { fuel: 0, accessories: 0, consumables: 0 }
    categories.forEach((c) => {
      if (counts[c.category_type] !== undefined) counts[c.category_type]++
    })
    return counts
  }, [categories])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (category: Category) => {
    setEditing(category)
    setForm({
      name: category.name,
      category_type: category.category_type,
      description: category.description || '',
      is_active: category.is_active,
    })
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.name || !form.category_type) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Name and category type are required.' })
      return
    }

    const payload = {
      name: form.name,
      category_type: form.category_type,
      description: form.description,
      is_active: form.is_active,
    }

    if (editing) {
      updateMutation.mutate(
        { id: editing.id, data: payload },
        {
          onSuccess: () => {
            addToast({ type: 'success', title: 'Category Updated', message: `${form.name} has been updated.` })
            setDialogOpen(false)
          },
          onError: (error: any) => {
            addToast({ type: 'error', title: 'Update Failed', message: extractErrorMessage(error, 'Could not update category.') })
          },
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Category Created', message: `${form.name} has been added.` })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Creation Failed', message: extractErrorMessage(error, 'Could not create category.') })
        },
      })
    }
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Category Deleted', message: `${deleteTarget.name} has been removed.` })
        setDeleteTarget(null)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Delete Failed', message: extractErrorMessage(error, 'Could not delete category.') })
        setDeleteTarget(null)
      },
    })
  }

  const getTypeBadge = (type: string) => {
    const t = CATEGORY_TYPES.find((ct) => ct.value === type)
    if (!t) return <Badge variant="secondary">{type}</Badge>
    return <Badge className={t.color}>{t.label}</Badge>
  }

  const saving = createMutation.isPending || updateMutation.isPending

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Item Categories</h1>
            <p className="text-gray-600 mt-1">Manage item categories: Fuel, Accessories, Consumables.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add Category
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {CATEGORY_TYPES.map((type) => {
            const Icon = type.icon
            return (
              <Card key={type.value} className={`border ${type.cardBg}`}>
                <CardContent className="flex items-center gap-4 py-4">
                  <div className={`p-3 rounded-lg ${type.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{type.label}</p>
                    <p className="text-2xl font-bold text-gray-900">{typeCounts[type.value] || 0}</p>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Categories ({totalCount})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading categories...</span>
              </div>
            ) : categories.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Tag className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No categories found</p>
                <p className="text-sm mt-1">Add your first item category.</p>
                <Button className="mt-4" onClick={openCreate}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Category
                </Button>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((category) => (
                      <TableRow key={category.id}>
                        <TableCell className="font-medium">{category.name}</TableCell>
                        <TableCell>{getTypeBadge(category.category_type)}</TableCell>
                        <TableCell className="text-gray-500 max-w-xs truncate">
                          {category.description || '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={category.is_active ? 'default' : 'secondary'}>
                            {category.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openEdit(category)}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(category)}>
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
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

        {/* Create / Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit Category' : 'Add New Category'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Petroleum Products"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category Type <span className="text-red-500">*</span>
                </label>
                <Select value={form.category_type} onValueChange={(v) => setForm({ ...form, category_type: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                    <SelectContent>
                      {CATEGORY_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Category description..."
                  rows={3}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="cat_is_active"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="rounded border-gray-300 text-[#780E20] focus:ring-[#780E20]"
                />
                <label htmlFor="cat_is_active" className="text-sm text-gray-700">Active</label>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={saving}>
                {editing ? 'Save Changes' : 'Create Category'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          title="Delete Category"
          description={`Are you sure you want to delete ${deleteTarget?.name}? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="destructive"
          onConfirm={handleDelete}
          loading={deleteMutation.isPending}
        />
      </div>
    </AppLayout>
  )
}
