'use client'

import { activityLabel } from '@/constants/activities'
import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useOperationParams } from '@/hooks/useOperationParams'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import {
  Select, SelectTrigger, SelectContent, SelectItem, SelectValue,
} from '@/components/ui/Select'
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import {
  useApiDetail, useApiList, useApiCreate,
} from '@/hooks/useApiQuery'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  ArrowLeft, Package, Warehouse, TrendingUp, Loader2,
  AlertCircle, ArrowUpRight, ArrowDownLeft, RefreshCw,
  BarChart3, Layers, SlidersHorizontal, Truck, ClipboardList,
} from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

interface ProductStockDetail {
  id: number
  product: number
  product_name: string
  product_code: string
  product_description: string
  unit_of_measure: string
  unit_of_measure_display: string
  cost_price: string | number | null
  selling_price: string | number | null
  product_is_active: boolean
  business_unit: number
  business_unit_name: string
  activity_type: string | null
  available_quantity: string | number
  reserved_quantity: string | number
  total_ordered: string | number
  total_received: string | number
  transit_loss: string | number
  created_at: string
  updated_at: string
}

interface StockMovement {
  id: number
  movement_type: string
  movement_type_display: string
  quantity: string | number
  balance_before: string | number
  balance_after: string | number
  reference_type: string
  reference_id: number | null
  description: string
  business_date: string | null
  supplier: number | null
  supplier_name: string | null
  supplier_phone: string | null
  created_at: string
  created_by: number | null
}

interface InventoryBatch {
  id: number
  batch_number: string
  quantity_received: string | number
  remaining_quantity: string | number
  cost_per_unit: string | number | null
  total_cost: string | number | null
  supplier_name: string
  received_date: string
  created_at: string
}

interface StockAdjustment {
  id: number
  adjustment_type: string
  adjustment_type_display: string
  quantity: string | number
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  status_display: string
  created_at: string
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const formatNum = (n: number | string) =>
  new Intl.NumberFormat('en-NG').format(Number(n || 0))

const movementIcon = (type: string) => {
  switch (type) {
    case 'purchase_in':
    case 'transfer_in':
      return <ArrowDownLeft className="w-4 h-4 text-[#164E20]" />
    case 'sale_out':
    case 'transfer_out':
      return <ArrowUpRight className="w-4 h-4 text-[#780E20]" />
    case 'adjustment':
      return <RefreshCw className="w-4 h-4 text-[#D6892E]" />
    default:
      return <Package className="w-4 h-4 text-gray-400" />
  }
}

const movementBadge = (type: string, display: string) => {
  switch (type) {
    case 'purchase_in':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50 text-xs">{display}</Badge>
    case 'sale_out':
      return <Badge variant="outline" className="border-[#780E20] text-[#780E20] bg-[#780E20]/5 text-xs">{display}</Badge>
    case 'transfer_in':
      return <Badge variant="outline" className="border-blue-400 text-blue-700 bg-blue-50 text-xs">{display}</Badge>
    case 'transfer_out':
      return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50 text-xs">{display}</Badge>
    case 'adjustment':
      return <Badge variant="outline" className="border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5 text-xs">{display}</Badge>
    default:
      return <Badge variant="secondary" className="text-xs">{display}</Badge>
  }
}

const adjStatusBadge = (status: string, display: string) => {
  switch (status) {
    case 'approved':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50 text-xs">{display}</Badge>
    case 'rejected':
      return <Badge variant="outline" className="border-red-400 text-red-700 bg-red-50 text-xs">{display}</Badge>
    default:
      return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50 text-xs">{display}</Badge>
  }
}

// ── Page ─────────────────────────────────────────────────────────────────────

const MOVEMENT_PAGE_SIZE = 15
const BATCH_PAGE_SIZE = 10

export default function ProductStockDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { type, basePath } = useOperationParams()
  const stockId = params.stockId as string

  const isPeddling = type === 'peddling'
  const accent = isPeddling ? '#D6892E' : '#780E20'
  const accentSoft = `${accent}10`

  const [movePage, setMovePage] = useState(1)
  const [batchPage, setBatchPage] = useState(1)
  const [showAdjust, setShowAdjust] = useState(false)

  const {
    data: stock,
    isLoading: stockLoading,
  } = useApiDetail<ProductStockDetail>(
    `product-stock-detail-${stockId}`,
    `inventory/product-stocks/${stockId}/`,
    !!stockId,
  )

