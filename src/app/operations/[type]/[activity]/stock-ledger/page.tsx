'use client'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useOperationParams } from '@/hooks/useOperationParams'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useApiList } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { formatDate, formatNumber } from '@/lib/utils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import {
  BookOpen, Loader2, BarChart3, Calendar, Fuel,
} from 'lucide-react'

interface StockMovement {
  id: number
  product: number
  product_name?: string
  business_unit: number
  business_unit_name?: string
  movement_type: string
  quantity: string
  balance_before: string
  balance_after: string
  reference_type: string
  reference_id: number | null
  description: string
  business_date?: string
  created_at: string
}

interface LedgerEntry {
  id: number
  date: string
  type: string
  description: string
  quantity: number
  balance_before: number
  balance_after: number
  reference_type: string
  reference_id: number | null
}

// Paginated; the balances and totals describe the whole ledger, not the page
interface LedgerResponse {
  count: number
  next: string | null
  previous: string | null
  results: LedgerEntry[]
  product_id: number
  business_unit_id: number
  opening_balance: number
  current_balance: number
  total_in: number
  total_out: number
  total_entries: number
}

interface Product { id: number; name: string }
interface BusinessUnit { id: number; name: string; activity_type: string | null }

const movementBadge = (type: string) => {
  switch (type) {
    case 'purchase_in':
      return <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-green-300 text-green-700 bg-green-50">Purchase In</Badge>
    case 'sale_out':
      return <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-orange-300 text-orange-700 bg-orange-50">Sale Out</Badge>
    case 'transfer_in':
      return <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-blue-300 text-blue-700 bg-blue-50">Transfer In</Badge>
    case 'transfer_out':
      return <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-300 text-amber-700 bg-amber-50">Transfer Out</Badge>
    case 'adjustment':
      return <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-purple-300 text-purple-700 bg-purple-50">Adjustment</Badge>
    default:
      return <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{type}</Badge>
  }
}

/** Movement descriptions are stored text (some older ones use " — "); show them with a colon. */
const readable = (d?: string | null) => (d || '').replace(/\s+—\s+/g, ': ').replace(/^\[[^\]]*import\]\s*/i, '')

