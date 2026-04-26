'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useStation } from '@/contexts/StationContext'
import {
  Fuel,
  Flame,
  Droplets,
  Plus,
  Calendar,
  Package,
  TrendingUp,
  ShoppingCart,
  AlertTriangle,
  Edit,
  Trash2,
  Cylinder,
} from 'lucide-react'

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
  { value: 'cylinder_6kg', label: 'Cylinder 6kg', category: 'cylinders' },
  { value: 'cylinder_12.5kg', label: 'Cylinder 12.5kg', category: 'cylinders' },
  { value: 'cylinder_50kg', label: 'Cylinder 50kg', category: 'cylinders' },
  { value: 'hose', label: 'LPG Hose', category: 'equipment' },
  { value: 'regulator', label: 'Gas Regulator', category: 'equipment' },
  { value: 'burner', label: 'Gas Burner', category: 'equipment' },
  { value: 'valve', label: 'Cylinder Valve', category: 'parts' },
  { value: 'clip', label: 'Hose Clip', category: 'parts' },
]

interface AccessoryItem {
  id: string
  type: string
  currentStock: number
  minStock: number
  reorderLevel: number
  unitPrice: number
  lastRestocked?: string
}

interface AccessoryTransaction {
  id: string
  date: string
  time: string
  type: string
  transactionType: 'sale' | 'return' | 'restock'
  quantity: number
  unitPrice: number
  totalAmount: number
  customerName?: string
  depositAmount?: number
  remarks?: string
  recordedBy: string
}

// Mock data for accessories inventory
const mockInventory: AccessoryItem[] = [
  {
    id: '1',
    type: 'cylinder_6kg',
    currentStock: 45,
    minStock: 20,
    reorderLevel: 30,
    unitPrice: 12500,
    lastRestocked: '2026-04-20',
  },
  {
    id: '2',
    type: 'cylinder_12.5kg',
    currentStock: 28,
    minStock: 15,
    reorderLevel: 20,
    unitPrice: 18000,
    lastRestocked: '2026-04-22',
  },
  {
    id: '3',
    type: 'cylinder_50kg',
    currentStock: 8,
    minStock: 5,
    reorderLevel: 10,
    unitPrice: 45000,
    lastRestocked: '2026-04-18',
  },
  {
    id: '4',
    type: 'hose',
    currentStock: 62,
    minStock: 30,
    reorderLevel: 40,
    unitPrice: 2500,
    lastRestocked: '2026-04-25',
  },
  {
    id: '5',
    type: 'regulator',
    currentStock: 15,
    minStock: 20,
    reorderLevel: 30,
    unitPrice: 3500,
    lastRestocked: '2026-04-15',
  },
  {
    id: '6',
    type: 'burner',
    currentStock: 18,
    minStock: 10,
    reorderLevel: 15,
    unitPrice: 8500,
    lastRestocked: '2026-04-23',
  },
]

// Mock transaction data
const mockTransactions: AccessoryTransaction[] = [
  {
    id: '1',
    date: '2026-04-25',
    time: '10:30',
    type: 'cylinder_6kg',
    transactionType: 'sale',
    quantity: 3,
    unitPrice: 12500,
    totalAmount: 37500,
    customerName: 'Mrs. Adeyemi',
    depositAmount: 15000,
    recordedBy: 'John Doe',
  },
  {
    id: '2',
    date: '2026-04-25',
    time: '14:20',
    type: 'hose',
    transactionType: 'sale',
    quantity: 5,
    unitPrice: 2500,
    totalAmount: 12500,
    customerName: 'Mr. Johnson',
    recordedBy: 'Jane Smith',
  },
  {
    id: '3',
    date: '2026-04-26',
    time: '09:15',
    type: 'cylinder_12.5kg',
    transactionType: 'return',
    quantity: 2,
    unitPrice: 18000,
    totalAmount: 36000,
    customerName: 'ABC Restaurant',
    depositAmount: 8000,
    remarks: 'Cylinder exchange',
    recordedBy: 'John Doe',
  },
  {
    id: '4',
    date: '2026-04-26',
    time: '11:45',
    type: 'regulator',
    transactionType: 'sale',
    quantity: 4,
    unitPrice: 3500,
    totalAmount: 14000,
    customerName: 'XYZ Ventures',
    recordedBy: 'Jane Smith',
  },
]

