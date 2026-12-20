'use client'
// Updated tanks page with API integration - v2
import { useState, useMemo } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { formatNumber } from '@/lib/utils'
import { Plus, Loader2, Fuel, Settings, AlertTriangle, Droplet, Eye, History, Package, TrendingUp, Gauge, Trash2 } from 'lucide-react'
import stationApi from '@/lib/station-api'
import { toast } from 'sonner'
import { useStation } from '@/contexts/StationContext'
import { isFuelProduct } from '@/lib/fuel'

interface Tank {
  id: number
  station: number
  station_code?: string
  product: number
  product_name?: string
  product_code?: string
  tank_number: string
  capacity: string
  current_level: string
  min_level: string
  calibration_chart?: any
  last_calibrated: string | null
  status: 'active' | 'inactive' | 'faulty' | 'maintenance'
  created_at?: string
  updated_at?: string
}

const FUEL_UNITS: Record<string, string> = {
  pms: 'L',
  ago: 'L',
  lpg: 'Kg',
  dpk: 'L',
}

interface Product {
  id: number
  name: string
  code: string
}

const TANK_STATUS = [
  { value: 'active', label: 'Active', color: 'green' },
  { value: 'inactive', label: 'Inactive', color: 'gray' },
  { value: 'faulty', label: 'Faulty', color: 'red' },
  { value: 'maintenance', label: 'Under Maintenance', color: 'orange' },
]

const emptyForm = {
  tank_number: '',
  product: '',
  capacity: '',
  current_level: '',
  min_level: '',
  last_calibrated: '',
  status: 'active' as 'active' | 'inactive' | 'faulty' | 'maintenance',
}

