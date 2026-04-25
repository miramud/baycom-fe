'use client'

import { useState } from 'react'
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
} from 'lucide-react'

interface MonthlyPL {
  month: string
  total_trips: number
  total_revenue: number
  fuel_expenses: number
  driver_allowances: number
  maintenance_expenses: number
  tolls_levies: number
  other_expenses: number
  total_expenses: number
  net_profit: number
  profit_margin: number
}

interface ProductBreakdown {
  product: string
  trips: number
  revenue: number
  expenses: number
  profit: number
}

interface TruckPerformance {
  truck: string
  trips: number
  revenue: number
  expenses: number
  profit: number
  roi: number
}

// Mock data
const mockMonthlyPL: MonthlyPL[] = [
  {
    month: 'January 2024',
    total_trips: 35,
    total_revenue: 12500000,
    fuel_expenses: 5200000,
    driver_allowances: 1750000,
    maintenance_expenses: 1200000,
    tolls_levies: 800000,
    other_expenses: 450000,
    total_expenses: 9400000,
    net_profit: 3100000,
    profit_margin: 24.8,
  },
  {
    month: 'February 2024',
    total_trips: 32,
    total_revenue: 11200000,
    fuel_expenses: 4800000,
    driver_allowances: 1600000,
    maintenance_expenses: 950000,
    tolls_levies: 750000,
    other_expenses: 400000,
    total_expenses: 8500000,
    net_profit: 2700000,
    profit_margin: 24.1,
  },
  {
    month: 'March 2024',
    total_trips: 40,
    total_revenue: 14800000,
    fuel_expenses: 6100000,
    driver_allowances: 2000000,
    maintenance_expenses: 1400000,
    tolls_levies: 950000,
    other_expenses: 550000,
    total_expenses: 11000000,
    net_profit: 3800000,
    profit_margin: 25.7,
  },
  {
    month: 'April 2024',
    total_trips: 38,
    total_revenue: 13900000,
    fuel_expenses: 5800000,
    driver_allowances: 1900000,
    maintenance_expenses: 1300000,
    tolls_levies: 900000,
    other_expenses: 500000,
    total_expenses: 10400000,
    net_profit: 3500000,
    profit_margin: 25.2,
  },
]

const mockProductBreakdown: ProductBreakdown[] = [
  { product: 'AGO', trips: 52, revenue: 18500000, expenses: 13200000, profit: 5300000 },
  { product: 'PMS', trips: 48, revenue: 16800000, expenses: 12100000, profit: 4700000 },
  { product: 'LPG', trips: 45, revenue: 17100000, expenses: 13000000, profit: 4100000 },
]

const mockTruckPerformance: TruckPerformance[] = [
  { truck: 'ABC-123-XY', trips: 48, revenue: 15200000, expenses: 6700000, profit: 8500000, roi: 34.0 },
  { truck: 'DEF-456-ZA', trips: 35, revenue: 9800000, expenses: 4600000, profit: 5200000, roi: 28.9 },
  { truck: 'GHI-789-BC', trips: 62, revenue: 22400000, expenses: 9600000, profit: 12800000, roi: 49.2 },
]

export default function LogisticsReportsPage() {
  const [selectedMonth, setSelectedMonth] = useState<string>('all')

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  // Calculate totals
  const totalRevenue = mockMonthlyPL.reduce((sum, m) => sum + m.total_revenue, 0)
  const totalExpenses = mockMonthlyPL.reduce((sum, m) => sum + m.total_expenses, 0)
  const totalProfit = totalRevenue - totalExpenses
  const avgProfitMargin = ((totalProfit / totalRevenue) * 100).toFixed(1)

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
                    {mockMonthlyPL.reduce((sum, m) => sum + m.total_trips, 0)} trips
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
                {mockMonthlyPL.map((data, idx) => (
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
                      {formatCurrency(data.tolls_levies + data.other_expenses)}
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
                ))}
              </TableBody>
            </Table>

            {/* Grand Total */}
            <div className="mt-6 p-4 bg-gradient-to-r from-slate-50 to-slate-100 rounded-lg border border-slate-200">
              <div className="grid grid-cols-5 gap-4">
                <div>
                  <p className="text-xs text-slate-600">Total Trips</p>
                  <p className="text-lg font-bold text-slate-900">
                    {mockMonthlyPL.reduce((sum, d) => sum + d.total_trips, 0)}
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
                  {mockProductBreakdown.map((product) => (
                    <TableRow key={product.product}>
                      <TableCell>
                        <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                          {product.product}
                        </Badge>
                      </TableCell>
                      <TableCell>{product.trips}</TableCell>
                      <TableCell className="font-semibold">{formatCurrency(product.revenue)}</TableCell>
                      <TableCell className="font-bold text-green-600">{formatCurrency(product.profit)}</TableCell>
                    </TableRow>
                  ))}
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
                  {mockTruckPerformance
                    .sort((a, b) => b.profit - a.profit)
                    .map((truck) => (
                      <TableRow key={truck.truck}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Truck className="w-4 h-4 text-slate-400" />
                            <span className="font-medium">{truck.truck}</span>
                          </div>
                        </TableCell>
                        <TableCell>{truck.trips}</TableCell>
                        <TableCell className="font-bold text-green-600">{formatCurrency(truck.profit)}</TableCell>
                        <TableCell>
                          <Badge
                            variant="default"
                            className={truck.roi >= 40 ? 'bg-green-600' : 'bg-amber-600'}
                          >
                            {truck.roi.toFixed(1)}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
