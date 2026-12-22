'use client'

import { useParams, useRouter } from 'next/navigation'
import { useOperationParams } from '@/hooks/useOperationParams'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import api from '@/lib/api-client'
import { InvoiceButton } from '@/components/finance/InvoiceButton'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  ArrowLeft,
  Loader2,
  Fuel,
  Flame,
  Droplets,
  Users,
  TrendingUp,
  TrendingDown,
  Package,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  Layers,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Target,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

// ── Config ───────────────────────────────────────────────────────────────────

const PRODUCT_SHORT: Record<string, string> = { ago: 'AGO', pms: 'PMS', dpk: 'DPK', lpg: 'LPG', lubricant: 'Lubricant' }
const PRODUCT_ICONS: Record<string, typeof Fuel> = { ago: Fuel, pms: Fuel, dpk: Flame, lpg: Flame, lubricant: Droplets }
const PRODUCT_UNITS: Record<string, string> = { ago: 'Litres', pms: 'Litres', dpk: 'Litres', lpg: 'kg', lubricant: 'Litres' }
const TYPE_LABELS: Record<string, string> = { peddling: 'Peddling', trading: 'Trading' }

// ── Types ────────────────────────────────────────────────────────────────────

interface EntryDetail {
  id: number; customer_name: string; quantity: number; unit_price: number
  total: number; cost_price: number; profit: number; margin_pct: number
  recorded_by: number | null; recorded_by_name: string | null; created_at: string
}

interface BatchInfo {
  batch_number: string; quantity_received: number; remaining_quantity: number
  cost_per_unit: number; supplier_name: string; received_date: string; exhausted: boolean
}

interface PrevDay {
  date: string; revenue: number; quantity_sold: number; customers_served: number
  cost_of_goods: number; gross_profit: number; avg_selling_price: number
}

interface Projection {
  next_day_opening_stock: number; avg_7d_revenue: number
  avg_7d_volume: number; avg_7d_customers: number
}

