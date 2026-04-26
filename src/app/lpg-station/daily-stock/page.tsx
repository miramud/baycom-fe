'use client'

import { useState, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { formatDate, formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Loader2, ClipboardList, TrendingDown, TrendingUp,
  AlertTriangle, CheckCircle, Pencil, Check, X, Fuel,
} from 'lucide-react'

interface DailyStockRecord {
  date: string
  product_id: number
  product_name: string
  opening_stock: number
  receipts: number
  sales: number
  book_closing: number
  physical_closing: number | null
  variance: number | null
}

interface ComputedResponse {
  count: number
  date_from: string
  date_to: string
  results: DailyStockRecord[]
}

export default function LPGStationDailyStockPage() {
  const today = new Date().toISOString().split('T')[0]
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]

  const queryClient = useQueryClient()
  const { addToast } = useToast()

  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo)
  const [dateTo, setDateTo] = useState(today)

  // Inline editing state
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editingField, setEditingField] = useState<'opening' | 'physical' | null>(null)
  const [editValue, setEditValue] = useState('')
  const [saving, setSaving] = useState(false)

  // Get current business unit (LPG Station) - you'll need to get this from context/auth
  const currentBusinessUnitId = 1 // Replace with actual LPG station BU ID from context

  const queryParams: Record<string, string> = {
    date_from: dateFrom,
    date_to: dateTo,
    business_unit: String(currentBusinessUnitId)
  }

  const { data, isLoading } = useQuery<ComputedResponse>({
    queryKey: ['lpg-station-daily-stock', dateFrom, dateTo],
    queryFn: () => api.get('inventory/daily-stock/computed/', queryParams),
  })

  const records = data?.results || []

  const summary = useMemo(() => {
    let totalSales = 0
    let totalReceipts = 0
    let shortages = 0
    let overages = 0
    let closedDays = 0
    records.forEach((r) => {
      totalSales += r.sales
      totalReceipts += r.receipts
      if (r.variance !== null) {
        closedDays++
        if (r.variance > 0) shortages += r.variance
        else if (r.variance < 0) overages += Math.abs(r.variance)
      }
    })
    return { totalSales, totalReceipts, shortages, overages, closedDays, totalRecords: records.length }
  }, [records])

  const startEdit = (record: DailyStockRecord, field: 'opening' | 'physical') => {
    const key = `${record.date}-${record.product_id}`
    setEditingKey(key)
    setEditingField(field)
    if (field === 'opening') {
      setEditValue(String(record.opening_stock))
    } else {
      setEditValue(record.physical_closing !== null ? String(record.physical_closing) : String(record.book_closing))
    }
  }

  const cancelEdit = () => {
    setEditingKey(null)
    setEditingField(null)
    setEditValue('')
  }

  const saveEdit = async (record: DailyStockRecord) => {
    if (!editValue || !editingField) return
    setSaving(true)
    try {
      const payload: any = {
        date: record.date,
        product_id: record.product_id,
        business_unit_id: currentBusinessUnitId,
      }

      if (editingField === 'opening') {
        payload.opening_stock = editValue
      } else {
        payload.physical_closing = editValue
      }

      await api.post('inventory/daily-stock/update-physical-stock/', payload)

      const fieldName = editingField === 'opening' ? 'Opening stock' : 'Physical dipping'
      addToast({
        type: 'success',
        title: 'Updated',
        message: `${fieldName} updated for ${record.product_name} on ${formatDate(record.date)}`,
      })
      setEditingKey(null)
      setEditingField(null)
      setEditValue('')
      queryClient.invalidateQueries({ queryKey: ['lpg-station-daily-stock'] })
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Failed',
        message: extractErrorMessage(error, 'Could not update stock.'),
      })
    } finally {
      setSaving(false)
    }
  }

  const getVarianceBadge = (variance: number | null) => {
    if (variance === null) {
      return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Not Set</Badge>
    }
    if (variance === 0) {
      return <Badge className="bg-green-100 text-green-800 border-green-200 flex items-center gap-1">
        <CheckCircle className="w-3 h-3" /> Balanced
      </Badge>
    }
    if (variance > 0) {
      return <Badge className="bg-red-100 text-red-800 border-red-200 flex items-center gap-1">
        <TrendingDown className="w-3 h-3" /> Shortage
      </Badge>
    }
    return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 flex items-center gap-1">
      <TrendingUp className="w-3 h-3" /> Overage
    </Badge>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Fuel className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">LPG Station - Daily Stock Control</h1>
            <p className="text-gray-600 mt-1">Track daily tank levels, receipts, sales, and physical dipping</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Sales</p>
                  <p className="text-2xl font-bold text-gray-900">{formatNumber(summary.totalSales)} L</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <ClipboardList className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Receipts</p>
                  <p className="text-2xl font-bold text-gray-900">{formatNumber(summary.totalReceipts)} L</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Shortages</p>
                  <p className="text-2xl font-bold text-red-600">{formatNumber(summary.shortages)} L</p>
                </div>
                <div className="p-3 bg-red-100 rounded-lg">
                  <TrendingDown className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Days Closed</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.closedDays} / {summary.totalRecords}</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Date Range</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">From</label>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">To</label>
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Data Table */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Stock Records ({records.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-12">
                <ClipboardList className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No stock records found for the selected period.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Opening</TableHead>
                      <TableHead className="text-right">Receipts</TableHead>
                      <TableHead className="text-right">Sales</TableHead>
                      <TableHead className="text-right">Book Closing</TableHead>
                      <TableHead className="text-right">Physical</TableHead>
                      <TableHead className="text-right">Variance</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record) => {
                      const key = `${record.date}-${record.product_id}`
                      const isEditingThis = editingKey === key

                      return (
                        <TableRow key={key}>
                          <TableCell className="font-medium">{formatDate(record.date)}</TableCell>
                          <TableCell>{record.product_name}</TableCell>
                          <TableCell className="text-right">
                            {isEditingThis && editingField === 'opening' ? (
                              <div className="flex items-center gap-2 justify-end">
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="w-24"
                                  autoFocus
                                />
                                <Button size="sm" onClick={() => saveEdit(record)} disabled={saving}>
                                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                </Button>
                                <Button size="sm" variant="ghost" onClick={cancelEdit}>
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 justify-end">
                                {formatNumber(record.opening_stock)}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => startEdit(record, 'opening')}
                                  className="opacity-0 group-hover:opacity-100"
                                >
                                  <Pencil className="w-3 h-3" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right">{formatNumber(record.receipts)}</TableCell>
                          <TableCell className="text-right">{formatNumber(record.sales)}</TableCell>
                          <TableCell className="text-right font-medium">{formatNumber(record.book_closing)}</TableCell>
                          <TableCell className="text-right">
                            {isEditingThis && editingField === 'physical' ? (
                              <div className="flex items-center gap-2 justify-end">
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="w-24"
                                  autoFocus
                                />
                                <Button size="sm" onClick={() => saveEdit(record)} disabled={saving}>
                                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                </Button>
                                <Button size="sm" variant="ghost" onClick={cancelEdit}>
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 justify-end">
                                {record.physical_closing !== null ? formatNumber(record.physical_closing) : '-'}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => startEdit(record, 'physical')}
                                  className="opacity-0 group-hover:opacity-100"
                                >
                                  <Pencil className="w-3 h-3" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {record.variance !== null ? (
                              <span className={record.variance > 0 ? 'text-red-600 font-medium' : record.variance < 0 ? 'text-yellow-600 font-medium' : 'text-green-600'}>
                                {record.variance > 0 ? '-' : record.variance < 0 ? '+' : ''}{formatNumber(Math.abs(record.variance))}
                              </span>
                            ) : '-'}
                          </TableCell>
                          <TableCell>{getVarianceBadge(record.variance)}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Help Text */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <AlertTriangle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900">
                <p className="font-medium mb-2">How to use Daily Stock Control:</p>
                <ul className="list-disc list-inside space-y-1 text-blue-800">
                  <li>Opening stock is automatically set from previous day's closing (or edit manually)</li>
                  <li>Receipts are auto-populated from truck deliveries</li>
                  <li>Sales are auto-populated from pump readings</li>
                  <li>Book Closing = Opening + Receipts - Sales</li>
                  <li>Click "Physical" to enter tank dipping measurements</li>
                  <li>Variance = Book Closing - Physical (positive = shortage, negative = overage)</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
