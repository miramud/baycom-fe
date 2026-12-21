'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { logisticsApi, Vehicle, LogisticsDriver } from '@/lib/logistics-api'
import { FLEET_LABEL, fleetName } from '@/components/logistics/FleetPeriodBar'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { Pagination } from '@/components/ui/Pagination'
import { fetchAllPages } from '@/lib/fetchAllPages'
import { DriversTab } from '@/components/stock/StockManagementView'
import {
  Truck,
  Plus,
  Search,
  Edit2,
  Eye,
  Trash2,
  Upload,
  Download,
  TrendingUp,
  Calendar,
  Package,
  Activity,
  MapPin,
  Loader2,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

const emptyForm = {
  registration_number: '',
  truck_type: '',
  capacity_liters: 0,
  purchase_price: 0,
  purchase_date: '',
  default_driver: '' as string,
  fleet: 'main' as string,
}

const PAGE_SIZE = 20

export default function FleetManagementPage() {
  const { data: driversData, refetch: refetchDrivers } = useQuery({
    queryKey: ['logistics-drivers', 'all'],
    queryFn: () => fetchAllPages<LogisticsDriver>('logistics/drivers/'),
  })
  const driversList = (driversData || []).filter(d => d.status !== 'inactive')
  const router = useRouter()
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [deletingVehicle, setDeletingVehicle] = useState<Vehicle | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [importPreview, setImportPreview] = useState<any[]>([])
  const [fleetFilter, setFleetFilter] = useState<'' | 'main' | 'chinese'>('')
  const [importFile, setImportFile] = useState<File | null>(null)

  // Fetch one page of vehicles — searched and paged on the server
  const { data: vehiclesData, isLoading, isError, error } = useQuery({
    queryKey: ['vehicles', 'page', page, search, fleetFilter],
    queryFn: () => logisticsApi.getVehicles({ page, page_size: PAGE_SIZE, search: search || undefined, haulage: 1, fleet: fleetFilter || undefined }),
  })

  // Fleet-wide stats cover every truck, not just the page on screen
  const { data: allVehicles } = useQuery({
    queryKey: ['vehicles', 'all'],
    queryFn: () => fetchAllPages<Vehicle>('logistics/vehicles/', { haulage: 1 }),
  })

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: Partial<Vehicle>) => logisticsApi.createVehicle(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
      queryClient.invalidateQueries({ queryKey: ['all-drivers-list'] })
      addToast({ type: 'success', title: 'Success', message: 'Truck added successfully!' })
      setDialogOpen(false)
      setForm(emptyForm)
      setEditingVehicle(null)
    },
    onError: (error: any) => {
      addToast({
        type: 'error',
        title: 'Error',
        message: error?.detail || error?.message || 'Failed to add truck. Please try again.',
      })
    },
  })

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Vehicle> }) =>
      logisticsApi.updateVehicle(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
      queryClient.invalidateQueries({ queryKey: ['all-drivers-list'] })
      addToast({ type: 'success', title: 'Success', message: 'Truck updated successfully!' })
      setDialogOpen(false)
      setForm(emptyForm)
      setEditingVehicle(null)
    },
    onError: (error: any) => {
      addToast({
        type: 'error',
        title: 'Error',
        message: error?.detail || error?.message || 'Failed to update truck. Please try again.',
      })
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => logisticsApi.deleteVehicle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
      queryClient.invalidateQueries({ queryKey: ['all-drivers-list'] })
      addToast({ type: 'success', title: 'Success', message: 'Truck deleted successfully!' })
      setDeleteDialogOpen(false)
      setDeletingVehicle(null)
    },
    onError: (error: any) => {
      addToast({
        type: 'error',
        title: 'Error',
        message: error?.detail || error?.message || 'Failed to delete truck. Please try again.',
      })
    },
  })

  const vehicles = vehiclesData?.results || []
  const totalCount = vehiclesData?.count || 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const fleet = allVehicles || []
  const totalFleetValue = fleet.reduce((sum, v) => sum + (parseFloat(v.purchase_price) || 0), 0)
  const totalEarnings = fleet.reduce((sum, v) => sum + (parseFloat(v.total_earnings) || 0), 0)
  // ROI only means something for trucks whose purchase price is known
  const priced = fleet.filter(v => Number((v as any).purchase_price) > 0)
  const avgROI = priced.length > 0
    ? priced.reduce((sum, v) => sum + (v.roi_percentage || 0), 0) / priced.length
    : 0

  const handleCreate = () => {
    setEditingVehicle(null)
    setForm(emptyForm)
    refetchDrivers()
    setDialogOpen(true)
  }

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle)
    setForm({
      registration_number: vehicle.registration_number,
      truck_type: vehicle.truck_type,
      capacity_liters: vehicle.capacity_liters,
      purchase_price: parseFloat(vehicle.purchase_price) || 0,
      purchase_date: vehicle.purchase_date,
      default_driver: vehicle.default_driver ? String(vehicle.default_driver) : '',
      fleet: (vehicle as any).fleet || 'main',
    })
    refetchDrivers()
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    const vehicleData = {
      registration_number: form.registration_number,
      truck_type: form.truck_type,
      capacity_liters: form.capacity_liters,
      purchase_price: form.purchase_price.toString(),
      purchase_date: form.purchase_date,
      default_driver: form.default_driver ? parseInt(form.default_driver) : null,
      fleet: form.fleet,
    } as any

    if (editingVehicle) {
      updateMutation.mutate({ id: editingVehicle.id, data: vehicleData })
    } else {
      createMutation.mutate(vehicleData)
    }
  }

  const handleDeleteClick = (vehicle: Vehicle) => {
    setDeletingVehicle(vehicle)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = () => {
    if (deletingVehicle) {
      deleteMutation.mutate(deletingVehicle.id)
    }
  }

  const handleImport = () => {
    setImportPreview([])
    setImportFile(null)
    setImportDialogOpen(true)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImportFile(file)

    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target?.result as string
      const lines = text.split('\n').filter(line => line.trim())

      if (lines.length < 2) {
        addToast({ type: 'error', title: 'Error', message: 'File is empty or invalid' })
        return
      }

      // Parse CSV
      const headers = lines[0].split(',').map(h => h.trim())
      const data = lines.slice(1).map((line, index) => {
        const values = line.split(',').map(v => v.trim())
        return {
          row: index + 2,
          registration_number: values[0] || '',
          truck_type: values[1] || '',
          capacity_liters: parseFloat(values[2]) || 0,
          purchase_price: parseFloat(values[3]) || 0,
          purchase_date: values[4] || '',
        }
      })

      setImportPreview(data)
    }

    reader.readAsText(file)
  }

  const handleConfirmImport = async () => {
    try {
      // Import each vehicle using the API
      for (const row of importPreview) {
        const vehicleData = {
          registration_number: row.registration_number,
          truck_type: row.truck_type,
          capacity_liters: row.capacity_liters,
          purchase_price: row.purchase_price.toString(),
          purchase_date: row.purchase_date,
        }
        await createMutation.mutateAsync(vehicleData)
      }

      addToast({
        type: 'success',
        title: 'Success',
        message: `Successfully imported ${importPreview.length} truck(s)!`
      })
      setImportDialogOpen(false)
      setImportPreview([])
      setImportFile(null)
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Import Failed',
        message: error?.detail || error?.message || 'Failed to import some vehicles. Please try again.'
      })
    }
  }

  const handleDownloadTemplate = () => {
    const csvContent = `Registration Number,Truck Type,Capacity (Liters),Purchase Price,Purchase Date
ABC-123-XY,Tanker 45KL,45000,25000000,2023-01-15
DEF-456-ZA,Tanker 33KL,33000,20000000,2023-03-20
GHI-789-BC,Tanker 45KL,45000,26000000,2023-06-10`

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'trucks_import_template.csv'
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  // Loading state
  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-6 flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20] mx-auto" />
            <p className="mt-4 text-slate-600">Loading fleet data...</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  // Error state
  if (isError) {
    return (
      <AppLayout>
        <div className="p-6">
          <Card>
            <CardContent className="p-8 text-center">
              <div className="text-red-600 mb-4">
                <Activity className="w-12 h-12 mx-auto" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Failed to load fleet data</h3>
              <p className="text-sm text-slate-600 mb-4">
                {(error as any)?.message || 'An error occurred while fetching fleet data'}
              </p>
              <Button
                onClick={() => queryClient.invalidateQueries({ queryKey: ['vehicles'] })}
                className="bg-[#780E20] hover:bg-[#9a1a30]"
              >
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Fleet Management</h1>
            <p className="text-sm text-slate-600 mt-1">Manage trucks and track investment recovery</p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleImport} variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Import Trucks
            </Button>
            <Button onClick={handleCreate} className="bg-[#780E20] hover:bg-[#9a1a30]">
              <Plus className="w-4 h-4 mr-2" />
              Add Truck
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Total Trucks</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{allVehicles ? fleet.length : totalCount}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Truck className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Fleet Value</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {formatCurrency(totalFleetValue).replace('.00', '')}
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Total Earnings</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {formatCurrency(totalEarnings).replace('.00', '')}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Avg ROI</p>
                  <p className="text-2xl font-bold text-[#780E20] mt-1">{priced.length ? `${avgROI.toFixed(1)}%` : '—'}</p>
                  <p className="text-xs text-slate-500">{priced.length ? `${priced.length} of ${fleet.length} trucks priced` : 'Add purchase prices to see it'}</p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <Activity className="w-6 h-6 text-[#780E20]" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Fleet Table */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <div className="flex items-center justify-between">
              <CardTitle>All Trucks</CardTitle>
              <div className="ml-auto mr-3 flex overflow-hidden rounded-lg border border-gray-200 text-sm">
                {(['', 'main', 'chinese'] as const).map(f => (
                  <button key={f || 'all'} type="button" onClick={() => { setFleetFilter(f); setPage(1) }}
                    className={`px-3 py-1.5 font-medium ${fleetFilter === f ? 'bg-[#780E20] text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
                    {FLEET_LABEL[f]} {f ? `(${fleet.filter(v => (v as any).fleet === f).length})` : `(${fleet.length})`}
                  </button>
                ))}
              </div>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search trucks..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Registration No.</TableHead>
                  <TableHead>Fleet</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Purchase Price</TableHead>
                  <TableHead>Total Trips</TableHead>
                  <TableHead>Total Earnings</TableHead>
                  <TableHead>ROI</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8">
                      <div className="text-slate-400">
                        <Truck className="w-12 h-12 mx-auto mb-2" />
                        <p className="text-sm">No trucks found</p>
                        <p className="text-xs mt-1">Add your first truck to get started</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  vehicles.map((vehicle) => (
                    <TableRow
                      key={vehicle.id}
                      className="cursor-pointer hover:bg-slate-50"
                      onClick={() => router.push(`/logistics/fleet/${vehicle.id}`)}
                    >
                      <TableCell className="font-medium">{vehicle.registration_number}</TableCell>
                      <TableCell>{fleetName((vehicle as any).fleet) || <span className="text-amber-600">not set</span>}</TableCell>
                      <TableCell>{vehicle.truck_type}</TableCell>
                      <TableCell className="tabular-nums">{Number(vehicle.capacity_liters) > 0
                        ? `${Math.round(Number(vehicle.capacity_liters)).toLocaleString()} ${/lpg/i.test(vehicle.truck_type || '') ? 'kg' : 'L'}`
                        : <span className="text-slate-400">not set</span>}</TableCell>
                      <TableCell>{vehicle.default_driver_name || <span className="text-gray-400">—</span>}</TableCell>
                      <TableCell>{vehicle.purchase_price ? formatCurrency(parseFloat(vehicle.purchase_price)) : <span className="text-gray-400">—</span>}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {vehicle.total_trips}
                        </div>
                      </TableCell>
                      <TableCell className={`font-semibold ${parseFloat(vehicle.total_earnings) < 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {formatCurrency(parseFloat(vehicle.total_earnings))}
                      </TableCell>
                      <TableCell>
                        {Number((vehicle as any).purchase_price) > 0 ? (
                          <Badge
                            variant={vehicle.roi_percentage >= 50 ? 'default' : 'secondary'}
                            className={vehicle.roi_percentage >= 50 ? 'bg-green-600' : 'bg-amber-600'}
                          >
                            {vehicle.roi_percentage.toFixed(1)}%
                          </Badge>
                        ) : <span className="text-xs text-slate-400" title="No purchase price">—</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={vehicle.is_active ? 'default' : 'secondary'} className="bg-[#164E20]">
                          {vehicle.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              router.push(`/logistics/fleet/${vehicle.id}`)
                            }}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleEdit(vehicle)
                            }}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteClick(vehicle)
                            }}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            {totalPages > 1 && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalCount={totalCount}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                className="mt-4"
              />
            )}
          </CardContent>
        </Card>

        {/* Drivers: a trip needs one, and the fleet manager adds them here */}
        <DriversTab accent="#780E20" />

        {/* Add/Edit Truck Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingVehicle ? 'Edit Truck' : 'Add New Truck'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Registration Number <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="e.g., ABC-123-XY"
                  value={form.registration_number}
                  onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fleet <span className="text-red-500">*</span>
                </label>
                <select value={form.fleet} onChange={(e) => setForm({ ...form, fleet: e.target.value })}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm">
                  <option value="main">Bayscom trucks</option>
                  <option value="chinese">Chinese trucks</option>
                </select>
                <p className="mt-1 text-xs text-gray-400">The two fleets keep separate books.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Truck Type <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="e.g., Tanker 45KL"
                  value={form.truck_type}
                  onChange={(e) => setForm({ ...form, truck_type: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Capacity (litres) <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  placeholder="45000"
                  value={form.capacity_liters || ''}
                  onChange={(e) => setForm({ ...form, capacity_liters: parseFloat(e.target.value) })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Purchase Price (₦) <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  placeholder="25000000"
                  value={form.purchase_price || ''}
                  onChange={(e) => setForm({ ...form, purchase_price: parseFloat(e.target.value) })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Purchase Date <span className="text-red-500">*</span>
                </label>
                <Input
                  type="date"
                  value={form.purchase_date}
                  onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assigned driver</label>
                <select
                  value={form.default_driver}
                  onChange={(e) => setForm({ ...form, default_driver: e.target.value })}
                  className="w-full h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm"
                >
                  <option value="">No driver assigned</option>
                  {driversList.map(d => (
                    <option key={d.id} value={d.id}>{d.name}{d.phone ? ` · ${d.phone}` : ''}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">Trips on this truck start with this driver.</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
                className="bg-[#780E20] hover:bg-[#9a1a30]"
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                {editingVehicle ? 'Update Truck' : 'Add Truck'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Delete Truck</DialogTitle>
            </DialogHeader>
            <div className="px-6 py-4">
              <p className="text-sm text-slate-600">
                Are you sure you want to delete truck <span className="font-semibold">{deletingVehicle?.registration_number}</span>?
                This action cannot be undone.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleDeleteConfirm}
                disabled={deleteMutation.isPending}
                className="bg-red-600 hover:bg-red-700"
              >
                {deleteMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Import Trucks Dialog */}
        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Import Trucks</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800 font-medium mb-2">How to import trucks:</p>
                <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                  <li>Download the CSV template using the button below</li>
                  <li>Fill in your truck data (keep the same column order)</li>
                  <li>Upload the completed CSV file</li>
                  <li>Review the preview and click "Import" to add trucks</li>
                </ol>
                <Button
                  onClick={handleDownloadTemplate}
                  variant="outline"
                  size="sm"
                  className="mt-3"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download CSV Template
                </Button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload CSV File <span className="text-red-500">*</span>
                </label>
                <Input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="cursor-pointer"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Accepted format: CSV (Comma-separated values)
                </p>
              </div>

              {importPreview.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">
                    Preview ({importPreview.length} truck{importPreview.length !== 1 ? 's' : ''})
                  </h3>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto max-h-96">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 sticky top-0">
                          <tr>
                            <th className="px-3 py-2 text-left font-medium text-slate-600">Row</th>
                            <th className="px-3 py-2 text-left font-medium text-slate-600">Registration</th>
                            <th className="px-3 py-2 text-left font-medium text-slate-600">Type</th>
                            <th className="px-3 py-2 text-left font-medium text-slate-600">Capacity (L)</th>
                            <th className="px-3 py-2 text-left font-medium text-slate-600">Purchase Price</th>
                            <th className="px-3 py-2 text-left font-medium text-slate-600">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {importPreview.map((row, index) => (
                            <tr key={index} className="hover:bg-slate-50">
                              <td className="px-3 py-2 text-slate-500">{row.row}</td>
                              <td className="px-3 py-2 font-medium">{row.registration_number}</td>
                              <td className="px-3 py-2">{row.truck_type}</td>
                              <td className="px-3 py-2">{row.capacity_liters.toLocaleString()}</td>
                              <td className="px-3 py-2">{formatCurrency(row.purchase_price)}</td>
                              <td className="px-3 py-2">{row.purchase_date}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setImportDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmImport}
                disabled={importPreview.length === 0}
                className="bg-[#780E20] hover:bg-[#9a1a30]"
              >
                <Upload className="w-4 h-4 mr-2" />
                Import {importPreview.length} Truck{importPreview.length !== 1 ? 's' : ''}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
