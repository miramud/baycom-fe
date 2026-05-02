'use client'

import { useState, useMemo } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useStation } from '@/contexts/StationContext'
import stationApi, { type AccessoryItem, type AccessoryTransaction } from '@/lib/station-api'
import {
  Fuel,
  Flame,
  Droplets,
  Plus,
  Package,
  TrendingUp,
  ShoppingCart,
  AlertTriangle,
  Edit,
  Trash2,
  Loader2,
  Warehouse,
  Receipt,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Calendar,
  ChevronDown,
  PackagePlus,
  ClipboardCheck,
  TruckIcon,
} from 'lucide-react'
import { toast } from 'sonner'

interface AccessoryLodgement {
  id: string
  date: string
  amount: number
  tellerId: string
  bankName: string
  dateOfDeposit?: string
  remarks?: string
  status: 'verified' | 'pending' | 'rejected'
}

const FUEL_ICONS: Record<string, any> = {
  pms: Fuel,
  ago: Fuel,
  lpg: Flame,
  dpk: Droplets,
}

const FUEL_NAMES: Record<string, string> = {
  pms: 'PMS (Petrol)',
  ago: 'AGO (Diesel)',
  lpg: 'LPG (Gas)',
  dpk: 'DPK (Kerosene)',
}

const FUEL_COLORS: Record<string, string> = {
  pms: 'from-[#164E20] to-[#1a5f28]',
  ago: 'from-[#D6892E] to-[#c47a24]',
  lpg: 'from-[#3b82f6] to-[#2563eb]',
  dpk: 'from-[#780E20] to-[#9a1a30]',
}

const ACCESSORY_TYPES = [
  { value: 'cylinder_6kg', label: '6kg Cylinder' },
  { value: 'cylinder_12.5kg', label: '12.5kg Cylinder' },
  { value: 'cylinder_50kg', label: '50kg Cylinder' },
  { value: 'hose', label: 'LPG Hose' },
  { value: 'regulator', label: 'Gas Regulator' },
  { value: 'burner', label: 'Gas Burner' },
  { value: 'valve', label: 'Cylinder Valve' },
  { value: 'clip', label: 'Hose Clip' },
  { value: 'nozzle', label: 'Filling Nozzle' },
  { value: 'adapter', label: 'Gas Adapter' },
]

