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
  TrendingUp,
  TrendingDown,
  PackagePlus,
  Edit,
  Trash2,
  ArrowDownCircle,
  ArrowUpCircle,
  RefreshCw,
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

const TRANSACTION_TYPES = [
  { value: 'received', label: 'Stock Received', icon: ArrowDownCircle, color: 'text-green-600' },
  { value: 'sold', label: 'Stock Sold', icon: ArrowUpCircle, color: 'text-blue-600' },
  { value: 'adjusted', label: 'Stock Adjustment', icon: RefreshCw, color: 'text-orange-600' },
  { value: 'transferred', label: 'Stock Transfer', icon: PackagePlus, color: 'text-purple-600' },
]

interface StockTransaction {
  id: string
  date: string
  time: string
  type: 'received' | 'sold' | 'adjusted' | 'transferred'
  description: string
  quantity: number
  runningBalance: number
  referenceNumber?: string
  supplier?: string
  destination?: string
  recordedBy: string
  remarks?: string
}

// Mock data for demonstration
const mockTransactions: StockTransaction[] = [
  {
    id: '1',
    date: '2026-04-25',
    time: '08:00',
    type: 'received',
    description: 'Supply delivery from depot',
    quantity: 10000,
    runningBalance: 15000,
    referenceNumber: 'DEL-2026-001',
    supplier: 'Main Depot Lagos',
    recordedBy: 'John Doe',
  },
  {
    id: '2',
    date: '2026-04-25',
    time: '14:30',
    type: 'sold',
    description: 'Daily pump sales - Morning shift',
    quantity: -1429.8,
    runningBalance: 13570.2,
    referenceNumber: 'SALES-MS-001',
    recordedBy: 'System',
  },
  {
    id: '3',
    date: '2026-04-25',
    time: '22:00',
    type: 'sold',
    description: 'Daily pump sales - Afternoon shift',
    quantity: -1275.5,
    runningBalance: 12294.7,
    referenceNumber: 'SALES-AS-001',
    recordedBy: 'System',
  },
  {
    id: '4',
    date: '2026-04-26',
    time: '09:00',
    type: 'adjusted',
    description: 'Stock reconciliation - meter variance',
    quantity: -50,
    runningBalance: 12244.7,
    referenceNumber: 'ADJ-2026-001',
    recordedBy: 'Manager Smith',
    remarks: 'Dip reading reconciliation',
  },
  {
    id: '5',
    date: '2026-04-26',
    time: '11:30',
    type: 'transferred',
    description: 'Transfer to Yaba branch',
    quantity: -500,
    runningBalance: 11744.7,
    referenceNumber: 'TRF-2026-001',
    destination: 'Yaba Station',
    recordedBy: 'John Doe',
  },
]

export default function StockLedgerPage() {
  const params = useParams()
  const { getStationByCode } = useStation()
  const [showForm, setShowForm] = useState(false)
  const [transactions, setTransactions] = useState<StockTransaction[]>(mockTransactions)
  const [selectedType, setSelectedType] = useState<string>('all')

  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const station = getStationByCode(stationCode)
  const FuelIcon = FUEL_ICONS[fuelType.toLowerCase()] || Fuel
  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const fuelColor = FUEL_COLORS[fuelType.toLowerCase()] || 'from-gray-600 to-gray-700'

  // Determine unit based on fuel type (LPG uses kg, others use liters)
  const unit = fuelType.toLowerCase() === 'lpg' ? 'kg' : 'L'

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

  if (!station.products.includes(fuelType.toUpperCase())) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900">Product Not Available</h2>
          <p className="text-gray-600 mt-2">{station.name} does not sell {fuelName}.</p>
        </div>
      </AppLayout>
    )
  }

  const filteredTransactions = selectedType === 'all'
    ? transactions
    : transactions.filter(t => t.type === selectedType)

  const totalReceived = transactions
    .filter(t => t.type === 'received')
    .reduce((sum, t) => sum + t.quantity, 0)

  const totalSold = Math.abs(transactions
    .filter(t => t.type === 'sold')
    .reduce((sum, t) => sum + t.quantity, 0))

  const totalAdjustments = Math.abs(transactions
    .filter(t => t.type === 'adjusted' && t.quantity < 0)
    .reduce((sum, t) => sum + t.quantity, 0))

  const currentStock = transactions.length > 0 ? transactions[transactions.length - 1].runningBalance : 0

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
                <h1 className="text-3xl font-bold text-gray-900">Stock Ledger</h1>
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
                  <p className="text-sm text-gray-600">Current Stock</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {currentStock.toLocaleString()} {unit}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <FuelIcon className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Received</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {totalReceived.toLocaleString()} {unit}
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
                  <p className="text-sm text-gray-600">Total Sold</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {totalSold.toLocaleString()} {unit}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Adjustments</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {totalAdjustments.toLocaleString()} {unit}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
                  <RefreshCw className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* New Transaction Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Record New Stock Transaction</CardTitle>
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
                    Transaction Type
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select type</option>
                    {TRANSACTION_TYPES.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quantity ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reference Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., DEL-2026-001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Supplier/Destination
                  </label>
                  <input
                    type="text"
                    placeholder="Enter supplier or destination"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    placeholder="Enter transaction description"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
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

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Stock Transactions</CardTitle>
              <div className="flex items-center gap-2">
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Transactions</option>
                  {TRANSACTION_TYPES.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date & Time</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Reference</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Quantity</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Balance</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Recorded By</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-gray-500">
                        No transactions found
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((transaction) => {
                      const transactionType = TRANSACTION_TYPES.find(t => t.value === transaction.type)
                      const Icon = transactionType?.icon || PackagePlus
                      const iconColor = transactionType?.color || 'text-gray-600'

                      return (
                        <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div>{transaction.date}</div>
                            <div className="text-xs text-gray-500">{transaction.time}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <Icon className={`w-4 h-4 ${iconColor}`} />
                              <Badge variant="secondary" className="capitalize">
                                {transaction.type}
                              </Badge>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900">
                            <div>{transaction.description}</div>
                            {transaction.supplier && (
                              <div className="text-xs text-gray-500">Supplier: {transaction.supplier}</div>
                            )}
                            {transaction.destination && (
                              <div className="text-xs text-gray-500">To: {transaction.destination}</div>
                            )}
                            {transaction.remarks && (
                              <div className="text-xs text-gray-500 italic">{transaction.remarks}</div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600">
                            {transaction.referenceNumber || '-'}
                          </td>
                          <td className={`py-3 px-4 text-sm font-medium text-right ${
                            transaction.quantity > 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {transaction.quantity > 0 ? '+' : ''}{transaction.quantity.toLocaleString()} {unit}
                          </td>
                          <td className="py-3 px-4 text-sm font-bold text-gray-900 text-right">
                            {transaction.runningBalance.toLocaleString()} {unit}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900">
                            {transaction.recordedBy}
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
