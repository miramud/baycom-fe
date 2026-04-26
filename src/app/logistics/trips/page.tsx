'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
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
  Edit2,
  Trash2,
  Upload,
  Download,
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
  const router = useRouter()
  const { addToast } = useToast()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [importExpensesDialogOpen, setImportExpensesDialogOpen] = useState(false)
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null)
  const [deletingTrip, setDeletingTrip] = useState<Trip | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [tripsList, setTripsList] = useState<Trip[]>(mockTrips)
  const [importPreview, setImportPreview] = useState<any[]>([])
  const [importFile, setImportFile] = useState<File | null>(null)
  const [expensesPreview, setExpensesPreview] = useState<any[]>([])
  const [expensesFile, setExpensesFile] = useState<File | null>(null)

  // Filtered data
  const trips = tripsList.filter(t => {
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
    setEditingTrip(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleEdit = (trip: Trip) => {
    setEditingTrip(trip)
    setForm({
      truck_id: trip.truck_registration,
      product_type: trip.product_type,
      origin_state: trip.origin_state,
      destination_state: trip.destination_state,
      volume_liters: trip.volume_liters,
      driver_name: trip.driver_name,
      trip_date: trip.trip_date,
    })
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    const rate = 19 // Mock rate
    const revenue = form.volume_liters * rate

    if (editingTrip) {
      // Update existing trip
      setTripsList(prev => prev.map(t =>
        t.id === editingTrip.id
          ? {
              ...t,
              truck_registration: form.truck_id,
              product_type: form.product_type,
              origin_state: form.origin_state,
              destination_state: form.destination_state,
              volume_liters: form.volume_liters,
              driver_name: form.driver_name,
              trip_date: form.trip_date,
              rate_per_liter: rate,
              total_revenue: revenue,
            }
          : t
      ))
      addToast({ type: 'success', title: 'Success', message: 'Trip updated successfully!' })
    } else {
      // Create new trip
      const newTrip: Trip = {
        id: Math.max(...tripsList.map(t => t.id)) + 1,
        trip_number: `TRP-2024-${String(tripsList.length + 1).padStart(3, '0')}`,
        truck_registration: form.truck_id,
        product_type: form.product_type,
        origin_state: form.origin_state,
        destination_state: form.destination_state,
        volume_liters: form.volume_liters,
        driver_name: form.driver_name,
        trip_date: form.trip_date,
        rate_per_liter: rate,
        total_revenue: revenue,
        total_expenses: 0,
        net_profit: revenue,
        status: 'draft',
      }
      setTripsList(prev => [...prev, newTrip])
      addToast({ type: 'success', title: 'Success', message: 'Trip created successfully!' })
    }
    setDialogOpen(false)
    setForm(emptyForm)
    setEditingTrip(null)
  }

  const handleDeleteClick = (trip: Trip) => {
    setDeletingTrip(trip)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = () => {
    if (deletingTrip) {
      setTripsList(prev => prev.filter(t => t.id !== deletingTrip.id))
      addToast({ type: 'success', title: 'Success', message: 'Trip deleted successfully!' })
      setDeleteDialogOpen(false)
      setDeletingTrip(null)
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
      const data = lines.slice(1).map((line, index) => {
        const values = line.split(',').map(v => v.trim())
        const volume = parseFloat(values[6]) || 0
        const rate = parseFloat(values[7]) || 19
        const revenue = volume * rate
        const expenses = parseFloat(values[8]) || 0

        return {
          row: index + 2,
          trip_number: values[0] || `TRP-${new Date().getFullYear()}-${String(index + 1).padStart(3, '0')}`,
          truck_registration: values[1] || '',
          product_type: values[2] || '',
          origin_state: values[3] || '',
          destination_state: values[4] || '',
          driver_name: values[5] || '',
          volume_liters: volume,
          rate_per_liter: rate,
          total_revenue: revenue,
          total_expenses: expenses,
          net_profit: revenue - expenses,
          trip_date: values[9] || new Date().toISOString().split('T')[0],
          status: (values[10] || 'completed') as 'draft' | 'in-transit' | 'completed',
        }
      })

      setImportPreview(data)
    }

    reader.readAsText(file)
  }

  const handleConfirmImport = () => {
    const maxId = tripsList.length > 0 ? Math.max(...tripsList.map(t => t.id)) : 0

    const newTrips: Trip[] = importPreview.map((row, index) => ({
      id: maxId + index + 1,
      trip_number: row.trip_number,
      truck_registration: row.truck_registration,
      product_type: row.product_type,
      origin_state: row.origin_state,
      destination_state: row.destination_state,
      driver_name: row.driver_name,
      volume_liters: row.volume_liters,
      rate_per_liter: row.rate_per_liter,
      total_revenue: row.total_revenue,
      total_expenses: row.total_expenses,
      net_profit: row.net_profit,
      trip_date: row.trip_date,
      status: row.status,
    }))

    setTripsList(prev => [...prev, ...newTrips])
    addToast({
      type: 'success',
      title: 'Success',
      message: `Successfully imported ${newTrips.length} trip(s)!`
    })
    setImportDialogOpen(false)
    setImportPreview([])
    setImportFile(null)
  }

  const handleDownloadTemplate = () => {
    const csvContent = `Trip Number,Truck Registration,Product Type,Origin State,Destination State,Driver Name,Volume (Liters),Rate per Liter,Total Expenses,Trip Date,Status
TRP-2024-001,ABC-123-XY,AGO,Lagos,Taraba,John Doe,45000,19,320000,2024-04-15,completed
TRP-2024-002,DEF-456-ZA,PMS,Warri,Niger,Jane Smith,33000,21,280000,2024-04-10,completed
TRP-2024-003,GHI-789-BC,LPG,Port Harcourt,Kano,Mike Johnson,45000,18,350000,2024-04-05,completed`

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'trips_import_template.csv'
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const handleImportExpenses = () => {
    setExpensesPreview([])
    setExpensesFile(null)
    setImportExpensesDialogOpen(true)
  }

  const handleExpensesFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setExpensesFile(file)

    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target?.result as string
      const lines = text.split('\n').filter(line => line.trim())

      if (lines.length < 2) {
        addToast({ type: 'error', title: 'Error', message: 'File is empty or invalid' })
        return
      }

      // Parse CSV
      const data = lines.slice(1).map((line, index) => {
        const values = line.split(',').map(v => v.trim())
        return {
          row: index + 2,
          trip_number: values[0] || '',
          expense_type: values[1] || '',
          amount: parseFloat(values[2]) || 0,
          description: values[3] || '',
          receipt_number: values[4] || '',
          expense_date: values[5] || new Date().toISOString().split('T')[0],
        }
      })

      setExpensesPreview(data)
    }

    reader.readAsText(file)
  }

  const handleConfirmExpensesImport = () => {
    // Group expenses by trip number
    const expensesByTrip = expensesPreview.reduce((acc, expense) => {
      if (!acc[expense.trip_number]) {
        acc[expense.trip_number] = []
      }
      acc[expense.trip_number].push(expense)
      return acc
    }, {} as Record<string, any[]>)

    // Update trips with new expense totals
    setTripsList(prev => prev.map(trip => {
      const tripExpenses = expensesByTrip[trip.trip_number]
      if (tripExpenses) {
        const additionalExpenses = tripExpenses.reduce((sum: number, e: any) => sum + e.amount, 0)
        const newTotalExpenses = trip.total_expenses + additionalExpenses
        const newNetProfit = trip.total_revenue - newTotalExpenses

        return {
          ...trip,
          total_expenses: newTotalExpenses,
          net_profit: newNetProfit,
        }
      }
      return trip
    }))

    addToast({
      type: 'success',
      title: 'Success',
      message: `Successfully imported ${expensesPreview.length} expense(s) across ${Object.keys(expensesByTrip).length} trip(s)!`
    })
    setImportExpensesDialogOpen(false)
    setExpensesPreview([])
    setExpensesFile(null)
  }

  const handleDownloadExpensesTemplate = () => {
    const csvContent = `Trip Number,Expense Type,Amount,Description,Receipt Number,Expense Date
TRP-2024-001,Fuel,150000,Diesel for Lagos-Taraba route,RCT-001,2024-04-15
TRP-2024-001,Driver Allowance,50000,Driver payment for trip,RCT-002,2024-04-15
TRP-2024-001,Tolls & Levies,80000,Road tolls and state levies,RCT-003,2024-04-15
TRP-2024-001,Maintenance,40000,Oil change and servicing,RCT-004,2024-04-15
TRP-2024-002,Fuel,120000,Diesel for Warri-Niger route,RCT-005,2024-04-10
TRP-2024-002,Driver Allowance,45000,Driver payment,RCT-006,2024-04-10`

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'expenses_import_template.csv'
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
          <div className="flex items-center gap-2">
            <Button onClick={handleImport} variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Import Trips
            </Button>
            <Button onClick={handleImportExpenses} variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Import Expenses
            </Button>
            <Button onClick={handleCreate} className="bg-[#780E20] hover:bg-[#9a1a30]">
              <Plus className="w-4 h-4 mr-2" />
              Create Trip
            </Button>
          </div>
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
                  <TableRow
                    key={trip.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => router.push(`/logistics/trips/${trip.id}`)}
                  >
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
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            router.push(`/logistics/trips/${trip.id}`)
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEdit(trip)
                          }}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteClick(trip)
                          }}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Create/Edit Trip Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingTrip ? 'Edit Trip' : 'Create New Trip'}</DialogTitle>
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
                {editingTrip ? 'Update Trip' : 'Create Trip'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Delete Trip</DialogTitle>
            </DialogHeader>
            <div className="px-6 py-4">
              <p className="text-sm text-slate-600">
                Are you sure you want to delete trip <span className="font-semibold">{deletingTrip?.trip_number}</span>?
                This action cannot be undone.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleDeleteConfirm} className="bg-red-600 hover:bg-red-700">
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Import Trips Dialog */}
        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
          <DialogContent className="max-w-6xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Import Trips</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800 font-medium mb-2">How to import trips:</p>
                <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                  <li>Download the CSV template below</li>
                  <li>Fill in your historical trip data (one row per trip)</li>
                  <li>Upload the completed CSV file</li>
                  <li>Review the preview and click "Import" to add trips</li>
                </ol>
                <div className="flex gap-2 mt-3">
                  <Button
                    onClick={handleDownloadTemplate}
                    variant="outline"
                    size="sm"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Trips Template
                  </Button>
                </div>
                <div className="mt-3 p-3 bg-white rounded border border-blue-200">
                  <p className="text-xs font-medium text-slate-700 mb-1">CSV Columns Required:</p>
                  <p className="text-xs text-slate-600">
                    Trip Number, Truck Registration, Product Type, Origin State, Destination State,
                    Driver Name, Volume (Liters), Rate per Liter, Total Expenses, Trip Date (YYYY-MM-DD),
                    Status (completed/in-transit/draft)
                  </p>
                </div>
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
              </div>

              {importPreview.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">
                    Preview ({importPreview.length} trip{importPreview.length !== 1 ? 's' : ''})
                  </h3>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto max-h-96">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 sticky top-0">
                          <tr>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Row</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Trip #</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Truck</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Route</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Product</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Volume</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Revenue</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Expenses</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Profit</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {importPreview.map((row, index) => (
                            <tr key={index} className="hover:bg-slate-50">
                              <td className="px-2 py-2 text-slate-500">{row.row}</td>
                              <td className="px-2 py-2 font-medium">{row.trip_number}</td>
                              <td className="px-2 py-2">{row.truck_registration}</td>
                              <td className="px-2 py-2 text-xs">
                                {row.origin_state} → {row.destination_state}
                              </td>
                              <td className="px-2 py-2">{row.product_type}</td>
                              <td className="px-2 py-2">{row.volume_liters.toLocaleString()}L</td>
                              <td className="px-2 py-2 text-green-600">{formatCurrency(row.total_revenue)}</td>
                              <td className="px-2 py-2 text-red-600">{formatCurrency(row.total_expenses)}</td>
                              <td className="px-2 py-2 font-semibold text-green-600">
                                {formatCurrency(row.net_profit)}
                              </td>
                              <td className="px-2 py-2">{row.trip_date}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <p className="text-xs text-slate-600">Total Trips</p>
                        <p className="text-lg font-bold text-slate-900">{importPreview.length}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Total Revenue</p>
                        <p className="text-lg font-bold text-green-600">
                          {formatCurrency(importPreview.reduce((sum, r) => sum + r.total_revenue, 0))}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Total Expenses</p>
                        <p className="text-lg font-bold text-red-600">
                          {formatCurrency(importPreview.reduce((sum, r) => sum + r.total_expenses, 0))}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Net Profit</p>
                        <p className="text-lg font-bold text-green-600">
                          {formatCurrency(importPreview.reduce((sum, r) => sum + r.net_profit, 0))}
                        </p>
                      </div>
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
                Import {importPreview.length} Trip{importPreview.length !== 1 ? 's' : ''}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Import Expenses Dialog */}
        <Dialog open={importExpensesDialogOpen} onOpenChange={setImportExpensesDialogOpen}>
          <DialogContent className="max-w-5xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Import Trip Expenses</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800 font-medium mb-2">How to import expenses:</p>
                <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                  <li>Make sure you've already imported your trips first</li>
                  <li>Download the expenses CSV template below</li>
                  <li>Fill in detailed expenses for each trip (one row per expense)</li>
                  <li>Upload the completed CSV file</li>
                  <li>Review the preview and click "Import" to update trip expenses</li>
                </ol>
                <Button
                  onClick={handleDownloadExpensesTemplate}
                  variant="outline"
                  size="sm"
                  className="mt-3"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Expenses Template
                </Button>
                <div className="mt-3 p-3 bg-white rounded border border-blue-200">
                  <p className="text-xs font-medium text-slate-700 mb-1">CSV Columns Required:</p>
                  <p className="text-xs text-slate-600">
                    Trip Number, Expense Type, Amount, Description, Receipt Number, Expense Date (YYYY-MM-DD)
                  </p>
                  <p className="text-xs text-amber-700 mt-2">
                    <strong>Note:</strong> Trip Number must match existing trips. Multiple expenses can be added per trip.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Expenses CSV <span className="text-red-500">*</span>
                </label>
                <Input
                  type="file"
                  accept=".csv"
                  onChange={handleExpensesFileChange}
                  className="cursor-pointer"
                />
              </div>

              {expensesPreview.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">
                    Preview ({expensesPreview.length} expense{expensesPreview.length !== 1 ? 's' : ''})
                  </h3>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto max-h-96">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 sticky top-0">
                          <tr>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Row</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Trip #</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Expense Type</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Amount</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Description</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Receipt #</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {expensesPreview.map((row, index) => (
                            <tr key={index} className="hover:bg-slate-50">
                              <td className="px-2 py-2 text-slate-500">{row.row}</td>
                              <td className="px-2 py-2 font-medium">{row.trip_number}</td>
                              <td className="px-2 py-2">
                                <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs">
                                  {row.expense_type}
                                </Badge>
                              </td>
                              <td className="px-2 py-2 font-semibold text-red-600">
                                {formatCurrency(row.amount)}
                              </td>
                              <td className="px-2 py-2 text-slate-600">{row.description}</td>
                              <td className="px-2 py-2 text-slate-500">{row.receipt_number}</td>
                              <td className="px-2 py-2">{row.expense_date}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Summary by Trip */}
                  <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <p className="text-sm font-medium text-slate-700 mb-3">Summary by Trip</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {(Object.entries(
                        expensesPreview.reduce((acc, exp) => {
                          if (!acc[exp.trip_number]) {
                            acc[exp.trip_number] = { count: 0, total: 0 }
                          }
                          acc[exp.trip_number].count++
                          acc[exp.trip_number].total += exp.amount
                          return acc
                        }, {} as Record<string, { count: number; total: number }>)
                      ) as [string, { count: number; total: number }][]).map(([tripNum, data]) => (
                        <div key={tripNum} className="p-3 bg-white rounded border border-slate-200">
                          <p className="text-xs font-medium text-slate-600">{tripNum}</p>
                          <p className="text-sm font-bold text-red-600 mt-1">
                            {formatCurrency(data.total)}
                          </p>
                          <p className="text-xs text-slate-500">{data.count} expense(s)</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-300">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-700">Grand Total</p>
                        <p className="text-xl font-bold text-red-600">
                          {formatCurrency(expensesPreview.reduce((sum, e) => sum + e.amount, 0))}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setImportExpensesDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmExpensesImport}
                disabled={expensesPreview.length === 0}
                className="bg-[#780E20] hover:bg-[#9a1a30]"
              >
                <Upload className="w-4 h-4 mr-2" />
                Import {expensesPreview.length} Expense{expensesPreview.length !== 1 ? 's' : ''}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
