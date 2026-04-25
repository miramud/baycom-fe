'use client'

import { useState } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import {
  Truck,
  Plus,
  Search,
  Edit2,
  Eye,
  TrendingUp,
  Calendar,
  DollarSign,
  Package,
  Activity,
  MapPin,
} from 'lucide-react'

interface Vehicle {
  id: number
  registration_number: string
  truck_type: string
  capacity_liters: number
  purchase_price: number
  purchase_date: string
  total_trips: number
  total_earnings: number
  total_revenue: number
  total_expenses: number
  roi_percentage: number
  is_active: boolean
}

// Mock data - will be replaced with API calls
const mockVehicles: Vehicle[] = [
  {
    id: 1,
    registration_number: 'ABC-123-XY',
    truck_type: 'Tanker 45KL',
    capacity_liters: 45000,
    purchase_price: 25000000,
    purchase_date: '2023-01-15',
    total_trips: 48,
    total_earnings: 8500000,
    total_revenue: 15200000,
    total_expenses: 6700000,
    roi_percentage: 34.0,
    is_active: true,
  },
  {
    id: 2,
    registration_number: 'DEF-456-ZA',
    truck_type: 'Tanker 33KL',
    capacity_liters: 33000,
    purchase_price: 18000000,
    purchase_date: '2023-03-20',
    total_trips: 35,
    total_earnings: 5200000,
    total_revenue: 9800000,
    total_expenses: 4600000,
    roi_percentage: 28.9,
    is_active: true,
  },
  {
    id: 3,
    registration_number: 'GHI-789-BC',
    truck_type: 'Tanker 45KL',
    capacity_liters: 45000,
    purchase_price: 26000000,
    purchase_date: '2022-11-10',
    total_trips: 72,
    total_earnings: 12800000,
    total_revenue: 22400000,
    total_expenses: 9600000,
    roi_percentage: 49.2,
    is_active: true,
  },
]

const emptyForm = {
  registration_number: '',
  truck_type: '',
  capacity_liters: 0,
  purchase_price: 0,
  purchase_date: '',
}

export default function FleetManagementPage() {
  const { addToast } = useToast()
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  // Mock data
  const vehicles = mockVehicles.filter(v =>
    v.registration_number.toLowerCase().includes(search.toLowerCase()) ||
    v.truck_type.toLowerCase().includes(search.toLowerCase())
  )

  const totalFleetValue = vehicles.reduce((sum, v) => sum + v.purchase_price, 0)
  const totalEarnings = vehicles.reduce((sum, v) => sum + v.total_earnings, 0)
  const avgROI = vehicles.length > 0
    ? vehicles.reduce((sum, v) => sum + v.roi_percentage, 0) / vehicles.length
    : 0

  const handleCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    // TODO: API call to create vehicle
    addToast({ type: 'success', title: 'Success', message: 'Truck added successfully!' })
    setDialogOpen(false)
    setForm(emptyForm)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount)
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
          <Button onClick={handleCreate} className="bg-[#780E20] hover:bg-[#9a1a30]">
            <Plus className="w-4 h-4 mr-2" />
            Add Truck
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Total Trucks</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{vehicles.length}</p>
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
                  <p className="text-2xl font-bold text-[#780E20] mt-1">{avgROI.toFixed(1)}%</p>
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
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search trucks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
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
                  <TableHead>Type</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Purchase Price</TableHead>
                  <TableHead>Total Trips</TableHead>
                  <TableHead>Total Earnings</TableHead>
                  <TableHead>ROI</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.map((vehicle) => (
                  <TableRow key={vehicle.id}>
                    <TableCell className="font-medium">{vehicle.registration_number}</TableCell>
                    <TableCell>{vehicle.truck_type}</TableCell>
                    <TableCell>{vehicle.capacity_liters.toLocaleString()}L</TableCell>
                    <TableCell>{formatCurrency(vehicle.purchase_price)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {vehicle.total_trips}
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold text-green-600">
                      {formatCurrency(vehicle.total_earnings)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={vehicle.roi_percentage >= 50 ? 'default' : 'secondary'}
                        className={vehicle.roi_percentage >= 50 ? 'bg-green-600' : 'bg-amber-600'}
                      >
                        {vehicle.roi_percentage.toFixed(1)}%
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={vehicle.is_active ? 'default' : 'secondary'} className="bg-[#164E20]">
                        {vehicle.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => {}}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => {}}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Add Truck Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Truck</DialogTitle>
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
                  Capacity (Liters) <span className="text-red-500">*</span>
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
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} className="bg-[#780E20] hover:bg-[#9a1a30]">
                Add Truck
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
