'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { logisticsApi, Trip } from '@/lib/logistics-api'
import api from '@/lib/api-client'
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
  Loader2,
  Activity,
} from 'lucide-react'

const nigerianStates = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
  'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau',
  'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara', 'Port Harcourt', 'Warri'
]

const emptyForm = {
  vehicle: '',
  product: '',
  business_entity: '', // Now stores customer ID from logistics customers
  origin_state: '',
  destination_state: '',
  volume_liters: 0,
  driver_name: '',
  driver_phone: '',
  trip_date: '',
}

export default function TripManagementPage() {
  const router = useRouter()
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [companyFilter, setCompanyFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [importExpensesDialogOpen, setImportExpensesDialogOpen] = useState(false)
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null)
  const [deletingTrip, setDeletingTrip] = useState<Trip | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [importPreview, setImportPreview] = useState<any[]>([])
  const [importFile, setImportFile] = useState<File | null>(null)
  const [expensesPreview, setExpensesPreview] = useState<any[]>([])
  const [expensesFile, setExpensesFile] = useState<File | null>(null)

  // Fetch trips
  const { data: tripsData, isLoading, isError, error } = useQuery({
    queryKey: ['trips'],
    queryFn: () => logisticsApi.getTrips(),
  })

  // Fetch vehicles for the dropdown
  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => logisticsApi.getVehicles(),
  })

  // Fetch logistics customers for company selection
  const { data: logisticsCustomersData } = useQuery<{ results: any[] }>({
    queryKey: ['logistics-customers'],
    queryFn: () => api.get('customers/', { customer_type: 'logistics', page_size: 100 }),
  })

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: Partial<Trip>) => logisticsApi.createTrip(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] })
      addToast({ type: 'success', title: 'Success', message: 'Trip created successfully!' })
      setDialogOpen(false)
      setForm(emptyForm)
      setEditingTrip(null)
    },
    onError: (error: any) => {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to create trip. Please try again.',
      })
    },
  })

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Trip> }) =>
      logisticsApi.updateTrip(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] })
      addToast({ type: 'success', title: 'Success', message: 'Trip updated successfully!' })
      setDialogOpen(false)
      setForm(emptyForm)
      setEditingTrip(null)
    },
    onError: (error: any) => {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to update trip. Please try again.',
      })
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => logisticsApi.deleteTrip(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] })
      addToast({ type: 'success', title: 'Success', message: 'Trip deleted successfully!' })
      setDeleteDialogOpen(false)
      setDeletingTrip(null)
    },
    onError: (error: any) => {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to delete trip. Please try again.',
      })
    },
  })

  // Status update mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      logisticsApi.updateTripStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] })
      addToast({ type: 'success', title: 'Success', message: 'Trip status updated successfully!' })
    },
    onError: (error: any) => {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to update trip status. Please try again.',
      })
    },
  })

  const tripsList = tripsData?.results || []
  const vehiclesList = vehiclesData?.results || []
  const logisticsCustomers = logisticsCustomersData?.results || []

  // Helper function to map customer name/ID to business entity code
  const getBusinessEntityCode = (customerNameOrId: string): 'BAYSCOM' | 'AYM-SHAFA' => {
    const customer = logisticsCustomers.find(c =>
      c.id.toString() === customerNameOrId ||
      c.name === customerNameOrId ||
      c.display_name === customerNameOrId
    )

    const name = (customer?.name || customer?.display_name || customerNameOrId).toLowerCase()

    // Map customer names to business entity codes
    if (name.includes('shafa') || name.includes('aym')) {
      return 'AYM-SHAFA'
    }
    // Default to BAYSCOM for Bayscom customers or unknown
    return 'BAYSCOM'
  }

  // Filtered data
  const trips = tripsList.filter(t => {
    const matchesSearch = t.trip_number.toLowerCase().includes(search.toLowerCase()) ||
      t.vehicle_registration.toLowerCase().includes(search.toLowerCase()) ||
      t.origin_state.toLowerCase().includes(search.toLowerCase()) ||
      t.destination_state.toLowerCase().includes(search.toLowerCase())

    const matchesStatus = statusFilter === 'all' || t.status === statusFilter
    const matchesCompany = companyFilter === 'all' || t.business_entity === companyFilter

    return matchesSearch && matchesStatus && matchesCompany
  })

  const totalRevenue = trips.reduce((sum, t) => sum + parseFloat(t.total_revenue), 0)
  const totalExpenses = trips.reduce((sum, t) => sum + parseFloat(t.total_expenses), 0)
  const totalProfit = totalRevenue - totalExpenses
  const completedTrips = trips.filter(t => t.status === 'completed').length

  // Company-specific metrics
  const bayscomTrips = trips.filter(t => t.business_entity === 'BAYSCOM')
  const shafaTrips = trips.filter(t => t.business_entity === 'AYM-SHAFA')

  const bayscomRevenue = bayscomTrips.reduce((sum, t) => sum + parseFloat(t.total_revenue), 0)
  const bayscomExpenses = bayscomTrips.reduce((sum, t) => sum + parseFloat(t.total_expenses), 0)
  const bayscomProfit = bayscomRevenue - bayscomExpenses

  const shafaRevenue = shafaTrips.reduce((sum, t) => sum + parseFloat(t.total_revenue), 0)
  const shafaExpenses = shafaTrips.reduce((sum, t) => sum + parseFloat(t.total_expenses), 0)
  const shafaProfit = shafaRevenue - shafaExpenses

  const handleCreate = () => {
    setEditingTrip(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleEdit = (trip: Trip) => {
    setEditingTrip(trip)

    // Find the corresponding logistics customer based on business_entity
    let customerSelection = ''
    if (trip.business_entity) {
      const matchingCustomer = logisticsCustomers.find(c => {
        const name = (c.name || c.display_name || '').toLowerCase()
        if (trip.business_entity === 'AYM-SHAFA') {
          return name.includes('shafa') || name.includes('aym')
        } else if (trip.business_entity === 'BAYSCOM') {
          return name.includes('bayscom')
        }
        return false
      })
      customerSelection = matchingCustomer ? matchingCustomer.id.toString() : ''
    }

    setForm({
      vehicle: trip.vehicle.toString(),
      product: trip.product.toString(),
      business_entity: customerSelection,
      origin_state: trip.origin_state,
      destination_state: trip.destination_state,
      volume_liters: parseFloat(trip.volume_liters),
      driver_name: trip.driver_name,
      driver_phone: trip.driver_phone,
      trip_date: trip.trip_date,
    })
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    const tripData = {
      vehicle: parseInt(form.vehicle),
      product: parseInt(form.product),
      business_entity: getBusinessEntityCode(form.business_entity),
      origin_state: form.origin_state,
      destination_state: form.destination_state,
      volume_liters: form.volume_liters.toString(),
      driver_name: form.driver_name,
      driver_phone: form.driver_phone,
      trip_date: form.trip_date,
    }

    if (editingTrip) {
      updateMutation.mutate({ id: editingTrip.id, data: tripData })
    } else {
      createMutation.mutate(tripData)
    }
  }

  const handleDeleteClick = (trip: Trip) => {
    setDeletingTrip(trip)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = () => {
    if (deletingTrip) {
      deleteMutation.mutate(deletingTrip.id)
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

  const handleConfirmImport = async () => {
    try {
      // Import each trip using the API
      for (const row of importPreview) {
        const tripData = {
          trip_number: row.trip_number,
          vehicle: row.vehicle,
          product: row.product,
          origin_state: row.origin_state,
          destination_state: row.destination_state,
          volume_liters: row.volume_liters.toString(),
          rate_per_liter: row.rate_per_liter.toString(),
          trip_date: row.trip_date,
          driver_name: row.driver_name,
          driver_phone: row.driver_phone || '',
          status: row.status || 'draft',
        }
        await createMutation.mutateAsync(tripData)
      }

      addToast({
        type: 'success',
        title: 'Success',
        message: `Successfully imported ${importPreview.length} trip(s)!`
      })
      setImportDialogOpen(false)
      setImportPreview([])
      setImportFile(null)
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Import Failed',
        message: error.message || 'Failed to import some trips. Please try again.'
      })
    }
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

  const handleConfirmExpensesImport = async () => {
    try {
      // Import each expense using the API
      for (const expense of expensesPreview) {
        const expenseData = {
          trip: expense.trip,
          expense_type: expense.expense_type,
          amount: expense.amount.toString(),
          description: expense.description || '',
          receipt_number: expense.receipt_number || '',
          date: expense.date,
        }
        await logisticsApi.createTripExpense(expenseData)
      }

      // Refresh trips data to show updated totals
      queryClient.invalidateQueries({ queryKey: ['trips'] })

      addToast({
        type: 'success',
        title: 'Success',
        message: `Successfully imported ${expensesPreview.length} expense(s)!`
      })
      setImportExpensesDialogOpen(false)
      setExpensesPreview([])
      setExpensesFile(null)
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Import Failed',
        message: error.message || 'Failed to import some expenses. Please try again.'
      })
    }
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

  // Loading state
  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-6 flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20] mx-auto" />
            <p className="mt-4 text-slate-600">Loading trips data...</p>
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
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Failed to load trips data</h3>
              <p className="text-sm text-slate-600 mb-4">
                {(error as any)?.message || 'An error occurred while fetching trips data'}
              </p>
              <Button
                onClick={() => queryClient.invalidateQueries({ queryKey: ['trips'] })}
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

        {/* Company Breakdown */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <CardTitle className="text-lg">Company Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Bayscom Energy */}
              <div className="p-4 border border-purple-200 rounded-lg bg-purple-50">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
                    <Truck className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">Bayscom Energy</h3>
                    <p className="text-xs text-slate-600">{bayscomTrips.length} trips</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Revenue</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {formatCurrency(bayscomRevenue).replace('.00', '')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Expenses</span>
                    <span className="text-sm font-semibold text-red-600">
                      {formatCurrency(bayscomExpenses).replace('.00', '')}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-purple-200">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700">Net Profit</span>
                      <span className="text-lg font-bold text-green-600">
                        {formatCurrency(bayscomProfit).replace('.00', '')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Shafa Holdings */}
              <div className="p-4 border border-amber-200 rounded-lg bg-amber-50">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-amber-600 rounded-lg flex items-center justify-center">
                    <Truck className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">Shafa Holdings</h3>
                    <p className="text-xs text-slate-600">{shafaTrips.length} trips</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Revenue</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {formatCurrency(shafaRevenue).replace('.00', '')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Expenses</span>
                    <span className="text-sm font-semibold text-red-600">
                      {formatCurrency(shafaExpenses).replace('.00', '')}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-amber-200">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700">Net Profit</span>
                      <span className="text-lg font-bold text-green-600">
                        {formatCurrency(shafaProfit).replace('.00', '')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trips Table */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <div className="flex items-center justify-between">
              <CardTitle>All Trips</CardTitle>
              <div className="flex items-center gap-3">
                <Select value={companyFilter} onValueChange={setCompanyFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by company" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Companies</SelectItem>
                    <SelectItem value="BAYSCOM">Bayscom Energy</SelectItem>
                    <SelectItem value="AYM-SHAFA">Shafa Holdings</SelectItem>
                  </SelectContent>
                </Select>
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
                  <TableHead>Company</TableHead>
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
                {trips.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} className="text-center py-8">
                      <div className="text-slate-400">
                        <Route className="w-12 h-12 mx-auto mb-2" />
                        <p className="text-sm">No trips found</p>
                        <p className="text-xs mt-1">Create your first trip to get started</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  trips.map((trip) => (
                    <TableRow
                      key={trip.id}
                      className="cursor-pointer hover:bg-slate-50"
                      onClick={() => router.push(`/logistics/trips/${trip.id}`)}
                    >
                      <TableCell className="font-medium">{trip.trip_number}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={trip.business_entity === 'BAYSCOM' ? 'bg-purple-100 text-purple-700' : 'bg-amber-100 text-amber-700'}
                        >
                          {trip.business_entity === 'BAYSCOM' ? 'Bayscom' : 'Shafa'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Truck className="w-3 h-3 text-slate-400" />
                          {trip.vehicle_registration}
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
                          {trip.product_code}
                        </Badge>
                      </TableCell>
                      <TableCell>{parseFloat(trip.volume_liters).toLocaleString()}L</TableCell>
                      <TableCell className="font-semibold text-slate-900">
                        {formatCurrency(parseFloat(trip.total_revenue))}
                      </TableCell>
                      <TableCell className="text-red-600">
                        {formatCurrency(parseFloat(trip.total_expenses))}
                      </TableCell>
                      <TableCell className="font-semibold text-green-600">
                        {formatCurrency(parseFloat(trip.net_profit))}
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
                  ))
                )}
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
                  <Select value={form.vehicle} onValueChange={(v) => setForm({ ...form, vehicle: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose truck" />
                    </SelectTrigger>
                    <SelectContent>
                      {vehiclesList.map((vehicle) => (
                        <SelectItem key={vehicle.id} value={vehicle.id.toString()}>
                          {vehicle.registration_number} ({vehicle.truck_type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Type <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.product} onValueChange={(v) => setForm({ ...form, product: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">AGO (Automotive Gas Oil)</SelectItem>
                      <SelectItem value="2">PMS (Premium Motor Spirit)</SelectItem>
                      <SelectItem value="3">LPG (Liquefied Petroleum Gas)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Company <span className="text-red-500">*</span>
                </label>
                <Select value={form.business_entity} onValueChange={(v) => setForm({ ...form, business_entity: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select company" />
                  </SelectTrigger>
                  <SelectContent>
                    {logisticsCustomers.length === 0 ? (
                      <div className="p-2 text-xs text-slate-500">
                        No logistics customers found. Create one first.
                      </div>
                    ) : (
                      logisticsCustomers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id.toString()}>
                          {customer.display_name || customer.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500 mt-1">Select from logistics customers</p>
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

              <div className="grid grid-cols-2 gap-4">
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

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Driver Phone
                  </label>
                  <Input
                    placeholder="Enter driver phone"
                    value={form.driver_phone}
                    onChange={(e) => setForm({ ...form, driver_phone: e.target.value })}
                  />
                </div>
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
