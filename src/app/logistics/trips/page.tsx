'use client'

import { useState } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import {
  Route,
  Plus,
  Search,
  Eye,
  MapPin,
  ArrowRight,
  DollarSign,
  TrendingUp,
  Truck,
  Calendar,
  Package,
  AlertCircle,
} from 'lucide-react'

interface Trip {
  id: number
  trip_number: string
  truck_registration: string
  product_type: string
  origin_state: string
  destination_state: string
  volume_liters: number
  rate_per_liter: number
  total_revenue: number
  total_expenses: number
  net_profit: number
  trip_date: string
  driver_name: string
  status: 'draft' | 'in-transit' | 'completed'
}

// Mock data
const mockTrips: Trip[] = [
  {
    id: 1,
    trip_number: 'TRP-2024-001',
    truck_registration: 'ABC-123-XY',
    product_type: 'AGO',
    origin_state: 'Lagos',
    destination_state: 'Taraba',
    volume_liters: 45000,
    rate_per_liter: 19,
    total_revenue: 855000,
    total_expenses: 320000,
    net_profit: 535000,
    trip_date: '2024-04-15',
    driver_name: 'John Okafor',
    status: 'completed',
  },
  {
    id: 2,
    trip_number: 'TRP-2024-002',
    truck_registration: 'DEF-456-ZA',
    product_type: 'PMS',
    origin_state: 'Warri',
    destination_state: 'Niger',
    volume_liters: 33000,
    rate_per_liter: 21,
    total_revenue: 693000,
    total_expenses: 280000,
    net_profit: 413000,
    trip_date: '2024-04-18',
    driver_name: 'Ahmed Bello',
    status: 'completed',
  },
  {
    id: 3,
    trip_number: 'TRP-2024-003',
    truck_registration: 'ABC-123-XY',
    product_type: 'LPG',
    origin_state: 'Port Harcourt',
    destination_state: 'Kano',
    volume_liters: 45000,
    rate_per_liter: 18,
    total_revenue: 810000,
    total_expenses: 0,
    net_profit: 0,
    trip_date: '2024-04-22',
    driver_name: 'James Okoro',
    status: 'in-transit',
  },
]

const nigerianStates = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
  'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau',
  'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara', 'Port Harcourt', 'Warri'
]

const emptyForm = {
  truck_id: '',
  product_type: '',
  origin_state: '',
  destination_state: '',
  volume_liters: 0,
  driver_name: '',
  trip_date: '',
}