export default function TankManagementPage() {
  const params = useParams()
  const { code, fuel } = params
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedTank, setSelectedTank] = useState<Tank | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [viewingTank, setViewingTank] = useState<Tank | null>(null)
  const [detailsTab, setDetailsTab] = useState('info')
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [tankToDelete, setTankToDelete] = useState<Tank | null>(null)

  const queryClient = useQueryClient()
  const { getStationByCode } = useStation()

  const stationCode = params.code as string
  const fuelType = params.fuel as string
  const fuelUpper = fuelType.toUpperCase()
  const unit = FUEL_UNITS[fuelType.toLowerCase()] || 'L'

  const { isLoading: stationsLoading } = useStation()
  const station = getStationByCode(stationCode)
  const stationId = station?.id

  // Get products using the same hook as products page
  // Every product (not just the first page) — the fuel is matched by code below
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['products', 'all'],
    queryFn: () => fetchAllAsPage<Product>('products/'),
  })

  const products = productsData?.results || []
  const currentProduct = products.find(p => isFuelProduct(p, fuelUpper))

  const isDataLoading = stationsLoading || productsLoading

  // Get tanks for this station and product
  const { data: tanksData, isLoading: tanksLoading } = useQuery({
    queryKey: ['tanks', stationId, currentProduct?.id],
    queryFn: () => stationApi.getTanks({
      station: stationId,
      product: currentProduct?.id,
    }),
    enabled: !!stationId && !!currentProduct,
  })

  const tanks = tanksData?.results || []
  // A tank taken out of use (Kuchikau's old tanks) stays on record but out of the way
  const [showInactive, setShowInactive] = useState(false)
  const inactive = tanks.filter(t => t.status === 'inactive')
  const shownTanks = showInactive ? tanks : tanks.filter(t => t.status !== 'inactive')

  // Create tank mutation
  const createTankMutation = useMutation({
    mutationFn: (data: Partial<Tank>) => stationApi.createTank(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tanks'] })
      toast.success('Tank created successfully')
      setDialogOpen(false)
      setForm(emptyForm)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to create tank')
    },
  })

  // Update tank mutation
  const updateTankMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Tank> }) =>
      stationApi.updateTank(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tanks'] })
      toast.success('Tank updated successfully')
      setDialogOpen(false)
      setSelectedTank(null)
      setForm(emptyForm)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to update tank')
    },
  })

  // Delete tank mutation
  const deleteTankMutation = useMutation({
    mutationFn: (id: number) => stationApi.deleteTank(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tanks'] })
      toast.success('Tank deleted successfully')
      setDeleteConfirmOpen(false)
      setTankToDelete(null)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to delete tank')
    },
  })

  const productName = currentProduct?.name || fuelUpper

  const summary = useMemo(() => {
    let totalCapacity = 0
    let totalCurrentLevel = 0
    let activeTanks = 0
    let lowLevelTanks = 0

    // An inactive tank (e.g. Kuchikau's 2 × 20,000 kg, replaced by its one 50,000 kg tank) holds no stock
    tanks.filter((tank) => tank.status === 'active').forEach((tank) => {
      const capacity = Number(tank.capacity) || 0
      const currentLevel = Number(tank.current_level) || 0
      const minLevel = Number(tank.min_level) || 0

      totalCapacity += capacity
      totalCurrentLevel += currentLevel
      activeTanks++
      if (currentLevel <= minLevel) lowLevelTanks++
    })

    const utilizationRate = totalCapacity > 0 ? (totalCurrentLevel / totalCapacity) * 100 : 0

    return { totalCapacity, totalCurrentLevel, activeTanks, lowLevelTanks, utilizationRate }
  }, [tanks])

  const openCreate = () => {
    setForm({
      ...emptyForm,
      tank_number: `Tank ${tanks.length + 1}`,
      product: String(currentProduct?.id || ''),
    })
    setSelectedTank(null)
    setDialogOpen(true)
  }

  const openEdit = (tank: Tank) => {
    setForm({
      tank_number: tank.tank_number,
      product: String(tank.product),
      capacity: String(tank.capacity),
      current_level: String(tank.current_level),
      min_level: String(tank.min_level),
      last_calibrated: tank.last_calibrated || '',
      status: tank.status,
    })
    setSelectedTank(tank)
    setDialogOpen(true)
  }

  const openDeleteConfirm = (tank: Tank) => {
    setTankToDelete(tank)
    setDeleteConfirmOpen(true)
  }

  const handleDelete = () => {
    if (tankToDelete) {
      deleteTankMutation.mutate(tankToDelete.id)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!stationId) {
      toast.error(`Station not found for code: ${stationCode}`)
      console.error("Station ID missing:", { stationCode })
      return
    }

    if (!currentProduct) {
      toast.error(`Product not found for fuel type: ${fuelUpper}. Available products: ${products.map((p: Product) => p.code).join(', ')}`)
      console.error('Product missing:', { fuelUpper, products })
      return
    }

    const payload: Partial<Tank> = {
      station: stationId,
      tank_number: form.tank_number,
      product: currentProduct.id,
      capacity: form.capacity,
      current_level: form.current_level,
      min_level: form.min_level,
      last_calibrated: form.last_calibrated || undefined,
      status: form.status,
    }

    if (selectedTank) {
      updateTankMutation.mutate({
        id: selectedTank.id,
        data: payload,
      })
    } else {
      createTankMutation.mutate(payload)
    }
  }

  const getTankLevelPercentage = (tank: Tank) => {
    const capacity = Number(tank.capacity) || 1
    const currentLevel = Number(tank.current_level) || 0
    return (currentLevel / capacity) * 100
  }

  const getTankLevelColor = (tank: Tank) => {
    const percentage = getTankLevelPercentage(tank)
    const capacity = Number(tank.capacity) || 1
    const minLevel = Number(tank.min_level) || 0
    const minPercentage = (minLevel / capacity) * 100

    if (percentage <= minPercentage) return 'bg-red-500'
    if (percentage <= 30) return 'bg-orange-500'
    if (percentage <= 70) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = TANK_STATUS.find((s) => s.value === status)
    return (
      <Badge className={`bg-${statusConfig?.color}-100 text-${statusConfig?.color}-800 border-${statusConfig?.color}-200`}>
        {statusConfig?.label}
      </Badge>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Fuel className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{productName} Tank Management</h1>
              <p className="text-gray-600 mt-1">
                Station: {String(code).toUpperCase()} • {tanks.length} {tanks.length === 1 ? 'Tank' : 'Tanks'}
              </p>
            </div>
          </div>
          <Button onClick={openCreate} disabled={isDataLoading}>
            {isDataLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Loading...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Add Tank
              </>
            )}
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Capacity</p>
                  <p className="text-2xl font-bold text-gray-900">{formatNumber(summary.totalCapacity)} {unit}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Fuel className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Current Volume</p>
                  <p className="text-2xl font-bold text-green-600">{formatNumber(summary.totalCurrentLevel)} {unit}</p>
                  <p className="text-xs text-gray-500 mt-1">{summary.utilizationRate.toFixed(1)}% utilized</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <Droplet className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Tanks</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.activeTanks}</p>
                  <p className="text-xs text-gray-500 mt-1">of {tanks.length} total</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Settings className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Low Level Alerts</p>
                  <p className="text-2xl font-bold text-red-600">{summary.lowLevelTanks}</p>
                  <p className="text-xs text-gray-500 mt-1">tanks below minimum</p>
                </div>
                <div className="p-3 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {inactive.length > 0 && (
          <button className="text-sm text-gray-500 hover:underline" onClick={() => setShowInactive(v => !v)}>
            {showInactive ? 'Hide' : 'Show'} {inactive.length} tank{inactive.length === 1 ? '' : 's'} no longer in use
          </button>
        )}
        {/* Tanks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shownTanks.map((tank) => {
            const levelPercentage = getTankLevelPercentage(tank)
            const currentLevel = Number(tank.current_level) || 0
            const minLevel = Number(tank.min_level) || 0
            const isLowLevel = currentLevel <= minLevel

            return (
              <Card key={tank.id} className={`${isLowLevel ? 'border-red-300 border-2' : ''}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{tank.tank_number}</CardTitle>
                      <p className="text-sm text-gray-500">{tank.product_name || productName}</p>
                    </div>
                    {getStatusBadge(tank.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Tank Visual */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Current Level</span>
                      <span className="font-bold">{levelPercentage.toFixed(1)}%</span>
                    </div>

                    {/* 3D Tank Visualization */}
                    <div className="relative w-full h-48 flex items-end justify-center">
                      {/* Tank Container */}
                      <div className="relative w-32 h-44">
                        {/* Tank Body - Cylindrical Shape */}
                        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-r from-gray-300 via-gray-200 to-gray-300 rounded-t-lg border-2 border-gray-400 shadow-lg overflow-hidden">
                          {/* Tank Top Cap */}
                          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-20 h-3 bg-gradient-to-b from-gray-400 to-gray-300 rounded-full border border-gray-500" />

                          {/* Fuel Level */}
                          <div
                            className={`absolute bottom-0 left-0 right-0 transition-all duration-700 ${getTankLevelColor(tank)} opacity-80`}
                            style={{ height: `${levelPercentage}%` }}
                          >
                            {/* Fuel Surface Wave Effect */}
                            <div className="absolute top-0 left-0 right-0 h-1 bg-white opacity-30 rounded-full" />
                          </div>

                          {/* Tank Grid Lines */}
                          <div className="absolute inset-0 flex flex-col justify-between py-2 pointer-events-none">
                            {[...Array(5)].map((_, i) => (
                              <div key={i} className="h-px bg-gray-400 opacity-20" />
                            ))}
                          </div>

                          {/* Level Percentage Display */}
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="bg-white bg-opacity-90 px-3 py-1 rounded-full shadow-md border border-gray-300">
                              <span className="text-xs font-bold text-gray-800">
                                {levelPercentage.toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Tank Base */}
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-36 h-4 bg-gradient-to-b from-gray-500 to-gray-600 rounded-b-lg border-2 border-gray-600 shadow-xl" />

                        {/* Tank Nozzle/Outlet */}
                        <div className="absolute bottom-1 right-0 w-8 h-2 bg-gradient-to-r from-gray-600 to-gray-500 rounded-r-sm border border-gray-700" />
                      </div>

                      {/* Volume Label */}
                      <div className="absolute bottom-0 left-0 right-0 text-center">
                        <span className="text-xs font-medium text-gray-600">
                          {formatNumber(currentLevel)} {unit}
                        </span>
                      </div>
                    </div>

                    {/* Capacity Info Bar */}
                    <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
                      <span>Min: {formatNumber(minLevel)} {unit}</span>
                      <span>Max: {formatNumber(Number(tank.capacity))} {unit}</span>
                    </div>
                  </div>

                  {/* Tank Details */}
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Capacity:</span>
                      <span className="font-medium">{formatNumber(Number(tank.capacity))} {unit}</span>
                    </div>
                    {tank.last_calibrated && (
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Last Calibrated:</span>
                        <span className="font-medium">{new Date(tank.last_calibrated).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>

                  {/* Alerts */}
                  {isLowLevel && (
                    <div className="flex items-center gap-2 p-2 bg-red-50 border border-red-200 rounded">
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                      <span className="text-xs text-red-700 font-medium">
                        Below minimum level ({formatNumber(minLevel)} {unit})
                      </span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 border-t">
                    <Button onClick={() => setViewingTank(tank)} variant="outline" className="flex-1 text-sm">
                      <Eye className="w-3 h-3 mr-1" />
                      Details
                    </Button>
                    <Button onClick={() => openEdit(tank)} variant="outline" className="flex-1 text-sm">
                      <Settings className="w-3 h-3 mr-1" />
                      Edit
                    </Button>
                    <Button onClick={() => openDeleteConfirm(tank)} variant="outline" className="flex-1 text-sm text-red-600 hover:bg-red-50">
                      <Trash2 className="w-3 h-3 mr-1" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Detailed Table */}
        <Card>
          <CardHeader>
            <CardTitle>Tank Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tank Number</TableHead>
                    <TableHead className="text-right">Capacity</TableHead>
                    <TableHead className="text-right">Current Level</TableHead>
                    <TableHead className="text-right">Min Level</TableHead>
                    <TableHead className="text-right">Utilization</TableHead>
                    <TableHead>Last Calibrated</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tanks.map((tank) => {
                    const capacity = Number(tank.capacity) || 0
                    const currentLevel = Number(tank.current_level) || 0
                    const minLevel = Number(tank.min_level) || 0
                    const isLow = currentLevel <= minLevel

                    return (
                      <TableRow key={tank.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{tank.tank_number}</div>
                            <div className="text-sm text-gray-500">{tank.product_name || productName}</div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{formatNumber(capacity)} {unit}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-3">
                            {/* Mini Tank Visual */}
                            <div className="relative w-8 h-12 flex items-end">
                              <div className="relative w-full h-10 bg-gradient-to-r from-gray-200 to-gray-300 rounded-t border border-gray-400 overflow-hidden">
                                <div
                                  className={`absolute bottom-0 left-0 right-0 transition-all duration-500 ${getTankLevelColor(tank)} opacity-80`}
                                  style={{ height: `${getTankLevelPercentage(tank)}%` }}
                                />
                              </div>
                              <div className="absolute bottom-0 w-full h-2 bg-gray-500 rounded-b border border-gray-600" />
                            </div>
                            <span className={isLow ? 'text-red-600 font-bold' : ''}>
                              {formatNumber(currentLevel)} {unit}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-gray-500">{formatNumber(minLevel)} {unit}</TableCell>
                        <TableCell className="text-right">
                          <span className="font-medium">{getTankLevelPercentage(tank).toFixed(1)}%</span>
                        </TableCell>
                        <TableCell>
                          {tank.last_calibrated ? new Date(tank.last_calibrated).toLocaleDateString() : 'N/A'}
                        </TableCell>
                        <TableCell>{getStatusBadge(tank.status)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button onClick={() => openEdit(tank)} variant="outline" size="sm">
                              Edit
                            </Button>
                            <Button onClick={() => openDeleteConfirm(tank)} variant="outline" size="sm" className="text-red-600 hover:bg-red-50">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create/Edit Tank Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedTank ? 'Edit Tank' : 'Create New Tank'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-7 py-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tank Number *</label>
                <Input
                  value={form.tank_number}
                  onChange={(e) => setForm({ ...form, tank_number: e.target.value })}
                  placeholder="Tank 1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Product</label>
                <Input
                  value={productName}
                  disabled
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Capacity ({unit}) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  placeholder="5000"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current Level ({unit}) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.current_level}
                  onChange={(e) => setForm({ ...form, current_level: e.target.value })}
                  placeholder="0"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Level ({unit}) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.min_level}
                  onChange={(e) => setForm({ ...form, min_level: e.target.value })}
                  placeholder="500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Last Calibration Date</label>
                <Input
                  type="date"
                  value={form.last_calibrated}
                  onChange={(e) => setForm({ ...form, last_calibrated: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status *</label>
                <Select value={form.status} onValueChange={(val) => setForm({ ...form, status: val as 'active' | 'inactive' | 'faulty' | 'maintenance' })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {TANK_STATUS.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createTankMutation.isPending || updateTankMutation.isPending}>
                {createTankMutation.isPending || updateTankMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {selectedTank ? 'Updating...' : 'Creating...'}
                  </>
                ) : (
                  selectedTank ? 'Update Tank' : 'Create Tank'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Tank Details Modal */}
      {viewingTank && (
        <Dialog open={!!viewingTank} onOpenChange={() => setViewingTank(null)}>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Droplet className="w-5 h-5" />
                Tank Details: {viewingTank.tank_number}
              </DialogTitle>
            </DialogHeader>

            {/* Tabs */}
            <div className="border-b border-gray-200 px-7">
              <nav className="flex gap-4 overflow-x-auto">
                {[
                  { id: 'info', label: 'Tank Info', icon: Fuel },
                  { id: 'calibration', label: 'Calibration History', icon: History },
                  { id: 'receipts', label: 'Stock Receipts', icon: Package },
                  { id: 'sales', label: 'Sales Data', icon: TrendingUp },
                  { id: 'pumps', label: 'Connected Pumps', icon: Gauge },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setDetailsTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-2 border-b-2 transition-colors ${
                      detailsTab === tab.id
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            <div className="px-7 py-5 overflow-x-auto">
              {detailsTab === 'info' && <TankInfoTab tank={viewingTank} unit={unit} />}
              {detailsTab === 'calibration' && <CalibrationHistoryTab tankId={viewingTank.id} unit={unit} />}
              {detailsTab === 'receipts' && <StockReceiptsTab businessUnit={station?.business_unit} productId={currentProduct?.id} unit={unit} />}
              {detailsTab === 'sales' && <SalesDataTab businessUnit={station?.business_unit} productId={currentProduct?.id} unit={unit} />}
              {detailsTab === 'pumps' && <ConnectedPumpsTab stationId={stationId} productId={currentProduct?.id} />}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Delete Tank
            </DialogTitle>
          </DialogHeader>
          <div className="px-7 py-4">
            <p className="text-gray-700">
              Are you sure you want to delete <strong>{tankToDelete?.tank_number}</strong>? This action cannot be undone.
            </p>
            {tankToDelete && Number(tankToDelete.current_level) > 0 && (
              <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded">
                <p className="text-sm text-orange-800">
                  <strong>Warning:</strong> This tank currently contains {formatNumber(Number(tankToDelete.current_level))} {unit} of fuel.
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleDelete}
              disabled={deleteTankMutation.isPending}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleteTankMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Tank
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}

// Tank Info Tab Component
function TankInfoTab({ tank, unit }: { tank: Tank; unit: string }) {
  const levelPercentage = (Number(tank.current_level) / Number(tank.capacity)) * 100

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-gray-500">Tank Number</label>
          <p className="text-lg font-semibold">{tank.tank_number}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Product</label>
          <p className="text-lg font-semibold">{tank.product_name}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Capacity</label>
          <p className="text-lg font-semibold">{formatNumber(Number(tank.capacity))} {unit}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Current Level</label>
          <p className="text-lg font-semibold">{formatNumber(Number(tank.current_level))} {unit}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Fill Percentage</label>
          <p className="text-lg font-semibold">{levelPercentage.toFixed(1)}%</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Minimum Level</label>
          <p className="text-lg font-semibold">{formatNumber(Number(tank.min_level))} {unit}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Status</label>
          <p className="text-lg font-semibold capitalize">{tank.status}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Last Calibrated</label>
          <p className="text-lg font-semibold">
            {tank.last_calibrated ? new Date(tank.last_calibrated).toLocaleDateString() : 'Never'}
          </p>
        </div>
      </div>
    </div>
  )
}

// Tab tables page on the server, TAB_PAGE_SIZE rows at a time
const TAB_PAGE_SIZE = 20

function TabPagination({ page, totalCount, onPageChange }: { page: number; totalCount: number; onPageChange: (p: number) => void }) {
  const totalPages = Math.ceil(totalCount / TAB_PAGE_SIZE)
  if (totalPages <= 1) return null
  return (
    <Pagination
      currentPage={page}
      totalPages={totalPages}
      totalCount={totalCount}
      pageSize={TAB_PAGE_SIZE}
      onPageChange={onPageChange}
      className="mt-4"
    />
  )
}

// Calibration History Tab Component
function CalibrationHistoryTab({ tankId, unit }: { tankId: number; unit: string }) {
  const [page, setPage] = useState(1)
  const { data, isLoading } = useQuery({
    queryKey: ['tank-readings', tankId, page],
    queryFn: () => stationApi.getTankReadings({ tank: tankId, page, page_size: TAB_PAGE_SIZE, ordering: '-date,-time' }),
  })

  const readings = data?.results || []
  const totalCount = data?.count || 0

  if (isLoading) return <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Gauge / dip readings{data?.count ? ` (${formatNumber(data.count)})` : ''}</h3>
      {readings.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No readings found</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Date</th>
                <th className="text-left py-2">Time</th>
                <th className="text-right py-2">{unit === 'kg' ? 'Gauge %' : 'Dip Reading'}</th>
                <th className="text-right py-2">Volume ({unit})</th>
                <th className="text-right py-2">Temperature</th>
                <th className="text-right py-2">Water Level</th>
                <th className="text-left py-2">Remarks</th>
                <th className="text-left py-2">Recorded By</th>
              </tr>
            </thead>
            <tbody>
              {readings.map((reading) => (
                <tr key={reading.id} className="border-b hover:bg-gray-50">
                  <td className="py-2">{reading.date}</td>
                  <td className="py-2">{reading.time}</td>
                  <td className="py-2 text-right">{reading.dip_measurement}</td>
                  <td className="py-2 text-right font-medium">{formatNumber(Number(reading.volume))}</td>
                  <td className="py-2 text-right">{reading.temperature || 'N/A'}</td>
                  <td className="py-2 text-right">{reading.water_level}</td>
                  <td className="py-2 text-xs text-gray-600">{reading.remarks}</td>
                  <td className="py-2">{reading.recorded_by_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <TabPagination page={page} totalCount={totalCount} onPageChange={setPage} />
        </div>
      )}
    </div>
  )
}

// Stock Receipts Tab Component
function StockReceiptsTab({ businessUnit, productId, unit }: { businessUnit?: number; productId?: number; unit: string }) {
  const [page, setPage] = useState(1)
  const { data, isLoading } = useQuery({
    queryKey: ['tank-receipts', businessUnit, productId, page],
    queryFn: () => stationApi.getInventoryBatches({
      business_unit: businessUnit, product: productId, page, page_size: TAB_PAGE_SIZE, ordering: '-received_date',
    }),
    enabled: !!businessUnit && !!productId,
  })
  const batches = data?.results || []
  const totalCount = data?.count || 0

  if (isLoading) return <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Stock received at the station{data?.count ? ` (${formatNumber(data.count)})` : ''}</h3>
      {batches.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No receipts found</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Date</th>
                <th className="text-left py-2">Batch</th>
                <th className="text-left py-2">Supplier</th>
                <th className="text-right py-2">Received ({unit})</th>
                <th className="text-right py-2">Cost / {unit}</th>
                <th className="text-right py-2">Remaining</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id} className="border-b hover:bg-gray-50">
                  <td className="py-2">{b.received_date}</td>
                  <td className="py-2 font-mono text-xs">{b.batch_number}</td>
                  <td className="py-2">{b.supplier_name}</td>
                  <td className="py-2 text-right font-medium">{formatNumber(Number(b.quantity_received))}</td>
                  <td className="py-2 text-right">₦{formatNumber(Number(b.cost_per_unit))}</td>
                  <td className="py-2 text-right">{formatNumber(Number(b.remaining_quantity))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <TabPagination page={page} totalCount={totalCount} onPageChange={setPage} />
        </div>
      )}
    </div>
  )
}

// Sales Data Tab Component
function SalesDataTab({ businessUnit, productId, unit }: { businessUnit?: number; productId?: number; unit: string }) {
  const [page, setPage] = useState(1)
  const { data, isLoading } = useQuery({
    queryKey: ['pump-readings-for-tank', businessUnit, productId, page],
    queryFn: () => stationApi.getPumpReadings({
      business_unit: businessUnit,
      product: productId,
      page,
      page_size: TAB_PAGE_SIZE,
      ordering: '-date,pump_number'
    }),
    enabled: !!businessUnit && !!productId,
  })

  const readings = data?.results || []
  const totalCount = data?.count || 0

  if (isLoading) return <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Recent Sales from Connected Pumps{totalCount ? ` (${formatNumber(totalCount)})` : ''}</h3>
      {readings.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No sales data found</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Date</th>
                <th className="text-left py-2">Pump</th>
                <th className="text-right py-2">Opening</th>
                <th className="text-right py-2">Closing</th>
                <th className="text-right py-2">Volume ({unit})</th>
                <th className="text-right py-2">Value</th>
              </tr>
            </thead>
            <tbody>
              {readings.map((reading) => (
                <tr key={reading.id} className="border-b hover:bg-gray-50">
                  <td className="py-2">{reading.date}</td>
                  <td className="py-2">{reading.pump_number}</td>
                  <td className="py-2 text-right font-mono">{formatNumber(Number(reading.opening_meter))}</td>
                  <td className="py-2 text-right font-mono">{formatNumber(Number(reading.closing_meter))}</td>
                  <td className="py-2 text-right font-medium">{formatNumber(Number(reading.volume_sold))}</td>
                  <td className="py-2 text-right text-green-600">₦{formatNumber(Number(reading.total_amount))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <TabPagination page={page} totalCount={totalCount} onPageChange={setPage} />
        </div>
      )}
    </div>
  )
}

// Connected Pumps Tab Component
function ConnectedPumpsTab({ stationId, productId }: { stationId?: number; productId?: number }) {
  const { data, isLoading } = useQuery({
    queryKey: ['pumps-for-product', stationId, productId],
    queryFn: () => stationApi.getPumps({
      station: stationId,
      product: productId,
    }),
    enabled: !!stationId && !!productId,
  })

  const pumps = data?.results || []

  if (isLoading) return <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Pumps Connected to This Tank</h3>
      {pumps.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No pumps found for this product</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pumps.map((pump) => (
            <Card key={pump.id}>
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">{pump.pump_number}</h4>
                    <Badge variant={pump.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                      {pump.status}
                    </Badge>
                  </div>
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Product:</span>
                      <span className="font-medium">{pump.product_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Nozzles:</span>
                      <span className="font-medium">{pump.nozzle_count}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Current Meter:</span>
                      <span className="font-medium">{formatNumber(Number(pump.current_meter_reading))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Last Calibrated:</span>
                      <span className="font-medium">
                        {pump.last_calibrated ? new Date(pump.last_calibrated).toLocaleDateString() : 'Never'}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
