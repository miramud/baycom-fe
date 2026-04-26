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
  Activity,
  TrendingUp,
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

const SHIFTS = [
  { value: 'morning', label: 'Morning Shift', time: '6:00 AM - 2:00 PM' },
  { value: 'afternoon', label: 'Afternoon Shift', time: '2:00 PM - 10:00 PM' },
  { value: 'night', label: 'Night Shift', time: '10:00 PM - 6:00 AM' },
]

interface PumpReading {
  id: string
  date: string
  shift: string
  pumpNumber: string
  openingMeter: number
  closingMeter: number
  volumeSold: number
  unitPrice: number
  revenue: number
  attendant: string
}

// Mock data for demonstration
const mockReadings: PumpReading[] = [
  {
    id: '1',
    date: '2026-04-26',
    shift: 'morning',
    pumpNumber: 'Pump 1',
    openingMeter: 15420.5,
    closingMeter: 16850.3,
    volumeSold: 1429.8,
    unitPrice: 617,
    revenue: 882186.6,
    attendant: 'John Doe',
  },
  {
    id: '2',
    date: '2026-04-26',
    shift: 'morning',
    pumpNumber: 'Pump 2',
    openingMeter: 12305.2,
    closingMeter: 13580.7,
    volumeSold: 1275.5,
    unitPrice: 617,
    revenue: 787003.5,
    attendant: 'Jane Smith',
  },
]

export default function PumpReadingsPage() {
  const params = useParams()
  const { getStationByCode, setCurrentStation } = useStation()
  const [showForm, setShowForm] = useState(false)
  const [readings, setReadings] = useState<PumpReading[]>(mockReadings)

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

  const todayReadings = readings.filter(r => r.date === new Date().toISOString().split('T')[0])
  const totalVolume = todayReadings.reduce((sum, r) => sum + r.volumeSold, 0)
  const totalRevenue = todayReadings.reduce((sum, r) => sum + r.revenue, 0)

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
                <h1 className="text-3xl font-bold text-gray-900">Daily Pump Readings</h1>
              </div>
              <p className="text-gray-600 mt-1">
                {station.name} • {fuelName}
              </p>
            </div>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4 mr-2" />
            New Reading
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Today&apos;s Volume</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {totalVolume.toLocaleString()} L
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Activity className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Today&apos;s Revenue</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ₦{totalRevenue.toLocaleString()}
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
                  <p className="text-sm text-gray-600">Active Pumps</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {new Set(todayReadings.map(r => r.pumpNumber)).size}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                  <FuelIcon className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* New Reading Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Record New Pump Reading</CardTitle>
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
                    Shift
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select shift</option>
                    {SHIFTS.map(shift => (
                      <option key={shift.value} value={shift.value}>
                        {shift.label} ({shift.time})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pump Number
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select pump</option>
                    <option value="pump1">Pump 1</option>
                    <option value="pump2">Pump 2</option>
                    <option value="pump3">Pump 3</option>
                    <option value="pump4">Pump 4</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Attendant Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter attendant name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Opening Meter Reading (L)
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
                    Closing Meter Reading (L)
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
                    placeholder="0.00"
                    defaultValue="617"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    Save Reading
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Readings Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Today&apos;s Readings</CardTitle>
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
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Shift</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Pump</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Attendant</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Opening (L)</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Closing (L)</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Volume Sold</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Unit Price</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Revenue</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {todayReadings.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-8 text-gray-500">
                        No readings recorded for today
                      </td>
                    </tr>
                  ) : (
                    todayReadings.map((reading) => (
                      <tr key={reading.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4">
                          <Badge variant="secondary" className="capitalize">
                            {reading.shift}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900">{reading.pumpNumber}</td>
                        <td className="py-3 px-4 text-sm text-gray-900">{reading.attendant}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          {reading.openingMeter.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          {reading.closingMeter.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                          {reading.volumeSold.toLocaleString()} L
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          ₦{reading.unitPrice.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-green-600 text-right">
                          ₦{reading.revenue.toLocaleString()}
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
                {todayReadings.length > 0 && (
                  <tfoot className="bg-gray-50">
                    <tr className="font-semibold">
                      <td colSpan={5} className="py-3 px-4 text-sm text-gray-900">Total</td>
                      <td className="py-3 px-4 text-sm text-gray-900 text-right">
                        {totalVolume.toLocaleString()} L
                      </td>
                      <td className="py-3 px-4"></td>
                      <td className="py-3 px-4 text-sm text-green-600 text-right">
                        ₦{totalRevenue.toLocaleString()}
                      </td>
                      <td className="py-3 px-4"></td>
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