export default function StockLedgerPage() {
  const { type, activity, activityType } = useOperationParams()

  const pageTitle = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`

  const [picked, setProduct] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  // The unit's own product is the ledger to open on (a station sells one: Garki's LPG)
  const { data: unitInfo } = useQuery<{ product_id: number | null }>({
    queryKey: ['opening-info', activityType],
    queryFn: () => api.get('sales/daily-activities/opening-stock/', { activity_type: activityType }),
    enabled: !!activityType,
  })
  const product = picked ?? (unitInfo?.product_id ? String(unitInfo.product_id) : '')
  const pageSize = 30

  const { data: productsData } = useApiList<Product>('products-ledger', 'products/', { page_size: 200 })

  // Fetch business unit for this activity type
  const { data: buData } = useApiList<BusinessUnit>(`bus-${activityType}`, 'business-units/', {
    page_size: 50,
    activity_type: activityType
  })
  const businessUnit = buData?.results?.[0]

  const products = productsData?.results || []

  // Use ledger endpoint when product is selected
  const hasFilters = !!product && !!businessUnit

  const { data: ledgerData, isLoading: ledgerLoading } = useQuery<LedgerResponse>({
    queryKey: [`stock-ledger-${activityType}`, product, businessUnit?.id, page],
    queryFn: () => api.get('inventory/stock-movements/ledger/', {
      product, business_unit: businessUnit!.id, page, page_size: pageSize, newest_first: 1,
    }),
    enabled: hasFilters,
  })

  // Fallback: list all movements when no specific product
  const movementParams = useMemo(() => {
    const params: Record<string, any> = { page, page_size: pageSize, ordering: '-business_date' }
    if (product) params.product = product
    if (businessUnit) params.business_unit = businessUnit.id
    return params
  }, [page, product, businessUnit])

  const { data: movementData, isLoading: movementLoading } = useApiList<StockMovement>(
    `stock-movements-${activityType}`, 'inventory/stock-movements/', movementParams,
  )

  const isLoading = hasFilters ? ledgerLoading : movementLoading
  const ledgerEntries = ledgerData?.results || []
  const ledgerCount = ledgerData?.count || 0
  const ledgerTotalPages = Math.ceil(ledgerCount / pageSize)
  const movements = movementData?.results || []
  const totalCount = movementData?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)

  // Summary over the whole ledger (sent alongside each page)
  const summary = {
    currentBalance: ledgerData?.current_balance ?? 0,
    totalIn: ledgerData?.total_in ?? 0,
    totalOut: ledgerData?.total_out ?? 0,
    entries: ledgerData?.total_entries ?? 0,
  }

  const selectedProductName = products.find(p => String(p.id) === product)?.name

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Fuel className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900"><span className="block text-sm font-medium text-gray-500">{pageTitle}</span>Stock Ledger</h1>
              <p className="text-gray-500 text-sm mt-0.5">Stock movement history with running balance per product.</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardContent className="py-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="w-52">
                <label className="block text-xs font-medium text-gray-500 mb-1">Product</label>
                <Select value={product} onValueChange={(v) => { setProduct(v); setPage(1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Products</SelectItem>
                    {products.map(p => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {product && (
                <Button variant="outline" onClick={() => { setProduct(''); setPage(1) }}>Reset</Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards (shown when product selected) */}
        {hasFilters && ledgerData && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-4">
                <p className="text-xs font-medium text-gray-500 mb-1">Current Balance</p>
                <p className="text-base font-bold text-gray-900">{formatNumber(summary.currentBalance)}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-4">
                <p className="text-xs font-medium text-gray-500 mb-1">Total Stock In</p>
                <p className="text-base font-bold text-green-700">{formatNumber(summary.totalIn)}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-4">
                <p className="text-xs font-medium text-gray-500 mb-1">Total Stock Out</p>
                <p className="text-base font-bold text-orange-600">{formatNumber(summary.totalOut)}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-4">
                <p className="text-xs font-medium text-gray-500 mb-1">Total Movements</p>
                <p className="text-base font-bold text-gray-900">{summary.entries}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Ledger Table */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-gray-400" />
                {hasFilters ? `${selectedProductName} · ${pageTitle}` : 'All Stock Movements'}
              </CardTitle>
              <span className="text-sm text-gray-400">
                {hasFilters ? `${ledgerCount} entries` : `${totalCount} movements`}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <span className="ml-3 text-gray-500">Loading...</span>
              </div>
            ) : hasFilters ? (
              /* Ledger with running balance */
              ledgerEntries.length === 0 ? (
                <div className="text-center py-16 text-gray-500">
                  <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                  <p>No stock movements found for this product.</p>
                </div>
              ) : (
                <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Balance Before</TableHead>
                        <TableHead className="text-right">Balance After</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ledgerEntries.map((e) => {
                        const isIn = e.type === 'purchase_in' || e.type === 'transfer_in'
                        return (
                          <TableRow key={e.id}>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                <span className="text-sm">{formatDate(e.date)}</span>
                              </div>
                            </TableCell>
                            <TableCell>{movementBadge(e.type)}</TableCell>
                            <TableCell className="text-sm text-gray-700 max-w-xs truncate" title={e.description}>{readable(e.description)}</TableCell>
                            <TableCell className={`text-right font-semibold text-sm ${isIn ? 'text-green-700' : 'text-orange-600'}`}>
                              {isIn ? '+' : '-'}{formatNumber(e.quantity)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm text-gray-500">{formatNumber(e.balance_before)}</TableCell>
                            <TableCell className="text-right font-mono text-sm font-semibold">{formatNumber(e.balance_after)}</TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
                {ledgerTotalPages > 1 && (
                  <div className="mt-4">
                    <Pagination currentPage={page} totalPages={ledgerTotalPages} totalCount={ledgerCount} pageSize={pageSize} onPageChange={setPage} />
                  </div>
                )}
                </>
              )
            ) : (
              /* General movements list */
              movements.length === 0 ? (
                <div className="text-center py-16 text-gray-500">
                  <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                  <p>No stock movements found. Select a product for the detailed ledger.</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Product</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">Balance</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {movements.map((m) => {
                          const isIn = m.movement_type === 'purchase_in' || m.movement_type === 'transfer_in'
                          return (
                            <TableRow key={m.id}>
                              <TableCell className="text-sm">{formatDate(m.business_date || m.created_at)}</TableCell>
                              <TableCell className="font-medium text-sm">{m.product_name || `#${m.product}`}</TableCell>
                              <TableCell>{movementBadge(m.movement_type)}</TableCell>
                              <TableCell className="text-sm text-gray-700 max-w-xs truncate" title={m.description}>{readable(m.description)}</TableCell>
                              <TableCell className={`text-right font-semibold text-sm ${isIn ? 'text-green-700' : 'text-orange-600'}`}>
                                {isIn ? '+' : '-'}{formatNumber(parseFloat(m.quantity))}
                              </TableCell>
                              <TableCell className="text-right font-mono text-sm font-semibold">{formatNumber(parseFloat(m.balance_after))}</TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                  {totalPages > 1 && (
                    <div className="mt-4">
                      <Pagination currentPage={page} totalPages={totalPages} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} />
                    </div>
                  )}
                </>
              )
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
