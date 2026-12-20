'use client'

import { useMemo, useState } from 'react'
import { isFuelProduct } from '@/lib/fuel'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import { fetchAllPages } from '@/lib/fetchAllPages'
import stationApi from '@/lib/station-api'
import { ImportDialog } from '@/components/ui/ImportDialog'
import { useQuery } from '@tanstack/react-query'
import {
  Package, Plus, Search, Loader2, AlertTriangle, CheckCircle,
  Truck, UserRound, Warehouse, Link2, Upload, FileText, Calendar, Droplet,
} from 'lucide-react'

const PAGE_SIZE = 20

// ── Types ────────────────────────────────────────────────────────────────────

interface BusinessUnit {
  id: number
  name: string
  code: string
  activity_type: string | null
}

interface ProductStockRow {
  id: number
  product: number
  product_name: string
  product_code: string
  unit_of_measure: string
  unit_of_measure_display: string
  cost_price: string | number | null
  selling_price: string | number | null
  business_unit: number
  business_unit_name: string
  activity_type: string
  available_quantity: string | number
  reserved_quantity: string | number
  total_ordered: string | number
  total_received: string | number
  transit_loss: string | number
  updated_at: string
}

interface InventoryBatch {
  id: number
  product: number
  product_name?: string
  business_unit: number
  business_unit_name?: string
  batch_number: string
  quantity_ordered: string | number
  quantity_received: string | number
  remaining_quantity: string | number
  transit_loss: string | number
  cost_per_unit: string | number | null
  total_cost: string | number | null
  supplier_name: string
  received_date: string
  created_at: string
}

interface GlobalProduct {
  id: number
  name: string
  code: string
  unit_of_measure: string
  unit_of_measure_display: string
}

interface Vehicle {
  id: number
  plate_number: string
  vehicle_type: string
  capacity: string | number
  activity: string | null
  default_driver: number | null
  default_driver_name: string | null
  default_driver_phone: string | null
  status: string
  is_active: boolean
}

interface Driver {
  id: number
  name: string
  phone: string
  license_number: string
  assigned_vehicle_count: number
  assigned_plates: string[]
  status: string
  is_active: boolean
}

interface Tank {
  id: number
  station: number
  product: number
  product_name: string
  tank_number: string
  capacity: string
  current_level: string
  min_level: string
  status: string
}

type TabKey = 'stock' | 'receipts' | 'trucks' | 'drivers'

interface Props {
  /** 'peddling', 'trading', or 'station' — filters which BUs/vehicles show. */
  scope: 'peddling' | 'trading' | 'station'
  title: string
  /** Station code (for station scope only) */
  stationCode?: string
  /** Fuel code (for station scope only) */
  fuelCode?: string
  /** Specific activity type for exact filtering (e.g., 'ago_peddling', 'pms_trading') */
  activityType?: string
}

const UOM_CHOICES = [
  { value: 'liters', label: 'Litres' },
  { value: 'gallons', label: 'Gallons' },
  { value: 'kilograms', label: 'Kilograms' },
  { value: 'pieces', label: 'Pieces' },
]

const VEHICLE_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'maintenance', label: 'Under Maintenance' },
  { value: 'inactive', label: 'Inactive' },
]

const DRIVER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'on_leave', label: 'On Leave' },
  { value: 'inactive', label: 'Inactive' },
]

// ── Component ────────────────────────────────────────────────────────────────

export function StockManagementView({ scope, title, stationCode, fuelCode, activityType }: Props) {
  const accent = scope === 'peddling' ? '#D6892E' : scope === 'trading' ? '#780E20' : '#164E20'
  const activitySuffix = `_${scope}`

  const [activeTab, setActiveTab] = useState<TabKey>('stock')

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            View and manage stock, trucks, and drivers for all {scope} business units.
          </p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-1">
          <div className="flex gap-1">
            <TabButton
              label="Stock"
              icon={<Warehouse className="w-4 h-4" />}
              active={activeTab === 'stock'}
              accent={accent}
              onClick={() => setActiveTab('stock')}
            />
            <TabButton
              label="Receipts"
              icon={<FileText className="w-4 h-4" />}
              active={activeTab === 'receipts'}
              accent={accent}
              onClick={() => setActiveTab('receipts')}
            />
            <TabButton
              label="Trucks"
              icon={<Truck className="w-4 h-4" />}
              active={activeTab === 'trucks'}
              accent={accent}
              onClick={() => setActiveTab('trucks')}
            />
            <TabButton
              label="Drivers"
              icon={<UserRound className="w-4 h-4" />}
              active={activeTab === 'drivers'}
              accent={accent}
              onClick={() => setActiveTab('drivers')}
            />
          </div>
        </div>

        {activeTab === 'stock' && <StockTab scope={scope} accent={accent} activitySuffix={activitySuffix} activityType={activityType} stationCode={stationCode} fuelCode={fuelCode} />}
        {activeTab === 'receipts' && <ReceiptsTab scope={scope} accent={accent} activitySuffix={activitySuffix} activityType={activityType} stationCode={stationCode} />}
        {activeTab === 'trucks' && <TrucksTab scope={scope} accent={accent} activitySuffix={activitySuffix} activityType={activityType} stationCode={stationCode} />}
        {activeTab === 'drivers' && <DriversTab accent={accent} />}
      </div>
    </AppLayout>
  )
}

