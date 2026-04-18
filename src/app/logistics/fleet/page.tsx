'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate, useApiDelete } from '@/hooks/useApiQuery'
import { formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Plus,
  Search,
  Loader2,
  Edit2,
  Trash2,
  Truck,
  UserCheck,
} from 'lucide-react'

interface Vehicle {
  id: number
  plate_number: string
  vehicle_type: string
  capacity: number
  activity: string | null
  status: string
  is_active: boolean
}

const VEHICLE_ACTIVITIES = [
  { value: 'ago_peddling', label: 'AGO Peddling' },
  { value: 'ago_trading', label: 'AGO Trading' },
  { value: 'pms_peddling', label: 'PMS Peddling' },
  { value: 'pms_trading', label: 'PMS Trading' },
  { value: 'dpk_peddling', label: 'DPK Peddling' },
  { value: 'dpk_trading', label: 'DPK Trading' },
  { value: 'lpg_peddling', label: 'LPG Peddling' },
  { value: 'lpg_trading', label: 'LPG Trading' },
  { value: 'lubricant_peddling', label: 'Lubricant Peddling' },
  { value: 'lubricant_trading', label: 'Lubricant Trading' },
  { value: 'general', label: 'General' },
]

const ACTIVITY_MAP = Object.fromEntries(VEHICLE_ACTIVITIES.map(a => [a.value, a.label]))

const activityBadge = (activity: string | null) => {
  if (!activity) return <span className="text-gray-400 text-sm">-</span>
  return (
    <Badge variant="outline" className="border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5 font-medium">
      {ACTIVITY_MAP[activity] || activity}
    </Badge>
  )
}

interface Driver {
  id: number
  name: string
  phone: string
  license_number: string
  status: string
  is_active: boolean
}

const PAGE_SIZE = 10

