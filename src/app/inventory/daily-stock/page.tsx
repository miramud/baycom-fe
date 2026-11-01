'use client'

import { useState, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useApiList } from '@/hooks/useApiQuery'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { formatDate, formatNumber, formatCurrency } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Loader2, ClipboardList, Package, TrendingDown, TrendingUp, BarChart3,
  AlertTriangle, CheckCircle, Calendar, Pencil, Check, X,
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
  /** Sent to other units (Trading → Peddling, the Kuchikau plant's truck) */
  sent_out?: number
  book_closing: number
  physical_closing: number | null
  variance: number | null
}

interface ComputedResponse {
  count: number
  next: string | null
  previous: string | null
  date_from: string
  date_to: string
  results: ComputedStockRecord[]
  /** Over the whole date range and unit filter, not just this page */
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

const PAGE_SIZE = 25

interface BusinessUnit {
  id: number
  name: string
  activity_type: string | null
}

export default function DailyStockPage() {
  const today = new Date().toISOString().split('T')[0]
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]

  const queryClient = useQueryClient()
  const { addToast } = useToast()

  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo)
  const [dateTo, setDateTo] = useState(today)
  const [filterBU, setFilterBU] = useState('')
  const [page, setPage] = useState(1)

  // Inline editing state
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editingField, setEditingField] = useState<'opening' | 'physical' | null>(null)
  const [editValue, setEditValue] = useState('')
  const [saving, setSaving] = useState(false)

  const { data: buData } = useApiList<BusinessUnit>('bus-stock', 'business-units/', { page_size: 50 })
  const businessUnits = (buData?.results || []).filter(bu => bu.activity_type)

  // A new range or unit starts again at page 1
  useEffect(() => { setPage(1) }, [dateFrom, dateTo, filterBU])

  const queryParams: Record<string, string> = {
    date_from: dateFrom, date_to: dateTo, page: String(page), page_size: String(PAGE_SIZE),
  }
  if (filterBU) queryParams.business_unit = filterBU

  const { data, isLoading } = useQuery<ComputedResponse>({
    queryKey: ['daily-stock-computed', dateFrom, dateTo, filterBU, page],
    queryFn: () => api.get('inventory/daily-stock/computed/', queryParams),
  })

  const records = data?.results || []

  const totalCount = data?.count ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  // The cards cover the whole range (from the server), not just this page
  const summary = {
    totalSales: data?.summary?.total_sales ?? 0,
    totalReceipts: data?.summary?.total_receipts ?? 0,
    shortages: data?.summary?.shortages ?? 0,
    overages: data?.summary?.overages ?? 0,
    closedDays: data?.summary?.closed_days ?? 0,
    totalRecords: totalCount,
  }
  const showSent = (data?.summary?.total_sent_out ?? 0) > 0

  const startEdit = (record: ComputedStockRecord, field: 'opening' | 'physical') => {
    const key = `${record.date}-${record.product_id}-${record.business_unit_id}`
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

  const saveEdit = async (record: ComputedStockRecord) => {
    if (!editValue || !editingField) return
    setSaving(true)
    try {
      const payload: any = {
        date: record.date,
        product_id: record.product_id,
        business_unit_id: record.business_unit_id,
      }

      if (editingField === 'opening') {
        payload.opening_stock = editValue
      } else {
        payload.physical_closing = editValue
      }

      await api.post('inventory/daily-stock/update-physical-stock/', payload)

      const fieldName = editingField === 'opening' ? 'Opening stock' : 'Physical stock'
      addToast({
        type: 'success',
        title: 'Updated',
        message: `${fieldName} updated for ${record.product_name} on ${formatDate(record.date)}`,
      })
      setEditingKey(null)
      setEditingField(null)
      setEditValue('')
      queryClient.invalidateQueries({ queryKey: ['daily-stock-computed'] })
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

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Daily Stock Control</h1>
          <p className="text-gray-500 mt-1">Auto-computed stock reconciliation from operations, GRN receipts, and sales data.</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-gray-500 mb-1">Days Tracked</p>
              <p className="text-xl font-bold text-gray-900">{summary.totalRecords}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-gray-500 mb-1">Total Receipts</p>
              <p className="text-xl font-bold text-[#164E20]">{formatNumber(summary.totalReceipts)}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-gray-500 mb-1">Total Sales</p>
              <p className="text-xl font-bold text-[#780E20]">{formatNumber(summary.totalSales)}</p>
            </CardContent>
          </Card>
          <Card className={`border-0 shadow-sm ring-1 ${summary.shortages > 0 ? 'ring-red-200' : 'ring-gray-100'}`}>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-gray-500 mb-1">Total Shortage</p>
              <p className={`text-xl font-bold ${summary.shortages > 0 ? 'text-red-600' : 'text-gray-400'}`}>{formatNumber(summary.shortages)}</p>
            </CardContent>
          </Card>
          <Card className={`border-0 shadow-sm ring-1 ${summary.overages > 0 ? 'ring-blue-200' : 'ring-gray-100'}`}>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-gray-500 mb-1">Total Overage</p>
              <p className={`text-xl font-bold ${summary.overages > 0 ? 'text-blue-600' : 'text-gray-400'}`}>{formatNumber(summary.overages)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardContent className="py-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="w-44">
                <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div className="w-44">
                <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
              <div className="w-52">
                <label className="block text-xs font-medium text-gray-500 mb-1">Business Unit</label>
                <Select value={filterBU} onValueChange={setFilterBU}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Operations" />
                    <SelectContent>
                      <SelectItem value="">All Operations</SelectItem>
                      {businessUnits.map((bu) => (
                        <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
              <Button variant="outline" onClick={() => { setDateFrom(thirtyDaysAgo); setDateTo(today); setFilterBU('') }}>
                Reset
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stock Table */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-gray-400" />
                Stock Reconciliation
              </CardTitle>
              <span className="text-sm text-gray-400">{formatNumber(totalCount)} records</span>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Computing stock data...</span>
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-16 text-gray-500">
                <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                <p className="text-lg font-medium">No stock activity found</p>
                <p className="text-sm text-gray-400 mt-1">Record sales or receive goods to see stock data here.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Business Unit</TableHead>
                      <TableHead className="text-right">Opening</TableHead>
                      <TableHead className="text-right">Receipts</TableHead>
                      <TableHead className="text-right">Sales</TableHead>
                      {showSent && <TableHead className="text-right">Sent out</TableHead>}
                      <TableHead className="text-right">Book Closing</TableHead>
                      <TableHead className="text-right">Physical</TableHead>
                      <TableHead className="text-right">Variance</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((r) => {
                      const key = `${r.date}-${r.product_id}-${r.business_unit_id}`
                      const isEditingOpening = editingKey === key && editingField === 'opening'
                      const isEditingPhysical = editingKey === key && editingField === 'physical'
                      const isEditing = editingKey === key
                      return (
                        <TableRow key={key} className={isEditing ? 'bg-blue-50/30' : ''}>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              <span className="text-sm font-medium">{formatDate(r.date)}</span>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium text-gray-900">{r.product_name}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">{r.business_unit_name}</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {isEditingOpening ? (
                                <Input
                                  type="number"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveEdit(r)
                                    if (e.key === 'Escape') cancelEdit()
                                  }}
                                  className="h-8 text-sm text-right w-28"
                                  autoFocus
                                  placeholder="Opening stock"
                                />
                              ) : (
                                <span className="font-mono text-sm">{formatNumber(r.opening_stock)}</span>
                              )}
                              {!isEditing && r.sales > 0 && (
                                <button
                                  type="button"
                                  onClick={() => startEdit(r, 'opening')}
                                  className="p-1 text-gray-300 hover:text-blue-500 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {r.receipts > 0 ? (
                              <span className="text-[#164E20] font-semibold">+{formatNumber(r.receipts)}</span>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {r.sales > 0 ? (
                              <span className="text-[#780E20] font-semibold">-{formatNumber(r.sales)}</span>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </TableCell>
                          {showSent && (
                            <TableCell className="text-right text-sm">
                              {r.sent_out ? <span className="text-[#780E20] font-semibold">-{formatNumber(r.sent_out)}</span>
                                : <span className="text-gray-300">—</span>}
                            </TableCell>
                          )}
                          <TableCell className="text-right font-mono text-sm font-semibold">{formatNumber(r.book_closing)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {isEditingPhysical ? (
                                <Input
                                  type="number"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveEdit(r)
                                    if (e.key === 'Escape') cancelEdit()
                                  }}
                                  className="h-8 text-sm text-right w-28"
                                  autoFocus
                                  placeholder="Physical stock"
                                />
                              ) : r.physical_closing !== null ? (
                                <span className="font-mono font-semibold text-sm">{formatNumber(r.physical_closing)}</span>
                              ) : (
                                <span className="text-gray-400 text-xs italic">Not set</span>
                              )}
                              {!isEditing && r.sales > 0 && (
                                <button
                                  type="button"
                                  onClick={() => startEdit(r, 'physical')}
                                  className="p-1 text-gray-300 hover:text-blue-500 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {isEditing ? (
                              <span className="text-gray-400 text-xs">—</span>
                            ) : r.variance !== null ? (
                              r.variance > 0.5 ? (
                                <span className="text-red-600 font-semibold flex items-center justify-end gap-1">
                                  <AlertTriangle className="w-3 h-3" />
                                  -{formatNumber(r.variance)}
                                </span>
                              ) : r.variance < -0.5 ? (
                                <span className="text-blue-600 font-semibold flex items-center justify-end gap-1">
                                  <TrendingUp className="w-3 h-3" />
                                  +{formatNumber(Math.abs(r.variance))}
                                </span>
                              ) : (
                                <span className="text-green-600 font-medium flex items-center justify-end gap-1">
                                  <CheckCircle className="w-3 h-3" /> OK
                                </span>
                              )
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {isEditing ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => saveEdit(r)}
                                  disabled={saving || !editValue}
                                  className="p-1.5 text-green-500 hover:bg-green-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelEdit}
                                  className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : null}
                          </TableCell>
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