function TabButton({
  label, icon, active, accent, onClick,
}: {
  label: string
  icon: React.ReactNode
  active: boolean
  accent: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 px-4 py-2.5 rounded-md font-medium transition-all text-sm ${
        active ? 'text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
      }`}
      style={active ? { backgroundColor: accent } : undefined}
    >
      <span className="flex items-center justify-center gap-2">
        {icon}
        {label}
      </span>
    </button>
  )
}

// ── Stock tab ────────────────────────────────────────────────────────────────

function StockTab({
  scope, accent, activitySuffix, activityType, stationCode, fuelCode,
}: {
  scope: 'peddling' | 'trading' | 'station'
  accent: string
  activitySuffix: string
  activityType?: string
  stationCode?: string
  fuelCode?: string
}) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterBu, setFilterBu] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [viewingReceipts, setViewingReceipts] = useState<ProductStockRow | null>(null)

  // Fetch station by code (for station scope only)
  const { data: stationByCodeData } = useQuery({
    queryKey: ['station-by-code-stock', stationCode],
    queryFn: () => stationApi.getStations({ station_code: stationCode }),
    enabled: scope === 'station' && !!stationCode,
  })
  const currentStation = stationByCodeData?.results?.[0]

  // Load BUs of this scope
  const { data: buData } = useApiList<BusinessUnit>(
    `bus-${scope}`,
    'business-units/',
    { page_size: 50, is_active: true },
  )

  // Filter by exact activity_type if provided, otherwise by suffix
  // For station scope with stationCode, filter to ONLY that station's BU
  const scopedBus = (buData?.results ?? []).filter(b => {
    if (scope === 'station' && currentStation?.business_unit) {
      // Only show the specific station's BU
      return b.id === currentStation.business_unit
    }
    return activityType
      ? b.activity_type === activityType
      : b.activity_type?.endsWith(activitySuffix)
  })

  // Auto-populate filterBu:
  // 1. For station scope - use the station's BU
  // 2. For peddling/trading with activityType - auto-select if only ONE BU exists
  if (!filterBu && scopedBus.length > 0) {
    if (scope === 'station' && currentStation?.business_unit) {
      setFilterBu(String(currentStation.business_unit))
    } else if (activityType && scopedBus.length === 1) {
      // Auto-select the only BU for this specific activity type
      setFilterBu(String(scopedBus[0].id))
    }
  }

  // Load product stocks
  const listParams = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (filterBu) {
      p.business_unit = filterBu
    } else {
      // Filter to the scope's BUs only
      const ids = scopedBus.map(b => b.id)
      if (ids.length > 0) p.business_unit__in = ids.join(',')
    }
    return p
  }, [page, search, filterBu, scopedBus])

  const { data, isLoading, refetch } = useApiList<ProductStockRow>(
    `product-stocks-${scope}`,
    'inventory/product-stocks/',
    listParams,
  )
  let rows = data?.results ?? []
  // Client-side fallback filter (defensive — in case backend doesn't honor __in)
  const scopedBuIds = new Set(scopedBus.map(b => b.id))
  if (!filterBu && scopedBuIds.size > 0) {
    rows = rows.filter(r => scopedBuIds.has(r.business_unit))
  }
  const totalCount = data?.count ?? rows.length
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const totalStock = rows.reduce((s, r) => s + Number(r.available_quantity || 0), 0)
  const outOfStock = rows.filter(r => Number(r.available_quantity || 0) === 0).length

  return (
    <>
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-l-4" style={{ borderLeftColor: accent }}>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Stock Records</p>
            <p className="text-2xl font-bold mt-1" style={{ color: accent }}>{rows.length}</p>
            <p className="text-xs text-gray-400 mt-1">Across {scopedBus.length} {scope} BUs</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#164E20]">
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Total On Hand</p>
            <p className="text-2xl font-bold text-[#164E20] mt-1">
              {new Intl.NumberFormat('en-NG').format(totalStock)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-red-400">
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Out of Stock</p>
            <p className="text-2xl font-bold text-red-500 mt-1">{outOfStock}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters + Add */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle>Product Stock</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search product..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-9 h-9 text-sm"
                />
              </div>
              {/* Only show BU dropdown if there are multiple BUs to choose from */}
              {scopedBus.length > 1 && (
                <div className="w-48">
                  <Select value={filterBu} onValueChange={(v) => { setFilterBu(v); setPage(1) }}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue placeholder="All BUs" />
                      <SelectContent>
                        <SelectItem value="">All BUs</SelectItem>
                        {scopedBus.map(bu => (
                          <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              )}
              <Button
                variant="outline"
                onClick={() => setShowImport(true)}
                disabled={!filterBu}
                title={!filterBu ? 'Select a business unit to import receipts' : undefined}
              >
                <Upload className="w-4 h-4 mr-1" />
                Import
              </Button>
              <Button onClick={() => setShowAdd(true)} style={{ backgroundColor: accent }}>
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: accent }} />
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <Package className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="font-medium">No stock records</p>
              <p className="text-sm mt-1">Add a product to a {scope} BU to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Business Unit</TableHead>
                    <TableHead>UOM</TableHead>
                    <TableHead className="text-right">Ordered</TableHead>
                    <TableHead className="text-right">Received</TableHead>
                    <TableHead className="text-right">Transit Loss</TableHead>
                    <TableHead className="text-right">On Hand</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Selling</TableHead>
                    <TableHead>Last Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => {
                    const onHand = Number(r.available_quantity || 0)
                    const ordered = Number(r.total_ordered || 0)
                    const received = Number(r.total_received || 0)
                    const loss = Number(r.transit_loss || 0)
                    return (
                      <TableRow key={r.id}>
                        <TableCell>
                          <p className="font-medium text-gray-900">{r.product_name}</p>
                          <p className="text-xs text-gray-400 font-mono">{r.product_code}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs" style={{ borderColor: `${accent}40`, color: accent }}>
                            {r.business_unit_name}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">{r.unit_of_measure_display}</TableCell>
                        <TableCell className="text-right text-sm font-mono text-gray-700">
                          {ordered > 0 ? new Intl.NumberFormat('en-NG').format(ordered) : <span className="text-gray-300">—</span>}
                        </TableCell>
                        <TableCell className="text-right text-sm font-mono text-gray-700">
                          {received > 0 ? new Intl.NumberFormat('en-NG').format(received) : <span className="text-gray-300">—</span>}
                        </TableCell>
                        <TableCell className="text-right text-sm font-mono">
                          {loss > 0 ? (
                            <span className="text-red-600 font-semibold">
                              {new Intl.NumberFormat('en-NG').format(loss)}
                            </span>
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </TableCell>
                        <TableCell className={`text-right font-semibold ${onHand === 0 ? 'text-red-500' : 'text-[#164E20]'}`}>
                          {new Intl.NumberFormat('en-NG').format(onHand)}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {r.cost_price ? formatCurrency(Number(r.cost_price)) : '—'}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {r.selling_price ? formatCurrency(Number(r.selling_price)) : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-gray-400">{formatDate(r.updated_at)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setViewingReceipts(r)}
                            className="text-xs"
                          >
                            <FileText className="w-3.5 h-3.5 mr-1" />
                            Receipts
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  className="mt-4"
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {showAdd && (
        <AddStockDialog
          open={showAdd}
          onOpenChange={setShowAdd}
          scopedBus={scopedBus}
          scope={scope}
          accent={accent}
          stationCode={stationCode}
          fuelCode={fuelCode}
          onSuccess={() => { setShowAdd(false); refetch() }}
        />
      )}

      {showImport && (
        <ImportDialog
          open={showImport}
          onOpenChange={setShowImport}
          title={scope === 'station' ? 'Import Past Receipts' : 'Import Product Stock'}
          description={
            filterBu
              ? scope === 'station'
                ? `Upload past stock receipts for ${currentStation?.business_unit_name || 'this station'}. CSV columns: date, product_code, product_name, unit_of_measure, quantity_ordered, quantity_received, unit_cost, total_cost, supplier_name, supplier_contact. Each row creates a stock receipt. Transit loss is auto-calculated from (ordered − received). Note: This import updates accounting records but does NOT automatically update tank levels. Update tank levels separately in Tank Management.`
                : `CSV columns: date, product_code, product_name, unit_of_measure, quantity_ordered, quantity_received, unit_cost, total_cost, supplier_name, supplier_contact. Each row records a stock receipt into the selected BU. Transit loss is auto-calculated from (ordered − received). New suppliers are auto-created when (name, contact) doesn't match an existing one.`
              : `Pick a business unit from the filter above first — stock is imported into one BU at a time.`
          }
          templatePath="inventory/product-stocks/import-template/"
          uploadPath="inventory/product-stocks/bulk-import/"
          templateFileName={scope === 'station' && currentStation ? `${currentStation.station_code}_receipts_template` : `stock_template_${filterBu || 'bu'}`}
          extraFields={{ business_unit: filterBu }}
          accent={accent}
          onSuccess={() => { setShowImport(false); refetch() }}
        />
      )}

      {viewingReceipts && (
        <ReceiptsDialog
          open={!!viewingReceipts}
          onOpenChange={(open) => !open && setViewingReceipts(null)}
          productStock={viewingReceipts}
          accent={accent}
        />
      )}
    </>
  )
}

