'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import {
  Truck,
  ArrowLeft,
  TrendingUp,
  DollarSign,
  Calendar,
  MapPin,
  ArrowRight,
  Package,
  Activity,
  Download,
} from 'lucide-react'

interface TruckDetails {
  id: number
  registration_number: string
  truck_type: string
  capacity_liters: number
  purchase_price: number
  purchase_date: string
  total_trips: number
  total_revenue: number
  total_expenses: number
  total_earnings: number
  roi_percentage: number
  is_active: boolean
}

interface TripHistory {
  id: number
  trip_number: string
  route: string
  origin: string
  destination: string
  product: string
  volume: number
  revenue: number
  expenses: number
  profit: number
  trip_date: string
  status: string
}

interface MonthlyData {
  month: string
  trips: number
  revenue: number
  expenses: number
  profit: number
}

// Mock data
const mockTruck: TruckDetails = {
  id: 1,
  registration_number: 'ABC-123-XY',
  truck_type: 'Tanker 45KL',
  capacity_liters: 45000,
  purchase_price: 25000000,
  purchase_date: '2023-01-15',
  total_trips: 48,
  total_revenue: 15200000,
  total_expenses: 6700000,
  total_earnings: 8500000,
  roi_percentage: 34.0,
  is_active: true,
}

const mockTrips: TripHistory[] = [
  {
    id: 1,
    trip_number: 'TRP-2024-001',
    route: 'Lagos → Taraba',
    origin: 'Lagos',
    destination: 'Taraba',
    product: 'AGO',
    volume: 45000,
    revenue: 855000,
    expenses: 320000,
    profit: 535000,
    trip_date: '2024-04-15',
    status: 'completed',
  },
  {
    id: 2,
    trip_number: 'TRP-2024-010',
    route: 'Lagos → Abuja',
    origin: 'Lagos',
    destination: 'Abuja',
    product: 'PMS',
    volume: 45000,
    revenue: 720000,
    expenses: 280000,
    profit: 440000,
    trip_date: '2024-04-10',
    status: 'completed',
  },
  {
    id: 3,
    trip_number: 'TRP-2024-005',
    route: 'Port Harcourt → Kano',
    origin: 'Port Harcourt',
    destination: 'Kano',
    product: 'LPG',
    volume: 45000,
    revenue: 810000,
    expenses: 350000,
    profit: 460000,
    trip_date: '2024-04-05',
    status: 'completed',
  },
]

const mockMonthlyData: MonthlyData[] = [
  { month: 'Jan 2024', trips: 8, revenue: 2400000, expenses: 1100000, profit: 1300000 },
  { month: 'Feb 2024', trips: 7, revenue: 2100000, expenses: 950000, profit: 1150000 },
  { month: 'Mar 2024', trips: 9, revenue: 2700000, expenses: 1200000, profit: 1500000 },
  { month: 'Apr 2024', trips: 10, revenue: 3000000, expenses: 1300000, profit: 1700000 },
]

