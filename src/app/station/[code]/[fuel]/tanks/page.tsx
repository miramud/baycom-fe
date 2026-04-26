'use client'

import { useState, useMemo } from 'react'
import { useParams } from 'next/navigation'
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
import { formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { Plus, Loader2, Fuel, Settings, AlertTriangle, Droplet, Link2, TrendingDown, TrendingUp } from 'lucide-react'

interface Tank {
  id: number
  tank_number: string
  tank_name: string
  product: number
  product_name?: string
  capacity: number
  current_level: number
  minimum_level: number
  maximum_level: number
  tank_location: string
  tank_type: string
  installation_date: string
  last_calibration_date: string
  status: 'active' | 'inactive' | 'maintenance'
  linked_pumps: number[]
  linked_pump_names?: string[]
}

interface Pump {
  id: number
  pump_number: string
  pump_name: string
  product: number
}

interface Product {
  id: number
  name: string
  code: string
}

const TANK_TYPES = [
  { value: 'underground', label: 'Underground Tank' },
  { value: 'surface', label: 'Surface Tank' },
  { value: 'overhead', label: 'Overhead Tank' },
]

const TANK_STATUS = [
  { value: 'active', label: 'Active', color: 'green' },
  { value: 'inactive', label: 'Inactive', color: 'gray' },
  { value: 'maintenance', label: 'Under Maintenance', color: 'orange' },
]

const emptyForm = {
  tank_number: '',
  tank_name: '',
  product: '',
  capacity: '',
  current_level: '',
  minimum_level: '',
  maximum_level: '',
  tank_location: '',
  tank_type: 'underground',
  installation_date: '',
  last_calibration_date: '',
  status: 'active' as const,
  linked_pumps: [] as number[],
}

export default function TankManagementPage() {
  const params = useParams()
  const { code, fuel } = params
  const [dialogOpen, setDialogOpen] = useState(false)
  const [linkPumpsDialogOpen, setLinkPumpsDialogOpen] = useState(false)
  const [selectedTank, setSelectedTank] = useState<Tank | null>(null)
  const [form, setForm] = useState(emptyForm)

  const { addToast } = useToast()

  // Mock data - replace with actual API calls
  const mockTanks: Tank[] = [
    {
      id: 1,
      tank_number: 'T-001',
      tank_name: 'Main Storage Tank A',
      product: 1,
      product_name: 'PMS',
      capacity: 50000,
      current_level: 38500,
      minimum_level: 5000,
      maximum_level: 48000,
      tank_location: 'North Section',
      tank_type: 'underground',
      installation_date: '2020-01-15',
      last_calibration_date: '2025-01-10',
      status: 'active',
      linked_pumps: [1, 2, 3],
      linked_pump_names: ['Pump 1', 'Pump 2', 'Pump 3'],
    },
    {
      id: 2,
      tank_number: 'T-002',
      tank_name: 'Main Storage Tank B',
      product: 1,
      product_name: 'PMS',
      capacity: 50000,
      current_level: 12000,
      minimum_level: 5000,
      maximum_level: 48000,
      tank_location: 'South Section',
      tank_type: 'underground',
      installation_date: '2020-01-15',
      last_calibration_date: '2025-01-10',
      status: 'active',
      linked_pumps: [4, 5],
      linked_pump_names: ['Pump 4', 'Pump 5'],
    },
    {
      id: 3,
      tank_number: 'T-003',
      tank_name: 'Reserve Tank',
      product: 1,
      product_name: 'PMS',
      capacity: 30000,
      current_level: 28500,
      minimum_level: 3000,
      maximum_level: 28500,
      tank_location: 'East Section',
      tank_type: 'underground',
      installation_date: '2021-06-20',
      last_calibration_date: '2025-02-01',
      status: 'active',
      linked_pumps: [],
      linked_pump_names: [],
    },
    {
      id: 4,
      tank_number: 'T-004',
      tank_name: 'Emergency Tank',
      product: 1,
      product_name: 'PMS',
      capacity: 20000,
      current_level: 0,
      minimum_level: 2000,
      maximum_level: 19000,
      tank_location: 'West Section',
      tank_type: 'surface',
      installation_date: '2022-03-10',
      last_calibration_date: '2024-12-15',
      status: 'maintenance',
      linked_pumps: [],
      linked_pump_names: [],
    },
  ]

  const mockPumps: Pump[] = [
    { id: 1, pump_number: 'P-001', pump_name: 'Pump 1', product: 1 },
    { id: 2, pump_number: 'P-002', pump_name: 'Pump 2', product: 1 },
    { id: 3, pump_number: 'P-003', pump_name: 'Pump 3', product: 1 },
    { id: 4, pump_number: 'P-004', pump_name: 'Pump 4', product: 1 },
    { id: 5, pump_number: 'P-005', pump_name: 'Pump 5', product: 1 },
    { id: 6, pump_number: 'P-006', pump_name: 'Pump 6', product: 1 },
  ]

  const tanks = mockTanks
  const pumps = mockPumps

  const summary = useMemo(() => {
    let totalCapacity = 0
    let totalCurrentLevel = 0
    let activeTanks = 0
    let lowLevelTanks = 0

    tanks.forEach((tank) => {
      totalCapacity += tank.capacity
      totalCurrentLevel += tank.current_level
      if (tank.status === 'active') activeTanks++
      if (tank.current_level <= tank.minimum_level) lowLevelTanks++
    })

    const utilizationRate = totalCapacity > 0 ? (totalCurrentLevel / totalCapacity) * 100 : 0

    return { totalCapacity, totalCurrentLevel, activeTanks, lowLevelTanks, utilizationRate }
  }, [tanks])

  const openCreate = () => {
    setForm({
      ...emptyForm,
      tank_number: `T-${String(tanks.length + 1).padStart(3, '0')}`,
    })
    setSelectedTank(null)
    setDialogOpen(true)
  }

  const openEdit = (tank: Tank) => {
    setForm({
      tank_number: tank.tank_number,
      tank_name: tank.tank_name,
      product: String(tank.product),
      capacity: String(tank.capacity),
      current_level: String(tank.current_level),
      minimum_level: String(tank.minimum_level),
      maximum_level: String(tank.maximum_level),
      tank_location: tank.tank_location,
      tank_type: tank.tank_type,
      installation_date: tank.installation_date,
      last_calibration_date: tank.last_calibration_date,
      status: tank.status,
      linked_pumps: tank.linked_pumps,
    })
    setSelectedTank(tank)
    setDialogOpen(true)
  }

  const openLinkPumps = (tank: Tank) => {
    setSelectedTank(tank)
    setForm({
      ...form,
      linked_pumps: tank.linked_pumps,
    })
    setLinkPumpsDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const payload = {
      tank_number: form.tank_number,
      tank_name: form.tank_name,
      product: Number(form.product),
      capacity: parseFloat(form.capacity),
      current_level: parseFloat(form.current_level),
      minimum_level: parseFloat(form.minimum_level),
      maximum_level: parseFloat(form.maximum_level),
      tank_location: form.tank_location,
      tank_type: form.tank_type,
      installation_date: form.installation_date,
      last_calibration_date: form.last_calibration_date,
      status: form.status,
      linked_pumps: form.linked_pumps,
    }

    try {
      // await createMutation.mutateAsync(payload)
      addToast({
        type: 'success',
        title: 'Success',
        message: selectedTank ? 'Tank updated successfully' : 'Tank created successfully'
      })
      setDialogOpen(false)
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  const handleLinkPumps = async () => {
    try {
      // await updateMutation.mutateAsync({ id: selectedTank?.id, linked_pumps: form.linked_pumps })
      addToast({ type: 'success', title: 'Success', message: 'Pumps linked successfully' })
      setLinkPumpsDialogOpen(false)
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  const togglePumpLink = (pumpId: number) => {
    setForm((prev) => ({
      ...prev,
      linked_pumps: prev.linked_pumps.includes(pumpId)
        ? prev.linked_pumps.filter((id) => id !== pumpId)
        : [...prev.linked_pumps, pumpId],
    }))
  }

  const getTankLevelPercentage = (tank: Tank) => {
    return (tank.current_level / tank.capacity) * 100
  }

  const getTankLevelColor = (tank: Tank) => {
    const percentage = getTankLevelPercentage(tank)
    if (percentage <= (tank.minimum_level / tank.capacity) * 100) return 'bg-red-500'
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
              <h1 className="text-3xl font-bold text-gray-900">Tank Management</h1>
              <p className="text-gray-600 mt-1">
                Station: {String(code).toUpperCase()} - {String(fuel).toUpperCase()}
              </p>
            </div>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add Tank
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Capacity</p>
                  <p className="text-2xl font-bold text-gray-900">{formatNumber(summary.totalCapacity)} L</p>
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
                  <p className="text-2xl font-bold text-green-600">{formatNumber(summary.totalCurrentLevel)} L</p>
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

        {/* Tanks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tanks.map((tank) => {
            const levelPercentage = getTankLevelPercentage(tank)
            const isLowLevel = tank.current_level <= tank.minimum_level

            return (
              <Card key={tank.id} className={`${isLowLevel ? 'border-red-300 border-2' : ''}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{tank.tank_name}</CardTitle>
                      <p className="text-sm text-gray-500">{tank.tank_number}</p>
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
                          {formatNumber(tank.current_level)} L
                        </span>
                      </div>
                    </div>

                    {/* Capacity Info Bar */}
                    <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
                      <span>Min: {formatNumber(tank.minimum_level)}L</span>
                      <span>Max: {formatNumber(tank.capacity)}L</span>
                    </div>
                  </div>

                  {/* Tank Details */}
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Type:</span>
                      <span className="font-medium capitalize">{tank.tank_type}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Location:</span>
                      <span className="font-medium">{tank.tank_location}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Linked Pumps:</span>
                      <span className="font-medium">{tank.linked_pumps.length} pumps</span>
                    </div>
                  </div>

                  {/* Alerts */}
                  {isLowLevel && (
                    <div className="flex items-center gap-2 p-2 bg-red-50 border border-red-200 rounded">
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                      <span className="text-xs text-red-700 font-medium">
                        Below minimum level ({formatNumber(tank.minimum_level)} L)
                      </span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 border-t">
                    <Button onClick={() => openEdit(tank)} variant="outline" className="flex-1 text-sm">
                      <Settings className="w-3 h-3 mr-1" />
                      Edit
                    </Button>
                    <Button onClick={() => openLinkPumps(tank)} variant="outline" className="flex-1 text-sm">
                      <Link2 className="w-3 h-3 mr-1" />
                      Link Pumps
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
                    <TableHead>Tank</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead className="text-right">Capacity</TableHead>
                    <TableHead className="text-right">Current Level</TableHead>
                    <TableHead className="text-right">Min Level</TableHead>
                    <TableHead className="text-right">Utilization</TableHead>
                    <TableHead>Linked Pumps</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tanks.map((tank) => (
                    <TableRow key={tank.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{tank.tank_name}</div>
                          <div className="text-sm text-gray-500">{tank.tank_number}</div>
                        </div>
                      </TableCell>
                      <TableCell className="capitalize">{tank.tank_type}</TableCell>
                      <TableCell>{tank.tank_location}</TableCell>
                      <TableCell className="text-right">{formatNumber(tank.capacity)} L</TableCell>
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
                          <span className={tank.current_level <= tank.minimum_level ? 'text-red-600 font-bold' : ''}>
                            {formatNumber(tank.current_level)} L
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-gray-500">{formatNumber(tank.minimum_level)} L</TableCell>
                      <TableCell className="text-right">
                        <span className="font-medium">{getTankLevelPercentage(tank).toFixed(1)}%</span>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {tank.linked_pump_names && tank.linked_pump_names.length > 0
                            ? tank.linked_pump_names.slice(0, 2).join(', ') +
                              (tank.linked_pump_names.length > 2 ? ` +${tank.linked_pump_names.length - 2}` : '')
                            : 'None'}
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(tank.status)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button onClick={() => openEdit(tank)} variant="outline" size="sm">
                            Edit
                          </Button>
                          <Button onClick={() => openLinkPumps(tank)} variant="outline" size="sm">
                            <Link2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create/Edit Tank Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedTank ? 'Edit Tank' : 'Create New Tank'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tank Number *</label>
                <Input
                  value={form.tank_number}
                  onChange={(e) => setForm({ ...form, tank_number: e.target.value })}
                  placeholder="T-001"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tank Name *</label>
                <Input
                  value={form.tank_name}
                  onChange={(e) => setForm({ ...form, tank_name: e.target.value })}
                  placeholder="Main Storage Tank A"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tank Type *</label>
                <Select value={form.tank_type} onValueChange={(val) => setForm({ ...form, tank_type: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {TANK_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location *</label>
                <Input
                  value={form.tank_location}
                  onChange={(e) => setForm({ ...form, tank_location: e.target.value })}
                  placeholder="North Section"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Capacity (Liters) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  placeholder="50000"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current Level (Liters) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.current_level}
                  onChange={(e) => setForm({ ...form, current_level: e.target.value })}
                  placeholder="38500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Level (Liters) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.minimum_level}
                  onChange={(e) => setForm({ ...form, minimum_level: e.target.value })}
                  placeholder="5000"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Maximum Level (Liters) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.maximum_level}
                  onChange={(e) => setForm({ ...form, maximum_level: e.target.value })}
                  placeholder="48000"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Installation Date *</label>
                <Input
                  type="date"
                  value={form.installation_date}
                  onChange={(e) => setForm({ ...form, installation_date: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Last Calibration Date</label>
                <Input
                  type="date"
                  value={form.last_calibration_date}
                  onChange={(e) => setForm({ ...form, last_calibration_date: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status *</label>
                <Select value={form.status} onValueChange={(val: any) => setForm({ ...form, status: val })}>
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
              <Button type="submit">
                {selectedTank ? 'Update Tank' : 'Create Tank'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Link Pumps Dialog */}
      <Dialog open={linkPumpsDialogOpen} onOpenChange={setLinkPumpsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Link Pumps to {selectedTank?.tank_name}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600 mb-4">
              Select the pumps that draw fuel from this tank. You can select multiple pumps.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pumps.map((pump) => {
                const isLinked = form.linked_pumps.includes(pump.id)
                return (
                  <div
                    key={pump.id}
                    onClick={() => togglePumpLink(pump.id)}
                    className={`p-4 border rounded-lg cursor-pointer transition-all ${
                      isLinked
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{pump.pump_name}</div>
                        <div className="text-sm text-gray-500">{pump.pump_number}</div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                          isLinked ? 'bg-blue-500 border-blue-500' : 'border-gray-300'
                        }`}
                      >
                        {isLinked && (
                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLinkPumpsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleLinkPumps}>
              Save Links ({form.linked_pumps.length} pumps selected)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
