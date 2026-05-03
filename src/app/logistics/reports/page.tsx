'use client'

import { useState, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { logisticsApi, MonthlyPL, ProductBreakdown, TruckPerformance, Trip } from '@/lib/logistics-api'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import {
  BarChart3,
  Download,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Truck,
  Route,
  Activity,
  Loader2,
  Package,
} from 'lucide-react'

export default function LogisticsReportsPage() {
  const [selectedMonth, setSelectedMonth] = useState<string>('all')
  const queryClient = useQueryClient()

  // Fetch monthly P&L
  const { data: monthlyPL, isLoading: isLoadingPL, isError: isErrorPL, error: errorPL } = useQuery({
    queryKey: ['monthlyPL'],
    queryFn: () => logisticsApi.getMonthlyPL(),
  })

  // Fetch product breakdown
  const { data: productBreakdown, isLoading: isLoadingProducts } = useQuery({
    queryKey: ['productBreakdown'],
    queryFn: () => logisticsApi.getProductBreakdown(),
  })

  // Fetch truck performance
  const { data: truckPerformance, isLoading: isLoadingTrucks } = useQuery({
    queryKey: ['truckPerformance'],
    queryFn: () => logisticsApi.getTruckPerformance(),
  })

  // Fetch all trips for company breakdown
  const { data: tripsData, isLoading: isLoadingTrips } = useQuery({
    queryKey: ['trips-all'],
    queryFn: () => logisticsApi.getTrips({ page_size: 10000 }),
  })

  const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(num)
  }

  // Calculate company breakdown
  const companyBreakdown = useMemo(() => {
    if (!tripsData?.results) return []

    const trips = tripsData.results

    const bayscomTrips = trips.filter(t => t.business_entity === 'BAYSCOM')
    const shafaTrips = trips.filter(t => t.business_entity === 'AYM-SHAFA')

    const calculateMetrics = (companyTrips: Trip[]) => {
      const revenue = companyTrips.reduce((sum, t) => sum + parseFloat(t.total_revenue || '0'), 0)
      const expenses = companyTrips.reduce((sum, t) => sum + parseFloat(t.total_expenses || '0'), 0)
      const profit = revenue - expenses
      return { trips: companyTrips.length, revenue, expenses, profit }
    }

    return [
      { company: 'BAYSCOM' as const, ...calculateMetrics(bayscomTrips) },
      { company: 'AYM-SHAFA' as const, ...calculateMetrics(shafaTrips) },
    ]
  }, [tripsData])

  const isLoading = isLoadingPL || isLoadingProducts || isLoadingTrucks || isLoadingTrips

  // Loading state
  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-6 flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20] mx-auto" />
            <p className="mt-4 text-slate-600">Loading reports...</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  // Error state
  if (isErrorPL) {
    return (
      <AppLayout>
        <div className="p-6">
          <Card>
            <CardContent className="p-8 text-center">
              <div className="text-red-600 mb-4">
                <Activity className="w-12 h-12 mx-auto" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Failed to load reports</h3>
              <p className="text-sm text-slate-600 mb-4">
                {(errorPL as any)?.message || 'An error occurred while fetching reports data'}
              </p>
              <Button
                onClick={() => {
                  queryClient.invalidateQueries({ queryKey: ['monthlyPL'] })
                  queryClient.invalidateQueries({ queryKey: ['productBreakdown'] })
                  queryClient.invalidateQueries({ queryKey: ['truckPerformance'] })
                }}
                className="bg-[#780E20] hover:bg-[#9a1a30]"
              >
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    )
  }

  const monthlyPLData = monthlyPL || []
  const productBreakdownData = productBreakdown || []
  const truckPerformanceData = truckPerformance || []

  // Calculate totals
  const totalRevenue = monthlyPLData.reduce((sum, m) => sum + parseFloat(m.total_revenue), 0)
  const totalExpenses = monthlyPLData.reduce((sum, m) => sum + parseFloat(m.total_expenses), 0)
  const totalProfit = totalRevenue - totalExpenses
  const avgProfitMargin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0'

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Logistics P&L Reports</h1>
            <p className="text-sm text-slate-600 mt-1">Monthly profit & loss statements</p>
          </div>
          <div className="flex items-center gap-2">
            <Input type="month" className="w-48" />
            <Button className="bg-[#780E20] hover:bg-[#9a1a30]">
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {formatCurrency(totalRevenue).replace('.00', '')}
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    {monthlyPLData.reduce((sum, m) => sum + m.total_trips, 0)} trips
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Total Expenses</p>
                  <p className="text-2xl font-bold text-red-600 mt-1">
                    {formatCurrency(totalExpenses).replace('.00', '')}
                  </p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Net Profit</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {formatCurrency(totalProfit).replace('.00', '')}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Profit Margin</p>
                  <p className="text-2xl font-bold text-[#780E20] mt-1">{avgProfitMargin}%</p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <Activity className="w-6 h-6 text-[#780E20]" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Monthly P&L Table */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <CardTitle>Monthly Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead>Trips</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Fuel</TableHead>
                  <TableHead>Driver Allowance</TableHead>
                  <TableHead>Maintenance</TableHead>
                  <TableHead>Other</TableHead>
                  <TableHead>Total Expenses</TableHead>
                  <TableHead>Net Profit</TableHead>
                  <TableHead>Margin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {monthlyPLData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8">
                      <div className="text-slate-400">
                        <BarChart3 className="w-12 h-12 mx-auto mb-2" />
                        <p className="text-sm">No monthly data available</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  monthlyPLData.map((data, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{data.month}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Route className="w-3 h-3 text-slate-400" />
                          {data.total_trips}
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">{formatCurrency(data.total_revenue)}</TableCell>
                      <TableCell className="text-xs text-red-600">{formatCurrency(data.fuel_expenses)}</TableCell>
                      <TableCell className="text-xs text-red-600">{formatCurrency(data.driver_allowances)}</TableCell>
                      <TableCell className="text-xs text-red-600">
                        {formatCurrency(data.maintenance_expenses)}
                      </TableCell>
                      <TableCell className="text-xs text-red-600">
                        {formatCurrency(parseFloat(data.tolls_levies) + parseFloat(data.other_expenses))}
                      </TableCell>
                      <TableCell className="font-semibold text-red-600">
                        {formatCurrency(data.total_expenses)}
                      </TableCell>
                      <TableCell className="font-bold text-green-600">{formatCurrency(data.net_profit)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="default"
                          className={data.profit_margin >= 25 ? 'bg-green-600' : 'bg-amber-600'}
                        >
                          {data.profit_margin.toFixed(1)}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* Grand Total */}
            {monthlyPLData.length > 0 && (
              <div className="mt-6 p-4 bg-gradient-to-r from-slate-50 to-slate-100 rounded-lg border border-slate-200">
                <div className="grid grid-cols-5 gap-4">
                  <div>
                    <p className="text-xs text-slate-600">Total Trips</p>
                    <p className="text-lg font-bold text-slate-900">
                      {monthlyPLData.reduce((sum, d) => sum + d.total_trips, 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Total Revenue</p>
                    <p className="text-lg font-bold text-slate-900">{formatCurrency(totalRevenue)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Total Expenses</p>
                    <p className="text-lg font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Net Profit</p>
                    <p className="text-lg font-bold text-green-600">{formatCurrency(totalProfit)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Avg Margin</p>
                    <p className="text-lg font-bold text-[#780E20]">{avgProfitMargin}%</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Product & Truck Performance */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Product Breakdown */}
          <Card>
            <CardHeader className="border-b border-slate-200">
              <CardTitle>Revenue by Product</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Trips</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Profit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {productBreakdownData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8">
                        <div className="text-slate-400">
                          <Package className="w-8 h-8 mx-auto mb-2" />
                          <p className="text-xs">No product data available</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    productBreakdownData.map((product) => (
                      <TableRow key={product.product_code}>
                        <TableCell>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                            {product.product_code}
                          </Badge>
                        </TableCell>
                        <TableCell>{product.trips}</TableCell>
                        <TableCell className="font-semibold">{formatCurrency(product.revenue)}</TableCell>
                        <TableCell className="font-bold text-green-600">{formatCurrency(product.profit)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Truck Performance */}
          <Card>
            <CardHeader className="border-b border-slate-200">
              <CardTitle>Top Performing Trucks</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Truck</TableHead>
                    <TableHead>Trips</TableHead>
                    <TableHead>Profit</TableHead>
                    <TableHead>ROI</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {truckPerformanceData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8">
                        <div className="text-slate-400">
                          <Truck className="w-8 h-8 mx-auto mb-2" />
                          <p className="text-xs">No truck performance data available</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    truckPerformanceData
                      .sort((a, b) => parseFloat(b.profit) - parseFloat(a.profit))
                      .map((truck) => (
                        <TableRow key={truck.vehicle_id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Truck className="w-4 h-4 text-slate-400" />
                              <span className="font-medium">{truck.registration_number}</span>
                            </div>
                          </TableCell>
                          <TableCell>{truck.trips}</TableCell>
                          <TableCell className="font-bold text-green-600">{formatCurrency(truck.profit)}</TableCell>
                          <TableCell>
                            <Badge
                              variant="default"
                              className={truck.roi_percentage >= 40 ? 'bg-green-600' : 'bg-amber-600'}
                            >
                              {truck.roi_percentage.toFixed(1)}%
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Company Performance Breakdown */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Company Performance Breakdown</CardTitle>
                <p className="text-xs text-slate-500 mt-1">All-time trip revenue by company</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {companyBreakdown.map((company) => (
                <div
                  key={company.company}
                  className={`p-6 rounded-xl border-2 ${
                    company.company === 'BAYSCOM'
                      ? 'border-purple-200 bg-gradient-to-br from-purple-50 to-purple-100/50'
                      : 'border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100/50'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-6">
                    <div
                      className={`w-14 h-14 rounded-xl flex items-center justify-center shadow-md ${
                        company.company === 'BAYSCOM'
                          ? 'bg-gradient-to-br from-purple-600 to-purple-700'
                          : 'bg-gradient-to-br from-amber-600 to-amber-700'
                      }`}
                    >
                      <Truck className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-slate-900">
                        {company.company === 'BAYSCOM' ? 'Bayscom Energy' : 'Shafa Holdings (AYM-SHAFA)'}
                      </h3>
                      <p className="text-sm text-slate-600 flex items-center gap-1.5">
                        <Route className="w-3.5 h-3.5" />
                        {company.trips.toLocaleString()} trips completed
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-white/70 rounded-lg border border-slate-200/50">
                      <div>
                        <p className="text-xs text-slate-600 mb-0.5">Total Revenue</p>
                        <p className="text-xl font-bold text-slate-900">
                          {formatCurrency(company.revenue)}
                        </p>
                      </div>
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-blue-600" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-white/70 rounded-lg border border-slate-200/50">
                      <div>
                        <p className="text-xs text-slate-600 mb-0.5">Total Expenses</p>
                        <p className="text-xl font-bold text-red-600">
                          {formatCurrency(company.expenses)}
                        </p>
                      </div>
                      <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                        <TrendingDown className="w-5 h-5 text-red-600" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white/80 rounded-lg border-2 border-green-200 shadow-sm">
                      <div>
                        <p className="text-xs font-medium text-slate-700 mb-0.5">Net Profit</p>
                        <p className={`text-2xl font-bold ${
                          company.profit >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatCurrency(company.profit)}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Margin: {company.revenue > 0 ? ((company.profit / company.revenue) * 100).toFixed(1) : '0'}%
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center shadow-sm">
                        <TrendingUp className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Combined Summary */}
            {companyBreakdown.length > 0 && (
              <div className="mt-6 p-5 bg-gradient-to-r from-slate-800 to-slate-700 rounded-xl border border-slate-600 shadow-lg">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <p className="text-xs text-slate-300 mb-1">Total Trips</p>
                    <p className="text-2xl font-bold text-white">
                      {companyBreakdown.reduce((sum, c) => sum + c.trips, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-slate-300 mb-1">Combined Revenue</p>
                    <p className="text-2xl font-bold text-white">
                      {formatCurrency(companyBreakdown.reduce((sum, c) => sum + c.revenue, 0))}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-slate-300 mb-1">Combined Expenses</p>
                    <p className="text-2xl font-bold text-red-300">
                      {formatCurrency(companyBreakdown.reduce((sum, c) => sum + c.expenses, 0))}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-slate-300 mb-1">Combined Profit</p>
                    <p className="text-2xl font-bold text-green-300">
                      {formatCurrency(companyBreakdown.reduce((sum, c) => sum + c.profit, 0))}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
