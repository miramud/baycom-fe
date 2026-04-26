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
  CreditCard,
  DollarSign,
  TrendingUp,
  Calendar,
  Building2,
  User,
  Edit,
  Trash2,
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

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash', icon: DollarSign },
  { value: 'bank_transfer', label: 'Bank Transfer', icon: Building2 },
  { value: 'cheque', label: 'Cheque', icon: CreditCard },
  { value: 'pos', label: 'POS', icon: CreditCard },
]

interface Lodgement {
  id: string
  date: string
  time: string
  shift: string
  amount: number
  paymentMethod: string
  referenceNumber?: string
  bankName?: string
  lodgedBy: string
  verifiedBy?: string
  remarks?: string
  status: 'verified' | 'pending' | 'rejected'
}

const mockLodgements: Lodgement[] = [
  {
    id: '1',
    date: '2026-04-26',
    time: '14:30',
    shift: 'morning',
    amount: 500000,
    paymentMethod: 'cash',
    lodgedBy: 'John Doe',
    verifiedBy: 'Manager Smith',
    status: 'verified',
    remarks: 'Morning shift cash sales',
  },
  {
    id: '2',
    date: '2026-04-26',
    time: '15:45',
    shift: 'afternoon',
    amount: 750000,
    paymentMethod: 'bank_transfer',
    referenceNumber: 'TRF-2026-04-26-001',
    bankName: 'First Bank',
    lodgedBy: 'Jane Smith',
    status: 'pending',
    remarks: 'Credit customer payment',
  },
  {
    id: '3',
    date: '2026-04-26',
    time: '16:20',
    shift: 'afternoon',
    amount: 250000,
    paymentMethod: 'pos',
    referenceNumber: 'POS-2026-04-26-002',
    lodgedBy: 'Mike Johnson',
    verifiedBy: 'Manager Smith',
    status: 'verified',
  },
]

export default function LodgementsPage() {
  const params = useParams()
  const { getStationByCode } = useStation()
  const [showForm, setShowForm] = useState(false)
  const [lodgements, setLodgements] = useState<Lodgement[]>(mockLodgements)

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

  const todayLodgements = lodgements.filter(l => l.date === new Date().toISOString().split('T')[0])
  const totalLodged = todayLodgements.reduce((sum, l) => sum + l.amount, 0)
  const verifiedAmount = todayLodgements
    .filter(l => l.status === 'verified')
    .reduce((sum, l) => sum + l.amount, 0)
  const pendingAmount = todayLodgements
    .filter(l => l.status === 'pending')
    .reduce((sum, l) => sum + l.amount, 0)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-lg bg-gradient-to-r ${fuelColor}`}>
              <CreditCard className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Lodgements</h1>
              <p className="text-gray-600 mt-1">
                {station.name} • {fuelName}
              </p>
            </div>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4 mr-2" />
            New Lodgement
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Lodged</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{totalLodged.toLocaleString()}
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
                  <p className="text-sm text-gray-600">Verified</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    ₦{verifiedAmount.toLocaleString()}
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
                  <p className="text-sm text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-orange-600 mt-1">
                    ₦{pendingAmount.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-orange-600" />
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
                    {todayLodgements.length}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* New Lodgement Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Record New Lodgement</CardTitle>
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
                    Shift
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="morning">Morning Shift</option>
                    <option value="afternoon">Afternoon Shift</option>
                    <option value="night">Night Shift</option>
                  </select>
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
                    {PAYMENT_METHODS.map(method => (
                      <option key={method.value} value={method.value}>
                        {method.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reference Number (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., TRF-2026-XXX"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bank Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Enter bank name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Lodged By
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
                    rows={3}
                    placeholder="Add any notes or remarks..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    Save Lodgement
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Lodgements Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Today&apos;s Lodgements</CardTitle>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="w-4 h-4" />
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Time</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Shift</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Method</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Reference</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Lodged By</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Verified By</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {todayLodgements.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-8 text-gray-500">
                        No lodgements recorded for today
                      </td>
                    </tr>
                  ) : (
                    todayLodgements.map((lodgement) => (
                      <tr key={lodgement.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm text-gray-900">{lodgement.time}</td>
                        <td className="py-3 px-4">
                          <Badge variant="secondary" className="capitalize">
                            {lodgement.shift}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                          ₦{lodgement.amount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="outline" className="capitalize">
                            {lodgement.paymentMethod.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600">
                          {lodgement.referenceNumber || '-'}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-400" />
                            {lodgement.lodgedBy}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600">
                          {lodgement.verifiedBy || '-'}
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              lodgement.status === 'verified'
                                ? 'default'
                                : lodgement.status === 'pending'
                                ? 'secondary'
                                : 'destructive'
                            }
                          >
                            {lodgement.status}
                          </Badge>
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
                {todayLodgements.length > 0 && (
                  <tfoot className="bg-gray-50">
                    <tr className="font-semibold">
                      <td colSpan={2} className="py-3 px-4 text-sm text-gray-900">Total</td>
                      <td className="py-3 px-4 text-sm text-gray-900 text-right">
                        ₦{totalLodged.toLocaleString()}
                      </td>
                      <td colSpan={6}></td>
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