// ── Receipts tab ─────────────────────────────────────────────────────────────

function ReceiptsTab({
  scope, accent, activitySuffix, activityType, stationCode,
}: {
  scope: 'peddling' | 'trading' | 'station'
  accent: string
  activitySuffix: string
  activityType?: string
  stationCode?: string
}) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterBu, setFilterBu] = useState('')
  const pageSize = 20

  // Fetch station by code (for station scope only)
  const { data: stationByCodeData } = useQuery({
    queryKey: ['station-by-code-receipts', stationCode],
    queryFn: () => stationApi.getStations({ station_code: stationCode }),
    enabled: scope === 'station' && !!stationCode,
  })
  const currentStation = stationByCodeData?.results?.[0]

  // Load BUs of this scope
  const { data: buData } = useApiList<BusinessUnit>(
    `bus-receipts-${scope}`,
    'business-units/',
    { page_size: 50, is_active: true },
  )

  // Filter by exact activity_type if provided, otherwise by suffix
  // For station scope with stationCode, filter to ONLY that station's BU
  const scopedBus = (buData?.results ?? []).filter(b => {
    if (scope === 'station' && currentStation?.business_unit) {
      // Only show the specific station's BU
      return b.id === currentStation.business_unit
    }
    return activityType
      ? b.activity_type === activityType
      : b.activity_type?.endsWith(activitySuffix)
  })

  // Build query params — pull from inventory/batches/ so each row
  // carries per-receipt unit price, total price, and supplier info
  // that StockMovement doesn't expose.
  const params = useMemo(() => {
    const p: Record<string, any> = {
      page,
      page_size: pageSize,
      ordering: '-received_date',
    }
    if (search) p.search = search
    if (filterBu) {
      p.business_unit = filterBu
    } else {
      const ids = scopedBus.map(b => b.id)
      if (ids.length > 0) p.business_unit__in = ids.join(',')
    }
    return p
  }, [page, search, filterBu, scopedBus])

  const { data, isLoading } = useApiList<InventoryBatch>(
    `stock-receipts-${scope}`,
    'inventory/batches/',
    params,
  )

  let batches = data?.results || []
  // Client-side fallback filter for scope (backend may not honour __in)
  const scopedBuIds = new Set(scopedBus.map(b => b.id))
  if (!filterBu && scopedBuIds.size > 0) {
    batches = batches.filter(b => scopedBuIds.has(b.business_unit))
  }

  const totalCount = data?.count ?? batches.length
  const totalPages = Math.ceil(totalCount / pageSize)

  return (
    <>
      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle>Purchase Receipts</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search product..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-9 h-9 text-sm"
                />
              </div>
              {/* Only show BU dropdown if there are multiple BUs to choose from */}
              {scopedBus.length > 1 && (
                <div className="w-48">
                  <Select value={filterBu} onValueChange={(v) => { setFilterBu(v); setPage(1) }}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue placeholder="All BUs" />
                      <SelectContent>
                        <SelectItem value="">All BUs</SelectItem>
                        {scopedBus.map(bu => (
                          <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: accent }} />
            </div>
          ) : batches.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <FileText className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="font-medium">No receipts found</p>
              <p className="text-sm mt-1">Import stock to see receipt transactions here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Batch #</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Business Unit</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Transit Loss</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total Price</TableHead>
                    <TableHead>Supplier</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batches.map((b) => {
                    const isHistorical = b.batch_number?.startsWith('HIST-')
                    const transitLoss = Number(b.transit_loss || 0)
                    return (
                      <TableRow key={b.id} className={isHistorical ? 'bg-gray-50/60' : ''}>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            <span className="text-sm">{formatDate(b.received_date)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate max-w-[180px]" title={b.batch_number}>{b.batch_number}</span>
                            {isHistorical && (
                              <Badge variant="outline" className="border-gray-400 text-gray-600 bg-gray-100 text-[10px] px-1.5 py-0">
                                history
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-sm text-gray-900">{b.product_name || `#${b.product}`}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs" style={{ borderColor: `${accent}40`, color: accent }}>
                            {b.business_unit_name || `#${b.business_unit}`}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-sm text-[#164E20]">
                          +{formatNumber(parseFloat(String(b.quantity_received || 0)))}
                        </TableCell>
                        <TableCell className="text-right text-sm font-mono">
                          {transitLoss > 0 ? (
                            <span className="text-red-600 font-semibold">-{formatNumber(transitLoss)}</span>
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {b.cost_per_unit ? formatCurrency(Number(b.cost_per_unit)) : <span className="text-gray-300">—</span>}
                        </TableCell>
                        <TableCell className="text-right text-sm font-semibold">
                          {b.total_cost ? formatCurrency(Number(b.total_cost)) : <span className="text-gray-300">—</span>}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600 max-w-[180px] truncate">
                          {b.supplier_name || <span className="text-gray-300">—</span>}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  className="mt-4"
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
}

// ── Receipts Dialog ──────────────────────────────────────────────────────────

function ReceiptsDialog({
  open, onOpenChange, productStock, accent,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  productStock: ProductStockRow
  accent: string
}) {
  const { data, isLoading } = useApiList<InventoryBatch>(
    `stock-batches-${productStock.product}-${productStock.business_unit}`,
    'inventory/batches/',
    {
      product: productStock.product,
      business_unit: productStock.business_unit,
      ordering: '-received_date',
      page_size: 100,
    },
  )

  const batches = data?.results || []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" style={{ color: accent }} />
            Stock Receipts — {productStock.product_name}
          </DialogTitle>
          <p className="text-sm text-gray-500 mt-1">
            {productStock.business_unit_name} • {batches.length} receipt(s)
          </p>
        </DialogHeader>

        <div className="px-6 pb-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: accent }} />
            </div>
          ) : batches.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <Package className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="font-medium">No receipts found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Batch #</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Transit Loss</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total Price</TableHead>
                    <TableHead>Supplier</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batches.map((b) => {
                    const isHistorical = b.batch_number?.startsWith('HIST-')
                    const transitLoss = Number(b.transit_loss || 0)
                    return (
                      <TableRow key={b.id} className={isHistorical ? 'bg-gray-50/60' : ''}>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            <span className="text-sm">{formatDate(b.received_date)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate max-w-[200px]" title={b.batch_number}>{b.batch_number}</span>
                            {isHistorical && (
                              <Badge variant="outline" className="border-gray-400 text-gray-600 bg-gray-100 text-[10px] px-1.5 py-0">
                                history
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-sm text-[#164E20]">
                          +{formatNumber(parseFloat(String(b.quantity_received || 0)))}
                        </TableCell>
                        <TableCell className="text-right text-sm font-mono">
                          {transitLoss > 0 ? (
                            <span className="text-red-600 font-semibold">-{formatNumber(transitLoss)}</span>
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {b.cost_per_unit ? formatCurrency(Number(b.cost_per_unit)) : <span className="text-gray-300">—</span>}
                        </TableCell>
                        <TableCell className="text-right text-sm font-semibold">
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
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Add Stock dialog (link existing or create new product) ───────────────────

function AddStockDialog({
  open, onOpenChange, scopedBus, scope, accent, stationCode, fuelCode, onSuccess,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  scopedBus: BusinessUnit[]
  scope: 'peddling' | 'trading' | 'station'
  accent: string
  stationCode?: string
  fuelCode?: string
  onSuccess: () => void
}) {
  const { addToast } = useToast()
  const [mode, setMode] = useState<'link' | 'create'>('link')
  const [submitting, setSubmitting] = useState(false)
  const [buId, setBuId] = useState('')

  // Link mode state
  const [productId, setProductId] = useState<number | null>(null)
  const [productSearch, setProductSearch] = useState('')
  const [linkOpening, setLinkOpening] = useState('')

  // Create mode state
  const [name, setName] = useState('')
  const [uom, setUom] = useState('liters')
  const [cost, setCost] = useState('')
  const [selling, setSelling] = useState('')
  const [createOpening, setCreateOpening] = useState('')

  // Tank integration state (for stations only)
  const [selectedTankId, setSelectedTankId] = useState<number | null>(null)
  const [tankQuantity, setTankQuantity] = useState('')

  const { data: productsData } = useApiList<GlobalProduct>(
    'global-products-link',
    'products/',
    { page_size: 200, is_active: true, search: productSearch },
  )
  let products = productsData?.results ?? []

  // Filter products by fuel type for station scope
  if (scope === 'station' && fuelCode) {
    const fuelCodeUpper = fuelCode.toUpperCase()
    products = products.filter(p => isFuelProduct(p, fuelCodeUpper))
  }

  // Fetch station by code (for station scope)
  const { data: stationByCodeData } = useQuery({
    queryKey: ['station-by-code', stationCode],
    queryFn: () => stationApi.getStations({ station_code: stationCode }),
    enabled: scope === 'station' && !!stationCode,
  })
  const currentStation = stationByCodeData?.results?.[0]

  // Auto-populate business unit when station is loaded
  if (scope === 'station' && currentStation?.business_unit && !buId && open) {
    setBuId(String(currentStation.business_unit))
  }

  // Fetch station info for selected BU (for tank integration) - either from BU selection or from station code
  const { data: stationsData } = useQuery({
    queryKey: ['stations-for-bu', buId],
    queryFn: () => stationApi.getStations({ business_unit: buId }),
    enabled: scope === 'station' && !!buId,
  })
  const selectedStation = currentStation || stationsData?.results?.[0]

  // Fetch tanks for the selected station and product
  const { data: tanksData, isLoading: tanksLoading } = useQuery({
    queryKey: ['tanks-for-receipt', selectedStation?.id, productId],
    queryFn: () => stationApi.getTanks({
      station: selectedStation?.id,
      product: productId,
      status: 'active',
    }),
    enabled: scope === 'station' && !!selectedStation?.id && !!productId && mode === 'link',
  })
  const availableTanks = tanksData?.results ?? []

  // Debug logging
  if (typeof window !== 'undefined' && scope === 'station') {
    console.log('Tank Integration Debug:', {
      scope,
      stationCode,
      currentStation: currentStation?.id,
      currentStationBU: currentStation?.business_unit,
      buId,
      productId,
      mode,
      selectedStation: selectedStation?.id,
      tanksDataCount: tanksData?.results?.length,
      availableTanksCount: availableTanks.length,
      tanksLoading,
      queryEnabled: scope === 'station' && !!selectedStation?.id && !!productId && mode === 'link',
    })
  }

  const reset = () => {
    setMode('link'); setBuId(''); setProductId(null); setProductSearch(''); setLinkOpening('')
    setName(''); setUom('liters'); setCost(''); setSelling(''); setCreateOpening('')
    setSelectedTankId(null); setTankQuantity('')
  }
  const close = () => { onOpenChange(false); reset() }

  const handleSubmit = async () => {
    if (!buId) {
      addToast({ type: 'error', title: 'Required', message: 'Select a business unit.' })
      return
    }
    setSubmitting(true)
    try {
      if (mode === 'link') {
        if (!productId) {
          addToast({ type: 'error', title: 'Required', message: 'Select a product to link.' })
          setSubmitting(false)
          return
        }
        await api.post('inventory/product-stocks/link/', {
          product: productId,
          business_unit: Number(buId),
          opening_quantity: linkOpening || 0,
        })

        // Update tank level if station scope and tank selected
        if (scope === 'station' && selectedTankId && tankQuantity) {
          const selectedTank = availableTanks.find(t => t.id === selectedTankId)
          if (selectedTank) {
            const newLevel = Number(selectedTank.current_level) + Number(tankQuantity)
            await stationApi.updateTank(selectedTankId, {
              current_level: String(newLevel),
            })
          }
        }
      } else {
        if (!name.trim()) {
          addToast({ type: 'error', title: 'Required', message: 'Product name is required.' })
          setSubmitting(false)
          return
        }
        await api.post('products/create-in-bu/', {
          name: name.trim(),
          unit_of_measure: uom,
          cost_price: cost || null,
          selling_price: selling || null,
          business_unit: Number(buId),
          opening_quantity: createOpening || 0,
        })
      }
      addToast({ type: 'success', title: scope === 'station' && selectedTankId ? 'Stock Added & Tank Updated' : 'Stock Added' })
      reset()
      onSuccess()
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Failed',
        message: extractErrorMessage(e, 'Could not add stock.'),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Stock</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-2 space-y-4">
          {scope === 'station' && currentStation ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Station
              </label>
              <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                <p className="font-medium text-gray-900">{currentStation.business_unit_name}</p>
                <p className="text-xs text-gray-500 mt-0.5">Station Code: {stationCode?.toUpperCase()}</p>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Business Unit <span className="text-red-400">*</span>
              </label>
              <Select value={buId} onValueChange={setBuId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a business unit" />
                  <SelectContent>
                    {scopedBus.map(bu => (
                      <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                    ))}
                  </SelectContent>
                </SelectTrigger>
              </Select>
            </div>
          )}

          {/* Mode tabs */}
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setMode('link')}
              className={`flex-1 px-3 py-2 text-sm rounded-md font-medium transition-all ${
                mode === 'link' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
              }`}
            >
              <Link2 className="w-4 h-4 inline mr-1.5" />
              Link existing product
            </button>
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`flex-1 px-3 py-2 text-sm rounded-md font-medium transition-all ${
                mode === 'create' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
              }`}
            >
              <Plus className="w-4 h-4 inline mr-1.5" />
              Create new product
            </button>
          </div>

          {mode === 'link' ? (
            <div className="space-y-3">
              <Input
                placeholder="Search products..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
              />
              <div className="max-h-48 overflow-y-auto border rounded-lg">
                {products.length === 0 ? (
                  <p className="p-4 text-center text-sm text-gray-400">No products.</p>
                ) : products.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProductId(p.id)}
                    className={`w-full px-4 py-2 text-left hover:bg-gray-50 border-b last:border-b-0 ${
                      productId === p.id ? 'bg-[#780E20]/5 border-l-4 border-l-[#780E20]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-gray-500 font-mono">{p.code} — {p.unit_of_measure_display}</p>
                      </div>
                      {productId === p.id && <CheckCircle className="w-4 h-4 text-[#780E20]" />}
                    </div>
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Opening Stock <span className="text-gray-400 text-xs">(optional)</span>
                </label>
                <Input type="number" value={linkOpening} onChange={(e) => setLinkOpening(e.target.value)} placeholder="0" />
              </div>

              {/* Tank Integration for Stations */}
              {scope === 'station' && productId && (
                <>
                  <div className="col-span-full pt-3 border-t">
                    <p className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                      <Droplet className="w-4 h-4" />
                      Update Tank Level <span className="text-gray-400 text-xs font-normal">(optional)</span>
                    </p>
                  </div>
                  {tanksLoading ? (
                    <div className="col-span-full p-3 flex items-center gap-2 text-sm text-gray-600">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Loading tanks...
                    </div>
                  ) : availableTanks.length > 0 ? (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Select Tank</label>
                        <Select value={selectedTankId ? String(selectedTankId) : ''} onValueChange={(v) => setSelectedTankId(v ? Number(v) : null)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a tank to update" />
                            <SelectContent>
                              <SelectItem value="">No tank update</SelectItem>
                              {availableTanks.map(tank => (
                                <SelectItem key={tank.id} value={String(tank.id)}>
                                  {tank.tank_number} - Current: {formatNumber(Number(tank.current_level))} / {formatNumber(Number(tank.capacity))}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </SelectTrigger>
                        </Select>
                      </div>
                      {selectedTankId && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Quantity to Add</label>
                          <Input
                            type="number"
                            step="0.01"
                            value={tankQuantity}
                            onChange={(e) => setTankQuantity(e.target.value)}
                            placeholder="Enter quantity received"
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="col-span-full p-3 bg-amber-50 border border-amber-200 rounded text-sm text-amber-800">
                      <p className="font-medium mb-1">No active tanks found for this product</p>
                      <p className="text-xs">You can still record the receipt, but tank levels won't be updated. Create tanks in Tank Management first.</p>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-400">*</span></label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. AGO" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit <span className="text-red-400">*</span></label>
                  <Select value={uom} onValueChange={setUom}>
                    <SelectTrigger>
                      <SelectValue />
                      <SelectContent>
                        {UOM_CHOICES.map(u => <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>)}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cost Price</label>
                  <Input type="number" value={cost} onChange={(e) => setCost(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price</label>
                  <Input type="number" value={selling} onChange={(e) => setSelling(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Opening Stock <span className="text-gray-400 text-xs">(optional)</span>
                </label>
                <Input type="number" value={createOpening} onChange={(e) => setCreateOpening(e.target.value)} placeholder="0" />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={submitting}>Cancel</Button>
          <Button onClick={handleSubmit} loading={submitting} style={{ backgroundColor: accent }}>
            {mode === 'link' ? 'Link Product' : 'Create Product'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Trucks tab ───────────────────────────────────────────────────────────────

const FLEET_PAGE_SIZE = 20

function TrucksTab({
  scope, accent, activitySuffix, activityType, stationCode,
}: {
  scope: 'peddling' | 'trading' | 'station'
  accent: string
  activitySuffix: string
  activityType?: string
  stationCode?: string
}) {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [page, setPage] = useState(1)

  // The scope is "this activity or unassigned" (or every activity ending in the
  // suffix) — the API's `activity` filter is exact-match only, so read every
  // truck and narrow here, then page the narrowed list.
  const { data, isLoading, refetch } = useQuery({
    queryKey: [`vehicles-${scope}`, 'all'],
    queryFn: () => fetchAllPages<Vehicle>('logistics/vehicles/'),
  })
  const vehicles = (data ?? []).filter(v =>
    activityType
      ? v.activity === activityType || !v.activity
      : !v.activity || v.activity.endsWith(activitySuffix)
  )
  const totalPages = Math.ceil(vehicles.length / FLEET_PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(totalPages, 1))
  const pageVehicles = vehicles.slice((currentPage - 1) * FLEET_PAGE_SIZE, currentPage * FLEET_PAGE_SIZE)

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Trucks</CardTitle>
              <p className="text-xs text-gray-500 mt-0.5">
                Trucks linked to any {scope} activity (or unassigned).
              </p>
            </div>
            <Button onClick={() => { setEditing(null); setShowForm(true) }} style={{ backgroundColor: accent }}>
              <Plus className="w-4 h-4 mr-1" />
              Add Truck
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
          ) : vehicles.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <Truck className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="font-medium">No trucks yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plate Number</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Capacity</TableHead>
                  <TableHead>Activity</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageVehicles.map(v => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono font-medium">{v.plate_number}</TableCell>
                    <TableCell>{v.vehicle_type}</TableCell>
                    <TableCell className="text-right">{Number(v.capacity).toLocaleString('en-NG')}L</TableCell>
                    <TableCell className="text-xs text-gray-500">{v.activity || '—'}</TableCell>
                    <TableCell>{v.default_driver_name || <span className="text-gray-300">—</span>}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-xs ${
                        v.status === 'active' ? 'border-green-300 text-green-700 bg-green-50' :
                        v.status === 'maintenance' ? 'border-amber-300 text-amber-700 bg-amber-50' :
                        'border-gray-300 text-gray-600'
                      }`}>
                        {v.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => { setEditing(v); setShowForm(true) }}>Edit</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalCount={vehicles.length}
              pageSize={FLEET_PAGE_SIZE}
              onPageChange={setPage}
              className="mt-4"
            />
          )}
        </CardContent>
      </Card>

      {showForm && (
        <VehicleFormDialog
          open={showForm}
          onOpenChange={setShowForm}
          vehicle={editing}
          defaultActivity={`ago${activitySuffix}`}
          accent={accent}
          onSuccess={() => { setShowForm(false); refetch() }}
        />
      )}
    </>
  )
}

function VehicleFormDialog({
  open, onOpenChange, vehicle, defaultActivity, accent, onSuccess,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  vehicle: Vehicle | null
  defaultActivity: string
  accent: string
  onSuccess: () => void
}) {
  const { addToast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [plate, setPlate] = useState(vehicle?.plate_number || '')
  const [type, setType] = useState(vehicle?.vehicle_type || '')
  const [capacity, setCapacity] = useState(vehicle ? String(vehicle.capacity) : '')
  const [activity, setActivity] = useState(vehicle?.activity || defaultActivity)
  const [driverId, setDriverId] = useState(vehicle?.default_driver ? String(vehicle.default_driver) : '')
  const [status, setStatus] = useState(vehicle?.status || 'active')

  const { data: driversData } = useQuery({
    queryKey: ['all-drivers', 'all'],
    queryFn: () => fetchAllPages<Driver>('logistics/drivers/'),
  })
  const drivers = driversData ?? []

  const handleSubmit = async () => {
    if (!plate.trim() || !type.trim() || !capacity) {
      addToast({ type: 'error', title: 'Required', message: 'Plate, type, and capacity are required.' })
      return
    }
    setSubmitting(true)
    try {
      const payload: Record<string, any> = {
        plate_number: plate.trim(),
        vehicle_type: type.trim(),
        capacity: capacity,
        activity: activity || null,
        default_driver: driverId ? Number(driverId) : null,
        status,
      }
      if (vehicle) {
        await api.patch(`logistics/vehicles/${vehicle.id}/`, payload)
      } else {
        await api.post('logistics/vehicles/', payload)
      }
      addToast({ type: 'success', title: vehicle ? 'Truck Updated' : 'Truck Added' })
      onSuccess()
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Failed',
        message: extractErrorMessage(e, 'Could not save truck.'),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{vehicle ? 'Edit Truck' : 'Add Truck'}</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-2 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Plate Number <span className="text-red-400">*</span></label>
            <Input value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="e.g. ABC-123-XY" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type <span className="text-red-400">*</span></label>
              <Input value={type} onChange={(e) => setType(e.target.value)} placeholder="Tanker, truck..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Capacity (L) <span className="text-red-400">*</span></label>
              <Input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Default Driver</label>
            <Select value={driverId} onValueChange={setDriverId}>
              <SelectTrigger>
                <SelectValue placeholder="No driver assigned" />
                <SelectContent>
                  <SelectItem value="">No driver</SelectItem>
                  {drivers.map(d => (
                    <SelectItem key={d.id} value={String(d.id)}>
                      {d.name} ({d.license_number})
                    </SelectItem>
                  ))}
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
                <SelectContent>
                  {VEHICLE_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
          <Button onClick={handleSubmit} loading={submitting} style={{ backgroundColor: accent }}>
            {vehicle ? 'Save' : 'Add Truck'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Drivers tab ──────────────────────────────────────────────────────────────

export function DriversTab({ accent }: { accent: string }) {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Driver | null>(null)
  const [page, setPage] = useState(1)

  // Paged on the server
  const { data, isLoading, refetch } = useApiList<Driver>(
    'all-drivers-list', 'logistics/drivers/', { page, page_size: FLEET_PAGE_SIZE, ordering: 'name' },
  )
  const drivers = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / FLEET_PAGE_SIZE)

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Drivers</CardTitle>
              <p className="text-xs text-gray-500 mt-0.5">
                Drivers are standalone records; not tied to user accounts.
              </p>
            </div>
            <Button onClick={() => { setEditing(null); setShowForm(true) }} style={{ backgroundColor: accent }}>
              <Plus className="w-4 h-4 mr-1" />
              Add Driver
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
          ) : drivers.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <UserRound className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="font-medium">No drivers yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>License</TableHead>
                  <TableHead>Assigned Trucks</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drivers.map(d => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell>{d.phone || '—'}</TableCell>
                    <TableCell className="font-mono text-xs">{d.license_number}</TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {d.assigned_vehicle_count > 0 ? (
                        <>
                          <span className="font-semibold">{d.assigned_vehicle_count}</span>
                          <span className="text-xs text-gray-400 ml-1">
                            ({d.assigned_plates.slice(0, 3).join(', ')}
                            {d.assigned_plates.length > 3 ? '…' : ''})
                          </span>
                        </>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-xs ${
                        d.status === 'active' ? 'border-green-300 text-green-700 bg-green-50' :
                        d.status === 'on_leave' ? 'border-amber-300 text-amber-700 bg-amber-50' :
                        'border-gray-300 text-gray-600'
                      }`}>
                        {d.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => { setEditing(d); setShowForm(true) }}>Edit</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {totalPages > 1 && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalCount={totalCount}
              pageSize={FLEET_PAGE_SIZE}
              onPageChange={setPage}
              className="mt-4"
            />
          )}
        </CardContent>
      </Card>

      {showForm && (
        <DriverFormDialog
          open={showForm}
          onOpenChange={setShowForm}
          driver={editing}
          accent={accent}
          onSuccess={() => { setShowForm(false); refetch() }}
        />
      )}
    </>
  )
}

function DriverFormDialog({
  open, onOpenChange, driver, accent, onSuccess,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  driver: Driver | null
  accent: string
  onSuccess: () => void
}) {
  const { addToast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [name, setName] = useState(driver?.name || '')
  const [phone, setPhone] = useState(driver?.phone || '')
  const [license, setLicense] = useState(driver?.license_number || '')
  const [status, setStatus] = useState(driver?.status || 'active')

  const handleSubmit = async () => {
    if (!name.trim() || !license.trim()) {
      addToast({ type: 'error', title: 'Required', message: 'Name and license number are required.' })
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        license_number: license.trim(),
        status,
      }
      if (driver) {
        await api.patch(`logistics/drivers/${driver.id}/`, payload)
      } else {
        await api.post('logistics/drivers/', payload)
      }
      addToast({ type: 'success', title: driver ? 'Driver Updated' : 'Driver Added' })
      onSuccess()
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Failed',
        message: extractErrorMessage(e, 'Could not save driver.'),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{driver ? 'Edit Driver' : 'Add Driver'}</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-2 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-400">*</span></label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">License Number <span className="text-red-400">*</span></label>
            <Input value={license} onChange={(e) => setLicense(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
                <SelectContent>
                  {DRIVER_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
          <Button onClick={handleSubmit} loading={submitting} style={{ backgroundColor: accent }}>
            {driver ? 'Save' : 'Add Driver'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
