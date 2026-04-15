'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  ArrowLeft,
  Loader2,
  Fuel,
  Flame,
  Droplets,
  Users,
  TrendingUp,
  DollarSign,
  Package,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  Layers,
  Clock,
} from 'lucide-react'

// ── Config ───────────────────────────────────────────────────────────────────

const PRODUCT_SHORT: Record<string, string> = {
  ago: 'AGO', pms: 'PMS', dpk: 'DPK', lpg: 'LPG', lubricant: 'Lubricant',
}
const PRODUCT_ICONS: Record<string, typeof Fuel> = {
  ago: Fuel, pms: Fuel, dpk: Flame, lpg: Flame, lubricant: Droplets,
}
const PRODUCT_UNITS: Record<string, string> = {
  ago: 'Liters', pms: 'Liters', dpk: 'Liters', lpg: 'Kg', lubricant: 'Liters',
}
const TYPE_LABELS: Record<string, string> = { peddling: 'Peddling', trading: 'Trading' }

// ── Types ────────────────────────────────────────────────────────────────────

interface EntryDetail {
  id: number
  customer_name: string
  quantity: number
  unit_price: number
  total: number
  cost_price: number
  profit: number
  margin_pct: number
  recorded_by: number | null
  recorded_by_name: string | null
  created_at: string
}

interface BatchInfo {
  batch_number: string
  quantity_received: number
  remaining_quantity: number
  cost_per_unit: number
  supplier_name: string
  received_date: string
  exhausted: boolean
}