export default function AccessoriesPage() {
  const params = useParams()
  const { getStationByCode } = useStation()
  const [showForm, setShowForm] = useState(false)
  const [inventory, setInventory] = useState<AccessoryItem[]>(mockInventory)
  const [transactions, setTransactions] = useState<AccessoryTransaction[]>(mockTransactions)

  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const station = getStationByCode(stationCode)
  const FuelIcon = FUEL_ICONS[fuelType.toLowerCase()] || Fuel
  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const fuelColor = FUEL_COLORS[fuelType.toLowerCase()] || 'from-gray-600 to-gray-700'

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

  const lowStockItems = inventory.filter(item => item.currentStock < item.reorderLevel).length
  const totalInventoryValue = inventory.reduce((sum, item) => sum + (item.currentStock * item.unitPrice), 0)
  const todaysSales = transactions
    .filter(t => t.date === new Date().toISOString().split('T')[0] && t.transactionType === 'sale')
    .reduce((sum, t) => sum + t.totalAmount, 0)
  const totalItems = inventory.reduce((sum, item) => sum + item.currentStock, 0)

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
              <form className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date
                  </label>
                  <input
                    type="date"
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Time
                  </label>
                  <input
                    type="time"
                    defaultValue={new Date().toTimeString().slice(0, 5)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Accessory Type
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select accessory</option>
                    {ACCESSORY_TYPES.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Transaction Type
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select type</option>
                    <option value="sale">Sale</option>
                    <option value="return">Return/Exchange</option>
                    <option value="restock">Restock</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quantity
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unit Price (₦)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Customer Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Enter customer name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Deposit Amount (₦)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">For cylinder deposits</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Remarks (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Add any additional notes"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    Save Transaction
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
                  {inventory.map((item) => {
                    const accessoryType = ACCESSORY_TYPES.find(t => t.value === item.type)
                    const isLowStock = item.currentStock < item.reorderLevel
                    const totalValue = item.currentStock * item.unitPrice

                    return (
                      <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm font-medium text-gray-900">
                          {accessoryType?.label || item.type}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          {item.currentStock}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600 text-right">
                          {item.minStock}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          ₦{item.unitPrice.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                          ₦{totalValue.toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={isLowStock ? 'destructive' : 'default'}
                          >
                            {isLowStock ? (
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
                          {item.lastRestocked || '-'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button className="p-1 hover:bg-gray-200 rounded">
                              <Edit className="w-4 h-4 text-gray-600" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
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
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Customer</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-gray-500">
                        No transactions found
                      </td>
                    </tr>
                  ) : (
                    transactions.map((transaction) => {
                      const accessoryType = ACCESSORY_TYPES.find(t => t.value === transaction.type)

                      return (
                        <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div>{transaction.date}</div>
                            <div className="text-xs text-gray-500">{transaction.time}</div>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900">
                            {accessoryType?.label || transaction.type}
                          </td>
                          <td className="py-3 px-4">
                            <Badge
                              variant={
                                transaction.transactionType === 'sale' ? 'default' :
                                transaction.transactionType === 'return' ? 'secondary' : 'default'
                              }
                              className="capitalize"
                            >
                              {transaction.transactionType}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">
                            {transaction.quantity}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">
                            ₦{transaction.unitPrice.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm font-medium text-green-600 text-right">
                            ₦{transaction.totalAmount.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div>{transaction.customerName || '-'}</div>
                            {transaction.depositAmount && (
                              <div className="text-xs text-gray-500">
                                Deposit: ₦{transaction.depositAmount.toLocaleString()}
                              </div>
                            )}
                            {transaction.remarks && (
                              <div className="text-xs text-gray-500 italic">{transaction.remarks}</div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button className="p-1 hover:bg-gray-200 rounded">
                                <Edit className="w-4 h-4 text-gray-600" />
                              </button>
                              <button className="p-1 hover:bg-red-100 rounded">
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
