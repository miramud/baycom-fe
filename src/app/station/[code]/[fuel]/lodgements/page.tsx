'use client'

import { useState, useMemo } from 'react'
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
  Edit,
  Trash2,
  AlertCircle,
  CheckCircle,
} from 'lucide-react'

interface PumpReading {
  id: number
  pump: number
  pump_number: string
  station_code: string
  product_name: string
  date: string
  shift: 'morning' | 'afternoon' | 'night'
  opening_meter: string
  closing_meter: string
  volume_sold: string
  unit_price: string
  revenue: string
  attendant_name: string
  recorded_by: number
  recorded_by_name: string
  created_at: string
  updated_at: string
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

interface Lodgement {
  id: string
  date: string
  amount: number
  tellerId: string
  bankName: string
  dateOfDeposit?: string
  remarks?: string
  status: 'verified' | 'pending' | 'rejected'
}

// Generate mock pump readings for today
const generateMockPumpReadings = () => {
  const today = new Date().toISOString().split('T')[0]

  return [
    {
      id: 1,
      pump: 1,
      pump_number: 'Pump 1',
      station_code: 'GRK',
      product_name: 'LPG',
      date: today,
      shift: 'morning' as const,
      opening_meter: '833637.00',
      closing_meter: '835132.00',
      volume_sold: '1495.00',
      unit_price: '1250.00',
      revenue: '1868750.00',
      attendant_name: 'John Doe',
      recorded_by: 1,
      recorded_by_name: 'Admin',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 2,
      pump: 2,
      pump_number: 'Pump 2',
      station_code: 'GRK',
      product_name: 'LPG',
      date: today,
      shift: 'morning' as const,
      opening_meter: '656054.00',
      closing_meter: '658054.00',
      volume_sold: '2000.00',
      unit_price: '1250.00',
      revenue: '2500000.00',
      attendant_name: 'Jane Smith',
      recorded_by: 1,
      recorded_by_name: 'Admin',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 3,
      pump: 1,
      pump_number: 'Pump 1',
      station_code: 'GRK',
      product_name: 'LPG',
      date: today,
      shift: 'afternoon' as const,
      opening_meter: '835132.00',
      closing_meter: '837000.00',
      volume_sold: '1868.00',
      unit_price: '1250.00',
      revenue: '2335000.00',
      attendant_name: 'Mike Johnson',
      recorded_by: 1,
      recorded_by_name: 'Admin',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 4,
      pump: 2,
      pump_number: 'Pump 2',
      station_code: 'GRK',
      product_name: 'LPG',
      date: today,
      shift: 'afternoon' as const,
      opening_meter: '658054.00',
      closing_meter: '659800.00',
      volume_sold: '1746.00',
      unit_price: '1250.00',
      revenue: '2182500.00',
      attendant_name: 'Sarah Williams',
      recorded_by: 1,
      recorded_by_name: 'Admin',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ]
}

const mockPumpReadings = generateMockPumpReadings()

// Generate lodgements based on pump sales - matching Excel format
const generateMockLodgements = () => {
  const today = new Date().toISOString().split('T')[0]

  // Calculate total sales from pump readings
  const totalSales = mockPumpReadings.reduce((sum, reading) => sum + parseFloat(reading.revenue), 0)

  // Generate 2-3 lodgements per day (like in the Excel)
  // Each lodgement is typically 30-50% of daily sales
  return [
    {
      id: '1',
      date: today,
      amount: Math.round(totalSales * 0.42), // First deposit - 42% of sales
      tellerId: 'POS',
      bankName: 'TAJ',
      dateOfDeposit: today,
      status: 'verified' as const,
      remarks: '',
    },
    {
      id: '2',
      date: today,
      amount: Math.round(totalSales * 0.38), // Second deposit - 38% of sales
      tellerId: 'POS',
      bankName: 'TAJ',
      dateOfDeposit: today,
      status: 'verified' as const,
      remarks: '',
    },
    {
      id: '3',
      date: today,
      amount: Math.round(totalSales * 0.18), // Third deposit - 18% of sales
      tellerId: 'POS',
      bankName: 'TAJ',
      dateOfDeposit: today,
      status: 'pending' as const,
      remarks: '',
    },
    // This adds up to 98% of sales, leaving 2% difference (realistic shortage)
  ]
}

const mockLodgements: Lodgement[] = generateMockLodgements()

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

  // Calculate sales from pump readings
  const totalSales = useMemo(() => {
    return mockPumpReadings.reduce((sum, reading) => sum + parseFloat(reading.revenue), 0)
  }, [])

  const todayLodgements = lodgements.filter(l => l.date === new Date().toISOString().split('T')[0])
  const totalLodged = todayLodgements.reduce((sum, l) => sum + l.amount, 0)
  const verifiedAmount = todayLodgements
    .filter(l => l.status === 'verified')
    .reduce((sum, l) => sum + l.amount, 0)
  const pendingAmount = todayLodgements
    .filter(l => l.status === 'pending')
    .reduce((sum, l) => sum + l.amount, 0)

  const variance = totalSales - totalLodged
  const variancePercentage = totalSales > 0 ? (Math.abs(variance) / totalSales) * 100 : 0
  const isReconciled = Math.abs(variancePercentage) < 3 // Within 3% tolerance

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

        {/* Reconciliation Card */}
        <Card className={`${isReconciled ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-4">
                  {isReconciled ? (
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
                    <p className="text-sm text-gray-600 mb-1">Total Sales (from Pump Readings)</p>
                    <p className="text-2xl font-bold text-gray-900">₦{totalSales.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Total Lodgements</p>
                    <p className="text-2xl font-bold text-blue-600">₦{totalLodged.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Variance</p>
                    <p className={`text-2xl font-bold ${variance > 0 ? 'text-orange-600' : variance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {variance >= 0 ? '+' : ''}₦{variance.toLocaleString()}
                    </p>
                    {!isReconciled && (
                      <p className="text-xs text-gray-500 mt-1">
                        {variancePercentage.toFixed(2)}% of total sales
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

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
                    Amount (₦) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Teller ID *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., POS"
                    defaultValue="POS"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bank *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., TAJ"
                    defaultValue="TAJ"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date of Deposit
                  </label>
                  <input
                    type="date"
                    defaultValue={new Date().toISOString().split('T')[0]}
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

        {/* Lodgements Table - Excel Format */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Lodgements Record</CardTitle>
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
                        No lodgements recorded
                      </td>
                    </tr>
                  ) : (
                    <>
                      {/* First row - show sales */}
                      <tr className="border-b hover:bg-gray-50">
                        <td className="py-2 px-3 text-center border-r" rowSpan={todayLodgements.length + 1}>
                          {new Date(todayLodgements[0].date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold border-r" rowSpan={todayLodgements.length + 1}>
                          ₦{totalSales.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 text-right border-r">
                          ₦{todayLodgements[0].amount.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 text-center border-r">{todayLodgements[0].tellerId}</td>
                        <td className="py-2 px-3 text-center border-r">{todayLodgements[0].bankName}</td>
                        <td className="py-2 px-3 text-center border-r">
                          {todayLodgements[0].dateOfDeposit || '-'}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold border-r" rowSpan={todayLodgements.length + 1}>
                          ₦{totalLodged.toLocaleString()}
                        </td>
                        <td className={`py-2 px-3 text-right font-semibold border-r ${variance < 0 ? 'text-red-600' : variance > 0 ? 'text-orange-600' : 'text-green-600'}`} rowSpan={todayLodgements.length + 1}>
                          {variance >= 0 ? '' : '('}₦{Math.abs(variance).toLocaleString()}{variance < 0 ? ')' : ''}
                        </td>
                        <td className="py-2 px-3 text-left" rowSpan={todayLodgements.length + 1}>
                          {todayLodgements[0].remarks || ''}
                        </td>
                      </tr>

                      {/* Additional lodgements */}
                      {todayLodgements.slice(1).map((lodgement, idx) => (
                        <tr key={lodgement.id} className="border-b hover:bg-gray-50">
                          <td className="py-2 px-3 text-right border-r">
                            ₦{lodgement.amount.toLocaleString()}
                          </td>
                          <td className="py-2 px-3 text-center border-r">{lodgement.tellerId}</td>
                          <td className="py-2 px-3 text-center border-r">{lodgement.bankName}</td>
                          <td className="py-2 px-3 text-center border-r">
                            {lodgement.dateOfDeposit || '-'}
                          </td>
                        </tr>
                      ))}
                    </>
                  )}
                </tbody>
                <tfoot className="bg-gray-100">
                  <tr className="font-bold border-t-2 border-gray-300">
                    <td colSpan={2} className="py-3 px-3 text-left">TOTAL</td>
                    <td colSpan={4}></td>
                    <td className="py-3 px-3 text-right">₦{totalLodged.toLocaleString()}</td>
                    <td className={`py-3 px-3 text-right ${variance < 0 ? 'text-red-600' : variance > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                      {variance >= 0 ? '' : '('}₦{Math.abs(variance).toLocaleString()}{variance < 0 ? ')' : ''}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
