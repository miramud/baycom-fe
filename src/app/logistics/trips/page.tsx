'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { logisticsApi, Trip, type Vehicle, type LogisticsDriver } from '@/lib/logistics-api'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import type { Product } from '@/types'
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
  TrendingUp,
  Truck,
  Calendar,
  Package,
  AlertCircle,
  Loader2,
  Activity,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'
import { FleetPeriodBar, useFleetPeriod } from '@/components/logistics/FleetPeriodBar'

const nigerianStates = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
  'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau',
  'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara', 'Port Harcourt', 'Warri'
]

const TRIPS_PAGE_SIZE = 25

const emptyForm = {
  vehicle: '',
  driver: '',
  product: '',
  business_entity: '' as '' | 'BAYSCOM' | 'AYM-SHAFA',
  origin_state: '',
  destination_state: '',
  volume_liters: 0,
  rate_per_liter: '',
  trip_date: '',
}

export default function TripManagementPage() {
  const router = useRouter()
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [companyFilter, setCompanyFilter] = useState<string>('all')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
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

  // Trips are paged, searched and filtered on the server; the cards use the server's
  // totals over every matching trip, not just the page on screen.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])
  const fp = useFleetPeriod()
  useEffect(() => { setPage(1) }, [debouncedSearch, statusFilter, companyFilter, fp.params])

  const tripFilters: Record<string, string> = {
    ...fp.params,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
    ...(companyFilter !== 'all' ? { business_entity: companyFilter } : {}),
  }
  const { data: tripsData, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ['trips', 'list', tripFilters, page],
    queryFn: () => logisticsApi.getTrips({ ...tripFilters, page, page_size: TRIPS_PAGE_SIZE, ordering: '-trip_date,-id' }),
    placeholderData: keepPreviousData,
  })
  const { data: tripsSummary } = useQuery({
    queryKey: ['trips', 'summary', tripFilters],
    queryFn: () => logisticsApi.getTripsSummary(tripFilters),
    placeholderData: keepPreviousData,
  })

  // Fetch vehicles for the dropdown
  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles', 'options'],
    queryFn: () => fetchAllAsPage<Vehicle>('logistics/vehicles/', { haulage: 1 }),
  })

  // Drivers and products for the trip form
  const { data: driversData } = useQuery({
    queryKey: ['logistics-drivers', 'all'],
    queryFn: () => fetchAllAsPage<LogisticsDriver>('logistics/drivers/'),
  })
  const { data: productsData } = useQuery({
    queryKey: ['products-list', 'all'],
    queryFn: () => fetchAllAsPage<Product>('products/'),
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
        message: error?.detail || error?.message || 'Failed to create trip. Please try again.',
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
        message: error?.detail || error?.message || 'Failed to update trip. Please try again.',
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
        message: error?.detail || error?.message || 'Failed to delete trip. Please try again.',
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
        message: error?.detail || error?.message || 'Failed to update trip status. Please try again.',
      })
    },
  })

  const trips = tripsData?.results || []
  const tripCount = tripsData?.count || 0
  const pageCount = Math.max(1, Math.ceil(tripCount / TRIPS_PAGE_SIZE))
  const vehiclesList = vehiclesData?.results || []
  const driversList = (driversData?.results || []).filter(d => d.status !== 'inactive')
  const productsList = productsData?.results || []

  // Fill the rate from the route's active trip rate when one is set up and none is typed yet
  useEffect(() => {
    if (!dialogOpen || form.rate_per_liter || !form.product || !form.origin_state || !form.destination_state) return
    let cancelled = false
    logisticsApi.getActiveTripRate({
      origin_state: form.origin_state,
      destination_state: form.destination_state,
      product: parseInt(form.product),
      date: form.trip_date || undefined,
    })
      .then(rate => {
        if (!cancelled && rate?.rate_per_liter) setForm(f => (f.rate_per_liter ? f : { ...f, rate_per_liter: String(rate.rate_per_liter) }))
      })
      .catch(() => {})  // no rate set up for this route: the user types it
    return () => { cancelled = true }
  }, [dialogOpen, form.product, form.origin_state, form.destination_state, form.trip_date, form.rate_per_liter])

  // Totals over every trip matching the filters
  const amount = (v?: string) => parseFloat(v || '0')
  const totalTrips = tripsSummary?.trips ?? 0
  const totalRevenue = amount(tripsSummary?.revenue)
  const totalExpenses = amount(tripsSummary?.expenses)
  const totalProfit = amount(tripsSummary?.profit)
  const completedTrips = tripsSummary?.completed ?? 0

  // Company-specific metrics
  const bayscom = tripsSummary?.by_company?.BAYSCOM
  const shafa = tripsSummary?.by_company?.['AYM-SHAFA']
  const bayscomTripCount = bayscom?.trips ?? 0
  const bayscomRevenue = amount(bayscom?.revenue)
  const bayscomExpenses = amount(bayscom?.expenses)
  const bayscomProfit = amount(bayscom?.profit)
  const shafaTripCount = shafa?.trips ?? 0
  const shafaRevenue = amount(shafa?.revenue)
  const shafaExpenses = amount(shafa?.expenses)
  const shafaProfit = amount(shafa?.profit)

  const handleCreate = () => {
    setEditingTrip(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleEdit = (trip: Trip) => {
    setEditingTrip(trip)
    setForm({
      vehicle: trip.vehicle.toString(),
      driver: trip.driver ? trip.driver.toString() : '',
      product: trip.product ? trip.product.toString() : '',
      business_entity: trip.business_entity || 'AYM-SHAFA',
      origin_state: trip.origin_state,
      destination_state: trip.destination_state,
      volume_liters: parseFloat(trip.volume_liters),
      rate_per_liter: trip.rate_per_liter ? String(parseFloat(trip.rate_per_liter)) : '',
      trip_date: trip.trip_date || '',
    })
    setDialogOpen(true)
  }

  // Picking a truck picks its default driver, unless a driver is already chosen
  const handleVehicleChange = (vehicleId: string) => {
    const vehicle = vehiclesList.find(v => v.id.toString() === vehicleId)
    setForm(f => ({
      ...f,
      vehicle: vehicleId,
      driver: f.driver || (vehicle?.default_driver ? vehicle.default_driver.toString() : ''),
    }))
  }

  const handleSubmit = () => {
    const missing = [
      !form.business_entity && 'company',
      !form.vehicle && 'truck',
      !form.driver && 'driver',
      !form.product && 'product',
      !form.origin_state && 'origin',
      !form.destination_state && 'destination',
      !form.volume_liters && 'volume',
      !form.rate_per_liter && 'rate',
      !form.trip_date && 'trip date',
    ].filter(Boolean)
    if (missing.length) {
      addToast({ type: 'error', title: 'Missing details', message: `Please fill in: ${missing.join(', ')}.` })
      return
    }

    const tripData = {
      vehicle: parseInt(form.vehicle),
      driver: parseInt(form.driver),
      product: parseInt(form.product),
      business_entity: form.business_entity,
      origin: form.origin_state,
      destination: form.destination_state,
      origin_state: form.origin_state,
      destination_state: form.destination_state,
      volume_liters: form.volume_liters.toString(),
      rate_per_liter: form.rate_per_liter,
      trip_date: form.trip_date,
    }

    if (editingTrip) {
      updateMutation.mutate({ id: editingTrip.id, data: tripData as Partial<Trip> })
    } else {
      createMutation.mutate(tripData as Partial<Trip>)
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

  // CSV rows name the truck, product and driver; the API wants their ids
  const plateKey = (plate: string) => plate.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const findProduct = (label: string) => {
    const l = label.trim().toLowerCase()
    const initials = (name: string) => name.split(/\s+/).map(w => w[0] || '').join('').toLowerCase()
    return productsList.find(p => p.code.toLowerCase() === l || p.name.toLowerCase() === l)
      || productsList.find(p => initials(p.name) === l || p.name.toLowerCase().startsWith(l))
  }

  const handleConfirmImport = async () => {
    const problems: string[] = []
    let created = 0
    for (const row of importPreview) {
      const vehicle = vehiclesList.find(v => plateKey(v.registration_number) === plateKey(row.truck_registration))
      const product = findProduct(row.product_type)
      const driver = driversList.find(d => d.name.toLowerCase() === row.driver_name.toLowerCase())
        || (vehicle?.default_driver ? driversList.find(d => d.id === vehicle.default_driver) : undefined)
      const missing = [
        !vehicle && `truck "${row.truck_registration}" not found`,
        !product && `product "${row.product_type}" not found`,
        !driver && `driver "${row.driver_name}" not found and the truck has no assigned driver`,
      ].filter(Boolean)
      if (!vehicle || !product || !driver) {
        problems.push(`Row ${row.row}: ${missing.join('; ')}`)
        continue
      }
      try {
        const trip = await logisticsApi.createTrip({
          vehicle: vehicle.id,
          driver: driver.id,
          product: product.id,
          origin: row.origin_state,
          destination: row.destination_state,
          origin_state: row.origin_state,
          destination_state: row.destination_state,
          volume_liters: row.volume_liters.toString(),
          rate_per_liter: row.rate_per_liter.toString(),
          other_expenses: row.total_expenses.toString(),
          trip_date: row.trip_date,
        } as Partial<Trip>)
        if (row.status && row.status !== 'draft') {
          await logisticsApi.updateTripStatus(trip.id, row.status)
        }
        created++
      } catch (error: any) {
        problems.push(`Row ${row.row}: ${error.message || 'could not be saved'}`)
      }
    }

    queryClient.invalidateQueries({ queryKey: ['trips'] })
    if (problems.length) {
      addToast({
        type: created ? 'warning' : 'error',
        title: created ? `Imported ${created} of ${importPreview.length} trips` : 'Import failed',
        message: problems.slice(0, 5).join(' • ') + (problems.length > 5 ? ` • and ${problems.length - 5} more` : ''),
      })
      return
    }
    addToast({ type: 'success', title: 'Success', message: `Successfully imported ${created} trip(s)!` })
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

  const EXPENSE_TYPES = ['fuel', 'feeding', 'admin_charges', 'other']
  // What people write in the sheet → the type it is
  const TYPE_ALIASES: Record<string, string> = { fuelling: 'fuel', fueling: 'fuel', diesel: 'fuel', admin: 'admin_charges', food: 'feeding' }

  const handleConfirmExpensesImport = async () => {
    const problems: string[] = []
    const tripIds: Record<string, number | null> = {}
    let created = 0
    for (const expense of expensesPreview) {
      const typed = expense.expense_type.trim().toLowerCase().replace(/[\s&]+/g, '_')
      const type = TYPE_ALIASES[typed] ?? typed
      if (!(expense.trip_number in tripIds)) {
        const found = await logisticsApi.getTrips({ trip_number: expense.trip_number }).catch(() => null)
        tripIds[expense.trip_number] = found?.results?.[0]?.id ?? null
      }
      const tripId = tripIds[expense.trip_number]
      if (!tripId) {
        problems.push(`Row ${expense.row}: trip "${expense.trip_number}" not found`)
        continue
      }
      if (!EXPENSE_TYPES.includes(type)) {
        problems.push(`Row ${expense.row}: expense type "${expense.expense_type}" should be Fuelling, Feeding, Admin charges or Other`)
        continue
      }
      try {
        await logisticsApi.createTripExpense({
          trip: tripId,
          expense_type: type,
          amount: expense.amount.toString(),
          description: expense.description || '',
          receipt_number: expense.receipt_number || '',
          date: expense.expense_date,
        } as any)
        created++
      } catch (error: any) {
        problems.push(`Row ${expense.row}: ${error.message || 'could not be saved'}`)
      }
    }

    // Refresh trips data to show updated totals
    queryClient.invalidateQueries({ queryKey: ['trips'] })
    if (problems.length) {
      addToast({
        type: created ? 'warning' : 'error',
        title: created ? `Imported ${created} of ${expensesPreview.length} expenses` : 'Import failed',
        message: problems.slice(0, 5).join(' • ') + (problems.length > 5 ? ` • and ${problems.length - 5} more` : ''),
      })
      return
    }
    addToast({ type: 'success', title: 'Success', message: `Successfully imported ${created} expense(s)!` })
    setImportExpensesDialogOpen(false)
    setExpensesPreview([])
    setExpensesFile(null)
  }

  const handleDownloadExpensesTemplate = () => {
    const csvContent = `Trip Number,Expense Type,Amount,Description,Receipt Number,Expense Date
TRP-2024-001,Fuelling,1500000,Diesel Lagos to Kano,RCT-001,2024-04-15
TRP-2024-001,Feeding,50000,Driver feeding,RCT-002,2024-04-15
TRP-2024-001,Admin charges,80000,Loading and park charges,RCT-003,2024-04-15
TRP-2024-001,Other,40000,Union levy,RCT-004,2024-04-15
TRP-2024-002,Fuelling,1200000,Diesel Warri to Niger,RCT-005,2024-04-10`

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
            <p className="text-sm text-slate-600 mt-1">Haulage trips and what each earned: {fp.label}</p>
            <div className="mt-3"><FleetPeriodBar fp={fp} /></div>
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
                  <p className="text-2xl font-bold text-slate-900 mt-1">{totalTrips.toLocaleString()}</p>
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
                  <p className="text-xs font-medium text-slate-600">Trip expenses</p>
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
                  <p className="text-xs font-medium text-slate-600">After trip costs</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {formatCurrency(totalProfit).replace('.00', '')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Repairs and salaries are in the <a href="/logistics/reports" className="underline">P&amp;L</a></p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AYM-SHAFA's account: delivered trips charged, their payments, what they still owe */}
        {tripsSummary?.aym_shafa_account && (
          <Card className="border-amber-200 bg-amber-50/40">
            <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-slate-900">AYM-SHAFA account</p>
                <p className="text-xs text-slate-500">Trips charged to AYM-SHAFA in the system as they are delivered, and what was paid against them. Trips loaded from the haulage workbooks are in Total Revenue, not here.</p>
              </div>
              <div className="flex gap-8 text-right">
                <div><p className="text-xs text-slate-500">Charged</p><p className="font-semibold">{formatCurrency(amount(tripsSummary.aym_shafa_account.charged))}</p></div>
                <div><p className="text-xs text-slate-500">Paid</p><p className="font-semibold text-green-700">{formatCurrency(amount(tripsSummary.aym_shafa_account.paid))}</p></div>
                <div><p className="text-xs text-slate-500">Owed</p><p className="text-lg font-bold text-[#780E20]">{formatCurrency(amount(tripsSummary.aym_shafa_account.owed))}</p></div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Company Breakdown */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <CardTitle className="text-lg">Company Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Bayscom Energy */}
              <div className="p-4 border border-[#780E20]/15 rounded-lg bg-[#780E20]/[0.03]">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-[#780E20] rounded-lg flex items-center justify-center">
                    <Truck className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">Bayscom Energy</h3>
                    <p className="text-xs text-slate-600">{bayscomTripCount.toLocaleString()} trips</p>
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
                  <div className="pt-2 border-t border-[#780E20]/15">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700">After trip costs</span>
                      <span className="text-lg font-bold text-green-600">
                        {formatCurrency(bayscomProfit).replace('.00', '')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* AYM-SHAFA */}
              <div className="p-4 border border-[#D6892E]/25 rounded-lg bg-[#D6892E]/[0.05]">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-[#D6892E] rounded-lg flex items-center justify-center">
                    <Truck className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">AYM-SHAFA</h3>
                    <p className="text-xs text-slate-600">{shafaTripCount.toLocaleString()} trips</p>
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
                  <div className="pt-2 border-t border-[#D6892E]/25">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700">After trip costs</span>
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
                    <SelectItem value="AYM-SHAFA">AYM-SHAFA</SelectItem>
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
                  <TableHead>After trip costs</TableHead>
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
                          {trip.product_name || trip.product_code}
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
            {tripCount > 0 && (
              <div className="flex items-center justify-between pt-4 text-sm text-slate-600">
                <span>
                  Showing {((page - 1) * TRIPS_PAGE_SIZE + 1).toLocaleString()}–
                  {Math.min(page * TRIPS_PAGE_SIZE, tripCount).toLocaleString()} of {tripCount.toLocaleString()} trips
                  {isFetching && <Loader2 className="inline w-3 h-3 ml-2 animate-spin" />}
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </Button>
                  <span>Page {page} of {pageCount}</span>
                  <Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage(p => p + 1)}>
                    Next <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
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
                  <Select value={form.vehicle} onValueChange={handleVehicleChange}>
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
                      {productsList.length === 0 ? (
                        <div className="p-2 text-xs text-slate-500">No products found.</div>
                      ) : (
                        productsList.map((product) => (
                          <SelectItem key={product.id} value={product.id.toString()}>
                            {product.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Company <span className="text-red-500">*</span>
                </label>
                <Select
                  value={form.business_entity}
                  onValueChange={(v) => setForm({ ...form, business_entity: v as 'BAYSCOM' | 'AYM-SHAFA' })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select company" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AYM-SHAFA">AYM-SHAFA Holdings</SelectItem>
                    <SelectItem value="BAYSCOM">Bayscom Energy</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500 mt-1">Bayscom when Bayscom uses the truck, AYM-SHAFA when they do</p>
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
                    Volume (litres) <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    placeholder="45000"
                    value={form.volume_liters || ''}
                    onChange={(e) => setForm({ ...form, volume_liters: parseFloat(e.target.value) || 0 })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rate (₦ per litre) <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    step="any"
                    placeholder="61"
                    value={form.rate_per_liter}
                    onChange={(e) => setForm({ ...form, rate_per_liter: e.target.value })}
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    {form.volume_liters && form.rate_per_liter
                      ? `Trip income ₦${(form.volume_liters * parseFloat(form.rate_per_liter)).toLocaleString()}`
                      : 'Filled from the route rate when one is set up'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">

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
                    Driver <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.driver} onValueChange={(v) => setForm({ ...form, driver: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select driver" />
                    </SelectTrigger>
                    <SelectContent>
                      {driversList.length === 0 ? (
                        <div className="p-2 text-xs text-slate-500">No drivers yet. Add one on the Fleet Management page.</div>
                      ) : (
                        driversList.map((driver) => (
                          <SelectItem key={driver.id} value={driver.id.toString()}>
                            {driver.name}{driver.assigned_plates.length ? `: ${driver.assigned_plates.join(', ')}` : ''}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500 mt-1">Defaults to the truck's assigned driver</p>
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
