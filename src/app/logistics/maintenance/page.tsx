'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { logisticsApi, VehicleMaintenance, Vehicle } from '@/lib/logistics-api'
import { fetchAllPages } from '@/lib/fetchAllPages'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Label } from '@/components/ui/Label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/Toast'
import { Plus, Wrench, Loader2, Search, Pencil, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { FleetPeriodBar, useFleetPeriod } from '@/components/logistics/FleetPeriodBar'

const MAINTENANCE_TYPES = [
  { value: 'tire_replacement', label: 'Tire Replacement' },
  { value: 'servicing', label: 'Servicing' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'road_tax', label: 'Road Tax' },
  { value: 'accident_repair', label: 'Accident Repair' },
  { value: 'parts', label: 'Parts Replacement' },
  { value: 'other', label: 'Other' },
]

export default function VehicleMaintenancePage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingMaintenance, setEditingMaintenance] = useState<VehicleMaintenance | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [maintenanceForm, setMaintenanceForm] = useState({
    vehicle: '',
    maintenance_type: '',
    amount: '',
    description: '',
    receipt_number: '',
    date: format(new Date(), 'yyyy-MM-dd'),
  })

  const queryClient = useQueryClient()
  const { addToast } = useToast()

  const fp = useFleetPeriod()
  const { data: trucksData } = useQuery({
    queryKey: ['vehicles', 'for-maintenance'],
    queryFn: () => fetchAllPages<Vehicle>('logistics/vehicles/', { haulage: 1 }),
  })
  const trucks = trucksData || []

  // Fetch maintenance records
  const { data: maintenanceData, isLoading } = useQuery({
    queryKey: ['vehicle-maintenance', searchTerm, fp.params],
    queryFn: () => logisticsApi.getAllVehicleMaintenance({ ...fp.params, search: searchTerm, page_size: 1000, ordering: '-date' }),
  })

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: Partial<VehicleMaintenance>) => logisticsApi.createVehicleMaintenance(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicle-maintenance'] })
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
      addToast({ type: 'success', title: 'Success', message: 'Maintenance record created successfully!' })
      setIsDialogOpen(false)
      resetForm()
    },
    onError: (error: any) => {
      addToast({ type: 'error', title: 'Error', message: error?.detail || error?.message || 'Failed to create maintenance record' })
    },
  })

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<VehicleMaintenance> }) =>
      logisticsApi.updateVehicleMaintenance(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicle-maintenance'] })
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
      addToast({ type: 'success', title: 'Success', message: 'Maintenance record updated successfully!' })
      setIsDialogOpen(false)
      setEditingMaintenance(null)
      resetForm()
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => logisticsApi.deleteVehicleMaintenance(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicle-maintenance'] })
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
      addToast({ type: 'success', title: 'Success', message: 'Maintenance record deleted successfully!' })
    },
  })

  const resetForm = () => {
    setMaintenanceForm({
      vehicle: '',
      maintenance_type: '',
      amount: '',
      description: '',
      receipt_number: '',
      date: format(new Date(), 'yyyy-MM-dd'),
    })
    setEditingMaintenance(null)
  }

  const handleSubmit = () => {
    if (!maintenanceForm.vehicle || !maintenanceForm.maintenance_type || !maintenanceForm.amount || !maintenanceForm.date || !maintenanceForm.description) {
      addToast({ type: 'error', title: 'Error', message: 'Please fill in all required fields' })
      return
    }

    const maintenanceData: Partial<VehicleMaintenance> = {
      vehicle: parseInt(maintenanceForm.vehicle),
      maintenance_type: maintenanceForm.maintenance_type as VehicleMaintenance['maintenance_type'],
      amount: maintenanceForm.amount,
      description: maintenanceForm.description,
      receipt_number: maintenanceForm.receipt_number,
      date: maintenanceForm.date,
    }

    if (editingMaintenance) {
      updateMutation.mutate({ id: editingMaintenance.id, data: maintenanceData })
    } else {
      createMutation.mutate(maintenanceData)
    }
  }

  const handleEdit = (maintenance: VehicleMaintenance) => {
    setEditingMaintenance(maintenance)
    setMaintenanceForm({
      vehicle: maintenance.vehicle.toString(),
      maintenance_type: maintenance.maintenance_type,
      amount: maintenance.amount,
      description: maintenance.description,
      receipt_number: maintenance.receipt_number,
      date: maintenance.date,
    })
    setIsDialogOpen(true)
  }

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this maintenance record?')) {
      deleteMutation.mutate(id)
    }
  }

  const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(num)
  }

  const maintenanceRecords = maintenanceData?.results || []

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Repairs &amp; Maintenance</h1>
            <p className="text-sm text-slate-600 mt-1">
              Each truck&apos;s repairs, parts and servicing: {fp.label}.{' '}
              <span className="font-semibold text-slate-800">{formatCurrency(maintenanceRecords.reduce((t, r) => t + Number(r.amount), 0))}</span>
              {' '}on {new Set(maintenanceRecords.map(r => r.vehicle)).size} trucks
            </p>
          </div>
          <div className="ml-auto mr-2"><FleetPeriodBar fp={fp} /></div>
          <Button
            className="bg-[#780E20] hover:bg-[#9a1a30]"
            onClick={() => {
              resetForm()
              setIsDialogOpen(true)
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Record Maintenance
          </Button>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editingMaintenance ? 'Edit Maintenance' : 'Record Maintenance'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 px-7 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Truck *</Label>
                    <Select value={maintenanceForm.vehicle} onValueChange={(value) => setMaintenanceForm({ ...maintenanceForm, vehicle: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose truck" />
                      </SelectTrigger>
                      <SelectContent>
                        {trucks.length === 0 ? (
                          <div className="p-2 text-xs text-slate-500">No trucks yet. Add one under Fleet Management.</div>
                        ) : trucks.map(v => (
                          <SelectItem key={v.id} value={v.id.toString()}>{v.registration_number} · {v.truck_type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Maintenance Type *</Label>
                    <Select value={maintenanceForm.maintenance_type} onValueChange={(value) => setMaintenanceForm({ ...maintenanceForm, maintenance_type: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {MAINTENANCE_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Amount (₦) *</Label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={maintenanceForm.amount}
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, amount: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Date *</Label>
                    <Input
                      type="date"
                      value={maintenanceForm.date}
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, date: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label>Receipt Number</Label>
                  <Input
                    placeholder="Optional"
                    value={maintenanceForm.receipt_number}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, receipt_number: e.target.value })}
                  />
                </div>

                <div>
                  <Label>Description *</Label>
                  <Textarea
                    placeholder="Describe the maintenance work..."
                    value={maintenanceForm.description}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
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
                    {editingMaintenance ? 'Update' : 'Record'} Maintenance
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

        {/* Search */}
        <Card>
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Search by vehicle registration, receipt number..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Maintenance Table */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <CardTitle>Maintenance Records</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Receipt #</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Recorded By</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {maintenanceRecords.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12">
                        <div className="text-slate-400">
                          <Wrench className="w-12 h-12 mx-auto mb-2" />
                          <p className="text-sm">No maintenance records yet</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    maintenanceRecords.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>{format(new Date(record.date), 'MMM dd, yyyy')}</TableCell>
                        <TableCell>
                          <span className="font-mono text-xs">{record.vehicle_registration}</span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="bg-purple-100 text-purple-700">
                            {MAINTENANCE_TYPES.find(t => t.value === record.maintenance_type)?.label || record.maintenance_type}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-semibold text-red-600">
                          {formatCurrency(record.amount)}
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-slate-500">{record.receipt_number || '-'}</span>
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-xs text-slate-600">
                          {String(record.description || '').replace(/^\[[^\]]*import\]\s*/i, '')}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">{record.recorded_by_name}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(record)}
                            >
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(record.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