export default function AccessoriesPage() {
  const params = useParams()
  const queryClient = useQueryClient()
  const { getStationByCode } = useStation()
  const [activeTab, setActiveTab] = useState<'inventory' | 'sales' | 'lodgements'>('inventory')
  const [showForm, setShowForm] = useState(false)
  const [editingItem, setEditingItem] = useState<AccessoryItem | null>(null)
  const [salesDateFilter, setSalesDateFilter] = useState(new Date().toISOString().split('T')[0])
  const [lodgementsDateFilter, setLodgementsDateFilter] = useState(new Date().toISOString().split('T')[0])
  const [inventoryAction, setInventoryAction] = useState<'add' | 'reconcile' | 'receive' | null>(null)
  const [selectedItemForAction, setSelectedItemForAction] = useState<AccessoryItem | null>(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const station = getStationByCode(stationCode)
  const FuelIcon = FUEL_ICONS[fuelType.toLowerCase()] || Fuel
  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const fuelColor = FUEL_COLORS[fuelType.toLowerCase()] || 'from-gray-600 to-gray-700'

  // Get station details to get station ID
  const { data: stationsData } = useQuery({
    queryKey: ['stations', stationCode],
    queryFn: () => stationApi.getStations({ station_code: stationCode }),
  })

  const stationId = stationsData?.results?.[0]?.id

  // Get accessory items
  const { data: itemsData, isLoading: itemsLoading } = useQuery({
    queryKey: ['accessory-items', stationId],
    queryFn: () => stationApi.getAccessoryItems({ station: stationId }),
    enabled: !!stationId,
  })

  // Generate mock inventory data
  const generateMockInventory = (): AccessoryItem[] => {
    const mockItems: AccessoryItem[] = [
      {
        id: 1,
        station: stationId || 1,
        station_code: stationCode,
        item_type: 'cylinder_6kg',
        item_type_display: '6kg Cylinder',
        current_stock: 45,
        min_stock: 10,
        reorder_level: 20,
        unit_price: '8500.00',
        inventory_value: '382500.00',
        is_low_stock: false,
        last_restocked: '2025-04-28',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 2,
        station: stationId || 1,
        station_code: stationCode,
        item_type: 'cylinder_12.5kg',
        item_type_display: '12.5kg Cylinder',
        current_stock: 28,
        min_stock: 10,
        reorder_level: 15,
        unit_price: '18000.00',
        inventory_value: '504000.00',
        is_low_stock: false,
        last_restocked: '2025-04-25',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 3,
        station: stationId || 1,
        station_code: stationCode,
        item_type: 'hose',
        item_type_display: 'LPG Hose',
        current_stock: 8,
        min_stock: 10,
        reorder_level: 15,
        unit_price: '2500.00',
        inventory_value: '20000.00',
        is_low_stock: true,
        last_restocked: '2025-04-20',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 4,
        station: stationId || 1,
        station_code: stationCode,
        item_type: 'regulator',
        item_type_display: 'Gas Regulator',
        current_stock: 15,
        min_stock: 8,
        reorder_level: 12,
        unit_price: '3500.00',
        inventory_value: '52500.00',
        is_low_stock: false,
        last_restocked: '2025-04-22',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 5,
        station: stationId || 1,
        station_code: stationCode,
        item_type: 'burner',
        item_type_display: 'Gas Burner',
        current_stock: 12,
        min_stock: 5,
        reorder_level: 10,
        unit_price: '4500.00',
        inventory_value: '54000.00',
        is_low_stock: false,
        last_restocked: '2025-04-15',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]
    return mockItems
  }

  const inventory = itemsData?.results?.length ? itemsData.results : generateMockInventory()

  // Get accessory transactions
  const { data: transactionsData, isLoading: transactionsLoading } = useQuery({
    queryKey: ['accessory-transactions', stationId],
    queryFn: () => stationApi.getAccessoryTransactions({
      accessory_item__station: stationId,
      ordering: '-date,-time',
      page_size: 50,
    }),
    enabled: !!stationId,
  })

  const transactions = transactionsData?.results || []

  // Generate mock sales data
  const generateMockSales = () => {
    const mockSales: AccessoryTransaction[] = []
    const today = new Date()

    // Sample products with realistic prices
    const products = [
      { id: 1, name: '6kg Cylinder', price: 8500 },
      { id: 2, name: '12.5kg Cylinder', price: 18000 },
      { id: 3, name: 'LPG Hose', price: 2500 },
      { id: 4, name: 'Gas Regulator', price: 3500 },
      { id: 5, name: 'Gas Burner', price: 4500 },
    ]

    // Generate sales for last 7 days
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const date = new Date(today)
      date.setDate(today.getDate() - dayOffset)
      const dateStr = date.toISOString().split('T')[0]

      // 3-8 sales per day
      const numSales = Math.floor(Math.random() * 6) + 3

      for (let i = 0; i < numSales; i++) {
        const product = products[Math.floor(Math.random() * products.length)]
        const quantity = Math.floor(Math.random() * 3) + 1
        const unitPrice = product.price.toString()
        const totalAmount = (product.price * quantity).toString()
        const hour = Math.floor(Math.random() * 10) + 8 // 8am - 6pm
        const minute = Math.floor(Math.random() * 60)

        mockSales.push({
          id: mockSales.length + 1,
          accessory_item: product.id,
          accessory_item_type: product.name,
          station_code: stationCode,
          date: dateStr,
          time: `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`,
          transaction_type: 'sale',
          transaction_type_display: 'Sale',
          quantity,
          unit_price: unitPrice,
          deposit_amount: product.name.includes('Cylinder') ? '5000' : '0',
          total_amount: totalAmount,
          remarks: '',
          recorded_by: 1,
          recorded_by_name: 'Admin',
          created_at: new Date().toISOString(),
        })
      }
    }

    return mockSales.sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date)
      if (dateCompare !== 0) return dateCompare
      return b.time.localeCompare(a.time)
    })
  }

  // Generate mock lodgements
  const generateMockLodgements = () => {
    const today = new Date().toISOString().split('T')[0]
    const todaySales = mockSalesData.filter(s => s.date === today)
    const totalSales = todaySales.reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0)

    // Generate 2-3 lodgements totaling ~97% of sales
    const lodgements: AccessoryLodgement[] = [
      {
        id: '1',
        date: today,
        amount: Math.round(totalSales * 0.45),
        tellerId: 'POS',
        bankName: 'TAJ',
        dateOfDeposit: today,
        status: 'verified' as const,
        remarks: '',
      },
      {
        id: '2',
        date: today,
        amount: Math.round(totalSales * 0.35),
        tellerId: 'CASH',
        bankName: 'FIRST',
        dateOfDeposit: today,
        status: 'verified' as const,
        remarks: '',
      },
      {
        id: '3',
        date: today,
        amount: Math.round(totalSales * 0.17),
        tellerId: 'TRANSFER',
        bankName: 'UBA',
        dateOfDeposit: today,
        status: 'pending' as const,
        remarks: 'Pending verification',
      },
    ]

    return lodgements
  }

  const mockSalesData = transactions.length > 0 ? transactions : generateMockSales()
  const mockLodgementsData = generateMockLodgements()

  // Create item mutation
  const createItemMutation = useMutation({
    mutationFn: (data: Partial<AccessoryItem>) => stationApi.createAccessoryItem(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accessory-items'] })
      toast.success('Accessory item added successfully')
      setInventoryAction(null)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to add accessory item')
    },
  })

  // Create transaction mutation
  const createTransactionMutation = useMutation({
    mutationFn: (data: Partial<AccessoryTransaction>) => stationApi.createAccessoryTransaction(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accessory-items'] })
      queryClient.invalidateQueries({ queryKey: ['accessory-transactions'] })
      toast.success('Transaction recorded successfully')
      setShowForm(false)
      setInventoryAction(null)
      setSelectedItemForAction(null)
    },
    onError: (error: any) => {
      toast.error(error.detail || error.quantity?.[0] || 'Failed to record transaction')
    },
  })

  // Update item mutation
  const updateItemMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<AccessoryItem> }) =>
      stationApi.updateAccessoryItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accessory-items'] })
      toast.success('Item updated successfully')
      setEditingItem(null)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to update item')
    },
  })

  const lowStockItems = useMemo(() => {
    return inventory.filter(item => item.is_low_stock).length
  }, [inventory])

  const totalInventoryValue = useMemo(() => {
    return inventory.reduce((sum, item) => sum + parseFloat(item.inventory_value), 0)
  }, [inventory])

  const todaysSales = useMemo(() => {
    const today = new Date().toISOString().split('T')[0]
    return mockSalesData
      .filter(t => t.date === today && t.transaction_type === 'sale')
      .reduce((sum, t) => sum + parseFloat(t.total_amount), 0)
  }, [mockSalesData])

  const filteredSales = useMemo(() => {
    return mockSalesData.filter(s => s.date === salesDateFilter && s.transaction_type === 'sale')
  }, [mockSalesData, salesDateFilter])

  const salesSummary = useMemo(() => {
    const totalRevenue = filteredSales.reduce((sum, s) => sum + parseFloat(s.total_amount), 0)
    const totalQuantity = filteredSales.reduce((sum, s) => sum + s.quantity, 0)
    return { totalRevenue, totalQuantity, totalTransactions: filteredSales.length }
  }, [filteredSales])

  const todayLodgements = useMemo(() => {
    return mockLodgementsData.filter(l => l.date === lodgementsDateFilter)
  }, [mockLodgementsData, lodgementsDateFilter])

  const lodgementsSummary = useMemo(() => {
    const totalLodged = todayLodgements.reduce((sum, l) => sum + l.amount, 0)
    const totalSalesForDate = mockSalesData
      .filter(s => s.date === lodgementsDateFilter && s.transaction_type === 'sale')
      .reduce((sum, s) => sum + parseFloat(s.total_amount), 0)
    const variance = totalSalesForDate - totalLodged
    const variancePercentage = totalSalesForDate > 0 ? (Math.abs(variance) / totalSalesForDate) * 100 : 0
    const isReconciled = Math.abs(variancePercentage) < 3

    return { totalLodged, totalSalesForDate, variance, variancePercentage, isReconciled }
  }, [todayLodgements, mockSalesData, lodgementsDateFilter])

  const totalItems = useMemo(() => {
    return inventory.reduce((sum, item) => sum + item.current_stock, 0)
  }, [inventory])

  const handleAddNewItem = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    const data = {
      station: stationId,
      item_type: formData.get('item_type') as string,
      current_stock: parseInt(formData.get('current_stock') as string),
      min_stock: parseInt(formData.get('min_stock') as string),
      reorder_level: parseInt(formData.get('reorder_level') as string),
      unit_price: formData.get('unit_price') as string,
    }

    createItemMutation.mutate(data)
  }

  const handleReconcileStock = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedItemForAction) return

    const formData = new FormData(e.currentTarget)
    const systemStock = selectedItemForAction.current_stock
    const physicalStock = parseInt(formData.get('physical_stock') as string)
    const difference = physicalStock - systemStock

    if (difference === 0) {
      toast.info('No discrepancy found. Stock matches system records.')
      setInventoryAction(null)
      setSelectedItemForAction(null)
      return
    }

    // Create a reconciliation transaction (damage if negative, restock if positive)
    const data = {
      accessory_item: selectedItemForAction.id,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().slice(0, 5),
      transaction_type: (difference < 0 ? 'damage' : 'restock') as 'damage' | 'restock',
      quantity: Math.abs(difference),
      unit_price: selectedItemForAction.unit_price,
      remarks: `Stock reconciliation: System=${systemStock}, Physical=${physicalStock}, ${difference < 0 ? 'Shortage' : 'Excess'}=${Math.abs(difference)}`,
      recorded_by: 1,
    }

    createTransactionMutation.mutate(data)
  }

  const handleReceiveStock = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedItemForAction) return

    const formData = new FormData(e.currentTarget)

    const data = {
      accessory_item: selectedItemForAction.id,
      date: formData.get('date') as string,
      time: formData.get('time') as string,
      transaction_type: 'restock' as const,
      quantity: parseInt(formData.get('quantity') as string),
      unit_price: formData.get('unit_price') as string,
      remarks: formData.get('remarks') as string || 'Stock received',
      recorded_by: 1,
    }

    createTransactionMutation.mutate(data)
  }

  const handleSubmitTransaction = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    const data = {
      accessory_item: parseInt(formData.get('accessory_item') as string),
      date: formData.get('date') as string,
      time: formData.get('time') as string,
      transaction_type: formData.get('transaction_type') as 'sale' | 'return' | 'restock' | 'damage',
      quantity: parseInt(formData.get('quantity') as string),
      unit_price: formData.get('unit_price') as string,
      deposit_amount: formData.get('deposit_amount') as string || '0',
      remarks: formData.get('remarks') as string,
      recorded_by: 1, // TODO: Get from auth context
    }

    createTransactionMutation.mutate(data)
  }

  const handleEditItem = (item: AccessoryItem) => {
    setEditingItem(item)
  }

  const handleUpdateItem = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editingItem) return

    const formData = new FormData(e.currentTarget)

    const data = {
      current_stock: parseInt(formData.get('current_stock') as string),
      min_stock: parseInt(formData.get('min_stock') as string),
      reorder_level: parseInt(formData.get('reorder_level') as string),
      unit_price: formData.get('unit_price') as string,
    }

    updateItemMutation.mutate({ id: editingItem.id, data })
  }

  if (!station) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900">Station Not Found</h2>
          <p className="text-gray-600 mt-2">The station could not be found.</p>
        </div>
      </AppLayout>
    )
  }

  // Only show accessories page for LPG
  if (fuelType.toLowerCase() !== 'lpg') {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900">Not Applicable</h2>
          <p className="text-gray-600 mt-2">Accessories inventory is only available for LPG operations.</p>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-lg bg-gradient-to-r ${fuelColor}`}>
              <FuelIcon className="w-8 h-8 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold text-gray-900">LPG Accessories</h1>
              </div>
              <p className="text-gray-600 mt-1">
                {station.name} • {fuelName}
              </p>
            </div>
          </div>
          {activeTab === 'inventory' ? (
            <div className="relative">
              <Button onClick={() => setDropdownOpen(!dropdownOpen)}>
                <Plus className="w-4 h-4 mr-2" />
                Inventory Actions
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
              {dropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg border border-gray-200 z-20">
                    <div className="py-1">
                      <button
                        onClick={() => {
                          setInventoryAction('add')
                          setDropdownOpen(false)
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                      >
                        <PackagePlus className="w-4 h-4" />
                        Add New Item
                      </button>
                      <button
                        onClick={() => {
                          setInventoryAction('reconcile')
                          setDropdownOpen(false)
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                      >
                        <ClipboardCheck className="w-4 h-4" />
                        Reconcile Stock
                      </button>
                      <button
                        onClick={() => {
                          setInventoryAction('receive')
                          setDropdownOpen(false)
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                      >
                        <TruckIcon className="w-4 h-4" />
                        Receive Stock
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Button onClick={() => setShowForm(!showForm)}>
              <Plus className="w-4 h-4 mr-2" />
              {activeTab === 'sales' ? 'New Sale' : 'New Lodgement'}
            </Button>
          )}
        </div>

        {/* Tabs */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-2">
              <Button
                variant={activeTab === 'inventory' ? 'default' : 'outline'}
                onClick={() => setActiveTab('inventory')}
                className="flex-1 sm:flex-initial"
              >
                <Warehouse className="w-4 h-4 mr-2" />
                Inventory
              </Button>
              <Button
                variant={activeTab === 'sales' ? 'default' : 'outline'}
                onClick={() => setActiveTab('sales')}
                className="flex-1 sm:flex-initial"
              >
                <Receipt className="w-4 h-4 mr-2" />
                Sales
              </Button>
              <Button
                variant={activeTab === 'lodgements' ? 'default' : 'outline'}
                onClick={() => setActiveTab('lodgements')}
                className="flex-1 sm:flex-initial"
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Lodgements
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Items</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {totalItems}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Package className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Inventory Value</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{totalInventoryValue.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Today&apos;s Sales</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{todaysSales.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                  <ShoppingCart className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Low Stock</p>
                  <p className="text-2xl font-bold text-red-600 mt-1">
                    {lowStockItems}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Add New Item Form */}
        {inventoryAction === 'add' && (
          <Card>
            <CardHeader>
              <CardTitle>Add New Accessory Item</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddNewItem} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Item Type
                  </label>
                  <select
                    name="item_type"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select item type</option>
                    {ACCESSORY_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Initial Stock Quantity
                  </label>
                  <input
                    type="number"
                    name="current_stock"
                    min="0"
                    defaultValue="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Minimum Stock Level
                  </label>
                  <input
                    type="number"
                    name="min_stock"
                    min="0"
                    defaultValue="5"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reorder Level
                  </label>
                  <input
                    type="number"
                    name="reorder_level"
                    min="0"
                    defaultValue="10"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unit Price (₦)
                  </label>
                  <input
                    type="number"
                    name="unit_price"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setInventoryAction(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createItemMutation.isPending}>
                    {createItemMutation.isPending && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Add Item
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Reconcile Stock Form */}
        {inventoryAction === 'reconcile' && !selectedItemForAction && (
          <Card>
            <CardHeader>
              <CardTitle>Select Item to Reconcile</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Choose an item from your inventory to reconcile physical stock with system records.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {inventory.map(item => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedItemForAction(item)}
                    className="p-4 border border-gray-300 rounded-lg hover:bg-gray-50 text-left"
                  >
                    <p className="font-medium text-gray-900">{item.item_type_display}</p>
                    <p className="text-sm text-gray-600 mt-1">Current Stock: {item.current_stock}</p>
                  </button>
                ))}
              </div>
              <div className="flex justify-end mt-4">
                <Button variant="outline" onClick={() => setInventoryAction(null)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {inventoryAction === 'reconcile' && selectedItemForAction && (
          <Card>
            <CardHeader>
              <CardTitle>Reconcile Stock: {selectedItemForAction.item_type_display}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleReconcileStock} className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-900">
                    <strong>System Stock:</strong> {selectedItemForAction.current_stock} units
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Physical Stock Count
                  </label>
                  <input
                    type="number"
                    name="physical_stock"
                    min="0"
                    placeholder="Enter actual counted stock"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter the actual physical count. The system will automatically adjust for any discrepancies.
                  </p>
                </div>

                <div className="flex gap-3 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setInventoryAction(null)
                      setSelectedItemForAction(null)
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createTransactionMutation.isPending}>
                    {createTransactionMutation.isPending && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Reconcile
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Receive Stock Form */}
        {inventoryAction === 'receive' && !selectedItemForAction && (
          <Card>
            <CardHeader>
              <CardTitle>Select Item to Receive Stock</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Choose an item to record incoming stock delivery.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {inventory.map(item => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedItemForAction(item)}
                    className="p-4 border border-gray-300 rounded-lg hover:bg-gray-50 text-left"
                  >
                    <p className="font-medium text-gray-900">{item.item_type_display}</p>
                    <p className="text-sm text-gray-600 mt-1">Current Stock: {item.current_stock}</p>
                    {item.is_low_stock && (
                      <Badge variant="destructive" className="mt-2">Low Stock</Badge>
                    )}
                  </button>
                ))}
              </div>
              <div className="flex justify-end mt-4">
                <Button variant="outline" onClick={() => setInventoryAction(null)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {inventoryAction === 'receive' && selectedItemForAction && (
          <Card>
            <CardHeader>
              <CardTitle>Receive Stock: {selectedItemForAction.item_type_display}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleReceiveStock} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date
                  </label>
                  <input
                    type="date"
                    name="date"
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Time
                  </label>
                  <input
                    type="time"
                    name="time"
                    defaultValue={new Date().toTimeString().slice(0, 5)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quantity Received
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    min="1"
                    placeholder="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unit Price (₦)
                  </label>
                  <input
                    type="number"
                    name="unit_price"
                    step="0.01"
                    defaultValue={selectedItemForAction.unit_price}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Remarks (Optional)
                  </label>
                  <textarea
                    name="remarks"
                    rows={2}
                    placeholder="Supplier, delivery note number, etc."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setInventoryAction(null)
                      setSelectedItemForAction(null)
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createTransactionMutation.isPending}>
                    {createTransactionMutation.isPending && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Receive Stock
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Low Stock Alert */}
        {lowStockItems > 0 && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <div>
                  <p className="font-medium text-red-900">Low Stock Alert</p>
                  <p className="text-sm text-red-700 mt-1">
                    {lowStockItems} item(s) below reorder level. Please restock soon.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* New Transaction Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Record Accessory Transaction</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitTransaction} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date
                  </label>
                  <input
                    type="date"
                    name="date"
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Time
                  </label>
                  <input
                    type="time"
                    name="time"
                    defaultValue={new Date().toTimeString().slice(0, 5)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Accessory Item
                  </label>
                  <select
                    name="accessory_item"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select accessory</option>
                    {inventory.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.item_type_display} (Stock: {item.current_stock})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Transaction Type
                  </label>
                  <select
                    name="transaction_type"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select type</option>
                    <option value="sale">Sale</option>
                    <option value="return">Return/Exchange</option>
                    <option value="restock">Restock</option>
                    <option value="damage">Damaged/Write-off</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quantity
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    placeholder="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unit Price (₦)
                  </label>
                  <input
                    type="number"
                    name="unit_price"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Deposit Amount (₦)
                  </label>
                  <input
                    type="number"
                    name="deposit_amount"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">For cylinder deposits/refunds</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Remarks (Optional)
                  </label>
                  <textarea
                    name="remarks"
                    rows={2}
                    placeholder="Add any additional notes"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createTransactionMutation.isPending}>
                    {createTransactionMutation.isPending && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Save Transaction
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Edit Item Modal */}
        {editingItem && (
          <Card>
            <CardHeader>
              <CardTitle>Edit {editingItem.item_type_display}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateItem} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Stock
                  </label>
                  <input
                    type="number"
                    name="current_stock"
                    defaultValue={editingItem.current_stock}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Min Stock
                  </label>
                  <input
                    type="number"
                    name="min_stock"
                    defaultValue={editingItem.min_stock}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reorder Level
                  </label>
                  <input
                    type="number"
                    name="reorder_level"
                    defaultValue={editingItem.reorder_level}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unit Price (₦)
                  </label>
                  <input
                    type="number"
                    name="unit_price"
                    step="0.01"
                    defaultValue={editingItem.unit_price}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setEditingItem(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updateItemMutation.isPending}>
                    {updateItemMutation.isPending && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Update Item
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Inventory Tab Content */}
        {activeTab === 'inventory' && (
          <>
            {/* Inventory Table */}
            <Card>
          <CardHeader>
            <CardTitle>Accessories Inventory</CardTitle>
          </CardHeader>
          <CardContent>
            {itemsLoading ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" />
                <p className="text-gray-500 mt-4">Loading inventory...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Item</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Current Stock</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Min Stock</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Unit Price</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Total Value</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Last Restocked</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-8 text-gray-500">
                          No inventory items found
                        </td>
                      </tr>
                    ) : (
                      inventory.map((item) => (
                        <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm font-medium text-gray-900">
                            {item.item_type_display}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">
                            {item.current_stock}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600 text-right">
                            {item.min_stock}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">
                            ₦{parseFloat(item.unit_price).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                            ₦{parseFloat(item.inventory_value).toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={item.is_low_stock ? 'destructive' : 'default'}>
                              {item.is_low_stock ? (
                                <>
                                  <AlertTriangle className="w-3 h-3 mr-1" />
                                  Low Stock
                                </>
                              ) : (
                                'In Stock'
                              )}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600">
                            {item.last_restocked || '-'}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => {
                                  setSelectedItemForAction(item)
                                  setInventoryAction('reconcile')
                                }}
                                className="p-1 hover:bg-blue-100 rounded text-blue-600"
                                title="Reconcile Stock"
                              >
                                <ClipboardCheck className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedItemForAction(item)
                                  setInventoryAction('receive')
                                }}
                                className="p-1 hover:bg-green-100 rounded text-green-600"
                                title="Receive Stock"
                              >
                                <TruckIcon className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleEditItem(item)}
                                className="p-1 hover:bg-gray-200 rounded text-gray-600"
                                title="Edit Item"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
          </>
        )}

        {/* Sales Tab Content */}
        {activeTab === 'sales' && (
          <>
            {/* Sales Date Filter */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Sales Transactions</h3>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <input
                      type="date"
                      value={salesDateFilter}
                      onChange={(e) => setSalesDateFilter(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Sales Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Revenue</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        ₦{salesSummary.totalRevenue.toLocaleString()}
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Items Sold</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {salesSummary.totalQuantity}
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Package className="w-6 h-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Transactions</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {salesSummary.totalTransactions}
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                      <ShoppingCart className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sales Table */}
            <Card>
              <CardHeader>
                <CardTitle>Sales for {new Date(salesDateFilter).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Time</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Item</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Qty</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Unit Price</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Deposit</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSales.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center py-8 text-gray-500">
                            No sales found for this date
                          </td>
                        </tr>
                      ) : (
                        filteredSales.map((sale) => (
                          <tr key={sale.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-3 px-4 text-sm text-gray-900">
                              {sale.time}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-900">
                              {sale.accessory_item_type}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-900 text-right">
                              {sale.quantity}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-900 text-right">
                              ₦{parseFloat(sale.unit_price).toLocaleString()}
                            </td>
                            <td className="py-3 px-4 text-sm font-medium text-green-600 text-right">
                              ₦{parseFloat(sale.total_amount).toLocaleString()}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-900 text-right">
                              {sale.deposit_amount && parseFloat(sale.deposit_amount) > 0
                                ? `₦${parseFloat(sale.deposit_amount).toLocaleString()}`
                                : '-'}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-600">
                              {sale.remarks || '-'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {filteredSales.length > 0 && (
                      <tfoot>
                        <tr className="border-t-2 border-gray-300 font-semibold">
                          <td colSpan={2} className="py-3 px-4 text-sm text-gray-900">TOTAL</td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">{salesSummary.totalQuantity}</td>
                          <td className="py-3 px-4"></td>
                          <td className="py-3 px-4 text-sm text-green-600 text-right">
                            ₦{salesSummary.totalRevenue.toLocaleString()}
                          </td>
                          <td colSpan={2}></td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                {transactionsLoading ? (
                  <div className="text-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" />
                    <p className="text-gray-500 mt-4">Loading transactions...</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date & Time</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Item</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Qty</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Unit Price</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mockSalesData.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="text-center py-8 text-gray-500">
                              No transactions found
                            </td>
                          </tr>
                        ) : (
                          mockSalesData.slice(0, 50).map((transaction) => (
                            <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                              <td className="py-3 px-4 text-sm text-gray-900">
                                <div>{transaction.date}</div>
                                <div className="text-xs text-gray-500">{transaction.time}</div>
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-900">
                                {transaction.accessory_item_type}
                              </td>
                              <td className="py-3 px-4">
                                <Badge
                                  variant={
                                    transaction.transaction_type === 'sale' ? 'default' :
                                    transaction.transaction_type === 'return' ? 'secondary' : 'default'
                                  }
                                  className="capitalize"
                                >
                                  {transaction.transaction_type_display}
                                </Badge>
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-right">
                                {transaction.quantity}
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-right">
                                ₦{parseFloat(transaction.unit_price).toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-sm font-medium text-green-600 text-right">
                                ₦{parseFloat(transaction.total_amount).toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-900">
                                {transaction.deposit_amount && parseFloat(transaction.deposit_amount) > 0 && (
                                  <div className="text-xs text-gray-700">
                                    Deposit: ₦{parseFloat(transaction.deposit_amount).toLocaleString()}
                                  </div>
                                )}
                                {transaction.remarks && (
                                  <div className="text-xs text-gray-600 italic">{transaction.remarks}</div>
                                )}
                                {!transaction.deposit_amount && !transaction.remarks && '-'}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Lodgements Tab Content */}
        {activeTab === 'lodgements' && (
          <>
            {/* Lodgements Date Filter */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Bank Lodgements</h3>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <input
                      type="date"
                      value={lodgementsDateFilter}
                      onChange={(e) => setLodgementsDateFilter(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Reconciliation Card */}
            <Card className={`${lodgementsSummary.isReconciled ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-4">
                      {lodgementsSummary.isReconciled ? (
                        <>
                          <CheckCircle className="w-6 h-6 text-green-600" />
                          <h3 className="text-lg font-semibold text-green-900">Sales & Lodgements Reconciled</h3>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-6 h-6 text-orange-600" />
                          <h3 className="text-lg font-semibold text-orange-900">Pending Reconciliation</h3>
                        </>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Total Accessory Sales</p>
                        <p className="text-2xl font-bold text-gray-900">₦{lodgementsSummary.totalSalesForDate.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Total Lodgements</p>
                        <p className="text-2xl font-bold text-blue-600">₦{lodgementsSummary.totalLodged.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Variance</p>
                        <p className={`text-2xl font-bold ${lodgementsSummary.variance < 0 ? 'text-red-600' : 'text-orange-600'}`}>
                          {lodgementsSummary.variance >= 0 ? '' : '('}₦{Math.abs(lodgementsSummary.variance).toLocaleString()}{lodgementsSummary.variance < 0 ? ')' : ''}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">
                          {lodgementsSummary.variancePercentage.toFixed(2)}% {lodgementsSummary.variance < 0 ? 'short' : 'over'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Lodgements Table */}
            <Card>
              <CardHeader>
                <CardTitle>Lodgements for {new Date(lodgementsDateFilter).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b-2 border-gray-300">
                        <th className="text-center py-3 px-3 font-semibold text-gray-700 border-r">Date</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-700 border-r">Sales</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-700 border-r">Daily Lodgement</th>
                        <th className="text-center py-3 px-3 font-semibold text-gray-700 border-r">Teller ID</th>
                        <th className="text-center py-3 px-3 font-semibold text-gray-700 border-r">Bank</th>
                        <th className="text-center py-3 px-3 font-semibold text-gray-700 border-r">Date of Deposit</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-700 border-r">Total Lodgement</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-700 border-r">Diff btw Sales and Lodgement</th>
                        <th className="text-left py-3 px-3 font-semibold text-gray-700">Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {todayLodgements.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="text-center py-8 text-gray-500">
                            No lodgements found for this date
                          </td>
                        </tr>
                      ) : (
                        <>
                          <tr className="border-b hover:bg-gray-50">
                            <td className="py-2 px-3 text-center border-r" rowSpan={todayLodgements.length + 1}>
                              {new Date(todayLodgements[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </td>
                            <td className="py-2 px-3 text-right font-semibold border-r" rowSpan={todayLodgements.length + 1}>
                              ₦{lodgementsSummary.totalSalesForDate.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-right border-r">
                              ₦{todayLodgements[0].amount.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-center border-r">
                              {todayLodgements[0].tellerId}
                            </td>
                            <td className="py-2 px-3 text-center border-r">
                              {todayLodgements[0].bankName}
                            </td>
                            <td className="py-2 px-3 text-center border-r">
                              {todayLodgements[0].dateOfDeposit
                                ? new Date(todayLodgements[0].dateOfDeposit).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                                : '-'}
                            </td>
                            <td className="py-2 px-3 text-right font-semibold border-r" rowSpan={todayLodgements.length + 1}>
                              ₦{lodgementsSummary.totalLodged.toLocaleString()}
                            </td>
                            <td className={`py-2 px-3 text-right font-semibold border-r ${lodgementsSummary.variance < 0 ? 'text-red-600' : 'text-orange-600'}`} rowSpan={todayLodgements.length + 1}>
                              {lodgementsSummary.variance >= 0 ? '' : '('}₦{Math.abs(lodgementsSummary.variance).toLocaleString()}{lodgementsSummary.variance < 0 ? ')' : ''}
                            </td>
                            <td className="py-2 px-3 text-left" rowSpan={todayLodgements.length + 1}>
                              {todayLodgements[0].remarks || ''}
                            </td>
                          </tr>
                          {todayLodgements.slice(1).map((lodgement) => (
                            <tr key={lodgement.id} className="border-b hover:bg-gray-50">
                              <td className="py-2 px-3 text-right border-r">
                                ₦{lodgement.amount.toLocaleString()}
                              </td>
                              <td className="py-2 px-3 text-center border-r">
                                {lodgement.tellerId}
                              </td>
                              <td className="py-2 px-3 text-center border-r">
                                {lodgement.bankName}
                              </td>
                              <td className="py-2 px-3 text-center border-r">
                                {lodgement.dateOfDeposit
                                  ? new Date(lodgement.dateOfDeposit).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                                  : '-'}
                              </td>
                            </tr>
                          ))}
                          <tr className="border-b bg-gray-100">
                            <td colSpan={3} className="py-2 px-3 text-sm text-gray-600 italic border-r">
                              Subtotal for {new Date(todayLodgements[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </td>
                            <td className="py-2 px-3 border-r"></td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  )
}