export default function TripManagementPage() {
  const { addToast } = useToast()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  // Mock data with filtering
  const trips = mockTrips.filter(t => {
    const matchesSearch = t.trip_number.toLowerCase().includes(search.toLowerCase()) ||
      t.truck_registration.toLowerCase().includes(search.toLowerCase()) ||
      t.origin_state.toLowerCase().includes(search.toLowerCase()) ||
      t.destination_state.toLowerCase().includes(search.toLowerCase())
    
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const totalRevenue = trips.reduce((sum, t) => sum + t.total_revenue, 0)
  const totalExpenses = trips.reduce((sum, t) => sum + t.total_expenses, 0)
  const totalProfit = totalRevenue - totalExpenses
  const completedTrips = trips.filter(t => t.status === 'completed').length

  const handleCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    // TODO: API call to create trip
    addToast({ type: 'success', title: 'Success', message: 'Trip created successfully!' })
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-600'
      case 'in-transit':
        return 'bg-blue-600'
      case 'draft':
        return 'bg-gray-500'
      default:
        return 'bg-gray-500'
    }
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Trip Management</h1>
            <p className="text-sm text-slate-600 mt-1">Manage haulage trips and track profitability</p>
          </div>
          <Button onClick={handleCreate} className="bg-[#780E20] hover:bg-[#9a1a30]">
            <Plus className="w-4 h-4 mr-2" />
            Create Trip
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Total Trips</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{trips.length}</p>
                  <p className="text-xs text-green-600 mt-1">{completedTrips} completed</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Route className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {formatCurrency(totalRevenue).replace('.00', '')}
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
                  <p className="text-xs font-medium text-slate-600">Total Expenses</p>
                  <p className="text-2xl font-bold text-red-600 mt-1">
                    {formatCurrency(totalExpenses).replace('.00', '')}
                  </p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Net Profit</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {formatCurrency(totalProfit).replace('.00', '')}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Trips Table */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <div className="flex items-center justify-between">
              <CardTitle>All Trips</CardTitle>
              <div className="flex items-center gap-3">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="in-transit">In Transit</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Search trips..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Trip #</TableHead>
                  <TableHead>Truck</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Volume</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Expenses</TableHead>
                  <TableHead>Net Profit</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trips.map((trip) => (
                  <TableRow key={trip.id}>
                    <TableCell className="font-medium">{trip.trip_number}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Truck className="w-3 h-3 text-slate-400" />
                        {trip.truck_registration}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-xs">{trip.origin_state}</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <span className="text-xs">{trip.destination_state}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                        {trip.product_type}
                      </Badge>
                    </TableCell>
                    <TableCell>{trip.volume_liters.toLocaleString()}L</TableCell>
                    <TableCell className="font-semibold text-slate-900">
                      {formatCurrency(trip.total_revenue)}
                    </TableCell>
                    <TableCell className="text-red-600">
                      {formatCurrency(trip.total_expenses)}
                    </TableCell>
                    <TableCell className="font-semibold text-green-600">
                      {formatCurrency(trip.net_profit)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-xs text-slate-600">
                        <Calendar className="w-3 h-3" />
                        {new Date(trip.trip_date).toLocaleDateString('en-GB')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="default" className={getStatusColor(trip.status)}>
                        {trip.status.replace('-', ' ').toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => {}}>
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Create Trip Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Trip</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select Truck <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.truck_id} onValueChange={(v) => setForm({ ...form, truck_id: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose truck" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">ABC-123-XY (Tanker 45KL)</SelectItem>
                      <SelectItem value="2">DEF-456-ZA (Tanker 33KL)</SelectItem>
                      <SelectItem value="3">GHI-789-BC (Tanker 45KL)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Type <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.product_type} onValueChange={(v) => setForm({ ...form, product_type: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AGO">AGO (Automotive Gas Oil)</SelectItem>
                      <SelectItem value="PMS">PMS (Premium Motor Spirit)</SelectItem>
                      <SelectItem value="LPG">LPG (Liquefied Petroleum Gas)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Origin State <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.origin_state} onValueChange={(v) => setForm({ ...form, origin_state: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select origin" />
                    </SelectTrigger>
                    <SelectContent>
                      {nigerianStates.map(state => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Destination State <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.destination_state} onValueChange={(v) => setForm({ ...form, destination_state: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select destination" />
                    </SelectTrigger>
                    <SelectContent>
                      {nigerianStates.map(state => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Volume (Liters) <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    placeholder="45000"
                    value={form.volume_liters || ''}
                    onChange={(e) => setForm({ ...form, volume_liters: parseFloat(e.target.value) })}
                  />
                  <p className="text-xs text-slate-500 mt-1">Rate will be auto-calculated based on route</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Trip Date <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={form.trip_date}
                    onChange={(e) => setForm({ ...form, trip_date: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Driver Name <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="Enter driver name"
                  value={form.driver_name}
                  onChange={(e) => setForm({ ...form, driver_name: e.target.value })}
                />
              </div>

              {form.origin_state && form.destination_state && form.volume_liters > 0 && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-700">Estimated Revenue</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {form.volume_liters.toLocaleString()}L × ₦19/L (example rate)
                      </p>
                    </div>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCurrency(form.volume_liters * 19)}
                    </p>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} className="bg-[#780E20] hover:bg-[#9a1a30]">
                Create Trip
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
