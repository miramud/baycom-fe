'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  Search,
  Loader2,
  ClipboardList,
  Eye,
  Download,
  ShoppingCart,
  CheckCircle,
  TruckIcon,
  DollarSign,
  Plus,
  FileText,
  Filter,
} from 'lucide-react'
import Link from 'next/link'

// ── Types ────────────────────────────────────────────────────────────────────

interface PurchaseOrder {
  id: number
  po_number: string
  title: string
  business_unit: number | null
  business_unit_name?: string
  activity_type?: string | null
  supplier: number
  supplier_name?: string
  supplier_detail?: { id: number; name: string }
  memo: number | null
  memo_number?: string
  total_amount: number
  status: string
  delivery_status: string
  expected_delivery?: string
  created_at: string
}

const ACTIVITY_LABELS: Record<string, string> = {
  ago_peddling: 'AGO Peddling', ago_trading: 'AGO Trading',
  pms_peddling: 'PMS Peddling', pms_trading: 'PMS Trading',
  dpk_peddling: 'DPK Peddling', dpk_trading: 'DPK Trading',
  lpg_peddling: 'LPG Peddling', lpg_trading: 'LPG Trading',
  lubricant_peddling: 'Lubricant Peddling', lubricant_trading: 'Lubricant Trading',
}

interface BusinessUnit {
  id: number
  name: string
  activity_type?: string | null
}

const PAGE_SIZE = 10

// ── Badge Helpers ────────────────────────────────────────────────────────────

const statusBadge = (status: string) => {
  switch (status) {
    case 'draft':
      return <Badge variant="secondary">Draft</Badge>
    case 'confirmed':
      return <Badge variant="outline" className="border-blue-400 text-blue-700 bg-blue-50">Confirmed</Badge>
    case 'partially_delivered':
      return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50">Partially Delivered</Badge>
    case 'delivered':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Delivered</Badge>
    case 'cancelled':
      return <Badge variant="destructive">Cancelled</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

const deliveryBadge = (status: string) => {
  switch (status) {
    case 'pending':
      return <Badge variant="secondary">Pending</Badge>
    case 'partial':
      return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50">Partial</Badge>
    case 'completed':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Completed</Badge>
    default:
      return <Badge variant="secondary">{status || '-'}</Badge>
  }
}

// ── Page Component ───────────────────────────────────────────────────────────

export default function PurchaseOrdersPage() {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterBU, setFilterBU] = useState('')

  const { data: buData } = useApiList<BusinessUnit>('business-units', 'business-units/', { page_size: 50 })
  const businessUnits = (buData?.results ?? []).filter((bu) => bu.activity_type)

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (filterBU) p.business_unit = filterBU
    return p
  }, [page, search, filterBU])

  const { data, isLoading } = useApiList<PurchaseOrder>('purchase-orders', 'purchase-orders/', params)

  const orders = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // Compute summary stats from current page (best effort with paginated data)
  const totalPOs = totalCount
  const confirmedCount = orders.filter((po) => po.status === 'confirmed').length
  const partiallyDeliveredCount = orders.filter((po) => po.status === 'partially_delivered').length
  const totalValue = orders.reduce((sum, po) => sum + (parseFloat(String(po.total_amount)) || 0), 0)

  const getSupplierName = (po: PurchaseOrder) => {
    if (po.supplier_name) return po.supplier_name
    if (po.supplier_detail?.name) return po.supplier_detail.name
    return `Supplier #${po.supplier}`
  }

  const handleDownloadPdf = (id: number) => {
    window.open(`http://127.0.0.1:8000/api/v1/purchase-orders/${id}/download-pdf/`)
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Purchase Orders</h1>
            <p className="text-gray-600 mt-1">Manage and track purchase orders to suppliers.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => router.push('/procurement/purchase-orders/create?from_memo=true')}>
              <FileText className="w-4 h-4 mr-2" />
              Create from Memo
            </Button>
            <Button onClick={() => router.push('/procurement/purchase-orders/create')}>
              <Plus className="w-4 h-4 mr-2" />
              Create Purchase Order
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-[#780E20]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Total POs</p>
                  <p className="text-2xl font-bold text-[#780E20] mt-1">{totalPOs}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#780E20]/10 flex items-center justify-center">
                  <ShoppingCart className="w-6 h-6 text-[#780E20]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Confirmed</p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">{confirmedCount}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-blue-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-[#D6892E]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Partially Delivered</p>
                  <p className="text-2xl font-bold text-[#D6892E] mt-1">{partiallyDeliveredCount}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#D6892E]/10 flex items-center justify-center">
                  <TruckIcon className="w-6 h-6 text-[#D6892E]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-[#164E20]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Total Value</p>
                  <p className="text-2xl font-bold text-[#164E20] mt-1">{formatCurrency(totalValue)}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#164E20]/10 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-[#164E20]" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Purchase Orders</CardTitle>
              <div className="flex items-center gap-3">
                <div className="w-48">
                  <Select value={filterBU} onValueChange={(v) => { setFilterBU(v); setPage(1) }}>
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
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search purchase orders..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading purchase orders...</span>
              </div>
            ) : orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <ClipboardList className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No purchase orders found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Create your first purchase order to get started.'}
                </p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>PO #</TableHead>
                      <TableHead>Operation</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Delivery</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((po) => (
                      <TableRow key={po.id}>
                        <TableCell className="font-medium font-mono text-[#780E20]">{po.po_number}</TableCell>
                        <TableCell>
                          {po.activity_type ? (
                            <Badge variant="outline" className={`text-xs ${
                              po.activity_type.includes('peddling')
                                ? 'border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5'
                                : 'border-[#780E20] text-[#780E20] bg-[#780E20]/5'
                            }`}>
                              {ACTIVITY_LABELS[po.activity_type] || po.activity_type}
                            </Badge>
                          ) : (
                            <span className="text-gray-400 text-sm">-</span>
                          )}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">{po.title || '-'}</TableCell>
                        <TableCell>{getSupplierName(po)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(po.total_amount)}</TableCell>
                        <TableCell>{statusBadge(po.status)}</TableCell>
                        <TableCell>{deliveryBadge(po.delivery_status)}</TableCell>
                        <TableCell>{formatDate(po.created_at)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Link href={`/procurement/purchase-orders/${po.id}`}>
                              <Button variant="outline" size="sm">
                                <Eye className="w-3.5 h-3.5 mr-1" />
                                View
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadPdf(po.id)}
                              title="Download PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  className="mt-4"
                />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
