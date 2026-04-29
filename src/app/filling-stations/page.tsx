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
  Fuel,
  Flame,
  Droplets,
  CheckCircle,
  XCircle,
  MapPin,
} from 'lucide-react'

interface FillingStation {
  id: number
  business_unit_name?: string
  station_code: string
  location_coordinates?: string
  status: string
  capacity_pms?: string
  capacity_ago?: string
  capacity_lpg?: string
  capacity_dpk?: string
  created_at?: string
  // Convenience fields for display/editing
  name?: string
  code?: string
  location?: string
  description?: string
  is_active?: boolean
  products?: string[]
}

const FUEL_PRODUCTS = [
  { code: 'PMS', label: 'PMS (Petrol)', icon: Fuel, color: 'text-green-600' },
  { code: 'AGO', label: 'AGO (Diesel)', icon: Fuel, color: 'text-orange-600' },
  { code: 'LPG', label: 'LPG (Gas)', icon: Flame, color: 'text-blue-600' },
  { code: 'DPK', label: 'DPK (Kerosene)', icon: Droplets, color: 'text-purple-600' },
]

const PAGE_SIZE = 10

const emptyForm = {
  name: '',
  code: '',
  location: '',
  description: '',
  is_active: 'true',
  products: [] as string[],
}

export default function FillingStationsPage() {
  const { addToast } = useToast()

  // State
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingStation, setEditingStation] = useState<FillingStation | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<FillingStation | null>(null)

  // API - Using stations endpoint
  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])

  const { data, isLoading } = useApiList<FillingStation>('stations', 'stations/', params)
  const createMutation = useApiCreate<FillingStation>('stations/', 'stations')
  const updateMutation = useApiUpdate<FillingStation>('stations/', 'stations')
  const deleteMutation = useApiDelete('stations/', 'stations')

  const rawStations = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // Transform backend data to display format
  const stations = rawStations.map((station) => ({
    ...station,
    name: station.business_unit_name || '',
    code: station.station_code || '',
    location: station.location_coordinates || '',
    is_active: station.status === 'active',
    products: getStationProducts(station),
  }))

  // Helper to determine products from capacities
  function getStationProducts(station: FillingStation): string[] {
    const products: string[] = []
    if (parseFloat(station.capacity_pms || '0') > 0) products.push('PMS')
    if (parseFloat(station.capacity_ago || '0') > 0) products.push('AGO')
    if (parseFloat(station.capacity_lpg || '0') > 0) products.push('LPG')
    if (parseFloat(station.capacity_dpk || '0') > 0) products.push('DPK')
    return products
  }

  // Stats
  const activeCount = stations.filter((s) => s.is_active).length
  const inactiveCount = stations.filter((s) => !s.is_active).length

  // Handlers
  const openCreate = () => {
    setEditingStation(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (station: FillingStation) => {
    setEditingStation(station)
    setForm({
      name: station.name || station.business_unit_name || '',
      code: station.code || station.station_code || '',
      location: station.location || station.location_coordinates || '',
      description: '',
      is_active: station.is_active || station.status === 'active' ? 'true' : 'false',
      products: station.products || [],
    })
    setDialogOpen(true)
  }

  const toggleProduct = (productCode: string) => {
    setForm((prev) => ({
      ...prev,
      products: prev.products.includes(productCode)
        ? prev.products.filter((p) => p !== productCode)
        : [...prev.products, productCode],
    }))
  }

  const handleSubmit = () => {
    if (!form.name || !form.code) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Name and code are required.' })
      return
    }

    if (form.products.length === 0) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select at least one fuel product.' })
      return
    }

    // Prepare payload based on whether editing or creating
    const payload: any = {}

    if (editingStation) {
      // For updates, use backend field names
      payload.status = form.is_active === 'true' ? 'active' : 'inactive'
      payload.station_code = form.code
      payload.location_coordinates = form.location
      // Set capacities based on products
      payload.capacity_pms = form.products.includes('PMS') ? '50000' : '0'
      payload.capacity_ago = form.products.includes('AGO') ? '50000' : '0'
      payload.capacity_lpg = form.products.includes('LPG') ? '20000' : '0'
      payload.capacity_dpk = form.products.includes('DPK') ? '30000' : '0'
      payload.manager_name = 'Manager'
      payload.manager_phone = '0000000000'
    } else {
      // For creation, use convenience fields that auto-create BusinessUnit
      payload.name = form.name
      payload.code = form.code
      payload.station_code = form.code
      payload.location = form.location
      payload.description = form.description
      payload.products = form.products
      payload.status = form.is_active === 'true' ? 'active' : 'inactive'
      payload.station_type = 'retail'
      payload.manager_name = 'Manager'
      payload.manager_phone = '0000000000'
      // Set default capacities
      payload.capacity_pms = form.products.includes('PMS') ? '50000' : '0'
      payload.capacity_ago = form.products.includes('AGO') ? '50000' : '0'
      payload.capacity_lpg = form.products.includes('LPG') ? '20000' : '0'
      payload.capacity_dpk = form.products.includes('DPK') ? '30000' : '0'
    }

    if (editingStation) {
      updateMutation.mutate(
        { id: editingStation.id, data: payload },
        {
          onSuccess: () => {
            addToast({ type: 'success', title: 'Station Updated', message: `${form.name} has been updated.` })
            setDialogOpen(false)
          },
          onError: (error: any) => {
            addToast({ type: 'error', title: 'Update Failed', message: extractErrorMessage(error, 'Could not update filling station.') })
          },
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Station Created', message: `${form.name} has been created.` })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Creation Failed', message: extractErrorMessage(error, 'Could not create filling station.') })
        },
      })
    }
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Station Deleted', message: `${deleteTarget.name} has been removed.` })
        setDeleteTarget(null)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Delete Failed', message: extractErrorMessage(error, 'Could not delete filling station.') })
        setDeleteTarget(null)
      },
    })
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    setPage(1)
  }

  const saving = createMutation.isPending || updateMutation.isPending

  const getProductBadges = (products: string[]) => {
    if (!products || products.length === 0) return null
    return products.map((code) => {
      const product = FUEL_PRODUCTS.find((p) => p.code === code)
      if (!product) return null
      const Icon = product.icon
      return (
        <Badge key={code} variant="secondary" className="gap-1">
          <Icon className={`w-3 h-3 ${product.color}`} />
          {code}
        </Badge>
      )
    })
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Filling Stations</h1>
            <p className="text-gray-600 mt-1">
              Manage your filling station locations and their fuel products.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add Station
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
                <p className="text-sm text-gray-500">Total Stations</p>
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
            <span className="ml-3 text-gray-500">Loading filling stations...</span>
          </div>
        ) : stations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {stations.map((station) => (
              <Card key={station.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-lg bg-[#D6892E]/10">
                        <Building2 className="w-5 h-5 text-[#D6892E]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{station.name}</h3>
                        <p className="text-xs text-gray-400 font-mono">{station.code}</p>
                      </div>
                    </div>
                    <Badge
                      variant={station.is_active ? 'default' : 'destructive'}
                      className={station.is_active ? 'bg-[#164E20]' : ''}
                    >
                      {station.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  {station.location && (
                    <div className="flex items-center gap-1.5 text-sm text-gray-600 mb-3">
                      <MapPin className="w-4 h-4" />
                      <span className="line-clamp-1">{station.location}</span>
                    </div>
                  )}

                  {station.description && (
                    <p className="text-sm text-gray-500 mb-3 line-clamp-2">{station.description}</p>
                  )}

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {getProductBadges(station.products)}
                  </div>

                  <div className="flex items-center justify-end gap-1 border-t pt-3">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(station)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(station)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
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
                <CardTitle>All Filling Stations</CardTitle>
                <CardDescription>Complete list of filling stations with details.</CardDescription>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search stations..."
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
            ) : stations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Building2 className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No filling stations found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Get started by adding a filling station.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Station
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
                      <TableHead>Location</TableHead>
                      <TableHead>Products</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stations.map((station) => (
                      <TableRow key={station.id}>
                        <TableCell className="font-medium">{station.name}</TableCell>
                        <TableCell>
                          <code className="text-xs bg-gray-100 px-2 py-1 rounded">{station.code}</code>
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {station.location || '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {getProductBadges(station.products)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={station.is_active ? 'default' : 'destructive'}
                            className={station.is_active ? 'bg-[#164E20]' : ''}
                          >
                            {station.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openEdit(station)}>
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(station)}>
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
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingStation ? 'Edit Filling Station' : 'Create Filling Station'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Ikeja Station"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Code <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. IKJ"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <Input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. 123 Allen Avenue, Ikeja, Lagos"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief description of the station"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fuel Products <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {FUEL_PRODUCTS.map((product) => {
                    const Icon = product.icon
                    const isSelected = form.products.includes(product.code)
                    return (
                      <div
                        key={product.code}
                        onClick={() => toggleProduct(product.code)}
                        className={`
                          flex items-center gap-2 p-3 rounded-lg border-2 cursor-pointer transition-all
                          ${isSelected
                            ? 'border-[#780E20] bg-[#780E20]/5'
                            : 'border-gray-200 hover:border-gray-300'
                          }
                        `}
                      >
                        <div className={`
                          w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0
                          ${isSelected ? 'border-[#780E20] bg-[#780E20]' : 'border-gray-300'}
                        `}>
                          {isSelected && (
                            <CheckCircle className="w-4 h-4 text-white" />
                          )}
                        </div>
                        <Icon className={`w-4 h-4 ${product.color}`} />
                        <span className="text-sm font-medium">{product.code}</span>
                      </div>
                    )
                  })}
                </div>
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
                {editingStation ? 'Save Changes' : 'Create Station'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          title="Delete Filling Station"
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
