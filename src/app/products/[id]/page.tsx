'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { useApiDetail, useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import {
  ArrowLeft,
  Package,
  Loader2,
  AlertCircle,
  Warehouse,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  BarChart3,
} from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

interface Product {
  id: number
  name: string
  code: string
  description?: string
  unit_of_measure: string
  unit_of_measure_display?: string
  cost_price: number | null
  selling_price: number | null
  is_active: boolean
  created_at: string
}

interface ProductStockEntry {
  id: number
  product: number
  business_unit: number
  business_unit_name: string
  activity_type: string | null
  available_quantity: number
  reserved_quantity: number
}

interface StockMovementEntry {
  id: number
  product: number
  business_unit: number
  business_unit_name: string
  movement_type: string
  movement_type_display: string
  quantity: number
  balance_before: number
  balance_after: number
  reference_type: string
  description: string
  created_at: string
}

// ── Helpers ──────────────────────────────────────────────────────────────────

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

const formatNum = (n: number) => new Intl.NumberFormat('en-NG').format(n)

// ── Page Component ───────────────────────────────────────────────────────────

export default function ProductDetailPage() {
  const router = useRouter()
  const params = useParams()
  const productId = params.id as string

  const [movementPage, setMovementPage] = useState(1)

  const { data: product, isLoading: productLoading } = useApiDetail<Product>(
    `product-detail-${productId}`,
    `products/${productId}/`,
    !!productId,
  )

  const { data: stockData } = useApiList<ProductStockEntry>(
    `product-stock-${productId}`,
    'inventory/product-stocks/',
    { product: productId, page_size: 50 },
  )

  const { data: movementsData, isLoading: movementsLoading } = useApiList<StockMovementEntry>(
    `product-movements-${productId}`,
    'inventory/stock-movements/',
    { product: productId, page_size: 15, page: movementPage, ordering: '-created_at' },
  )

  const stocks = stockData?.results ?? []
  const movements = movementsData?.results ?? []
  const movementCount = movementsData?.count ?? 0
  const movementPages = Math.ceil(movementCount / 15)

  const totalStock = stocks.reduce((s, e) => s + Number(e.available_quantity), 0)

  if (productLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-10 bg-gray-200 rounded-lg animate-pulse" />
            <div className="w-48 h-7 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </AppLayout>
    )
  }

  if (!product) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-24 text-gray-500">
          <AlertCircle className="w-16 h-16 mb-4 text-gray-300" />
          <h2 className="text-2xl font-bold text-gray-900">Product Not Found</h2>
          <Button variant="outline" onClick={() => router.push('/products')} className="mt-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Products
          </Button>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.push('/products')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
                <Badge variant={product.is_active ? 'default' : 'secondary'} className={product.is_active ? 'bg-[#164E20]' : ''}>
                  {product.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="text-gray-500 text-sm mt-0.5 font-mono">{product.code}</p>
            </div>
          </div>
        </div>

        {/* Product Info + Total Stock */}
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
                <div className="flex justify-between">
                  <span className="text-gray-500">Unit</span>
                  <span className="font-medium">{product.unit_of_measure_display || product.unit_of_measure}</span>
                </div>
                {product.cost_price != null && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Cost Price</span>
                    <span className="font-medium">{formatCurrency(product.cost_price)}</span>
                  </div>
                )}
                {product.selling_price != null && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Selling Price</span>
                    <span className="font-medium">{formatCurrency(product.selling_price)}</span>
                  </div>
                )}
                {product.description && (
                  <div className="pt-2 border-t">
                    <p className="text-gray-600">{product.description}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-[#164E20] to-[#D6892E]" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <Warehouse className="w-5 h-5 text-[#164E20]" />
                Total Stock
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-[#164E20]">
                {formatNum(totalStock)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {product.unit_of_measure_display || product.unit_of_measure} across {stocks.length} business unit{stocks.length !== 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-[#D6892E] to-[#780E20]" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <BarChart3 className="w-5 h-5 text-[#D6892E]" />
                Movement Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-gray-900">{movementCount}</p>
              <p className="text-sm text-gray-500 mt-1">total stock movements recorded</p>
            </CardContent>
          </Card>
        </div>

        {/* Stock by Business Unit */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <Warehouse className="w-5 h-5 text-[#780E20]" />
              Stock by Business Unit
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stocks.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Warehouse className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                <p className="font-medium">No stock records yet</p>
                <p className="text-sm mt-1">Stock will appear here when goods are received via purchase orders.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {stocks.map((s) => {
                  const isPeddling = s.activity_type?.includes('peddling')
                  const isTrading = s.activity_type?.includes('trading')
                  const color = isPeddling ? '#D6892E' : isTrading ? '#780E20' : '#164E20'

                  return (
                    <div
                      key={s.id}
                      className="rounded-xl border-2 p-4 transition-colors"
                      style={{ borderColor: `${color}20` }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-gray-800">{s.business_unit_name}</span>
                        {isPeddling && <Badge variant="outline" className="border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5 text-xs">Peddling</Badge>}
                        {isTrading && <Badge variant="outline" className="border-[#780E20] text-[#780E20] bg-[#780E20]/5 text-xs">Trading</Badge>}
                      </div>
                      <p className="text-3xl font-bold" style={{ color }}>{formatNum(s.available_quantity)}</p>
                      <p className="text-xs text-gray-400 mt-1">{product.unit_of_measure_display || product.unit_of_measure} available</p>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stock Movement History */}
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
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Business Unit</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Balance Before</TableHead>
                      <TableHead className="text-right">Balance After</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {movements.map((m) => {
                      const isInbound = m.movement_type === 'purchase_in' || m.movement_type === 'transfer_in'

                      return (
                        <TableRow key={m.id}>
                          <TableCell className="text-sm">{formatDateTime(m.created_at)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              {movementIcon(m.movement_type)}
                              {movementBadge(m.movement_type, m.movement_type_display)}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm font-medium">{m.business_unit_name}</TableCell>
                          <TableCell className="text-right">
                            <span className={`font-semibold ${isInbound ? 'text-[#164E20]' : 'text-[#780E20]'}`}>
                              {isInbound ? '+' : '-'}{formatNum(m.quantity)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm text-gray-500">{formatNum(m.balance_before)}</TableCell>
                          <TableCell className="text-right font-mono text-sm font-semibold">{formatNum(m.balance_after)}</TableCell>
                          <TableCell className="text-sm text-gray-600 max-w-[200px] truncate">{m.description || '-'}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                {movementPages > 1 && (
                  <Pagination
                    currentPage={movementPage}
                    totalPages={movementPages}
                    totalCount={movementCount}
                    pageSize={15}
                    onPageChange={setMovementPage}
                    className="mt-4"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