  const productId = stock?.product
  const buId = stock?.business_unit
  const canFetchRelated = !!productId && !!buId

  const { data: movementsData, isLoading: movementsLoading } = useApiList<StockMovement>(
    `stock-movements-${stockId}`,
    'inventory/stock-movements/',
    {
      product: productId,
      business_unit: buId,
      page: movePage,
      page_size: MOVEMENT_PAGE_SIZE,
      ordering: '-created_at',
    },
    canFetchRelated,
  )

  const { data: batchesData, isLoading: batchesLoading } = useApiList<InventoryBatch>(
    `batches-${stockId}`,
    'inventory/batches/',
    {
      product: productId,
      business_unit: buId,
      page: batchPage,
      page_size: BATCH_PAGE_SIZE,
      ordering: '-received_date',
    },
    canFetchRelated,
  )

  const { data: adjustmentsData } = useApiList<StockAdjustment>(
    `stock-adjustments-${stockId}`,
    'inventory/adjustments/',
    {
      product: productId,
      business_unit: buId,
      page_size: 20,
      ordering: '-created_at',
    },
    canFetchRelated,
  )

  const movements = movementsData?.results ?? []
  const moveCount = movementsData?.count ?? 0
  const movePages = Math.ceil(moveCount / MOVEMENT_PAGE_SIZE)

  const batches = batchesData?.results ?? []
  const batchCount = batchesData?.count ?? 0
  const batchPages = Math.ceil(batchCount / BATCH_PAGE_SIZE)

  // Batches list is ordered by -received_date server-side, so index 0 is
  // the most recent receipt date from the CSV / sheet.
  const lastReceivedDate = batches[0]?.received_date ?? null
  const historicalBatchCount = batches.filter(
    (b) => b.batch_number?.startsWith('HIST-'),
  ).length

  const adjustments = adjustmentsData?.results ?? []
  const pendingAdjustments = adjustments.filter((a) => a.status === 'pending')

