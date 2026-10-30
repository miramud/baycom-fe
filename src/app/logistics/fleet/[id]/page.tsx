'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { Pagination } from '@/components/ui/Pagination'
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
  Plus,
} from 'lucide-react'
import { logisticsApi, VehicleLedgerEntry, VehicleMaintenance } from '@/lib/logistics-api'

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
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'ledger' | 'trips' | 'monthly'>('ledger')
  const [maintenanceDialogOpen, setMaintenanceDialogOpen] = useState(false)
  const [maintenanceForm, setMaintenanceForm] = useState({
    maintenance_type: '',
    description: '',
    amount: '',
    receipt_number: '',
    date: new Date().toISOString().split('T')[0],
  })

  // Mock truck data - would fetch based on params.id
  const truck = mockTruck

  // Fetch ledger data — one page at a time, newest first; balances are run server-side
  const LEDGER_PAGE_SIZE = 50
  const [ledgerPage, setLedgerPage] = useState(1)
  const { data: ledgerData, isLoading: isLoadingLedger } = useQuery({
    queryKey: ['vehicle-ledger', params.id, ledgerPage],
    queryFn: () => logisticsApi.getVehicleLedger(Number(params.id), {
      page: ledgerPage, page_size: LEDGER_PAGE_SIZE, order: 'desc',
    }),
  })
  const ledgerEntries = ledgerData?.results ?? []
  const ledgerCount = ledgerData?.count ?? 0
  const ledgerTotalPages = Math.ceil(ledgerCount / LEDGER_PAGE_SIZE)

  // Create maintenance mutation
  const createMaintenanceMutation = useMutation({
    mutationFn: (data: Partial<VehicleMaintenance>) =>
      logisticsApi.createVehicleMaintenance(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicle-ledger', params.id] })
      setMaintenanceDialogOpen(false)
      resetMaintenanceForm()
    },
  })

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const resetMaintenanceForm = () => {
    setMaintenanceForm({
      maintenance_type: '',
      description: '',
      amount: '',
      receipt_number: '',
      date: new Date().toISOString().split('T')[0],
    })
  }

  const handleSubmitMaintenance = () => {
    createMaintenanceMutation.mutate({
      vehicle: Number(params.id),
      maintenance_type: maintenanceForm.maintenance_type as any,
      description: maintenanceForm.description,
      amount: maintenanceForm.amount,
      receipt_number: maintenanceForm.receipt_number,
      date: maintenanceForm.date,
    })
  }

  const getRowBackgroundColor = (type: string) => {
    switch (type) {
      case 'trip':
        return 'bg-green-50'
      case 'expense':
        return 'bg-yellow-50'
      case 'maintenance':
        return 'bg-red-50'
      default:
        return ''
    }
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
            onClick={() => setTab('ledger')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              tab === 'ledger'
                ? 'text-[#780E20] border-b-2 border-[#780E20]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ledger
          </button>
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

        {/* Ledger Tab */}
        {tab === 'ledger' && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Vehicle Ledger</CardTitle>
              <Button
                onClick={() => setMaintenanceDialogOpen(true)}
                className="bg-[#780E20] hover:bg-[#9a1a30]"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Maintenance
              </Button>
            </CardHeader>
            <CardContent>
              {isLoadingLedger ? (
                <div className="text-center py-8 text-slate-600">Loading ledger...</div>
              ) : ledgerEntries.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600 font-medium">No ledger entries yet</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Ledger entries will appear here as trips are completed and maintenance is recorded
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>DATE</TableHead>
                        <TableHead>WAYBILL NO</TableHead>
                        <TableHead>LOADING DEPOT</TableHead>
                        <TableHead>DESTINATION</TableHead>
                        <TableHead>DESCRIPTION</TableHead>
                        <TableHead className="text-right">QTY DISCHARGED</TableHead>
                        <TableHead className="text-right">RATE</TableHead>
                        <TableHead className="text-right">DEBIT</TableHead>
                        <TableHead className="text-right">CREDIT</TableHead>
                        <TableHead className="text-right font-bold">BALANCE</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ledgerEntries
                        .map((entry) => (
                          <TableRow key={entry.id} className={getRowBackgroundColor(entry.type)}>
                            <TableCell className="font-medium">
                              {new Date(entry.date).toLocaleDateString('en-GB')}
                            </TableCell>
                            <TableCell>{entry.waybill_number || '-'}</TableCell>
                            <TableCell>{entry.loading_depot || '-'}</TableCell>
                            <TableCell>{entry.destination || '-'}</TableCell>
                            <TableCell>{entry.description}</TableCell>
                            <TableCell className="text-right">
                              {entry.qty_discharged
                                ? `${entry.qty_discharged.toLocaleString()}L`
                                : '-'}
                            </TableCell>
                            <TableCell className="text-right">
                              {entry.rate ? formatCurrency(entry.rate) : '-'}
                            </TableCell>
                            <TableCell className="text-right text-red-600 font-medium">
                              {entry.debit !== '0.00' ? formatCurrency(parseFloat(entry.debit)) : '-'}
                            </TableCell>
                            <TableCell className="text-right text-green-600 font-medium">
                              {entry.credit !== '0.00'
                                ? formatCurrency(parseFloat(entry.credit))
                                : '-'}
                            </TableCell>
                            <TableCell className="text-right font-bold">
                              {formatCurrency(parseFloat(entry.balance))}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              {ledgerData && ledgerCount > 0 && (
                <div className="mt-4 flex flex-wrap justify-end gap-6 text-sm text-slate-600">
                  <span>Total debit: <span className="font-semibold text-red-600">{formatCurrency(parseFloat(ledgerData.total_debit))}</span></span>
                  <span>Total credit: <span className="font-semibold text-green-600">{formatCurrency(parseFloat(ledgerData.total_credit))}</span></span>
                  <span>Balance: <span className="font-bold text-slate-900">{formatCurrency(parseFloat(ledgerData.closing_balance))}</span></span>
                </div>
              )}
              {ledgerTotalPages > 1 && (
                <Pagination currentPage={ledgerPage} totalPages={ledgerTotalPages} totalCount={ledgerCount}
                  pageSize={LEDGER_PAGE_SIZE} onPageChange={setLedgerPage} className="mt-4" />
              )}
            </CardContent>
          </Card>
        )}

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

        {/* Maintenance Dialog */}
        <Dialog open={maintenanceDialogOpen} onOpenChange={setMaintenanceDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Maintenance Record</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">
                  Maintenance Type
                </label>
                <select
                  value={maintenanceForm.maintenance_type}
                  onChange={(e) =>
                    setMaintenanceForm({ ...maintenanceForm, maintenance_type: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#780E20]"
                >
                  <option value="">Select type</option>
                  <option value="tire_replacement">Tire Replacement</option>
                  <option value="servicing">Servicing</option>
                  <option value="insurance">Insurance</option>
                  <option value="road_tax">Road Tax</option>
                  <option value="accident_repair">Accident Repair</option>
                  <option value="parts">Parts</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">Description</label>
                <Input
                  value={maintenanceForm.description}
                  onChange={(e) =>
                    setMaintenanceForm({ ...maintenanceForm, description: e.target.value })
                  }
                  placeholder="Enter description"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">Amount</label>
                <Input
                  type="number"
                  value={maintenanceForm.amount}
                  onChange={(e) =>
                    setMaintenanceForm({ ...maintenanceForm, amount: e.target.value })
                  }
                  placeholder="Enter amount"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">
                  Receipt Number
                </label>
                <Input
                  value={maintenanceForm.receipt_number}
                  onChange={(e) =>
                    setMaintenanceForm({ ...maintenanceForm, receipt_number: e.target.value })
                  }
                  placeholder="Enter receipt number"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">Date</label>
                <Input
                  type="date"
                  value={maintenanceForm.date}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, date: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setMaintenanceDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmitMaintenance}
                className="bg-[#780E20] hover:bg-[#9a1a30]"
                disabled={
                  !maintenanceForm.maintenance_type ||
                  !maintenanceForm.description ||
                  !maintenanceForm.amount ||
                  createMaintenanceMutation.isPending
                }
              >
                {createMaintenanceMutation.isPending ? 'Saving...' : 'Save Maintenance'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
