'use client'

import { useState, useMemo, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useOperationParams } from '@/hooks/useOperationParams'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { useApiList } from '@/hooks/useApiQuery'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { formatDate, formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import {
  Loader2, ClipboardList, BarChart3,
  AlertTriangle, CheckCircle, Calendar, Pencil, Check, X, TrendingUp, Fuel,
} from 'lucide-react'

interface ComputedStockRecord {
  date: string
  product_id: number
  product_name: string
  business_unit_id: number
  business_unit_name: string
  activity_type: string
  opening_stock: number
  receipts: number
  sales: number
  /** Sent to other units (e.g. the Kuchikau plant's truck pickups) */
  sent_out?: number
  book_closing: number
  physical_closing: number | null
  variance: number | null
  /** That day's own loss (+) or gain (−): the variance less the gap the previous count left */
  day_change?: number | null
}

interface ComputedResponse {
  count: number
  next: string | null
  previous: string | null
  date_from: string
  date_to: string
  results: ComputedStockRecord[]
  /** Over the whole date range, not just this page */
  summary: {
    total_records: number
    total_sales: number
    total_receipts: number
    total_sent_out?: number
    shortages: number
    overages: number
    closed_days: number
    open_days: number
  }
}

interface BusinessUnit {
  id: number
  name: string
  activity_type: string | null
}

export default function DailyStockPage() {
  const { type, activity, activityType } = useOperationParams()

  const pageTitle = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`

  const today = new Date().toISOString().split('T')[0]
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]

  const queryClient = useQueryClient()
  const { addToast } = useToast()

  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo)
  const [dateTo, setDateTo] = useState(today)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 25
  const unit = activity === 'lpg' ? 'kg' : 'L'

  // Inline editing state
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editingField, setEditingField] = useState<'opening' | 'physical' | null>(null)
  const [editValue, setEditValue] = useState('')
  const [saving, setSaving] = useState(false)

  // Fetch business unit for this activity type
  const { data: buData } = useApiList<BusinessUnit>(`bus-${activityType}`, 'business-units/', {
    page_size: 50,
    activity_type: activityType
  })
  const businessUnit = buData?.results?.[0]

  // Build query params
  // A new range or unit starts again at page 1
  useEffect(() => { setPage(1) }, [dateFrom, dateTo, businessUnit?.id])

  const queryParams = useMemo(() => {
    const params: Record<string, string> = {
      date_from: dateFrom, date_to: dateTo, page: String(page), page_size: String(PAGE_SIZE),
    }
    if (businessUnit) params.business_unit = String(businessUnit.id)
    return params
  }, [dateFrom, dateTo, businessUnit, page])

  const { data, isLoading, refetch } = useQuery<ComputedResponse>({
    queryKey: ['daily-stock-computed', activityType, dateFrom, dateTo, businessUnit?.id, page],
    queryFn: () => api.get('inventory/daily-stock/computed/', queryParams),
    enabled: !!businessUnit,
  })

  const records = data?.results || []

  const totalCount = data?.count ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  // The cards cover the whole date range (from the server), not just this page
  const summary = {
    totalSales: data?.summary?.total_sales ?? 0,
    totalReceipts: data?.summary?.total_receipts ?? 0,
    totalSentOut: data?.summary?.total_sent_out ?? 0,
    shortages: data?.summary?.shortages ?? 0,
    overages: data?.summary?.overages ?? 0,
    closedDays: data?.summary?.closed_days ?? 0,
    openDays: data?.summary?.open_days ?? 0,
  }
  // Only units that send stock to others (a plant, Trading → Peddling) need the column
  const showSent = summary.totalSentOut > 0

  const handleEdit = (recordKey: string, field: 'opening' | 'physical', currentValue: number | null) => {
    setEditingKey(recordKey)
    setEditingField(field)
    setEditValue(currentValue !== null ? String(currentValue) : '')
  }

  const handleCancelEdit = () => {
    setEditingKey(null)
    setEditingField(null)
    setEditValue('')
  }

  const handleSaveEdit = async (record: ComputedStockRecord) => {
    if (!editingField || editValue === '') return

    setSaving(true)
    try {
      const payload: any = {
        date: record.date,
        product: record.product_id,
        business_unit: record.business_unit_id,
      }

      if (editingField === 'opening') {
        payload.opening_stock = parseFloat(editValue)
      } else if (editingField === 'physical') {
        payload.physical_closing = parseFloat(editValue)
      }

      await api.post('inventory/daily-stock/', payload)
      addToast({ type: 'success', title: 'Updated', message: 'Stock record updated successfully' })
      refetch()
      handleCancelEdit()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Update Failed', message: extractErrorMessage(error, 'Could not update stock') })
    } finally {
      setSaving(false)
    }
  }

  // That day's own difference (the variance carries every earlier day's too)
  const dayDiff = (r: { variance: number | null; day_change?: number | null }) =>
    r.variance === null ? null : (r.day_change ?? r.variance)

  const getVarianceBadge = (variance: number | null) => {
    if (variance === null) return <Badge variant="secondary">Not Closed</Badge>
    if (Math.abs(variance) < 0.5) return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Perfect</Badge>
    if (variance > 0) return <Badge variant="outline" className="border-red-400 text-red-700 bg-red-50">Shortage</Badge>
    return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50">Overage</Badge>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900"><span className="block text-sm font-medium text-gray-500">{pageTitle}</span>Daily Stock</h1>
            <p className="text-sm text-gray-600 mt-1">Track daily opening, receipts, sales, and closing stock</p>
          </div>
        </div>

        {/* Date Range Filter */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Date Range
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">From</label>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">To</label>
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Sales</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{formatNumber(summary.totalSales)} {unit}</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Receipts</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{formatNumber(summary.totalReceipts)} {unit}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <Fuel className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Shortages</p>
                  <p className="text-2xl font-bold text-red-600 mt-1">{formatNumber(summary.shortages)} {unit}</p>
                </div>
                <div className="p-3 bg-red-50 rounded-lg">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Closed Days</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{summary.closedDays} / {totalCount}</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Stock Records Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5" />
              Daily Stock Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-12">
                <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No stock records found for the selected date range</p>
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
                      {showSent && <TableHead className="text-right">Sent out</TableHead>}
                      <TableHead className="text-right">Book Closing</TableHead>
                      <TableHead className="text-right">Physical Closing</TableHead>
                      <TableHead className="text-right" title="That day's own difference between book and count. Shortages show as −.">Day&apos;s difference</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record) => {
                      const recordKey = `${record.date}-${record.product_id}`
                      const isEditingOpening = editingKey === recordKey && editingField === 'opening'
                      const isEditingPhysical = editingKey === recordKey && editingField === 'physical'

                      return (
                        <TableRow key={recordKey}>
                          <TableCell className="font-medium">{formatDate(record.date)}</TableCell>
                          <TableCell>{record.product_name}</TableCell>
                          <TableCell className="text-right">
                            {isEditingOpening ? (
                              <div className="flex items-center gap-1 justify-end">
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="w-24 h-8 text-right"
                                  autoFocus
                                />
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleSaveEdit(record)}
                                  disabled={saving}
                                >
                                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                </Button>
                                <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 justify-end group">
                                <span>{formatNumber(record.opening_stock)}</span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => handleEdit(recordKey, 'opening', record.opening_stock)}
                                >
                                  <Pencil className="w-3 h-3" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right">{formatNumber(record.receipts)}</TableCell>
                          <TableCell className="text-right">{formatNumber(record.sales)}</TableCell>
                          {showSent && <TableCell className="text-right">{formatNumber(record.sent_out ?? 0)}</TableCell>}
                          <TableCell className="text-right font-semibold">{formatNumber(record.book_closing)}</TableCell>
                          <TableCell className="text-right">
                            {isEditingPhysical ? (
                              <div className="flex items-center gap-1 justify-end">
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="w-24 h-8 text-right"
                                  autoFocus
                                />
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleSaveEdit(record)}
                                  disabled={saving}
                                >
                                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                </Button>
                                <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 justify-end group">
                                <span>{record.physical_closing !== null ? formatNumber(record.physical_closing) : '-'}</span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => handleEdit(recordKey, 'physical', record.physical_closing)}
                                >
                                  <Pencil className="w-3 h-3" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {record.variance !== null ? (
                              <span className={dayDiff(record)! > 0.5 ? 'text-red-600 font-semibold' : dayDiff(record)! < -0.5 ? 'text-green-700 font-semibold' : 'text-gray-500'}
                                title={`Book against count overall: ${record.variance > 0 ? '−' : '+'}${formatNumber(Math.abs(record.variance))}`}>
                                {Math.abs(dayDiff(record)!) < 0.5 ? '0' : `${dayDiff(record)! > 0 ? '−' : '+'}${formatNumber(Math.abs(dayDiff(record)!))}`}
                              </span>
                            ) : '-'}
                          </TableCell>
                          <TableCell>{getVarianceBadge(dayDiff(record))}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
            {totalCount > PAGE_SIZE && (
              <Pagination
                className="mt-4"
                currentPage={page}
                totalPages={totalPages}
                totalCount={totalCount}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