const vehicleStatusBadge = (status: string) => {
  switch (status) {
    case 'active':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Active</Badge>
    case 'maintenance':
      return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50">Maintenance</Badge>
    case 'inactive':
      return <Badge variant="secondary">Inactive</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

const driverStatusBadge = (status: string) => {
  switch (status) {
    case 'active':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Available</Badge>
    case 'on_trip':
      return <Badge variant="outline" className="border-blue-400 text-blue-700 bg-blue-50">On Trip</Badge>
    case 'inactive':
      return <Badge variant="secondary">Inactive</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

const emptyVehicleForm = { plate_number: '', vehicle_type: '', capacity: '', activity: '', status: 'active' }
const emptyDriverForm = { name: '', phone: '', license_number: '', status: 'active' }

export default function FleetPage() {
  const { addToast } = useToast()

  const [activeTab, setActiveTab] = useState<'vehicles' | 'drivers'>('vehicles')

  // Vehicles state
  const [vPage, setVPage] = useState(1)
  const [vSearch, setVSearch] = useState('')
  const [vDialogOpen, setVDialogOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [vForm, setVForm] = useState(emptyVehicleForm)
  const [vDeleteTarget, setVDeleteTarget] = useState<Vehicle | null>(null)

  // Drivers state
  const [dPage, setDPage] = useState(1)
  const [dSearch, setDSearch] = useState('')
  const [dDialogOpen, setDDialogOpen] = useState(false)
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null)
  const [dForm, setDForm] = useState(emptyDriverForm)
  const [dDeleteTarget, setDDeleteTarget] = useState<Driver | null>(null)

  // Vehicles API
  const vParams = useMemo(() => {
    const p: Record<string, any> = { page: vPage, page_size: PAGE_SIZE }
    if (vSearch) p.search = vSearch
    return p
  }, [vPage, vSearch])

  const { data: vData, isLoading: vLoading } = useApiList<Vehicle>('vehicles', 'vehicles/', vParams)
  const vCreate = useApiCreate<Vehicle>('vehicles/', 'vehicles')
  const vUpdate = useApiUpdate<Vehicle>('vehicles/', 'vehicles')
  const vDelete = useApiDelete('vehicles/', 'vehicles')

  const vehicles = vData?.results ?? []
  const vTotalCount = vData?.count ?? 0
  const vTotalPages = Math.ceil(vTotalCount / PAGE_SIZE)

  // Drivers API
  const dParams = useMemo(() => {
    const p: Record<string, any> = { page: dPage, page_size: PAGE_SIZE }
    if (dSearch) p.search = dSearch
    return p
  }, [dPage, dSearch])

  const { data: dData, isLoading: dLoading } = useApiList<Driver>('drivers', 'drivers/', dParams)
  const dCreate = useApiCreate<Driver>('drivers/', 'drivers')
  const dUpdate = useApiUpdate<Driver>('drivers/', 'drivers')
  const dDelete = useApiDelete('drivers/', 'drivers')

  const drivers = dData?.results ?? []
  const dTotalCount = dData?.count ?? 0
  const dTotalPages = Math.ceil(dTotalCount / PAGE_SIZE)

  // Vehicle handlers
  const openVehicleCreate = () => {
    setEditingVehicle(null)
    setVForm(emptyVehicleForm)
    setVDialogOpen(true)
  }

  const openVehicleEdit = (v: Vehicle) => {
    setEditingVehicle(v)
    setVForm({
      plate_number: v.plate_number,
      vehicle_type: v.vehicle_type,
      capacity: String(v.capacity),
      activity: v.activity || '',
      status: v.status,
    })
    setVDialogOpen(true)
  }

  const handleVehicleSubmit = () => {
    if (!vForm.plate_number || !vForm.vehicle_type || !vForm.capacity) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Plate number, type, and capacity are required.' })
      return
    }
    const payload = { ...vForm, capacity: vForm.capacity, activity: vForm.activity || null }

    if (editingVehicle) {
      vUpdate.mutate(
        { id: editingVehicle.id, data: payload },
        {
          onSuccess: () => { addToast({ type: 'success', title: 'Vehicle Updated' }); setVDialogOpen(false) },
          onError: (e: any) => addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not update.') }),
        }
      )
    } else {
      vCreate.mutate(payload, {
        onSuccess: () => { addToast({ type: 'success', title: 'Vehicle Added' }); setVDialogOpen(false) },
        onError: (e: any) => addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not add.') }),
      })
    }
  }

  const handleVehicleDelete = () => {
    if (!vDeleteTarget) return
    vDelete.mutate(vDeleteTarget.id, {
      onSuccess: () => { addToast({ type: 'success', title: 'Vehicle Deleted' }); setVDeleteTarget(null) },
      onError: (e: any) => { addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e) }); setVDeleteTarget(null) },
    })
  }

  // Driver handlers
  const openDriverCreate = () => {
    setEditingDriver(null)
    setDForm(emptyDriverForm)
    setDDialogOpen(true)
  }

  const openDriverEdit = (d: Driver) => {
    setEditingDriver(d)
    setDForm({
      name: d.name,
      phone: d.phone,
      license_number: d.license_number,
      status: d.status,
    })
    setDDialogOpen(true)
  }

  const handleDriverSubmit = () => {
    if (!dForm.name || !dForm.phone || !dForm.license_number) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Name, phone, and license number are required.' })
      return
    }

    if (editingDriver) {
      dUpdate.mutate(
        { id: editingDriver.id, data: dForm },
        {
          onSuccess: () => { addToast({ type: 'success', title: 'Driver Updated' }); setDDialogOpen(false) },
          onError: (e: any) => addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not update.') }),
        }
      )
    } else {
      dCreate.mutate(dForm, {
        onSuccess: () => { addToast({ type: 'success', title: 'Driver Added' }); setDDialogOpen(false) },
        onError: (e: any) => addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not add.') }),
      })
    }
  }

  const handleDriverDelete = () => {
    if (!dDeleteTarget) return
    dDelete.mutate(dDeleteTarget.id, {
      onSuccess: () => { addToast({ type: 'success', title: 'Driver Deleted' }); setDDeleteTarget(null) },
      onError: (e: any) => { addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e) }); setDDeleteTarget(null) },
    })
  }

  const vSaving = vCreate.isPending || vUpdate.isPending
  const dSaving = dCreate.isPending || dUpdate.isPending

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Fleet Management</h1>
            <p className="text-gray-600 mt-1">Manage vehicles, drivers, and fleet assignments.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={openVehicleCreate} variant={activeTab === 'vehicles' ? 'default' : 'outline'}>
              <Truck className="w-4 h-4 mr-2" />
              Add Vehicle
            </Button>
            <Button onClick={openDriverCreate} variant={activeTab === 'drivers' ? 'default' : 'outline'}>
              <UserCheck className="w-4 h-4 mr-2" />
              Add Driver
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b">
          <button
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === 'vehicles'
                ? 'border-[#780E20] text-[#780E20]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('vehicles')}
          >
            <Truck className="w-4 h-4 inline mr-1.5" />
            Vehicles ({vTotalCount})
          </button>
          <button
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === 'drivers'
                ? 'border-[#780E20] text-[#780E20]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('drivers')}
          >
            <UserCheck className="w-4 h-4 inline mr-1.5" />
            Drivers ({dTotalCount})
          </button>
        </div>

        {/* Vehicles Tab */}
        {activeTab === 'vehicles' && (
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle>Vehicles</CardTitle>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search vehicles..."
                    value={vSearch}
                    onChange={(e) => { setVSearch(e.target.value); setVPage(1) }}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {vLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                  <span className="ml-3 text-gray-500">Loading vehicles...</span>
                </div>
              ) : vehicles.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                  <Truck className="w-12 h-12 mb-3 text-gray-300" />
                  <p className="text-lg font-medium">No vehicles found</p>
                  <p className="text-sm mt-1">{vSearch ? 'Try adjusting your search.' : 'Add your first vehicle.'}</p>
                  {!vSearch && (
                    <Button className="mt-4" onClick={openVehicleCreate}>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Vehicle
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Plate #</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Activity</TableHead>
                        <TableHead className="text-right">Capacity (L)</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {vehicles.map((v) => (
                        <TableRow key={v.id}>
                          <TableCell className="font-medium">{v.plate_number}</TableCell>
                          <TableCell>{v.vehicle_type}</TableCell>
                          <TableCell>{activityBadge(v.activity)}</TableCell>
                          <TableCell className="text-right">{formatNumber(v.capacity)}</TableCell>
                          <TableCell>{vehicleStatusBadge(v.status)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="sm" onClick={() => openVehicleEdit(v)}>
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => setVDeleteTarget(v)}>
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <Pagination currentPage={vPage} totalPages={vTotalPages} totalCount={vTotalCount} pageSize={PAGE_SIZE} onPageChange={setVPage} className="mt-4" />
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Drivers Tab */}
        {activeTab === 'drivers' && (
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle>Drivers</CardTitle>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search drivers..."
                    value={dSearch}
                    onChange={(e) => { setDSearch(e.target.value); setDPage(1) }}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {dLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                  <span className="ml-3 text-gray-500">Loading drivers...</span>
                </div>
              ) : drivers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                  <UserCheck className="w-12 h-12 mb-3 text-gray-300" />
                  <p className="text-lg font-medium">No drivers found</p>
                  <p className="text-sm mt-1">{dSearch ? 'Try adjusting your search.' : 'Add your first driver.'}</p>
                  {!dSearch && (
                    <Button className="mt-4" onClick={openDriverCreate}>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Driver
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>License #</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {drivers.map((d) => (
                        <TableRow key={d.id}>
                          <TableCell className="font-medium">{d.name}</TableCell>
                          <TableCell>{d.phone}</TableCell>
                          <TableCell className="text-gray-500">{d.license_number}</TableCell>
                          <TableCell>{driverStatusBadge(d.status)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="sm" onClick={() => openDriverEdit(d)}>
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => setDDeleteTarget(d)}>
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <Pagination currentPage={dPage} totalPages={dTotalPages} totalCount={dTotalCount} pageSize={PAGE_SIZE} onPageChange={setDPage} className="mt-4" />
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Vehicle Dialog */}
        <Dialog open={vDialogOpen} onOpenChange={setVDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Plate Number <span className="text-red-500">*</span>
                </label>
                <Input
                  value={vForm.plate_number}
                  onChange={(e) => setVForm({ ...vForm, plate_number: e.target.value })}
                  placeholder="e.g. ABC-123-XY"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vehicle Type <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={vForm.vehicle_type}
                    onChange={(e) => setVForm({ ...vForm, vehicle_type: e.target.value })}
                    placeholder="e.g. Tanker, Truck"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Capacity (Liters) <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={vForm.capacity}
                    onChange={(e) => setVForm({ ...vForm, capacity: e.target.value })}
                    placeholder="e.g. 33000"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Activity</label>
                <Select value={vForm.activity} onValueChange={(val) => setVForm({ ...vForm, activity: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select activity (optional)" />
                    <SelectContent>
                      {VEHICLE_ACTIVITIES.map((a) => (
                        <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
                <p className="text-xs text-gray-400 mt-1">Helps filter trucks by business unit operations.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <Select value={vForm.status} onValueChange={(val) => setVForm({ ...vForm, status: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setVDialogOpen(false)} disabled={vSaving}>Cancel</Button>
              <Button onClick={handleVehicleSubmit} loading={vSaving}>
                {editingVehicle ? 'Save Changes' : 'Add Vehicle'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Driver Dialog */}
        <Dialog open={dDialogOpen} onOpenChange={setDDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingDriver ? 'Edit Driver' : 'Add New Driver'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={dForm.name}
                  onChange={(e) => setDForm({ ...dForm, name: e.target.value })}
                  placeholder="Driver full name"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={dForm.phone}
                    onChange={(e) => setDForm({ ...dForm, phone: e.target.value })}
                    placeholder="+234 800 000 0000"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    License Number <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={dForm.license_number}
                    onChange={(e) => setDForm({ ...dForm, license_number: e.target.value })}
                    placeholder="License #"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <Select value={dForm.status} onValueChange={(val) => setDForm({ ...dForm, status: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                    <SelectContent>
                      <SelectItem value="active">Available</SelectItem>
                      <SelectItem value="on_trip">On Trip</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDDialogOpen(false)} disabled={dSaving}>Cancel</Button>
              <Button onClick={handleDriverSubmit} loading={dSaving}>
                {editingDriver ? 'Save Changes' : 'Add Driver'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirms */}
        <ConfirmDialog
          open={!!vDeleteTarget}
          onOpenChange={(open) => !open && setVDeleteTarget(null)}
          title="Delete Vehicle"
          description={`Are you sure you want to delete vehicle ${vDeleteTarget?.plate_number}?`}
          confirmLabel="Delete"
          variant="destructive"
          onConfirm={handleVehicleDelete}
          loading={vDelete.isPending}
        />
        <ConfirmDialog
          open={!!dDeleteTarget}
          onOpenChange={(open) => !open && setDDeleteTarget(null)}
          title="Delete Driver"
          description={`Are you sure you want to delete driver ${dDeleteTarget?.name}?`}
          confirmLabel="Delete"
          variant="destructive"
          onConfirm={handleDriverDelete}
          loading={dDelete.isPending}
        />
      </div>
    </AppLayout>
  )
}
