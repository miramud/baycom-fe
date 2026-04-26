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
  Banknote,
  TrendingUp,
  CreditCard,
  CheckCircle,
  Clock,
  Edit,
  Trash2,
  Receipt,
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

interface Payment {
  id: string
  date: string
  time: string
  customerName: string
  invoiceNumber?: string
  amount: number
  paymentMethod: 'cash' | 'bank_transfer' | 'cheque' | 'pos'
  referenceNumber?: string
  bankName?: string
  receivedBy: string
  receiptNumber: string
  status: 'verified' | 'pending' | 'reconciled'
  remarks?: string
}

// Mock data for demonstration
const mockPayments: Payment[] = [
  {
    id: '1',
    date: '2026-04-24',
    time: '09:30',
    customerName: 'ABC Transport Ltd',
    invoiceNumber: 'INV-2026-001',
    amount: 250000,
    paymentMethod: 'bank_transfer',
    referenceNumber: 'TRF-123456789',
    bankName: 'GTBank',
    receivedBy: 'John Doe',
    receiptNumber: 'RCP-2026-001',
    status: 'reconciled',
  },
  {
    id: '2',
    date: '2026-04-25',
    time: '11:45',
    customerName: 'XYZ Logistics',
    invoiceNumber: 'INV-2026-002',
    amount: 180000,
    paymentMethod: 'cheque',
    referenceNumber: 'CHQ-001234',
    bankName: 'First Bank',
    receivedBy: 'Jane Smith',
    receiptNumber: 'RCP-2026-002',
    status: 'pending',
    remarks: 'Cheque pending clearance',
  },
  {
    id: '3',
    date: '2026-04-25',
    time: '14:20',
    customerName: 'Mr. Johnson',
    invoiceNumber: 'INV-2026-003',
    amount: 45000,
    paymentMethod: 'cash',
    receivedBy: 'John Doe',
    receiptNumber: 'RCP-2026-003',
    status: 'verified',
  },
  {
    id: '4',
    date: '2026-04-26',
    time: '10:15',
    customerName: 'DEF Company',
    invoiceNumber: 'INV-2026-004',
    amount: 320000,
    paymentMethod: 'bank_transfer',
    referenceNumber: 'TRF-987654321',
    bankName: 'Access Bank',
    receivedBy: 'Jane Smith',
    receiptNumber: 'RCP-2026-004',
    status: 'verified',
  },
  {
    id: '5',
    date: '2026-04-26',
    time: '15:30',
    customerName: 'Mrs. Adeyemi',
    amount: 28500,
    paymentMethod: 'pos',
    referenceNumber: 'POS-445566',
    receivedBy: 'John Doe',
    receiptNumber: 'RCP-2026-005',
    status: 'verified',
  },
]

export default function PaymentsPage() {
  const params = useParams()
  const { getStationByCode } = useStation()
  const [showForm, setShowForm] = useState(false)
  const [payments, setPayments] = useState<Payment[]>(mockPayments)
  const [selectedMethod, setSelectedMethod] = useState<string>('all')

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

  const filteredPayments = selectedMethod === 'all'
    ? payments
    : payments.filter(p => p.paymentMethod === selectedMethod)

  const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0)
  const verifiedPayments = payments
    .filter(p => p.status === 'verified' || p.status === 'reconciled')
    .reduce((sum, p) => sum + p.amount, 0)
  const pendingPayments = payments
    .filter(p => p.status === 'pending')
    .reduce((sum, p) => sum + p.amount, 0)
  const paymentCount = payments.length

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
                <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
              </div>
              <p className="text-gray-600 mt-1">
                {station.name} • {fuelName}
              </p>
            </div>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4 mr-2" />
            Record Payment
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Received</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{totalPayments.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                  <Banknote className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Verified</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{verifiedPayments.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{pendingPayments.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-yellow-600" />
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
                    {paymentCount}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                  <Receipt className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* New Payment Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Record Customer Payment</CardTitle>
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
                    Invoice Number (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., INV-2026-001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount (₦)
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
                    Payment Method
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select method</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                    <option value="pos">POS/Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reference Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., TRF-123456"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bank Name (if applicable)
                  </label>
                  <input
                    type="text"
                    placeholder="Enter bank name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Receipt Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., RCP-2026-001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Received By
                  </label>
                  <input
                    type="text"
                    placeholder="Enter staff name"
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
                    Save Payment
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Payments Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Payment Records</CardTitle>
              <div className="flex items-center gap-2">
                <select
                  value={selectedMethod}
                  onChange={(e) => setSelectedMethod(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Methods</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="cheque">Cheque</option>
                  <option value="pos">POS/Card</option>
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
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Customer</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Invoice</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Method</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Reference</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Receipt</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-8 text-gray-500">
                        No payments found
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((payment) => (
                      <tr key={payment.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm text-gray-900">
                          <div>{payment.date}</div>
                          <div className="text-xs text-gray-500">{payment.time}</div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900">
                          <div>{payment.customerName}</div>
                          <div className="text-xs text-gray-500">By {payment.receivedBy}</div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600">
                          {payment.invoiceNumber || '-'}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-green-600 text-right">
                          ₦{payment.amount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="secondary" className="capitalize">
                            {payment.paymentMethod === 'bank_transfer' ? 'Transfer' :
                             payment.paymentMethod === 'pos' ? 'POS' : payment.paymentMethod}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900">
                          <div>{payment.referenceNumber || '-'}</div>
                          {payment.bankName && (
                            <div className="text-xs text-gray-500">{payment.bankName}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-blue-600">
                          {payment.receiptNumber}
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              payment.status === 'reconciled' || payment.status === 'verified' ? 'default' : 'secondary'
                            }
                            className="capitalize"
                          >
                            {payment.status === 'reconciled' && <CheckCircle className="w-3 h-3 mr-1" />}
                            {payment.status === 'verified' && <CheckCircle className="w-3 h-3 mr-1" />}
                            {payment.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                            {payment.status}
                          </Badge>
                          {payment.remarks && (
                            <div className="text-xs text-gray-500 italic mt-1">{payment.remarks}</div>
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
                    ))
                  )}
                </tbody>
                {filteredPayments.length > 0 && (
                  <tfoot className="bg-gray-50">
                    <tr className="font-semibold">
                      <td colSpan={3} className="py-3 px-4 text-sm text-gray-900">Total</td>
                      <td className="py-3 px-4 text-sm text-green-600 text-right">
                        ₦{filteredPayments.reduce((sum, p) => sum + p.amount, 0).toLocaleString()}
                      </td>
                      <td colSpan={5} className="py-3 px-4"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
