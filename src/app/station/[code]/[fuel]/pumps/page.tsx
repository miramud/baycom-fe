'use client'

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
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { Plus, Loader2, Gauge, Settings, AlertTriangle, Trash2, Activity } from 'lucide-react'
import Link from 'next/link'
import stationApi, { type Product, type Pump } from '@/lib/station-api'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { toast } from 'sonner'
import { useStation } from '@/contexts/StationContext'
import { isFuelProduct } from '@/lib/fuel'

const PUMP_STATUS = [
  { value: 'active', label: 'Active', color: 'green' },
  { value: 'inactive', label: 'Inactive', color: 'gray' },
  { value: 'faulty', label: 'Faulty', color: 'red' },
  { value: 'maintenance', label: 'Under Maintenance', color: 'orange' },
]

const emptyForm = {
  pump_number: '',
  nozzle_count: '2',
  current_meter_reading: '0',
  last_calibrated: '',
  status: 'active' as 'active' | 'inactive' | 'faulty' | 'maintenance',
}

export default function PumpManagementPage() {
  const params = useParams()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedPump, setSelectedPump] = useState<Pump | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [pumpToDelete, setPumpToDelete] = useState<Pump | null>(null)

  const queryClient = useQueryClient()
  const { getStationByCode } = useStation()

  const stationCode = params.code as string
  const fuelType = params.fuel as string
  const fuelUpper = fuelType.toUpperCase()

  const { isLoading: stationsLoading } = useStation()
  const station = getStationByCode(stationCode)
  const stationId = station?.id
  const unit = fuelType.toLowerCase() === 'lpg' ? 'kg' : 'L'

  // Get products
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['products', 'all'],
    queryFn: () => fetchAllAsPage<Product>('products/'),
  })

  const products = productsData?.results || []
  const currentProduct = products.find(p => isFuelProduct(p, fuelUpper))

  const isDataLoading = stationsLoading || productsLoading

  // Get pumps for this station and product
  const { data: pumpsData, isLoading: pumpsLoading } = useQuery({
    queryKey: ['pumps', stationId, currentProduct?.id],
    queryFn: () => stationApi.getPumps({
      station: stationId,
      product: currentProduct?.id,
    }),
    enabled: !!stationId && !!currentProduct,
  })

  const pumps: Pump[] = useMemo(
    () => [...(pumpsData?.results ?? [])].sort((a, b) => a.pump_number.localeCompare(b.pump_number)),
    [pumpsData],
  )

  // What each pump has dispensed, from the readings on the station's business unit.
  // Readings are tied to a pump by its number (e.g. LPG-P01).
  const { data: usageData } = useQuery({
    queryKey: ['pump-usage', stationId],
    queryFn: () => stationApi.getPumpUsage(stationId!),
    enabled: !!stationId,
  })

  const usage = useMemo(() => {
    const by: Record<string, { readings: number; kg: number; value: number; first: string; last: string; lastClosing: number }> = {}
    for (const u of usageData ?? []) {
      by[u.pump_number] = {
        readings: u.readings, kg: Number(u.volume), value: Number(u.value), first: u.first, last: u.last,
        lastClosing: Number(u.last_closing_meter ?? 0),
      }
    }
    return by
  }, [usageData])

  // Create pump mutation
  const createPumpMutation = useMutation({
    mutationFn: (data: Partial<Pump>) => stationApi.createPump(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pumps'] })
      toast.success('Pump created successfully')
      setDialogOpen(false)
      setForm(emptyForm)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to create pump')
    },
  })

  // Update pump mutation
  const updatePumpMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Pump> }) =>
      stationApi.updatePump(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pumps'] })
      toast.success('Pump updated successfully')
      setDialogOpen(false)
      setSelectedPump(null)
      setForm(emptyForm)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to update pump')
    },
  })

  // Delete pump mutation
  const deletePumpMutation = useMutation({
    mutationFn: (id: number) => stationApi.deletePump(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pumps'] })
      toast.success('Pump deleted successfully')
      setDeleteConfirmOpen(false)
      setPumpToDelete(null)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to delete pump')
    },
  })

  const productName = currentProduct?.name || fuelUpper

  const summary = useMemo(() => {
    let activePumps = 0
    let faultyPumps = 0
    let totalNozzles = 0

    pumps.forEach((pump) => {
      if (pump.status === 'active') activePumps++
      if (pump.status === 'faulty') faultyPumps++
      totalNozzles += pump.nozzle_count
    })

    return { activePumps, faultyPumps, totalNozzles }
  }, [pumps])

  const openCreate = () => {
    setForm({
      ...emptyForm,
      pump_number: `${fuelUpper}-P${String(pumps.length + 1).padStart(2, '0')}`,
    })
    setSelectedPump(null)
    setDialogOpen(true)
  }

  const openEdit = (pump: Pump) => {
    setForm({
      pump_number: pump.pump_number,
      nozzle_count: String(pump.nozzle_count),
      current_meter_reading: String(pump.current_meter_reading),
      last_calibrated: pump.last_calibrated || '',
      status: pump.status,
    })
    setSelectedPump(pump)
    setDialogOpen(true)
  }

  const openDeleteConfirm = (pump: Pump) => {
    setPumpToDelete(pump)
    setDeleteConfirmOpen(true)
  }

  const handleDelete = () => {
    if (pumpToDelete) {
      deletePumpMutation.mutate(pumpToDelete.id)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!stationId) {
      toast.error(`Station not found for code: ${stationCode}`)
      return
    }

    if (!currentProduct) {
      toast.error(`Product not found for fuel type: ${fuelUpper}`)
      return
    }

    const payload: Partial<Pump> = {
      station: stationId,
      pump_number: form.pump_number,
      product: currentProduct.id,
      nozzle_count: parseInt(form.nozzle_count),
      current_meter_reading: form.current_meter_reading,
      last_calibrated: form.last_calibrated || undefined,
      status: form.status,
    }

    if (selectedPump) {
      updatePumpMutation.mutate({
        id: selectedPump.id,
        data: payload,
      })
    } else {
      createPumpMutation.mutate(payload)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = PUMP_STATUS.find((s) => s.value === status)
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
            <Gauge className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{productName} Pump Management</h1>
              <p className="text-gray-600 mt-1">
                {station?.name ?? stationCode.toUpperCase()} • {pumps.length} {pumps.length === 1 ? 'Pump' : 'Pumps'}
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
                Add Pump
              </>
            )}
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Pumps</p>
                  <p className="text-2xl font-bold text-green-600">{summary.activePumps}</p>
                  <p className="text-xs text-gray-500 mt-1">of {pumps.length} total</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <Gauge className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Nozzles</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.totalNozzles}</p>
                  <p className="text-xs text-gray-500 mt-1">across all pumps</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Settings className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Faulty Pumps</p>
                  <p className="text-2xl font-bold text-red-600">{summary.faultyPumps}</p>
                  <p className="text-xs text-gray-500 mt-1">require attention</p>
                </div>
                <div className="p-3 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pumps Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Pump Details</CardTitle>
            <Link href={`/station/${stationCode.toLowerCase()}/${fuelType.toLowerCase()}/pump-readings`}
                  className="text-sm text-blue-600 hover:underline flex items-center gap-1">
              <Activity className="w-4 h-4" /> Daily pump readings
            </Link>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pump Number</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-center">Nozzles</TableHead>
                    <TableHead className="text-right">Current Meter</TableHead>
                    <TableHead className="text-right">Readings</TableHead>
                    <TableHead className="text-right">Dispensed ({unit})</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                    <TableHead>Read from – to</TableHead>
                    <TableHead>Last Calibrated</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pumpsLoading ? (
                    <TableRow>
                      <TableCell colSpan={11} className="text-center py-12">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" />
                        <p className="text-gray-500 mt-2">Loading pumps...</p>
                      </TableCell>
                    </TableRow>
                  ) : pumps.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={11} className="text-center py-12 text-gray-500">
                        No pumps found. Click &quot;Add Pump&quot; to create one.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pumps.map((pump) => (
                      <TableRow key={pump.id}>
                        <TableCell>
                          <div className="font-medium">{pump.pump_number}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-gray-500">{pump.product_name || productName}</div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">{pump.nozzle_count}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {formatNumber(Number(pump.current_meter_reading))}
                          {usage[pump.pump_number] && usage[pump.pump_number].lastClosing !== Number(pump.current_meter_reading) && (
                            <div className="text-[11px] text-amber-600">last reading {formatNumber(usage[pump.pump_number].lastClosing)}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">{formatNumber(usage[pump.pump_number]?.readings ?? 0)}</TableCell>
                        <TableCell className="text-right font-mono">{formatNumber(usage[pump.pump_number]?.kg ?? 0)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(usage[pump.pump_number]?.value ?? 0)}</TableCell>
                        <TableCell className="text-sm text-gray-600 whitespace-nowrap">
                          {usage[pump.pump_number]
                            ? `${formatDate(usage[pump.pump_number].first)} – ${formatDate(usage[pump.pump_number].last)}`
                            : 'No readings'}
                        </TableCell>
                        <TableCell>
                          {pump.last_calibrated ? new Date(pump.last_calibrated).toLocaleDateString() : 'Never'}
                        </TableCell>
                        <TableCell>{getStatusBadge(pump.status)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button onClick={() => openEdit(pump)} variant="outline" size="sm">
                              Edit
                            </Button>
                            <Button onClick={() => openDeleteConfirm(pump)} variant="outline" size="sm" className="text-red-600 hover:bg-red-50">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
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

      {/* Create/Edit Pump Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedPump ? 'Edit Pump' : 'Create New Pump'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-7 py-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Pump Number *</label>
                <Input
                  value={form.pump_number}
                  onChange={(e) => setForm({ ...form, pump_number: e.target.value })}
                  placeholder={`${fuelUpper}-P01`}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Readings are matched to the pump by this number.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Product</label>
                <Input
                  value={productName}
                  disabled
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Number of Nozzles *</label>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  value={form.nozzle_count}
                  onChange={(e) => setForm({ ...form, nozzle_count: e.target.value })}
                  placeholder="2"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current Meter Reading</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.current_meter_reading}
                  onChange={(e) => setForm({ ...form, current_meter_reading: e.target.value })}
                  placeholder="0.00"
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
                    {PUMP_STATUS.map((status) => (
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
              <Button type="submit" disabled={createPumpMutation.isPending || updatePumpMutation.isPending}>
                {createPumpMutation.isPending || updatePumpMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {selectedPump ? 'Updating...' : 'Creating...'}
                  </>
                ) : (
                  selectedPump ? 'Update Pump' : 'Create Pump'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Delete Pump
            </DialogTitle>
          </DialogHeader>
          <div className="px-7 py-4">
            <p className="text-gray-700">
              Are you sure you want to delete <strong>{pumpToDelete?.pump_number}</strong>? This action cannot be undone.
            </p>
            <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded">
              <p className="text-sm text-orange-800">
                <strong>Warning:</strong> All pump readings associated with this pump will still be retained in the system.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleDelete}
              disabled={deletePumpMutation.isPending}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deletePumpMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Pump
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
