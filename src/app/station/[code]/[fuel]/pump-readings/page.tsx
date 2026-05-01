'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useStation } from '@/contexts/StationContext'
import stationApi, { type PumpReading, type Pump } from '@/lib/station-api'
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
  Loader2,
  Upload,
  Download,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import Papa from 'papaparse'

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

const FUEL_UNITS: Record<string, string> = {
  pms: 'L',
  ago: 'L',
  lpg: 'Kg',
  dpk: 'L',
}

const SHIFTS = [
  { value: 'morning', label: 'Morning Shift', time: '6:00 AM - 2:00 PM' },
  { value: 'afternoon', label: 'Afternoon Shift', time: '2:00 PM - 10:00 PM' },
  { value: 'night', label: 'Night Shift', time: '10:00 PM - 6:00 AM' },
]

export default function PumpReadingsPage() {
  const params = useParams()
  const queryClient = useQueryClient()
  const { getStationByCode } = useStation()
  const [showForm, setShowForm] = useState(false)
  const [editingReading, setEditingReading] = useState<PumpReading | null>(null)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 })
  const [isUploading, setIsUploading] = useState(false)

  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const station = getStationByCode(stationCode)
  const FuelIcon = FUEL_ICONS[fuelType.toLowerCase()] || Fuel
  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const fuelColor = FUEL_COLORS[fuelType.toLowerCase()] || 'from-gray-600 to-gray-700'
  const unit = FUEL_UNITS[fuelType.toLowerCase()] || 'L'

  // Get station details to get station ID
  const { data: stationsData } = useQuery({
    queryKey: ['stations', stationCode],
    queryFn: () => stationApi.getStations({ station_code: stationCode }),
  })

  const stationId = stationsData?.results?.[0]?.id

  // Get pumps for this station and fuel type
  const { data: pumpsData } = useQuery({
    queryKey: ['pumps', stationId, fuelType],
    queryFn: () => stationApi.getPumps({ station: stationId, product__code: fuelType.toUpperCase() }),
    enabled: !!stationId,
  })

  const pumps = pumpsData?.results || []

  // Get pump readings
  const { data: readingsData, isLoading } = useQuery({
    queryKey: ['pump-readings', stationId, selectedDate],
    queryFn: () => stationApi.getPumpReadings({
      pump__station: stationId,
      date: selectedDate,
      ordering: 'shift,pump__pump_number'
    }),
    enabled: !!stationId,
  })

  const readings = readingsData?.results || []

  const todayReadings = useMemo(() => {
    return readings.filter(r => r.date === selectedDate)
  }, [readings, selectedDate])

  const totalVolume = useMemo(() => {
    return todayReadings.reduce((sum, r) => sum + parseFloat(r.volume_sold), 0)
  }, [todayReadings])

  const totalRevenue = useMemo(() => {
    return todayReadings.reduce((sum, r) => sum + parseFloat(r.revenue), 0)
  }, [todayReadings])

  // Create pump reading mutation
  const createMutation = useMutation({
    mutationFn: (data: Partial<PumpReading>) => stationApi.createPumpReading(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pump-readings'] })
      toast.success('Pump reading recorded successfully')
      setShowForm(false)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to record pump reading')
    },
  })

  // Update pump reading mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<PumpReading> }) =>
      stationApi.updatePumpReading(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pump-readings'] })
      toast.success('Pump reading updated successfully')
      setShowForm(false)
      setEditingReading(null)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to update pump reading')
    },
  })

  // Delete pump reading mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => stationApi.deletePumpReading(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pump-readings'] })
      toast.success('Pump reading deleted successfully')
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to delete pump reading')
    },
  })

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    const data = {
      pump: parseInt(formData.get('pump') as string),
      date: formData.get('date') as string,
      shift: formData.get('shift') as 'morning' | 'afternoon' | 'night',
      opening_meter: formData.get('opening_meter') as string,
      closing_meter: formData.get('closing_meter') as string,
      unit_price: formData.get('unit_price') as string,
      attendant_name: formData.get('attendant_name') as string,
      recorded_by: 1, // TODO: Get from auth context
    }

    if (editingReading) {
      updateMutation.mutate({ id: editingReading.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const handleEdit = (reading: PumpReading) => {
    setEditingReading(reading)
    setShowForm(true)
  }

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this reading?')) {
      deleteMutation.mutate(id)
    }
  }

  // Download CSV template
  const downloadTemplate = () => {
    const template = `date,shift,pump_number,opening_meter,closing_meter,unit_price,attendant_name
${new Date().toISOString().split('T')[0]},morning,Pump 1,1000.00,1500.00,1250.00,John Doe
${new Date().toISOString().split('T')[0]},afternoon,Pump 1,1500.00,2000.00,1250.00,Jane Smith`

    const blob = new Blob([template], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pump-readings-template-${stationCode}-${fuelType}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Template downloaded')
  }

  // Handle CSV file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadFile(file)
    }
  }

  // Process and upload CSV
  const handleUploadCSV = async () => {
    if (!uploadFile || !stationId) {
      toast.error('Please select a file')
      return
    }

    setIsUploading(true)
    setUploadProgress({ current: 0, total: 0 })

    Papa.parse(uploadFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (results: any) => {
        const rows = results.data

        if (rows.length === 0) {
          toast.error('CSV file is empty')
          setIsUploading(false)
          return
        }

        setUploadProgress({ current: 0, total: rows.length })

        // Find pumps by pump_number
        const pumpMap = new Map()
        pumps.forEach(pump => {
          pumpMap.set(pump.pump_number.toLowerCase(), pump.id)
        })

        let successCount = 0
        let errorCount = 0
        const errors: string[] = []

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i]

          try {
            // Find pump ID
            const pumpId = pumpMap.get(row.pump_number?.toLowerCase())

            if (!pumpId) {
              errors.push(`Row ${i + 1}: Pump "${row.pump_number}" not found`)
              errorCount++
              continue
            }

            const data = {
              pump: pumpId,
              date: row.date,
              shift: row.shift?.toLowerCase(),
              opening_meter: row.opening_meter,
              closing_meter: row.closing_meter,
              unit_price: row.unit_price,
              attendant_name: row.attendant_name || 'Unknown',
              recorded_by: 1, // TODO: Get from auth context
            }

            await stationApi.createPumpReading(data)
            successCount++
          } catch (error: any) {
            errors.push(`Row ${i + 1}: ${error.detail || error.message || 'Failed to create reading'}`)
            errorCount++
          }

          setUploadProgress({ current: i + 1, total: rows.length })
        }

        setIsUploading(false)
        queryClient.invalidateQueries({ queryKey: ['pump-readings'] })

        if (errorCount === 0) {
          toast.success(`Successfully uploaded ${successCount} pump readings`)
          setShowUploadDialog(false)
          setUploadFile(null)
        } else {
          toast.error(`Uploaded ${successCount} readings with ${errorCount} errors. Check console for details.`)
          console.error('Upload errors:', errors)
        }
      },
      error: (error: any) => {
        toast.error(`Failed to parse CSV: ${error.message}`)
        setIsUploading(false)
      }
    })
  }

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
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowUploadDialog(true)}
            >
              <Upload className="w-4 h-4 mr-2" />
              Bulk Upload
            </Button>
            <Button onClick={() => {
              setEditingReading(null)
              setShowForm(!showForm)
            }}>
              <Plus className="w-4 h-4 mr-2" />
              New Reading
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Today&apos;s Volume</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {totalVolume.toLocaleString()} {unit}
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
                    {new Set(todayReadings.map(r => r.pump_number)).size}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                  <FuelIcon className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bulk Upload Dialog */}
        {showUploadDialog && (
          <Card className="border-blue-200 bg-blue-50/50">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Bulk Upload Pump Readings</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowUploadDialog(false)
                  setUploadFile(null)
                  setUploadProgress({ current: 0, total: 0 })
                }}
                disabled={isUploading}
              >
                <X className="w-4 h-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-2">Instructions:</h3>
                <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                  <li>Download the CSV template below</li>
                  <li>Fill in your pump reading data (one row per reading)</li>
                  <li>Ensure pump_number matches exactly (e.g., "Pump 1", "Pump 2")</li>
                  <li>Use valid shift values: morning, afternoon, or night</li>
                  <li>Upload the completed CSV file</li>
                </ol>
              </div>

              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  onClick={downloadTemplate}
                  disabled={isUploading}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Template
                </Button>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Select CSV File
                </label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  disabled={isUploading}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                {uploadFile && (
                  <p className="text-sm text-gray-600">
                    Selected: {uploadFile.name}
                  </p>
                )}
              </div>

              {isUploading && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>Uploading...</span>
                    <span>{uploadProgress.current} / {uploadProgress.total}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${uploadProgress.total > 0 ? (uploadProgress.current / uploadProgress.total) * 100 : 0}%`
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowUploadDialog(false)
                    setUploadFile(null)
                    setUploadProgress({ current: 0, total: 0 })
                  }}
                  disabled={isUploading}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleUploadCSV}
                  disabled={!uploadFile || isUploading}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload CSV
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* New Reading Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>{editingReading ? 'Edit Pump Reading' : 'Record New Pump Reading'}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date
                  </label>
                  <input
                    type="date"
                    name="date"
                    defaultValue={editingReading?.date || new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Shift
                  </label>
                  <select
                    name="shift"
                    defaultValue={editingReading?.shift || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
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
                  <select
                    name="pump"
                    defaultValue={editingReading?.pump || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select pump</option>
                    {pumps.map((pump) => (
                      <option key={pump.id} value={pump.id}>
                        {pump.pump_number} - {pump.product_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Attendant Name
                  </label>
                  <input
                    type="text"
                    name="attendant_name"
                    defaultValue={editingReading?.attendant_name || ''}
                    placeholder="Enter attendant name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Opening Meter Reading ({unit})
                  </label>
                  <input
                    type="number"
                    name="opening_meter"
                    step="0.01"
                    defaultValue={editingReading?.opening_meter || ''}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Closing Meter Reading ({unit})
                  </label>
                  <input
                    type="number"
                    name="closing_meter"
                    step="0.01"
                    defaultValue={editingReading?.closing_meter || ''}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unit Price (₦)
                  </label>
                  <input
                    type="number"
                    name="unit_price"
                    step="0.01"
                    defaultValue={editingReading?.unit_price || '617'}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => {
                    setShowForm(false)
                    setEditingReading(null)
                  }}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                    {(createMutation.isPending || updateMutation.isPending) && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    {editingReading ? 'Update Reading' : 'Save Reading'}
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
              <CardTitle>Pump Readings</CardTitle>
              <div className="flex items-center gap-4">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" />
                <p className="text-gray-500 mt-4">Loading readings...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Shift</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Pump</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Attendant</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Opening ({unit})</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Closing ({unit})</th>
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
                          No readings recorded for this date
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
                          <td className="py-3 px-4 text-sm text-gray-900">{reading.pump_number}</td>
                          <td className="py-3 px-4 text-sm text-gray-900">{reading.attendant_name}</td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">
                            {parseFloat(reading.opening_meter).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">
                            {parseFloat(reading.closing_meter).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                            {parseFloat(reading.volume_sold).toLocaleString()} {unit}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">
                            ₦{parseFloat(reading.unit_price).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm font-medium text-green-600 text-right">
                            ₦{parseFloat(reading.revenue).toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEdit(reading)}
                                className="p-1 hover:bg-gray-200 rounded"
                              >
                                <Edit className="w-4 h-4 text-gray-600" />
                              </button>
                              <button
                                onClick={() => handleDelete(reading.id)}
                                className="p-1 hover:bg-red-100 rounded"
                                disabled={deleteMutation.isPending}
                              >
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
                          {totalVolume.toLocaleString()} {unit}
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
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