interface DayDetailResponse {
  activity: {
    id: number
    activity_type: string
    activity_type_display: string
    date: string
    opening_stock: number
    waybill_quantity: number
    quantity_sold: number
    closing_stock: number
    unit_price: number
    revenue: number
    physical_closing_stock: number | null
    shortage: number
    customers_served: number
  }
  analytics: {
    total_cost_of_goods: number
    total_revenue: number
    gross_profit: number
    profit_margin_pct: number
    customers_served: number
    avg_selling_price: number
    avg_cost_price: number
  }
  stock_reconciliation: {
    opening_stock: number
    total_sold: number
    calculated_closing: number
    physical_closing: number | null
    shortage: number | null
    overage: number
  }
  entries: EntryDetail[]
  batches: BatchInfo[]
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function DayDetailPage() {
  const params = useParams()
  const router = useRouter()
  const type = params.type as string
  const activity = params.activity as string
  const dayId = params.id as string

  const productShort = PRODUCT_SHORT[activity] || activity
  const typeLabel = TYPE_LABELS[type] || type
  const unit = PRODUCT_UNITS[activity] || 'Units'
  const ProductIcon = PRODUCT_ICONS[activity] || Fuel
  const pageTitle = `${productShort} ${typeLabel}`
  const accent = type === 'peddling' ? '#D6892E' : '#780E20'

  const formatNum = (n: number) => new Intl.NumberFormat('en-NG').format(n)

  const { data, isLoading, error } = useQuery<DayDetailResponse>({
    queryKey: ['day-detail', dayId],
    queryFn: () => api.get(`sales/daily-activities/${dayId}/day-detail/`),
    enabled: !!dayId,
  })

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin" style={{ color: accent }} />
          <span className="ml-3 text-gray-500">Loading day details...</span>
        </div>
      </AppLayout>
    )
  }

  if (!data) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-32 text-gray-500">
          <Package className="w-12 h-12 mb-3 text-gray-200" />
          <p className="text-lg font-medium">Day record not found</p>
          <Button className="mt-4" variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Go Back
          </Button>
        </div>
      </AppLayout>
    )
  }

  const { activity: act, analytics, stock_reconciliation: stock, entries, batches } = data
  const hasCost = entries.some(e => e.cost_price > 0)
  const dayClosed = act.physical_closing_stock !== null

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => router.push(`/operations/${type}/${activity}`)}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${accent}15` }}>
              <ProductIcon className="w-5 h-5" style={{ color: accent }} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{pageTitle} — {formatDate(act.date)}</h1>
              <p className="text-gray-500 text-sm mt-0.5">
                {act.activity_type_display} daily sales detail
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {dayClosed ? (
              <Badge variant="outline" className="border-green-400 text-green-700 bg-green-50 px-3 py-1">
                <CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Day Closed
              </Badge>
            ) : (
              <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50 px-3 py-1">
                <Clock className="w-3.5 h-3.5 mr-1.5" /> Open
              </Badge>
            )}
          </div>
        </div>

        {/* ── Analytics KPI Cards ───────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Revenue</p>
              <p className="text-xl font-bold" style={{ color: accent }}>{formatCurrency(analytics.total_revenue)}</p>
            </CardContent>
          </Card>
          {hasCost && (
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-4">
                <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Cost of Goods</p>
                <p className="text-xl font-bold text-gray-700">{formatCurrency(analytics.total_cost_of_goods)}</p>
              </CardContent>
            </Card>
          )}
          {hasCost && (
            <Card className={`border-0 shadow-sm ring-1 ${analytics.gross_profit >= 0 ? 'ring-green-100' : 'ring-red-100'}`}>
              <CardContent className="p-4">
                <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Gross Profit</p>
                <p className={`text-xl font-bold ${analytics.gross_profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                  {formatCurrency(analytics.gross_profit)}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{analytics.profit_margin_pct}% margin</p>
              </CardContent>
            </Card>
          )}
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Volume Sold</p>
              <p className="text-xl font-bold text-gray-900">{formatNum(act.quantity_sold)} <span className="text-xs font-normal text-gray-400">{unit}</span></p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Customers</p>
              <p className="text-xl font-bold text-gray-900">{analytics.customers_served}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-4">
              <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">Avg Price</p>
              <p className="text-xl font-bold text-gray-900">{formatCurrency(analytics.avg_selling_price)}</p>
              {hasCost && analytics.avg_cost_price > 0 && (
                <p className="text-xs text-gray-400 mt-0.5">Cost: {formatCurrency(analytics.avg_cost_price)}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Main Content Grid ─────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Entries Table (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Sales Table */}
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-400" />
                    Customer Sales Breakdown
                  </CardTitle>
                  <span className="text-sm text-gray-400">{entries.length} entries</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead className="text-right">Qty ({unit})</TableHead>
                        <TableHead className="text-right">Sell Price</TableHead>
                        {hasCost && <TableHead className="text-right">Cost Price</TableHead>}
                        <TableHead className="text-right">Revenue</TableHead>
                        {hasCost && <TableHead className="text-right">Profit</TableHead>}
                        {hasCost && <TableHead className="text-right">Margin</TableHead>}
                        <TableHead>Recorded By</TableHead>
                        <TableHead>Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.map((entry, idx) => (
                        <TableRow key={entry.id}>
                          <TableCell className="text-gray-400 text-xs">{idx + 1}</TableCell>
                          <TableCell className="font-medium text-gray-900">{entry.customer_name}</TableCell>
                          <TableCell className="text-right font-mono text-sm">{formatNum(entry.quantity)}</TableCell>
                          <TableCell className="text-right text-sm">{formatCurrency(entry.unit_price)}</TableCell>
                          {hasCost && (
                            <TableCell className="text-right text-sm text-gray-600">
                              {entry.cost_price > 0 ? formatCurrency(entry.cost_price) : <span className="text-gray-300">—</span>}
                            </TableCell>
                          )}
                          <TableCell className="text-right font-semibold text-sm">{formatCurrency(entry.total)}</TableCell>
                          {hasCost && (
                            <TableCell className={`text-right font-semibold text-sm ${entry.profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                              {entry.cost_price > 0 ? formatCurrency(entry.profit) : <span className="text-gray-300">—</span>}
                            </TableCell>
                          )}
                          {hasCost && (
                            <TableCell className="text-right text-xs">
                              {entry.cost_price > 0 ? (
                                <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${
                                  entry.margin_pct >= 10 ? 'border-green-300 text-green-700 bg-green-50' :
                                  entry.margin_pct >= 0 ? 'border-amber-300 text-amber-700 bg-amber-50' :
                                  'border-red-300 text-red-700 bg-red-50'
                                }`}>
                                  {entry.margin_pct}%
                                </Badge>
                              ) : <span className="text-gray-300">—</span>}
                            </TableCell>
                          )}
                          <TableCell className="text-xs text-gray-500">{entry.recorded_by_name || '—'}</TableCell>
                          <TableCell className="text-xs text-gray-400">
                            {new Date(entry.created_at).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
                          </TableCell>
                        </TableRow>
                      ))}
                      {/* Totals */}
                      <TableRow className="border-t-2 border-gray-200 bg-gray-50/50 font-semibold">
                        <TableCell></TableCell>
                        <TableCell className="text-gray-700">{entries.length} customers</TableCell>
                        <TableCell className="text-right" style={{ color: accent }}>{formatNum(act.quantity_sold)}</TableCell>
                        <TableCell className="text-right text-gray-500 text-xs">avg {formatCurrency(analytics.avg_selling_price)}</TableCell>
                        {hasCost && <TableCell className="text-right text-gray-500 text-xs">avg {formatCurrency(analytics.avg_cost_price)}</TableCell>}
                        <TableCell className="text-right" style={{ color: accent }}>{formatCurrency(analytics.total_revenue)}</TableCell>
                        {hasCost && (
                          <TableCell className={`text-right ${analytics.gross_profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                            {formatCurrency(analytics.gross_profit)}
                          </TableCell>
                        )}
                        {hasCost && (
                          <TableCell className="text-right">
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-gray-300 text-gray-600">
                              {analytics.profit_margin_pct}%
                            </Badge>
                          </TableCell>
                        )}
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar (1 col) */}
          <div className="space-y-6">
            {/* Stock Reconciliation */}
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-gray-400" />
                  Stock Reconciliation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Opening Stock</span>
                  <span className="font-semibold">{formatNum(stock.opening_stock)} {unit}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Total Sold</span>
                  <span className="font-semibold" style={{ color: accent }}>-{formatNum(stock.total_sold)} {unit}</span>
                </div>
                <div className="border-t pt-2 flex justify-between text-sm">
                  <span className="font-semibold text-gray-700">Calculated Closing</span>
                  <span className="font-bold">{formatNum(stock.calculated_closing)} {unit}</span>
                </div>

                {stock.physical_closing !== null && (
                  <>
                    <div className="border-t pt-2 flex justify-between text-sm">
                      <span className="text-gray-500">Physical Closing</span>
                      <span className="font-semibold">{formatNum(stock.physical_closing)} {unit}</span>
                    </div>
                    <div className={`p-3 rounded-xl ${
                      stock.shortage !== null && stock.shortage > 0.5
                        ? 'bg-red-50 border border-red-200'
                        : stock.overage > 0.5
                          ? 'bg-blue-50 border border-blue-200'
                          : 'bg-green-50 border border-green-200'
                    }`}>
                      {stock.shortage !== null && stock.shortage > 0.5 ? (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-red-700 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4" /> Shortage
                          </span>
                          <span className="font-bold text-red-700">{formatNum(stock.shortage)} {unit}</span>
                        </div>
                      ) : stock.overage > 0.5 ? (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-blue-700 flex items-center gap-1.5">
                            <TrendingUp className="w-4 h-4" /> Overage
                          </span>
                          <span className="font-bold text-blue-700">+{formatNum(stock.overage)} {unit}</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-green-700 flex items-center gap-1.5">
                            <CheckCircle className="w-4 h-4" /> Balanced
                          </span>
                          <span className="font-bold text-green-700">No discrepancy</span>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Profitability Summary */}
            {hasCost && (
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-gray-400" />
                    Profitability
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Revenue</span>
                    <span className="font-semibold">{formatCurrency(analytics.total_revenue)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Cost of Goods</span>
                    <span className="font-semibold text-gray-600">-{formatCurrency(analytics.total_cost_of_goods)}</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between">
                    <span className="font-semibold text-gray-700">Gross Profit</span>
                    <span className={`font-bold text-lg ${analytics.gross_profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                      {formatCurrency(analytics.gross_profit)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Profit Margin</span>
                    <Badge variant="outline" className={`px-2 py-0.5 ${
                      analytics.profit_margin_pct >= 10 ? 'border-green-300 text-green-700 bg-green-50' :
                      analytics.profit_margin_pct >= 0 ? 'border-amber-300 text-amber-700 bg-amber-50' :
                      'border-red-300 text-red-700 bg-red-50'
                    }`}>
                      {analytics.profit_margin_pct}%
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Inventory Batches */}
            {batches.length > 0 && (
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Layers className="w-4 h-4 text-gray-400" />
                    Inventory Batches
                  </CardTitle>
                  <p className="text-xs text-gray-400 mt-0.5">FIFO cost tracking — oldest consumed first</p>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {batches.map((batch) => (
                    <div key={batch.batch_number} className={`p-3 rounded-xl border text-sm ${
                      batch.exhausted
                        ? 'bg-gray-50 border-gray-200 opacity-60'
                        : 'bg-white border-gray-200'
                    }`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-medium text-gray-900 text-xs font-mono">{batch.batch_number}</span>
                        {batch.exhausted ? (
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-gray-300 text-gray-500">Exhausted</Badge>
                        ) : (
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-green-300 text-green-700 bg-green-50">Active</Badge>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        <div>
                          <span className="text-gray-400">Cost/unit:</span>{' '}
                          <span className="font-semibold">{formatCurrency(batch.cost_per_unit)}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Remaining:</span>{' '}
                          <span className="font-semibold">{formatNum(batch.remaining_quantity)}/{formatNum(batch.quantity_received)}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Supplier:</span>{' '}
                          <span className="text-gray-700">{batch.supplier_name || '—'}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Received:</span>{' '}
                          <span className="text-gray-700">{formatDate(batch.received_date)}</span>
                        </div>
                      </div>
                      {/* Usage bar */}
                      {!batch.exhausted && (
                        <div className="mt-2">
                          <div className="w-full bg-gray-100 rounded-full h-1.5">
                            <div
                              className="h-1.5 rounded-full"
                              style={{
                                width: `${(batch.remaining_quantity / batch.quantity_received) * 100}%`,
                                backgroundColor: accent,
                              }}
                            />
                          </div>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {Math.round((batch.remaining_quantity / batch.quantity_received) * 100)}% remaining
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
