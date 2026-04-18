'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate, useApiDelete } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  Search,
  Users,
  FolderOpen,
  CheckCircle,
  XCircle,
} from 'lucide-react'

interface BusinessUnit {
  id: number
  name: string
  code: string
  description: string
  is_active: boolean
  users_count?: number
  created_at: string
}

const PAGE_SIZE = 10

const emptyForm = {
  name: '',
  code: '',
  description: '',
  is_active: 'true',
}

export default function BusinessUnitsPage() {
  const { addToast } = useToast()

  // State
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUnit, setEditingUnit] = useState<BusinessUnit | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<BusinessUnit | null>(null)

  // API
  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])

  const { data, isLoading } = useApiList<BusinessUnit>('business-units', 'business-units/', params)
  const createMutation = useApiCreate<BusinessUnit>('business-units/', 'business-units')
  const updateMutation = useApiUpdate<BusinessUnit>('business-units/', 'business-units')
  const deleteMutation = useApiDelete('business-units/', 'business-units')

  const units = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // Stats
  const activeCount = units.filter((u) => u.is_active).length
  const inactiveCount = units.filter((u) => !u.is_active).length

  // Handlers
  const openCreate = () => {
    setEditingUnit(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (unit: BusinessUnit) => {
    setEditingUnit(unit)
    setForm({
      name: unit.name,
      code: unit.code,
      description: unit.description || '',
      is_active: unit.is_active ? 'true' : 'false',
    })
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.name || !form.code) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Name and code are required.' })
      return
    }

    const payload = {
      name: form.name,
      code: form.code,
      description: form.description,
      is_active: form.is_active === 'true',
    }

    if (editingUnit) {
      updateMutation.mutate(
        { id: editingUnit.id, data: payload },
        {
          onSuccess: () => {
            addToast({ type: 'success', title: 'Unit Updated', message: `${form.name} has been updated.` })
            setDialogOpen(false)
          },
          onError: (error: any) => {
            addToast({ type: 'error', title: 'Update Failed', message: extractErrorMessage(error, 'Could not update business unit.') })
          },
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Unit Created', message: `${form.name} has been created.` })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Creation Failed', message: extractErrorMessage(error, 'Could not create business unit.') })
        },
      })
    }
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Unit Deleted', message: `${deleteTarget.name} has been removed.` })
        setDeleteTarget(null)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Delete Failed', message: extractErrorMessage(error, 'Could not delete business unit.') })
        setDeleteTarget(null)
      },
    })
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    setPage(1)
  }

  const saving = createMutation.isPending || updateMutation.isPending

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Business Units</h1>
            <p className="text-gray-600 mt-1">
              Manage business units: Logistics, Trading, Peddling, Filling Station, Lubricants.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add Unit
          </Button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-[#780E20]/10">
                <Building2 className="w-6 h-6 text-[#780E20]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Units</p>
                <p className="text-2xl font-bold text-gray-900">{totalCount}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-[#164E20]/10">
                <CheckCircle className="w-6 h-6 text-[#164E20]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active</p>
                <p className="text-2xl font-bold text-gray-900">{activeCount}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-red-50">
                <XCircle className="w-6 h-6 text-red-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Inactive</p>
                <p className="text-2xl font-bold text-gray-900">{inactiveCount}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cards Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Loading business units...</span>
          </div>
        ) : units.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {units.map((unit) => (
              <Card key={unit.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-lg bg-[#D6892E]/10">
                        <Building2 className="w-5 h-5 text-[#D6892E]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{unit.name}</h3>
                        <p className="text-xs text-gray-400 font-mono">{unit.code}</p>
                      </div>
                    </div>
                    <Badge
                      variant={unit.is_active ? 'default' : 'destructive'}
                      className={unit.is_active ? 'bg-[#164E20]' : ''}
                    >
                      {unit.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  {unit.description && (
                    <p className="text-sm text-gray-500 mt-3 line-clamp-2">{unit.description}</p>
                  )}
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-gray-500 text-sm">
                      <Users className="w-4 h-4" />
                      <span>{unit.users_count ?? 0} users</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(unit)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(unit)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}

        {/* Data Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>All Business Units</CardTitle>
                <CardDescription>Complete list of business units with details.</CardDescription>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search units..."
                  value={search}
                  onChange={handleSearchChange}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading...</span>
              </div>
            ) : units.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <FolderOpen className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No business units found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Get started by adding a business unit.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Unit
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Users</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {units.map((unit) => (
                      <TableRow key={unit.id}>
                        <TableCell className="font-medium">{unit.name}</TableCell>
                        <TableCell>
                          <code className="text-xs bg-gray-100 px-2 py-1 rounded">{unit.code}</code>
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {unit.description || '-'}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={unit.is_active ? 'default' : 'destructive'}
                            className={unit.is_active ? 'bg-[#164E20]' : ''}
                          >
                            {unit.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>{unit.users_count ?? 0}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openEdit(unit)}>
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(unit)}>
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
              <DialogTitle>{editingUnit ? 'Edit Business Unit' : 'Create Business Unit'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Logistics"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Code <span className="text-red-500">*</span>
                </label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. LOG"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief description of the business unit"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <Select
                  value={form.is_active}
                  onValueChange={(val) => setForm({ ...form, is_active: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                    <SelectContent>
                      <SelectItem value="true">Active</SelectItem>
                      <SelectItem value="false">Inactive</SelectItem>
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={saving}>
                {editingUnit ? 'Save Changes' : 'Create Unit'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          title="Delete Business Unit"
          description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="destructive"
          onConfirm={handleDelete}
          loading={deleteMutation.isPending}
        />
      </div>
    </AppLayout>
  )
}
