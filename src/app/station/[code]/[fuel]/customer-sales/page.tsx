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
  Search,
  Users,
  TrendingUp,
  DollarSign,
  CreditCard,
  Edit,
  Eye,
  FileText,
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

interface CustomerSale {
  id: string
  date: string
  invoiceNumber: string
  customerName: string
  customerType: 'cash' | 'credit'
  quantity: number
  unitPrice: number
  totalAmount: number
  paymentStatus: 'paid' | 'pending' | 'partial'
  amountPaid: number
  balance: number
  vehicleNumber?: string
}

const mockSales: CustomerSale[] = [
  {
    id: '1',
    date: '2026-04-26',
    invoiceNumber: 'INV-2026-001',
    customerName: 'ABC Transport Ltd',
    customerType: 'credit',
    quantity: 500,
    unitPrice: 617,
    totalAmount: 308500,
    paymentStatus: 'pending',
    amountPaid: 0,
    balance: 308500,
    vehicleNumber: 'LAG-123-AB',
  },
  {
    id: '2',
    date: '2026-04-26',
    invoiceNumber: 'INV-2026-002',
    customerName: 'Mr. Johnson',
    customerType: 'cash',
    quantity: 45,
    unitPrice: 617,
    totalAmount: 27765,
    paymentStatus: 'paid',
    amountPaid: 27765,
    balance: 0,
    vehicleNumber: 'ABJ-456-CD',
  },
  {
    id: '3',
    date: '2026-04-26',
    invoiceNumber: 'INV-2026-003',
    customerName: 'XYZ Logistics',
    customerType: 'credit',
    quantity: 1000,
    unitPrice: 617,
    totalAmount: 617000,
    paymentStatus: 'partial',
    amountPaid: 300000,
    balance: 317000,
  },
]

export default function CustomerSalesPage() {
  const params = useParams()
  const { getStationByCode } = useStation()
  const [showForm, setShowForm] = useState(false)
  const [sales, setSales] = useState<CustomerSale[]>(mockSales)
  const [searchTerm, setSearchTerm] = useState('')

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
        </div>
      </AppLayout>
    )
  }

  if (!station.products.includes(fuelType.toUpperCase())) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900">Product Not Available</h2>
        </div>
      </AppLayout>
    )
  }

  const filteredSales = sales.filter(sale =>
    sale.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sale.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const todayTotal = sales.reduce((sum, s) => sum + s.totalAmount, 0)
  const todayPaid = sales.reduce((sum, s) => sum + s.amountPaid, 0)
  const todayBalance = sales.reduce((sum, s) => sum + s.balance, 0)
  const totalQuantity = sales.reduce((sum, s) => sum + s.quantity, 0)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-lg bg-gradient-to-r ${fuelColor}`}>
              <Users className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Customer Sales</h1>
              <p className="text-gray-600 mt-1">
                {station.name} • {fuelName}
              </p>
            </div>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4 mr-2" />
            New Sale
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Sales</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{todayTotal.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Amount Received</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    ₦{todayPaid.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Outstanding</p>
                  <p className="text-2xl font-bold text-orange-600 mt-1">
                    ₦{todayBalance.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Volume Sold</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {totalQuantity.toLocaleString()} {unit}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                  <FuelIcon className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* New Sale Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Record New Customer Sale</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    placeholder="INV-2026-XXX"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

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
                    Customer Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter customer name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Customer Type
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="cash">Cash Customer</option>
                    <option value="credit">Credit Customer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Vehicle Number (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., LAG-123-AB"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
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
                    Unit Price (₦)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    defaultValue="617"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount Paid (₦)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    Save Sale
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Sales Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Customer Sales</CardTitle>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by customer or invoice..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Invoice #</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Customer</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Quantity ({unit})</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Unit Price</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Total Amount</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSales.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-8 text-gray-500">
                        No sales found
                      </td>
                    </tr>
                  ) : (
                    filteredSales.map((sale) => (
                      <tr key={sale.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm font-medium text-blue-600">
                          {sale.invoiceNumber}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900">
                          {new Date(sale.date).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900">
                          <div>
                            <p className="font-medium">{sale.customerName}</p>
                            {sale.vehicleNumber && (
                              <p className="text-xs text-gray-500">{sale.vehicleNumber}</p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={sale.customerType === 'cash' ? 'default' : 'secondary'}>
                            {sale.customerType}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          {sale.quantity.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          ₦{sale.unitPrice.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                          ₦{sale.totalAmount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              sale.paymentStatus === 'paid'
                                ? 'default'
                                : sale.paymentStatus === 'pending'
                                ? 'secondary'
                                : 'destructive'
                            }
                          >
                            {sale.paymentStatus}
                            {sale.paymentStatus === 'partial' && ` (₦${sale.balance.toLocaleString()})`}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button className="p-1 hover:bg-gray-200 rounded" title="View Details">
                              <Eye className="w-4 h-4 text-gray-600" />
                            </button>
                            <button className="p-1 hover:bg-gray-200 rounded" title="Edit">
                              <Edit className="w-4 h-4 text-gray-600" />
                            </button>
                            <button className="p-1 hover:bg-blue-100 rounded" title="Print Invoice">
                              <FileText className="w-4 h-4 text-blue-600" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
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