interface DayDetailResponse {
  activity: {
    id: number; activity_type: string; activity_type_display: string; date: string
    opening_stock: number; waybill_quantity: number; quantity_sold: number
    closing_stock: number; unit_price: number; revenue: number
    physical_closing_stock: number | null; shortage: number; customers_served: number
  }
  analytics: {
    total_cost_of_goods: number; total_revenue: number; gross_profit: number
    profit_margin_pct: number; customers_served: number; avg_selling_price: number
    avg_cost_price: number; revenue_change_pct: number; volume_change_pct: number
  }
  stock_reconciliation: {
    opening_stock: number; total_sold: number; calculated_closing: number
    physical_closing: number | null; shortage: number | null; overage: number
  }
  previous_day: PrevDay | null
  projection: Projection
  entries: EntryDetail[]
  batches: BatchInfo[]
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function ChangeBadge({ value, suffix = '%' }: { value: number; suffix?: string }) {
  if (value === 0) return <span className="text-xs text-gray-400">—</span>
  const up = value > 0
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${up ? 'text-green-600' : 'text-red-500'}`}>
      {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
      {up ? '+' : ''}{value}{suffix}
    </span>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function DayDetailPage() {
  const params = useParams()
  const { type, activity, basePath } = useOperationParams()
  const router = useRouter()
  const dayId = params.id as string

  const productShort = PRODUCT_SHORT[activity] || activity
  const typeLabel = TYPE_LABELS[type] || type
  const unit = PRODUCT_UNITS[activity] || 'Units'
  const unitShort = unit === 'kg' ? 'kg' : 'L'
  const ProductIcon = PRODUCT_ICONS[activity] || Fuel
  const pageTitle = `${productShort} ${typeLabel}`
  const accent = type === 'peddling' ? '#D6892E' : '#780E20'

  const fmt = (n: number) => new Intl.NumberFormat('en-NG').format(n)

  const { data, isLoading } = useQuery<DayDetailResponse>({
    queryKey: ['day-detail', dayId],
    queryFn: () => api.get(`sales/daily-activities/${dayId}/day-detail/`),
    enabled: !!dayId,
    staleTime: 10_000,
    refetchOnWindowFocus: true,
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

  const { activity: act, analytics: a, stock_reconciliation: stock, previous_day: prev, projection: proj, entries, batches } = data
  const dayClosed = act.physical_closing_stock !== null && act.physical_closing_stock !== undefined && String(act.physical_closing_stock) !== ''

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => router.push(`${basePath}`)}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${accent}15` }}>
              <ProductIcon className="w-5 h-5" style={{ color: accent }} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{pageTitle}: {formatDate(act.date)}</h1>
              <p className="text-gray-500 text-sm mt-0.5">{act.activity_type_display} daily sales detail</p>
            </div>
          </div>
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

        {/* ── Hero KPIs ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Revenue */}
          <Card className="border-0 shadow-sm ring-1 ring-gray-100 overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Revenue</p>
                  <p className="text-2xl font-bold mt-1.5" style={{ color: accent }}>{formatCurrency(a.total_revenue)}</p>
                  <div className="mt-1.5"><ChangeBadge value={a.revenue_change_pct} /> <span className="text-[11px] text-gray-400 ml-1">vs previous day</span></div>
                </div>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${accent}15` }}>
                  <DollarSign className="w-5 h-5" style={{ color: accent }} />
                </div>
              </div>
            </CardContent>
          </Card>
          {/* Gross Profit */}
          <Card className={`border-0 shadow-sm ring-1 overflow-hidden ${a.gross_profit >= 0 ? 'ring-green-100' : 'ring-red-100'}`}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Gross Profit</p>
                  <p className={`text-2xl font-bold mt-1.5 ${a.gross_profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                    {formatCurrency(a.gross_profit)}
                  </p>
                  <p className="text-xs text-gray-400 mt-1.5">
                    {a.profit_margin_pct}% margin &middot; CoG: {formatCurrency(a.total_cost_of_goods)}
                  </p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${a.gross_profit >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                  {a.gross_profit >= 0 ? <TrendingUp className="w-5 h-5 text-[#164E20]" /> : <TrendingDown className="w-5 h-5 text-red-500" />}
                </div>
              </div>
            </CardContent>
          </Card>
          {/* Volume */}
          <Card className="border-0 shadow-sm ring-1 ring-gray-100 overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Volume Sold</p>
                  <p className="text-2xl font-bold mt-1.5 text-gray-900">{fmt(act.quantity_sold)} <span className="text-sm font-normal text-gray-400">{unit}</span></p>
                  <div className="mt-1.5"><ChangeBadge value={a.volume_change_pct} /> <span className="text-[11px] text-gray-400 ml-1">vs previous day</span></div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center">
                  <Users className="w-5 h-5 text-gray-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Secondary Stats Row ─────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center"><Users className="w-4 h-4 text-gray-400" /></div>
            <div>
              <p className="text-lg font-bold text-gray-900">{a.customers_served}</p>
              <p className="text-[11px] text-gray-500">Customers</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${accent}10` }}>
              <DollarSign className="w-4 h-4" style={{ color: accent }} />
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">{formatCurrency(a.avg_selling_price)}</p>
              <p className="text-[11px] text-gray-500">Avg Sell/{unitShort}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center"><Package className="w-4 h-4 text-gray-400" /></div>
            <div>
              <p className="text-lg font-bold text-gray-900">{a.avg_cost_price > 0 ? formatCurrency(a.avg_cost_price) : '—'}</p>
              <p className="text-[11px] text-gray-500">Avg Cost/{unitShort}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center"><Target className="w-4 h-4 text-amber-500" /></div>
            <div>
              <p className="text-lg font-bold text-gray-900">{a.avg_cost_price > 0 ? formatCurrency(a.avg_selling_price - a.avg_cost_price) : '—'}</p>
              <p className="text-[11px] text-gray-500">Spread/{unitShort}</p>
            </div>
          </div>
        </div>

        {/* ── Main Grid ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Table (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Breakdown */}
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
                        <TableHead className="text-right">Qty ({unitShort})</TableHead>
                        <TableHead className="text-right">Sell Price</TableHead>
                        <TableHead className="text-right">Cost Price</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                        <TableHead className="text-right">Profit</TableHead>
                        <TableHead className="text-right">Margin</TableHead>
                        <TableHead>Recorded By</TableHead>
                        <TableHead>Time</TableHead>
                        <TableHead className="w-10"><span className="sr-only">Invoice</span></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.map((e, i) => (
                        <TableRow key={e.id}>
                          <TableCell className="text-gray-400 text-xs">{i + 1}</TableCell>
                          <TableCell className="font-medium text-gray-900">{e.customer_name}</TableCell>
                          <TableCell className="text-right font-mono text-sm">{fmt(e.quantity)}</TableCell>
                          <TableCell className="text-right text-sm">{formatCurrency(e.unit_price)}</TableCell>
                          <TableCell className="text-right text-sm text-gray-600">
                            {e.cost_price > 0 ? formatCurrency(e.cost_price) : <span className="text-gray-300">—</span>}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-sm">{formatCurrency(e.total)}</TableCell>
                          <TableCell className={`text-right font-semibold text-sm ${e.profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                            {e.cost_price > 0 ? formatCurrency(e.profit) : <span className="text-gray-300">—</span>}
                          </TableCell>
                          <TableCell className="text-right text-xs">
                            {e.cost_price > 0 ? (
                              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${
                                e.margin_pct >= 10 ? 'border-green-300 text-green-700 bg-green-50' :
                                e.margin_pct >= 0 ? 'border-amber-300 text-amber-700 bg-amber-50' :
                                'border-red-300 text-red-700 bg-red-50'
                              }`}>{e.margin_pct}%</Badge>
                            ) : <span className="text-gray-300">—</span>}
                          </TableCell>
                          <TableCell className="text-xs text-gray-500">{e.recorded_by_name || '—'}</TableCell>
                          <TableCell className="text-xs text-gray-400">
                            {new Date(e.created_at).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
                          </TableCell>
                          <TableCell>
                            {/* The customer's tax invoice, as on the Daily Sales list (one click). */}
                            {!e.customer_name?.startsWith('PUMP SALES') && <InvoiceButton saleEntry={e.id} compact />}
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="border-t-2 border-gray-200 bg-gray-50/50 font-semibold">
                        <TableCell></TableCell>
                        <TableCell className="text-gray-700">{entries.length} customers</TableCell>
                        <TableCell className="text-right" style={{ color: accent }}>{fmt(act.quantity_sold)}</TableCell>
                        <TableCell className="text-right text-gray-500 text-xs">avg {formatCurrency(a.avg_selling_price)}</TableCell>
                        <TableCell className="text-right text-gray-500 text-xs">avg {formatCurrency(a.avg_cost_price)}</TableCell>
                        <TableCell className="text-right" style={{ color: accent }}>{formatCurrency(a.total_revenue)}</TableCell>
                        <TableCell className={`text-right ${a.gross_profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                          {formatCurrency(a.gross_profit)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-gray-300 text-gray-600">{a.profit_margin_pct}%</Badge>
                        </TableCell>
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* Previous Day Comparison */}
            {prev && (
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-gray-400" />
                    Comparison vs {formatDate(prev.date)}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead></TableHead>
                          <TableHead className="text-right">Previous Day</TableHead>
                          <TableHead className="text-right">This Day</TableHead>
                          <TableHead className="text-right">Change</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="font-medium text-gray-700">Revenue</TableCell>
                          <TableCell className="text-right text-sm">{formatCurrency(prev.revenue)}</TableCell>
                          <TableCell className="text-right text-sm font-semibold">{formatCurrency(a.total_revenue)}</TableCell>
                          <TableCell className="text-right"><ChangeBadge value={a.revenue_change_pct} /></TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium text-gray-700">Volume Sold</TableCell>
                          <TableCell className="text-right text-sm">{fmt(prev.quantity_sold)} {unitShort}</TableCell>
                          <TableCell className="text-right text-sm font-semibold">{fmt(act.quantity_sold)} {unitShort}</TableCell>
                          <TableCell className="text-right"><ChangeBadge value={a.volume_change_pct} /></TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium text-gray-700">Customers</TableCell>
                          <TableCell className="text-right text-sm">{prev.customers_served}</TableCell>
                          <TableCell className="text-right text-sm font-semibold">{a.customers_served}</TableCell>
                          <TableCell className="text-right">
                            <ChangeBadge value={prev.customers_served > 0 ? Math.round(((a.customers_served - prev.customers_served) / prev.customers_served) * 100) : 0} />
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium text-gray-700">Avg Price/{unitShort}</TableCell>
                          <TableCell className="text-right text-sm">{formatCurrency(prev.avg_selling_price)}</TableCell>
                          <TableCell className="text-right text-sm font-semibold">{formatCurrency(a.avg_selling_price)}</TableCell>
                          <TableCell className="text-right">
                            <ChangeBadge value={prev.avg_selling_price > 0 ? Math.round(((a.avg_selling_price - prev.avg_selling_price) / prev.avg_selling_price) * 100) : 0} />
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium text-gray-700">Gross Profit</TableCell>
                          <TableCell className="text-right text-sm">{formatCurrency(prev.gross_profit)}</TableCell>
                          <TableCell className="text-right text-sm font-semibold">{formatCurrency(a.gross_profit)}</TableCell>
                          <TableCell className="text-right">
                            <ChangeBadge value={prev.gross_profit > 0 ? Math.round(((a.gross_profit - prev.gross_profit) / prev.gross_profit) * 100) : 0} />
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Sidebar (1 col) */}
          <div className="space-y-5">
            {/* Stock Reconciliation */}
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-gray-400" />
                  Stock Reconciliation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Opening Stock</span>
                  <span className="font-semibold">{fmt(stock.opening_stock)} {unitShort}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Total Sold</span>
                  <span className="font-semibold" style={{ color: accent }}>-{fmt(stock.total_sold)} {unitShort}</span>
                </div>
                <div className="border-t pt-2 flex justify-between text-sm">
                  <span className="font-semibold text-gray-700">Calculated Closing</span>
                  <span className="font-bold">{fmt(stock.calculated_closing)} {unitShort}</span>
                </div>
                {stock.physical_closing !== null && stock.physical_closing !== undefined && (
                  <>
                    <div className="border-t pt-2 flex justify-between text-sm">
                      <span className="text-gray-500">Physical Closing</span>
                      <span className="font-semibold">{fmt(stock.physical_closing)} {unitShort}</span>
                    </div>
                    <div className={`p-3 rounded-xl ${
                      stock.shortage !== null && stock.shortage > 0.5 ? 'bg-red-50 border border-red-200' :
                      stock.overage > 0.5 ? 'bg-blue-50 border border-blue-200' :
                      'bg-green-50 border border-green-200'
                    }`}>
                      {stock.shortage !== null && stock.shortage > 0.5 ? (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-red-700 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Shortage</span>
                          <span className="font-bold text-red-700">{fmt(stock.shortage)} {unitShort}</span>
                        </div>
                      ) : stock.overage > 0.5 ? (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-blue-700 flex items-center gap-1.5"><TrendingUp className="w-4 h-4" /> Overage</span>
                          <span className="font-bold text-blue-700">+{fmt(stock.overage)} {unitShort}</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-green-700 flex items-center gap-1.5"><CheckCircle className="w-4 h-4" /> Balanced</span>
                          <span className="font-bold text-green-700">No discrepancy</span>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Profitability */}
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-gray-400" /> Profitability
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Revenue</span>
                  <span className="font-semibold">{formatCurrency(a.total_revenue)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Cost of Goods</span>
                  <span className="font-semibold text-gray-600">-{formatCurrency(a.total_cost_of_goods)}</span>
                </div>
                <div className="border-t pt-2 flex justify-between">
                  <span className="font-semibold text-gray-700">Gross Profit</span>
                  <span className={`font-bold text-lg ${a.gross_profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                    {formatCurrency(a.gross_profit)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Profit Margin</span>
                  <Badge variant="outline" className={`px-2 py-0.5 ${
                    a.profit_margin_pct >= 10 ? 'border-green-300 text-green-700 bg-green-50' :
                    a.profit_margin_pct >= 0 ? 'border-amber-300 text-amber-700 bg-amber-50' :
                    'border-red-300 text-red-700 bg-red-50'
                  }`}>{a.profit_margin_pct}%</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Next Day Projection */}
            <Card className="border-0 shadow-sm ring-1 ring-blue-100 bg-blue-50/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Target className="w-4 h-4 text-blue-500" />
                  Next Day Projection
                </CardTitle>
                <p className="text-[11px] text-gray-400 mt-0.5">Based on 7-day rolling average</p>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Opening Stock</span>
                  <span className="font-bold text-blue-700">{fmt(proj.next_day_opening_stock)} {unitShort}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Projected Revenue</span>
                  <span className="font-semibold text-gray-700">{formatCurrency(proj.avg_7d_revenue)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Projected Volume</span>
                  <span className="font-semibold text-gray-700">{fmt(proj.avg_7d_volume)} {unitShort}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Projected Customers</span>
                  <span className="font-semibold text-gray-700">{proj.avg_7d_customers}</span>
                </div>
                {proj.avg_7d_volume > 0 && proj.next_day_opening_stock > 0 && (
                  <div className="border-t pt-2 flex justify-between text-sm">
                    <span className="text-gray-500">Days of Stock Left</span>
                    <span className="font-bold text-blue-700">
                      {Math.floor(proj.next_day_opening_stock / proj.avg_7d_volume)} days
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Inventory Batches */}
            {batches.length > 0 && (
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Layers className="w-4 h-4 text-gray-400" /> Inventory Batches
                  </CardTitle>
                  <p className="text-[11px] text-gray-400 mt-0.5">FIFO: oldest consumed first</p>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {batches.map((b) => {
                    const consumed = b.quantity_received - b.remaining_quantity
                    const consumedPct = b.quantity_received > 0 ? (consumed / b.quantity_received) * 100 : 0

                    return (
                    <div key={b.batch_number} className={`p-3 rounded-xl border text-sm ${
                      b.exhausted ? 'bg-gray-50 border-gray-200 opacity-50' : 'bg-white border-gray-200'
                    }`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-medium text-gray-900 text-xs font-mono">{b.batch_number}</span>
                        {b.exhausted ? (
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-gray-300 text-gray-500">Exhausted</Badge>
                        ) : (
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-green-300 text-green-700 bg-green-50">Active</Badge>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        <div><span className="text-gray-400">Cost:</span> <span className="font-semibold">{formatCurrency(b.cost_per_unit)}/{unitShort}</span></div>
                        <div><span className="text-gray-400">Received:</span> <span className="font-semibold">{fmt(b.quantity_received)}</span></div>
                        <div><span className="text-gray-400">Supplier:</span> <span className="text-gray-700">{b.supplier_name || '—'}</span></div>
                        <div><span className="text-gray-400">Date:</span> <span className="text-gray-700">{formatDate(b.received_date)}</span></div>
                      </div>
                      {/* Consumed / Remaining summary */}
                      <div className="mt-2.5 p-2 bg-gray-50 rounded-lg space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Sold from this batch</span>
                          <span className="font-semibold" style={{ color: accent }}>{fmt(consumed)} {unitShort}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Remaining</span>
                          <span className="font-semibold text-gray-900">{fmt(b.remaining_quantity)} {unitShort}</span>
                        </div>
                        {/* Usage bar — shows consumed portion */}
                        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                          <div
                            className="h-2 rounded-full transition-all"
                            style={{
                              width: `${Math.max(consumedPct, consumedPct > 0 ? 2 : 0)}%`,
                              backgroundColor: accent,
                            }}
                          />
                        </div>
                        <p className="text-[10px] text-gray-400">
                          {consumedPct > 0 ? `${consumedPct < 0.1 ? consumedPct.toFixed(2) : consumedPct < 1 ? consumedPct.toFixed(1) : Math.round(consumedPct)}% consumed` : 'Not yet consumed'}
                        </p>
                      </div>
                    </div>
                    )
                  })}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
