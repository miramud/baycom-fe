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
} from 'lucide-react'
import { toast } from 'sonner'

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
  const [showForm, setShowForm] = useState(false)
  const [editingItem, setEditingItem] = useState<AccessoryItem | null>(null)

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

  const inventory = itemsData?.results || []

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

  // Create transaction mutation
  const createTransactionMutation = useMutation({
    mutationFn: (data: Partial<AccessoryTransaction>) => stationApi.createAccessoryTransaction(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accessory-items'] })
      queryClient.invalidateQueries({ queryKey: ['accessory-transactions'] })
      toast.success('Transaction recorded successfully')
      setShowForm(false)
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
    return transactions
      .filter(t => t.date === today && t.transaction_type === 'sale')
      .reduce((sum, t) => sum + parseFloat(t.total_amount), 0)
  }, [transactions])

  const totalItems = useMemo(() => {
    return inventory.reduce((sum, item) => sum + item.current_stock, 0)
  }, [inventory])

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
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4 mr-2" />
            New Transaction
          </Button>
        </div>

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
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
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
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEditItem(item)}
                                className="p-1 hover:bg-gray-200 rounded"
                              >
                                <Edit className="w-4 h-4 text-gray-600" />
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
                    {transactions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-8 text-gray-500">
                          No transactions found
                        </td>
                      </tr>
                    ) : (
                      transactions.map((transaction) => (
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
      </div>
    </AppLayout>
  )
}
