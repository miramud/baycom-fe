'use client'

import { useState, useMemo } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import stationApi, { DailyStockControl } from '@/lib/station-api'
import {
  Fuel,
  Flame,
  Droplets,
  Plus,
  AlertTriangle,
  CheckCircle,
  TrendingDown,
  TrendingUp,
  Edit,
  Trash2,
  Info,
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

const FUEL_UNITS: Record<string, string> = {
  pms: 'L',
  ago: 'L',
  lpg: 'Kg',
  dpk: 'L',
}

export default function DailyStockPage() {
  const params = useParams()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingRecord, setEditingRecord] = useState<DailyStockControl | null>(null)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])

  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const FuelIcon = FUEL_ICONS[fuelType.toLowerCase()] || Fuel
  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const fuelColor = FUEL_COLORS[fuelType.toLowerCase()] || 'from-gray-600 to-gray-700'
  const unit = FUEL_UNITS[fuelType.toLowerCase()] || 'L'

  // Get station ID
  const { data: stationsData } = useQuery({
    queryKey: ['stations', stationCode],
    queryFn: () => stationApi.getStations({ station_code: stationCode }),
  })

  const stationId = stationsData?.results?.[0]?.id

  // Fetch daily stock controls
  const { data: stockData, isLoading: stockLoading } = useQuery({
    queryKey: ['daily-stock-controls', stationId, fuelType],
    queryFn: () =>
      stationApi.getDailyStockControls({
        station: stationId,
        product__code: fuelType.toUpperCase(),
        ordering: '-date',
        page_size: 100,
      }),
    enabled: !!stationId,
  })

  const records = stockData?.results || []

  // Calculate stats
  const latestRecord = records[0]
  const totalVariance = records.reduce((sum, r) => sum + parseFloat(r.variance), 0)
  const shortages = records.filter((r) => r.variance_type === 'shortage').length
  const overages = records.filter((r) => r.variance_type === 'overage').length

  // Form state
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    opening_stock: '',
    receipts: '',
    sales: '',
    physical_dipping: '',
    remarks: '',
  })

  // Calculate expected closing and variance
  const expectedClosing = useMemo(() => {
    const opening = parseFloat(formData.opening_stock) || 0
    const receipts = parseFloat(formData.receipts) || 0
    const sales = parseFloat(formData.sales) || 0
    return opening + receipts - sales
  }, [formData.opening_stock, formData.receipts, formData.sales])

  const variance = useMemo(() => {
    const physical = parseFloat(formData.physical_dipping) || 0
    return physical - expectedClosing
  }, [formData.physical_dipping, expectedClosing])

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: Partial<DailyStockControl>) => stationApi.createDailyStockControl(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-stock-controls'] })
      toast.success('Daily stock control recorded successfully')
      setShowForm(false)
      setFormData({
        date: new Date().toISOString().split('T')[0],
        opening_stock: '',
        receipts: '',
        sales: '',
        physical_dipping: '',
        remarks: '',
      })
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to record daily stock control')
    },
  })

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<DailyStockControl> }) =>
      stationApi.updateDailyStockControl(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-stock-controls'] })
      toast.success('Stock control updated successfully')
      setEditingRecord(null)
      setShowForm(false)
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to update stock control')
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => stationApi.deleteDailyStockControl(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-stock-controls'] })
      toast.success('Stock control deleted successfully')
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to delete stock control')
    },
  })

  // Verify mutation
  const verifyMutation = useMutation({
    mutationFn: (id: number) => stationApi.verifyDailyStockControl(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-stock-controls'] })
      toast.success('Stock control verified successfully')
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to verify stock control')
    },
  })

  // Investigate mutation
  const investigateMutation = useMutation({
    mutationFn: ({ id, remarks }: { id: number; remarks: string }) =>
      stationApi.investigateDailyStockControl(id, remarks),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-stock-controls'] })
      toast.success('Stock control marked for investigation')
    },
    onError: (error: any) => {
      toast.error(error.detail || 'Failed to mark for investigation')
    },
  })

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const submitData = {
      station: stationId,
      product_code: fuelType.toUpperCase(),
      date: formData.date,
      opening_stock: formData.opening_stock,
      receipts: formData.receipts,
      sales: formData.sales,
      physical_dipping: formData.physical_dipping,
      remarks: formData.remarks,
    }

    if (editingRecord) {
      updateMutation.mutate({ id: editingRecord.id, data: submitData })
    } else {
      createMutation.mutate(submitData)
    }
  }

  const handleEdit = (record: DailyStockControl) => {
    setEditingRecord(record)
    setFormData({
      date: record.date,
      opening_stock: record.opening_stock,
      receipts: record.receipts,
      sales: record.sales,
      physical_dipping: record.physical_dipping,
      remarks: record.remarks || '',
    })
    setShowForm(true)
  }

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this stock control record?')) {
      deleteMutation.mutate(id)
    }
  }

  const handleVerify = (id: number) => {
    if (confirm('Are you sure you want to verify this stock control record?')) {
      verifyMutation.mutate(id)
    }
  }

  const handleInvestigate = (id: number) => {
    const remarks = prompt('Enter investigation remarks:')
    if (remarks) {
      investigateMutation.mutate({ id, remarks })
    }
  }

  if (stockLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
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
                <h1 className="text-3xl font-bold text-gray-900">Daily Stock Control</h1>
              </div>
              <p className="text-gray-600 mt-1">
                {stationCode} • {fuelName}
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
                    {latestRecord
                      ? `${parseFloat(latestRecord.physical_dipping).toLocaleString()} ${unit}`
                      : `0 ${unit}`}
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
                  <p
                    className={`text-2xl font-bold mt-1 ${
                      totalVariance === 0
                        ? 'text-green-600'
                        : totalVariance > 0
                        ? 'text-blue-600'
                        : 'text-red-600'
                    }`}
                  >
                    {totalVariance > 0 ? '+' : ''}
                    {totalVariance.toLocaleString(undefined, { maximumFractionDigits: 2 })} {unit}
                  </p>
                </div>
                <div
                  className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                    totalVariance === 0
                      ? 'bg-green-100'
                      : totalVariance > 0
                      ? 'bg-blue-100'
                      : 'bg-red-100'
                  }`}
                >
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
                  <p className="text-2xl font-bold text-gray-900 mt-1">{shortages}</p>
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
                  <p className="text-2xl font-bold text-gray-900 mt-1">{overages}</p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Alert for pending investigations */}
        {records.some((r) => r.status === 'investigating') && (
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
                <div>
                  <p className="font-medium text-orange-900">Variance Under Investigation</p>
                  <p className="text-sm text-orange-700 mt-1">
                    {records.filter((r) => r.status === 'investigating').length} stock record(s)
                    require investigation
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
              <CardTitle>
                {editingRecord ? 'Edit Stock Control Record' : 'Record Daily Stock Control'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Opening Stock ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.opening_stock}
                    onChange={(e) => setFormData({ ...formData, opening_stock: e.target.value })}
                    required
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Receipts/Deliveries ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.receipts}
                    onChange={(e) => setFormData({ ...formData, receipts: e.target.value })}
                    required
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Total Sales ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.sales}
                    onChange={(e) => setFormData({ ...formData, sales: e.target.value })}
                    required
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expected Closing Stock ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={expectedClosing.toFixed(2)}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 cursor-not-allowed"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Auto-calculated: Opening + Receipts - Sales
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Physical Dipping ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.physical_dipping}
                    onChange={(e) =>
                      setFormData({ ...formData, physical_dipping: e.target.value })
                    }
                    required
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Actual measurement from tank dipping</p>
                </div>

                {/* Variance Display */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Variance ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={variance.toFixed(2)}
                    disabled
                    className={`w-full px-3 py-2 border border-gray-300 rounded-md font-bold ${
                      variance === 0
                        ? 'bg-green-50 text-green-600'
                        : variance > 0
                        ? 'bg-blue-50 text-blue-600'
                        : 'bg-red-50 text-red-600'
                    }`}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Auto-calculated: Physical - Expected
                  </p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Remarks (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    placeholder="Add notes about variances or issues"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowForm(false)
                      setEditingRecord(null)
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                  >
                    {createMutation.isPending || updateMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : editingRecord ? (
                      'Update Record'
                    ) : (
                      'Save Record'
                    )}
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
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                      Date
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                      Opening
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                      Receipts
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                      Sales
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                      Expected
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                      Physical
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                      Variance
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                      Status
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                      Actions
                    </th>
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
                          <div className="text-xs text-gray-500">By {record.recorded_by_name}</div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          {parseFloat(record.opening_stock).toLocaleString()} {unit}
                        </td>
                        <td className="py-3 px-4 text-sm text-green-600 text-right">
                          {parseFloat(record.receipts) > 0 ? '+' : ''}
                          {parseFloat(record.receipts).toLocaleString()} {unit}
                        </td>
                        <td className="py-3 px-4 text-sm text-red-600 text-right">
                          -{parseFloat(record.sales).toLocaleString()} {unit}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          {parseFloat(record.expected_closing).toLocaleString()} {unit}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                          {parseFloat(record.physical_dipping).toLocaleString()} {unit}
                        </td>
                        <td
                          className={`py-3 px-4 text-sm font-bold text-right ${
                            parseFloat(record.variance) === 0
                              ? 'text-green-600'
                              : parseFloat(record.variance) > 0
                              ? 'text-blue-600'
                              : 'text-red-600'
                          }`}
                        >
                          {parseFloat(record.variance) > 0 ? '+' : ''}
                          {parseFloat(record.variance).toLocaleString()} {unit}
                        </td>
                        <td className="py-3 px-4">
                          <div className="space-y-1">
                            <Badge
                              variant={
                                record.status === 'verified'
                                  ? 'default'
                                  : record.status === 'investigating'
                                  ? 'destructive'
                                  : 'secondary'
                              }
                              className="capitalize"
                            >
                              {record.status}
                            </Badge>
                            {record.verified_by_name && (
                              <div className="text-xs text-gray-500">
                                By {record.verified_by_name}
                              </div>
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
                            {record.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleVerify(record.id)}
                                  className="p-1 hover:bg-green-100 rounded"
                                  title="Verify"
                                >
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                </button>
                                <button
                                  onClick={() => handleInvestigate(record.id)}
                                  className="p-1 hover:bg-orange-100 rounded"
                                  title="Investigate"
                                >
                                  <AlertTriangle className="w-4 h-4 text-orange-600" />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => handleEdit(record)}
                              className="p-1 hover:bg-gray-200 rounded"
                            >
                              <Edit className="w-4 h-4 text-gray-600" />
                            </button>
                            <button
                              onClick={() => handleDelete(record.id)}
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
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