  if (stockLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-10 bg-gray-200 rounded-lg animate-pulse" />
            <div className="w-60 h-7 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 bg-gray-100 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />
        </div>
      </AppLayout>
    )
  }

  if (!stock) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-24 text-gray-500">
          <AlertCircle className="w-16 h-16 mb-4 text-gray-300" />
          <h2 className="text-2xl font-bold text-gray-900">Stock record not found</h2>
          <p className="text-sm mt-1">This product may no longer be linked to the business unit.</p>
          <Button
            variant="outline"
            onClick={() => router.push(`${basePath}/products`)}
            className="mt-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Products
          </Button>
        </div>
      </AppLayout>
    )
  }

  const uom = stock.unit_of_measure_display || stock.unit_of_measure
  const available = Number(stock.available_quantity || 0)
  const reserved = Number(stock.reserved_quantity || 0)
  const totalReceived = Number(stock.total_received || 0)
  const transitLoss = Number(stock.transit_loss || 0)
  const outOfStock = available === 0

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => router.push(`${basePath}/products`)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900">{stock.product_name}</h1>
                <Badge
                  variant="outline"
                  className="text-xs font-mono"
                  style={{ borderColor: accent, color: accent, backgroundColor: accentSoft }}
                >
                  {stock.product_code}
                </Badge>
                {outOfStock ? (
                  <Badge variant="outline" className="border-red-300 text-red-600 bg-red-50 text-xs">
                    Out of Stock
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-green-400 text-green-700 bg-green-50 text-xs">
                    In Stock
                  </Badge>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1">
                {stock.business_unit_name}
                {stock.activity_type ? ` · ${activityLabel(stock.activity_type)}` : ''}
              </p>
            </div>
          </div>
          <Button onClick={() => setShowAdjust(true)} style={{ backgroundColor: accent }}>
            <SlidersHorizontal className="w-4 h-4 mr-1.5" />
            Adjust Stock
          </Button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SummaryCard
            icon={<Warehouse className="w-5 h-5" style={{ color: accent }} />}
            label="Available"
            value={formatNum(available)}
            sub={uom}
            accent={accent}
            emphasise
          />
          <SummaryCard
            icon={<ClipboardList className="w-5 h-5 text-gray-500" />}
            label="Reserved"
            value={formatNum(reserved)}
            sub={uom}
            accent="#6b7280"
          />
          <SummaryCard
            icon={<Truck className="w-5 h-5 text-[#164E20]" />}
            label="Total Received"
            value={formatNum(totalReceived)}
            sub="all-time"
            accent="#164E20"
          />
          <SummaryCard
            icon={<TrendingUp className="w-5 h-5 text-red-500" />}
            label="Transit Loss"
            value={formatNum(transitLoss)}
            sub={transitLoss > 0 ? 'ordered − received' : 'none recorded'}
            accent={transitLoss > 0 ? '#dc2626' : '#9ca3af'}
          />
        </div>

        {/* Product info + pricing */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-[#780E20] to-[#D6892E]" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <Package className="w-5 h-5 text-[#780E20]" />
                Product Info
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <Row label="Code">
                  <span className="font-mono text-xs">{stock.product_code}</span>
                </Row>
                <Row label="Unit">
                  <span className="font-medium">{uom}</span>
                </Row>
                <Row label="Status">
                  {stock.product_is_active ? (
                    <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50 text-xs">Active</Badge>
                  ) : (
                    <Badge variant="secondary" className="text-xs">Inactive</Badge>
                  )}
                </Row>
                {stock.product_description && (
                  <div className="pt-2 border-t">
                    <p className="text-gray-600 text-xs leading-relaxed">{stock.product_description}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-[#164E20] to-[#D6892E]" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <BarChart3 className="w-5 h-5 text-[#164E20]" />
                Pricing
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <Row label="Cost Price">
                  {stock.cost_price
                    ? <span className="font-medium">{formatCurrency(Number(stock.cost_price))}</span>
                    : <span className="text-gray-300">—</span>}
                </Row>
                <Row label="Selling Price">
                  {stock.selling_price
                    ? <span className="font-medium">{formatCurrency(Number(stock.selling_price))}</span>
                    : <span className="text-gray-300">—</span>}
                </Row>
                <Row label="Linked on">
                  <span className="text-gray-600">{formatDate(stock.created_at)}</span>
                </Row>
                <Row label="Last updated">
                  <span className="text-gray-600">{formatDateTime(stock.updated_at)}</span>
                </Row>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-[#D6892E] to-[#780E20]" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <Layers className="w-5 h-5 text-[#D6892E]" />
                Inventory Snapshot
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <Row label="Last received">
                  {lastReceivedDate
                    ? <span className="font-medium">{formatDate(lastReceivedDate)}</span>
                    : <span className="text-gray-300">—</span>}
                </Row>
                <Row label="FIFO batches">
                  <span className="font-medium">
                    {batchCount}
                    {historicalBatchCount > 0 && (
                      <span className="text-gray-400 text-xs ml-1">
                        ({historicalBatchCount} history)
                      </span>
                    )}
                  </span>
                </Row>
                <Row label="Movements recorded">
                  <span className="font-medium">{moveCount}</span>
                </Row>
                <Row label="Pending adjustments">
                  <span className={`font-medium ${pendingAdjustments.length > 0 ? 'text-amber-600' : ''}`}>
                    {pendingAdjustments.length}
                  </span>
                </Row>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pending adjustments */}
        {pendingAdjustments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <SlidersHorizontal className="w-5 h-5 text-amber-500" />
                Pending Adjustments
                <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50 text-xs ml-2">
                  {pendingAdjustments.length} awaiting approval
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Requested</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingAdjustments.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="text-sm">{formatDateTime(a.created_at)}</TableCell>
                      <TableCell className="text-sm font-medium">{a.adjustment_type_display}</TableCell>
                      <TableCell className="text-right font-semibold">{formatNum(a.quantity)}</TableCell>
                      <TableCell className="text-sm text-gray-600 max-w-[360px] truncate">{a.reason || '-'}</TableCell>
                      <TableCell>{adjStatusBadge(a.status, a.status_display)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* FIFO batches */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <Layers className="w-5 h-5 text-[#780E20]" />
              Inventory Batches (FIFO)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {batchesLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500 text-sm">Loading batches...</span>
              </div>
            ) : batches.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Layers className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                <p className="font-medium">No batches yet</p>
                <p className="text-sm mt-1">Batches appear after stock is received via purchase orders or bulk import.</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Batch #</TableHead>
                      <TableHead>Received</TableHead>
                      <TableHead className="text-right">Received Qty</TableHead>
                      <TableHead className="text-right">Remaining</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Total Price</TableHead>
                      <TableHead>Supplier</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {batches.map((b) => {
                      const remaining = Number(b.remaining_quantity || 0)
                      const received = Number(b.quantity_received || 0)
                      const depleted = remaining === 0
                      const isHistorical = b.batch_number?.startsWith('HIST-')
                      const pct = received > 0 ? Math.round((remaining / received) * 100) : 0
                      return (
                        <TableRow key={b.id} className={isHistorical ? 'bg-gray-50/60' : ''}>
                          <TableCell className="font-mono text-xs">
                            <div className="flex items-center gap-1.5">
                              {b.batch_number}
                              {isHistorical && (
                                <Badge variant="outline" className="border-gray-400 text-gray-600 bg-gray-100 text-[10px] px-1.5 py-0">
                                  history
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">{formatDate(b.received_date)}</TableCell>
                          <TableCell className="text-right text-sm">{formatNum(received)}</TableCell>
                          <TableCell className="text-right">
                            {isHistorical ? (
                              <span className="text-xs text-gray-400 italic">no stock impact</span>
                            ) : (
                              <>
                                <span className={`font-semibold text-sm ${depleted ? 'text-gray-400' : 'text-[#164E20]'}`}>
                                  {formatNum(remaining)}
                                </span>
                                {!depleted && (
                                  <span className="ml-2 text-xs text-gray-400">({pct}%)</span>
                                )}
                              </>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {b.cost_per_unit ? formatCurrency(Number(b.cost_per_unit)) : <span className="text-gray-300">—</span>}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {b.total_cost ? formatCurrency(Number(b.total_cost)) : <span className="text-gray-300">—</span>}
                          </TableCell>
                          <TableCell className="text-sm text-gray-600 max-w-[200px] truncate">
                            {b.supplier_name || <span className="text-gray-300">—</span>}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                {batchPages > 1 && (
                  <Pagination
                    currentPage={batchPage}
                    totalPages={batchPages}
                    totalCount={batchCount}
                    pageSize={BATCH_PAGE_SIZE}
                    onPageChange={setBatchPage}
                    className="mt-4"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Movement history */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <TrendingUp className="w-5 h-5 text-[#D6892E]" />
              Stock Movement History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {movementsLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading movements...</span>
              </div>
            ) : movements.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <TrendingUp className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                <p className="font-medium">No movements yet</p>
                <p className="text-sm mt-1">Movements are recorded automatically for receipts, sales, transfers, and approved adjustments.</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Before</TableHead>
                      <TableHead className="text-right">After</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {movements.map((m) => {
                      const isInbound = m.movement_type === 'purchase_in' || m.movement_type === 'transfer_in'
                      const qty = Number(m.quantity || 0)
                      const isHistorical = (m.description || '').startsWith('Historical receipt')
                      // Prefer the structured business_date field; fall
                      // back to created_at when null (pre-backfill rows).
                      const businessDate = m.business_date
                      const shouldShowSplitDate = Boolean(
                        businessDate && businessDate !== m.created_at.slice(0, 10)
                      )
                      return (
                        <TableRow key={m.id} className={isHistorical ? 'bg-gray-50/60' : ''}>
                          <TableCell className="text-sm">
                            {shouldShowSplitDate && businessDate ? (
                              <div className="flex flex-col">
                                <span className="font-medium">{formatDate(businessDate)}</span>
                                <span className="text-xs text-gray-400">recorded {formatDateTime(m.created_at)}</span>
                              </div>
                            ) : businessDate ? (
                              <span>{formatDate(businessDate)}</span>
                            ) : (
                              formatDateTime(m.created_at)
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              {movementIcon(m.movement_type)}
                              {movementBadge(m.movement_type, m.movement_type_display)}
                              {isHistorical && (
                                <Badge variant="outline" className="border-gray-400 text-gray-600 bg-gray-100 text-[10px] px-1.5 py-0">
                                  history
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            {isHistorical ? (
                              <span className="font-semibold text-gray-500">
                                {formatNum(qty)}
                              </span>
                            ) : (
                              <span className={`font-semibold ${isInbound ? 'text-[#164E20]' : 'text-[#780E20]'}`}>
                                {isInbound ? '+' : '-'}{formatNum(qty)}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm text-gray-500">{formatNum(m.balance_before)}</TableCell>
                          <TableCell className="text-right font-mono text-sm font-semibold">{formatNum(m.balance_after)}</TableCell>
                          <TableCell className="text-sm text-gray-600 max-w-[280px] truncate">
                            {m.description || '-'}
                            {m.supplier_name && (
                              <span className="text-gray-400"> · {m.supplier_name}</span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                {movePages > 1 && (
                  <Pagination
                    currentPage={movePage}
                    totalPages={movePages}
                    totalCount={moveCount}
                    pageSize={MOVEMENT_PAGE_SIZE}
                    onPageChange={setMovePage}
                    className="mt-4"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <AdjustStockDialog
        open={showAdjust}
        onOpenChange={setShowAdjust}
        stock={stock}
        accent={accent}
      />
    </AppLayout>
  )
}

// ── Subcomponents ────────────────────────────────────────────────────────────

function SummaryCard({
  icon, label, value, sub, accent, emphasise = false,
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub: string
  accent: string
  emphasise?: boolean
}) {
  return (
    <Card className="overflow-hidden">
      <div className="h-1" style={{ backgroundColor: accent }} />
      <CardContent className="pt-4">
        <div className="flex items-center gap-2 mb-2">
          {icon}
          <span className="text-sm text-gray-500 font-medium">{label}</span>
        </div>
        <p
          className={`font-bold ${emphasise ? 'text-3xl' : 'text-2xl'}`}
          style={{ color: accent }}
        >
          {value}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
      </CardContent>
    </Card>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-500">{label}</span>
      <span>{children}</span>
    </div>
  )
}

// ── Adjust dialog ────────────────────────────────────────────────────────────

const ADJUSTMENT_TYPES = [
  { value: 'shortage', label: 'Shortage — stock missing / less than expected' },
  { value: 'overage', label: 'Overage — more stock than recorded' },
  { value: 'write_off', label: 'Write-off — damaged / unusable' },
  { value: 'correction', label: 'Correction — fix a data error' },
]

function AdjustStockDialog({
  open, onOpenChange, stock, accent,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  stock: ProductStockDetail
  accent: string
}) {
  const { addToast } = useToast()
  const [adjustmentType, setAdjustmentType] = useState('shortage')
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')

  const createMutation = useApiCreate<StockAdjustment>(
    'inventory/adjustments/',
    `stock-adjustments-${stock.id}`,
  )

  const reset = () => {
    setAdjustmentType('shortage')
    setQuantity('')
    setReason('')
  }

  const close = () => {
    onOpenChange(false)
    reset()
  }

  const handleSubmit = () => {
    const qty = Number(quantity)
    if (!Number.isFinite(qty) || qty <= 0) {
      addToast({
        type: 'error', title: 'Invalid quantity',
        message: 'Quantity must be a positive number.',
      })
      return
    }
    if (!reason.trim()) {
      addToast({
        type: 'error', title: 'Reason required',
        message: 'Provide a reason so an approver can review this adjustment.',
      })
      return
    }

    createMutation.mutate(
      {
        product: stock.product,
        business_unit: stock.business_unit,
        adjustment_type: adjustmentType,
        quantity: qty,
        reason: reason.trim(),
      },
      {
        onSuccess: () => {
          addToast({
            type: 'success', title: 'Adjustment submitted',
            message: 'Pending approval by admin/COO before it affects stock.',
          })
          close()
        },
        onError: (err) => {
          addToast({
            type: 'error', title: 'Could not submit adjustment',
            message: extractErrorMessage(err, 'Unexpected error.'),
          })
        },
      },
    )
  }

  const uom = stock.unit_of_measure_display || stock.unit_of_measure

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Adjust Stock · {stock.product_name}</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-2 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
            Adjustments are created as <strong>pending</strong> and only affect stock levels
            after an admin or COO approves them.
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type <span className="text-red-500">*</span>
            </label>
            <Select value={adjustmentType} onValueChange={setAdjustmentType}>
              <SelectTrigger>
                <SelectValue />
                <SelectContent>
                  {ADJUSTMENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Quantity ({uom}) <span className="text-red-500">*</span>
            </label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="0.00"
            />
            <p className="text-xs text-gray-400 mt-1">
              Current available: {formatNum(stock.available_quantity)} {uom}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason <span className="text-red-500">*</span>
            </label>
            <Textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this adjustment is needed..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={createMutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            loading={createMutation.isPending}
            style={{ backgroundColor: accent }}
          >
            Submit for Approval
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
