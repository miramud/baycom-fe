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
  AlertTriangle,
  CheckCircle,
  TrendingDown,
  TrendingUp,
  Edit,
  Trash2,
  Info,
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

interface DailyStockRecord {
  id: string
  date: string
  openingStock: number
  receipts: number
  sales: number
  expectedClosing: number
  physicalDipping: number
  variance: number
  varianceType: 'shortage' | 'overage' | 'balanced'
  remarks?: string
  recordedBy: string
  verifiedBy?: string
  status: 'verified' | 'pending' | 'investigating'
}

// Mock data for demonstration
const mockStockRecords: DailyStockRecord[] = [
  {
    id: '1',
    date: '2026-04-23',
    openingStock: 12000,
    receipts: 10000,
    sales: 8425.5,
    expectedClosing: 13574.5,
    physicalDipping: 13574.5,
    variance: 0,
    varianceType: 'balanced',
    recordedBy: 'John Doe',
    verifiedBy: 'Manager Smith',
    status: 'verified',
  },
  {
    id: '2',
    date: '2026-04-24',
    openingStock: 13574.5,
    receipts: 0,
    sales: 3250.8,
    expectedClosing: 10323.7,
    physicalDipping: 10280,
    variance: -43.7,
    varianceType: 'shortage',
    remarks: 'Minor variance, within acceptable range',
    recordedBy: 'Jane Smith',
    verifiedBy: 'Manager Smith',
    status: 'verified',
  },
  {
    id: '3',
    date: '2026-04-25',
    openingStock: 10280,
    receipts: 10000,
    sales: 5155.3,
    expectedClosing: 15124.7,
    physicalDipping: 15200,
    variance: 75.3,
    varianceType: 'overage',
    remarks: 'Possible meter calibration issue',
    recordedBy: 'John Doe',
    status: 'investigating',
  },
  {
    id: '4',
    date: '2026-04-26',
    openingStock: 15200,
    receipts: 0,
    sales: 2705.3,
    expectedClosing: 12494.7,
    physicalDipping: 12400,
    variance: -94.7,
    varianceType: 'shortage',
    recordedBy: 'John Doe',
    status: 'pending',
  },
]

export default function DailyStockPage() {
  const params = useParams()
  const { getStationByCode } = useStation()
  const [showForm, setShowForm] = useState(false)
  const [records, setRecords] = useState<DailyStockRecord[]>(mockStockRecords)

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

  const latestRecord = records[records.length - 1]
  const totalVariance = records.reduce((sum, r) => sum + r.variance, 0)
  const shortages = records.filter(r => r.varianceType === 'shortage').length
  const overages = records.filter(r => r.varianceType === 'overage').length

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
                <h1 className="text-3xl font-bold text-gray-900">Daily Stock Control</h1>
              </div>
              <p className="text-gray-600 mt-1">
                {station.name} • {fuelName}
              </p>
            </div>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4 mr-2" />
            New Stock Record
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
                    {latestRecord.physicalDipping.toLocaleString()} L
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
                  <p className="text-sm text-gray-600">Total Variance</p>
                  <p className={`text-2xl font-bold mt-1 ${
                    totalVariance === 0 ? 'text-green-600' : totalVariance > 0 ? 'text-blue-600' : 'text-red-600'
                  }`}>
                    {totalVariance > 0 ? '+' : ''}{totalVariance.toLocaleString()} L
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                  totalVariance === 0 ? 'bg-green-100' : totalVariance > 0 ? 'bg-blue-100' : 'bg-red-100'
                }`}>
                  {totalVariance === 0 ? (
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  ) : totalVariance > 0 ? (
                    <TrendingUp className="w-6 h-6 text-blue-600" />
                  ) : (
                    <TrendingDown className="w-6 h-6 text-red-600" />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Shortages</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {shortages}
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
                  <p className="text-sm text-gray-600">Overages</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {overages}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Alert for pending investigations */}
        {records.some(r => r.status === 'investigating') && (
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
                <div>
                  <p className="font-medium text-orange-900">Variance Under Investigation</p>
                  <p className="text-sm text-orange-700 mt-1">
                    {records.filter(r => r.status === 'investigating').length} stock record(s) require investigation
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* New Stock Record Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Record Daily Stock Control</CardTitle>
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
                    Opening Stock (L)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    defaultValue={latestRecord.physicalDipping}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Receipts/Deliveries (L)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Auto-filled from stock ledger if available</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Total Sales (L)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Auto-filled from pump readings if available</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expected Closing Stock (L)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 cursor-not-allowed"
                  />
                  <p className="text-xs text-gray-500 mt-1">Auto-calculated: Opening + Receipts - Sales</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Physical Dipping (L)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Actual measurement from tank dipping</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Remarks (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Add notes about variances or issues"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    Save Record
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Stock Records Table */}
        <Card>
          <CardHeader>
            <CardTitle>Stock Control Records</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Opening</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Receipts</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Sales</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Expected</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Physical</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Variance</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-8 text-gray-500">
                        No stock records found
                      </td>
                    </tr>
                  ) : (
                    records.map((record) => (
                      <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm text-gray-900">
                          <div>{record.date}</div>
                          <div className="text-xs text-gray-500">By {record.recordedBy}</div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          {record.openingStock.toLocaleString()} L
                        </td>
                        <td className="py-3 px-4 text-sm text-green-600 text-right">
                          {record.receipts > 0 ? '+' : ''}{record.receipts.toLocaleString()} L
                        </td>
                        <td className="py-3 px-4 text-sm text-red-600 text-right">
                          -{record.sales.toLocaleString()} L
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          {record.expectedClosing.toLocaleString()} L
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                          {record.physicalDipping.toLocaleString()} L
                        </td>
                        <td className={`py-3 px-4 text-sm font-bold text-right ${
                          record.variance === 0 ? 'text-green-600' :
                          record.variance > 0 ? 'text-blue-600' : 'text-red-600'
                        }`}>
                          {record.variance > 0 ? '+' : ''}{record.variance.toLocaleString()} L
                        </td>
                        <td className="py-3 px-4">
                          <div className="space-y-1">
                            <Badge
                              variant={
                                record.status === 'verified' ? 'default' :
                                record.status === 'investigating' ? 'destructive' : 'secondary'
                              }
                              className="capitalize"
                            >
                              {record.status}
                            </Badge>
                            {record.verifiedBy && (
                              <div className="text-xs text-gray-500">By {record.verifiedBy}</div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            {record.remarks && (
                              <button
                                className="p-1 hover:bg-blue-100 rounded"
                                title={record.remarks}
                              >
                                <Info className="w-4 h-4 text-blue-600" />
                              </button>
                            )}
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
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
