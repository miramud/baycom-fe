'use client'

import { useState, useMemo } from 'react'
import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useStation } from '@/contexts/StationContext'
import stationApi from '@/lib/station-api'
import {
  Fuel,
  Flame,
  Droplets,
  FileText,
  Calendar,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Loader2,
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

interface PurchaseData {
  id: string
  date: string
  volume: number
  pricePerUnit: number
  totalCost: number
  supplier: string
}

interface SalesData {
  date: string
  volume: number
  pricePerUnit: number
  revenue: number
}

export default function ReconciliationPage() {
  const params = useParams()
  const { getStationByCode } = useStation()

  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const station = getStationByCode(stationCode)
  const FuelIcon = FUEL_ICONS[fuelType.toLowerCase()] || Fuel
  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const fuelColor = FUEL_COLORS[fuelType.toLowerCase()] || 'from-gray-600 to-gray-700'

  // Get current month by default
  const getCurrentMonth = () => {
    const today = new Date()
    return today.toISOString().slice(0, 7)
  }

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())

  // Get station details
  const { data: stationsData } = useQuery({
    queryKey: ['stations', stationCode],
    queryFn: () => stationApi.getStations({ station_code: stationCode }),
  })

  const stationId = stationsData?.results?.[0]?.id

  // Get product details
  const { data: productsData } = useQuery({
    queryKey: ['products'],
    queryFn: () => stationApi.getProducts(),
  })

  const currentProduct = productsData?.results?.find(
    (p) => p.code.toLowerCase() === fuelType.toLowerCase()
  )

  // Generate mock data for reconciliation
  const generateMockPurchases = (): PurchaseData[] => {
    return [
      {
        id: '1',
        date: '2025-04-01',
        volume: 2877,
        pricePerUnit: 1052.40,
        totalCost: 3027754.80,
        supplier: 'DANGOTE',
      },
      {
        id: '2',
        date: '2025-04-08',
        volume: 31110,
        pricePerUnit: 1052.40,
        totalCost: 32740164.00,
        supplier: 'DANGOTE',
      },
      {
        id: '3',
        date: '2025-04-15',
        volume: 43200,
        pricePerUnit: 1002.40,
        totalCost: 43303680.00,
        supplier: 'DANGOTE',
      },
    ]
  }

  const generateMockSales = (): SalesData[] => {
    return [
      { date: '2025-04-01', volume: 2890, pricePerUnit: 1250.00, revenue: 3612500.00 },
      { date: '2025-04-08', volume: 31208, pricePerUnit: 1250.00, revenue: 39010000.00 },
      { date: '2025-04-15', volume: 41167, pricePerUnit: 1250.00, revenue: 51458750.00 },
    ]
  }

  const mockPurchases = generateMockPurchases()
  const mockSales = generateMockSales()

  // Calculations
  const summary = useMemo(() => {
    const totalPurchaseVolume = mockPurchases.reduce((sum, p) => sum + p.volume, 0)
    const totalPurchaseCost = mockPurchases.reduce((sum, p) => sum + p.totalCost, 0)
    const totalSalesVolume = mockSales.reduce((sum, s) => sum + s.volume, 0)
    const totalSalesRevenue = mockSales.reduce((sum, s) => sum + s.revenue, 0)

    // Variances
    const productVariance = totalPurchaseVolume - totalSalesVolume // Shortage if positive
    const cashVariance = 129143.00 // From image

    // Margins
    const grossMargin = totalSalesRevenue - totalPurchaseCost
    const accessoriesRevenue = 139500.00
    const totalRevenue = totalSalesRevenue + accessoriesRevenue
    const totalCost = totalPurchaseCost + 96500.00 // Accessories cost
    const marginBeforeExpense = totalRevenue - totalCost
    const expenses = 769510.00
    const netMargin = marginBeforeExpense - expenses

    return {
      totalPurchaseVolume,
      totalPurchaseCost,
      totalSalesVolume,
      totalSalesRevenue,
      productVariance,
      cashVariance,
      grossMargin,
      accessoriesRevenue,
      totalRevenue,
      totalCost,
      marginBeforeExpense,
      expenses,
      netMargin,
      isReconciled: Math.abs(productVariance) < 200 && Math.abs(cashVariance) < 200000,
    }
  }, [mockPurchases, mockSales])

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
                <h1 className="text-3xl font-bold text-gray-900">Reconciliation Report</h1>
              </div>
              <p className="text-gray-600 mt-1">
                {station.name} • {fuelName}
              </p>
            </div>
          </div>
        </div>

        {/* Month Selector */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Period</h3>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-500" />
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reconciliation Status */}
        <Card className={`${summary.isReconciled ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              {summary.isReconciled ? (
                <>
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <div>
                    <p className="font-semibold text-green-900">Reconciliation Complete</p>
                    <p className="text-sm text-green-700">All transactions are within acceptable variance</p>
                  </div>
                </>
              ) : (
                <>
                  <AlertCircle className="w-6 h-6 text-orange-600" />
                  <div>
                    <p className="font-semibold text-orange-900">Variances Detected</p>
                    <p className="text-sm text-orange-700">Product shortage: {summary.productVariance.toFixed(2)} kg | Cash shortage: ₦{summary.cashVariance.toLocaleString()}</p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Purchase Table */}
        <Card>
          <CardHeader>
            <CardTitle>LPG Purchases</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-3 px-3 font-semibold text-gray-700">Purchase Volume (KG)</th>
                    <th className="text-right py-3 px-3 font-semibold text-gray-700">Purchase Price Per</th>
                    <th className="text-right py-3 px-3 font-semibold text-gray-700">Total Purchase</th>
                    <th className="text-center py-3 px-3 font-semibold text-gray-700">Supplier</th>
                  </tr>
                </thead>
                <tbody>
                  {mockPurchases.map((purchase) => (
                    <tr key={purchase.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-3 text-left">{purchase.volume.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right">{purchase.pricePerUnit.toFixed(2)}</td>
                      <td className="py-3 px-3 text-right">₦{purchase.totalCost.toLocaleString()}</td>
                      <td className="py-3 px-3 text-center">
                        <Badge>{purchase.supplier}</Badge>
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-gray-300 font-bold bg-gray-100">
                    <td className="py-3 px-3 text-left">{summary.totalPurchaseVolume.toLocaleString()}</td>
                    <td className="py-3 px-3"></td>
                    <td className="py-3 px-3 text-right">₦{summary.totalPurchaseCost.toLocaleString()}</td>
                    <td className="py-3 px-3"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Sales Table */}
        <Card>
          <CardHeader>
            <CardTitle>LPG Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-3 px-3 font-semibold text-gray-700">Actual Sales (KG)</th>
                    <th className="text-right py-3 px-3 font-semibold text-gray-700">Sales Price</th>
                    <th className="text-right py-3 px-3 font-semibold text-gray-700">Sales Value (₦)</th>
                    <th className="text-right py-3 px-3 font-semibold text-gray-700">Total Sales Value (₦)</th>
                  </tr>
                </thead>
                <tbody>
                  {mockSales.map((sale, idx) => (
                    <tr key={idx} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-3 text-left">{sale.volume.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right">{sale.pricePerUnit.toFixed(2)}</td>
                      <td className="py-3 px-3 text-right">₦{sale.revenue.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right">₦{sale.revenue.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-gray-300 font-bold bg-gray-100">
                    <td className="py-3 px-3 text-left">{summary.totalSalesVolume.toLocaleString()}</td>
                    <td className="py-3 px-3"></td>
                    <td className="py-3 px-3 text-right">₦{summary.totalSalesRevenue.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right">₦{summary.totalSalesRevenue.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Variance Analysis */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className={summary.productVariance > 0 ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {summary.productVariance > 0 ? (
                  <TrendingDown className="w-5 h-5 text-red-600" />
                ) : (
                  <TrendingUp className="w-5 h-5 text-green-600" />
                )}
                Product Variance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Purchased:</span>
                  <span className="font-semibold">{summary.totalPurchaseVolume.toLocaleString()} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Sold:</span>
                  <span className="font-semibold">{summary.totalSalesVolume.toLocaleString()} kg</span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="font-semibold">{summary.productVariance > 0 ? 'Shortage:' : 'Overage:'}</span>
                  <span className={`font-bold text-lg ${summary.productVariance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {Math.abs(summary.productVariance).toFixed(2)} kg
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-red-600" />
                Cash Variance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Gross Margin:</span>
                  <span className="font-semibold">₦{summary.grossMargin.toLocaleString()}</span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="font-semibold">Shortage:</span>
                  <span className="font-bold text-lg text-red-600">
                    ₦{summary.cashVariance.toLocaleString()}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Financial Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Financial Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900 border-b pb-2">Sales Revenue</h3>
                <div className="flex justify-between">
                  <span className="text-gray-600">LPG:</span>
                  <span className="font-semibold">₦{summary.totalSalesRevenue.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Accessories:</span>
                  <span className="font-semibold">₦{summary.accessoriesRevenue.toLocaleString()}</span>
                </div>
                <div className="flex justify-between pt-2 border-t font-bold">
                  <span>Total Revenue:</span>
                  <span className="text-green-600">₦{summary.totalRevenue.toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900 border-b pb-2">Cost of Purchase</h3>
                <div className="flex justify-between">
                  <span className="text-gray-600">LPG:</span>
                  <span className="font-semibold">₦{summary.totalPurchaseCost.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Accessories:</span>
                  <span className="font-semibold">₦96,500.00</span>
                </div>
                <div className="flex justify-between pt-2 border-t font-bold">
                  <span>Total Cost:</span>
                  <span className="text-red-600">₦{summary.totalCost.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t space-y-3">
              <div className="flex justify-between text-lg">
                <span className="font-semibold">Margin Before Expense:</span>
                <span className="font-bold text-blue-600">₦{summary.marginBeforeExpense.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Less: Expenses for the period:</span>
                <span className="font-semibold text-red-600">₦{summary.expenses.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pt-3 border-t-2 text-xl">
                <span className="font-bold">Net Margin (Profit/Loss):</span>
                <span className={`font-bold ${summary.netMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ₦{summary.netMargin.toLocaleString()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