export default function TruckBookPage() {
  const params = useParams()
  const router = useRouter()
  const [tab, setTab] = useState<'trips' | 'monthly'>('trips')

  // Mock truck data - would fetch based on params.id
  const truck = mockTruck

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const recoveryPercentage = (truck.total_earnings / truck.purchase_price) * 100
  const maxRecovery = Math.min(recoveryPercentage, 100)

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{truck.registration_number}</h1>
              <p className="text-sm text-slate-600 mt-1">{truck.truck_type} - Investment Book</p>
            </div>
          </div>
          <Button className="bg-[#780E20] hover:bg-[#9a1a30]">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>

        {/* Investment Summary */}
        <Card className="border-2 border-[#780E20]">
          <CardHeader className="bg-gradient-to-r from-[#780E20] to-[#9a1a30] text-white">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Investment Recovery Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">Purchase Price</p>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(truck.purchase_price)}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {new Date(truck.purchase_date).toLocaleDateString('en-GB')}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">Total Earnings</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(truck.total_earnings)}</p>
                <p className="text-xs text-slate-500 mt-1">{truck.total_trips} trips completed</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">Recovery Progress</p>
                <p className="text-2xl font-bold text-[#780E20]">{recoveryPercentage.toFixed(1)}%</p>
                <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
                  <div
                    className="bg-[#780E20] h-2 rounded-full transition-all duration-500"
                    style={{ width: `${maxRecovery}%` }}
                  />
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">Remaining to Recover</p>
                <p className="text-2xl font-bold text-amber-600">
                  {formatCurrency(Math.max(truck.purchase_price - truck.total_earnings, 0))}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {recoveryPercentage >= 100 ? 'Fully recovered!' : 'In progress'}
                </p>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-600">Total Revenue</p>
                  <p className="text-lg font-bold text-slate-900">{formatCurrency(truck.total_revenue)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <Activity className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-600">Total Expenses</p>
                  <p className="text-lg font-bold text-red-600">{formatCurrency(truck.total_expenses)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-600">Avg Profit/Trip</p>
                  <p className="text-lg font-bold text-green-600">
                    {formatCurrency(truck.total_earnings / truck.total_trips)}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200">
          <button
            onClick={() => setTab('trips')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              tab === 'trips'
                ? 'text-[#780E20] border-b-2 border-[#780E20]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Trip History ({mockTrips.length})
          </button>
          <button
            onClick={() => setTab('monthly')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              tab === 'monthly'
                ? 'text-[#780E20] border-b-2 border-[#780E20]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monthly Breakdown
          </button>
        </div>

        {/* Trip History Tab */}
        {tab === 'trips' && (
          <Card>
            <CardHeader>
              <CardTitle>All Trips</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Trip #</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Volume</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Expenses</TableHead>
                    <TableHead>Profit</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockTrips.map((trip) => (
                    <TableRow key={trip.id}>
                      <TableCell className="font-medium">{trip.trip_number}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-xs">{trip.origin}</span>
                          <ArrowRight className="w-3 h-3 text-slate-400" />
                          <span className="text-xs">{trip.destination}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                          {trip.product}
                        </Badge>
                      </TableCell>
                      <TableCell>{trip.volume.toLocaleString()}L</TableCell>
                      <TableCell className="font-semibold">{formatCurrency(trip.revenue)}</TableCell>
                      <TableCell className="text-red-600">{formatCurrency(trip.expenses)}</TableCell>
                      <TableCell className="font-bold text-green-600">{formatCurrency(trip.profit)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-xs text-slate-600">
                          <Calendar className="w-3 h-3" />
                          {new Date(trip.trip_date).toLocaleDateString('en-GB')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="default" className="bg-green-600">
                          {trip.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Monthly Breakdown Tab */}
        {tab === 'monthly' && (
          <Card>
            <CardHeader>
              <CardTitle>Monthly Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Month</TableHead>
                    <TableHead>Total Trips</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Expenses</TableHead>
                    <TableHead>Net Profit</TableHead>
                    <TableHead>Profit Margin</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockMonthlyData.map((data, idx) => {
                    const margin = ((data.profit / data.revenue) * 100).toFixed(1)
                    return (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{data.month}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {data.trips}
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold">{formatCurrency(data.revenue)}</TableCell>
                        <TableCell className="text-red-600">{formatCurrency(data.expenses)}</TableCell>
                        <TableCell className="font-bold text-green-600">
                          {formatCurrency(data.profit)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="default"
                            className={parseFloat(margin) >= 50 ? 'bg-green-600' : 'bg-amber-600'}
                          >
                            {margin}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>

              {/* Summary Row */}
              <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-slate-600">Total Trips</p>
                    <p className="text-lg font-bold text-slate-900">
                      {mockMonthlyData.reduce((sum, d) => sum + d.trips, 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Total Revenue</p>
                    <p className="text-lg font-bold text-slate-900">
                      {formatCurrency(mockMonthlyData.reduce((sum, d) => sum + d.revenue, 0))}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Total Expenses</p>
                    <p className="text-lg font-bold text-red-600">
                      {formatCurrency(mockMonthlyData.reduce((sum, d) => sum + d.expenses, 0))}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Total Profit</p>
                    <p className="text-lg font-bold text-green-600">
                      {formatCurrency(mockMonthlyData.reduce((sum, d) => sum + d.profit, 0))}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
