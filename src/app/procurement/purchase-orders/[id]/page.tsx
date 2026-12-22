'use client'

import { openAuthenticatedFile } from '@/lib/openAuthenticatedFile'
import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useApiDetail } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { formatCurrency, formatDate, todayISO } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  ArrowLeft,
  Download,
  Send,
  PackageCheck,
  XCircle,
  Loader2,
  AlertCircle,
  ClipboardList,
  TruckIcon,
  FileText,
  Package,
  Tag,
  Box,
  Star,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'
import Link from 'next/link'
import { useCan } from '@/lib/permissions'

// ── Types ────────────────────────────────────────────────────────────────────

interface GRNItem {
  id: number
  purchase_item: number
  purchase_item_name?: string
  item_name?: string
  product_name?: string
  waybill_quantity: number
  quantity_received: number
  transit_loss: number
}

interface GRN {
  id: number
  grn_number: string
  received_date?: string
  created_at?: string
  notes?: string
  grn_items: GRNItem[]
  total_waybill_quantity?: number
  total_received_quantity?: number
  total_transit_loss?: number
}

interface PurchaseOrderItem {
  id: number
  item?: number | null
  item_name?: string
  product?: number | null
  product_name?: string
  quantity: number
  unit_price: number
  total: number
  quantity_delivered: number
  quantity_remaining: number
}

interface PurchaseOrderDetail {
  id: number
  business_unit: number
  po_number: string
  title: string
  memo: number | null
  memo_number?: string
  memo_detail?: { id: number; memo_number: string }
  supplier: number
  supplier_name?: string
  supplier_detail?: { id: number; name: string }
  total_amount: number
  status: string
  delivery_status: string
  sent_at?: string
  expected_delivery?: string
  notes?: string
  payment_terms?: string
  payment_method?: string
  items: PurchaseOrderItem[]
  grns?: GRN[]
  supplier_rating?: number | null
  supplier_tin?: string
  supplier_invoice_number?: string
  supplier_invoice_date?: string | null
  supplier_irn?: string
  supplier_vat?: string | null
  created_at: string
  updated_at: string
}

interface DeliveryInput {
  purchase_item_id: number
  waybill_quantity: number
  quantity_received: number
}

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

// ── Star Rating Component ───────────────────────────────────────────────────

function StarRating({ rating, onRate, interactive = false }: { rating: number; onRate?: (r: number) => void; interactive?: boolean }) {
  const [hovered, setHovered] = useState(0)

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = interactive ? star <= (hovered || rating) : star <= rating
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => onRate?.(star)}
            onMouseEnter={() => interactive && setHovered(star)}
            onMouseLeave={() => interactive && setHovered(0)}
            className={`${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} transition-transform`}
          >
            <Star
              className={`w-6 h-6 ${
                filled
                  ? 'fill-[#D6892E] text-[#D6892E]'
                  : 'fill-transparent text-gray-300'
              }`}
            />
          </button>
        )
      })}
    </div>
  )
}

// ── Page Component ───────────────────────────────────────────────────────────

export default function PurchaseOrderDetailPage() {
  const router = useRouter()
  const params = useParams()
  const poId = params.id as string
  const queryClient = useQueryClient()
  const { addToast } = useToast()

  const [receiveDialogOpen, setReceiveDialogOpen] = useState(false)
  const [waybillInputs, setWaybillInputs] = useState<Record<number, number>>({})
  const [receivedInputs, setReceivedInputs] = useState<Record<number, number>>({})
  const [deliveryNotes, setDeliveryNotes] = useState('')
  const [receivedDate, setReceivedDate] = useState(todayISO())
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Rating state
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false)
  const [selectedRating, setSelectedRating] = useState(0)

  const { data: po, isLoading } = useApiDetail<PurchaseOrderDetail>(
    `po-detail-${poId}`,
    `purchase-orders/${poId}/`,
    !!poId
  )

  const refreshPO = () => {
    queryClient.invalidateQueries({ queryKey: [`po-detail-${poId}`] })
  }

  // ── Action Handlers ──────────────────────────────────────────────────────

  const handleSend = async () => {
    setActionLoading('send')
    try {
      await api.post(`purchase-orders/${poId}/send/`)
      addToast({ type: 'success', title: 'PO Sent', message: 'Purchase order has been sent to supplier.' })
      refreshPO()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not send PO.') })
    } finally {
      setActionLoading(null)
    }
  }

  const handleConfirm = async () => {
    setActionLoading('confirm')
    try {
      await api.post(`purchase-orders/${poId}/confirm/`)
      addToast({ type: 'success', title: 'PO Confirmed', message: 'Purchase order has been confirmed.' })
      refreshPO()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not confirm PO.') })
    } finally {
      setActionLoading(null)
    }
  }

  const handleCancel = async () => {
    setActionLoading('cancel')
    try {
      await api.post(`purchase-orders/${poId}/cancel/`)
      addToast({ type: 'warning', title: 'PO Cancelled', message: 'Purchase order has been cancelled.' })
      refreshPO()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not cancel PO.') })
    } finally {
      setActionLoading(null)
    }
  }

  const handleDownloadPdf = () => {
    openAuthenticatedFile(`purchase-orders/${poId}/download-pdf/`).catch((e: Error) => addToast({ type: 'error', title: 'PDF', message: e.message }))
  }

  // ── Receive Delivery ─────────────────────────────────────────────────────

  const openReceiveDialog = () => {
    if (!po) return
    const initialWaybill: Record<number, number> = {}
    const initialReceived: Record<number, number> = {}
    po.items.forEach((item) => {
      initialWaybill[item.id] = 0
      initialReceived[item.id] = 0
    })
    setWaybillInputs(initialWaybill)
    setReceivedInputs(initialReceived)
    setDeliveryNotes('')
    setReceivedDate(todayISO())
    setReceiveDialogOpen(true)
  }

  const updateWaybillInput = (itemId: number, value: number) => {
    setWaybillInputs((prev) => ({ ...prev, [itemId]: value }))
  }

  const updateReceivedInput = (itemId: number, value: number) => {
    setReceivedInputs((prev) => ({ ...prev, [itemId]: value }))
  }

  const getTransitLoss = (itemId: number) => {
    const waybill = waybillInputs[itemId] || 0
    const received = receivedInputs[itemId] || 0
    return waybill - received
  }

  const handleReceiveDelivery = async () => {
    if (!po) return

    const deliveries: DeliveryInput[] = []
    for (const item of po.items) {
      const waybillQty = waybillInputs[item.id] || 0
      const receivedQty = receivedInputs[item.id] || 0

      if (waybillQty < 0 || receivedQty < 0) {
        addToast({ type: 'error', title: 'Validation Error', message: `Quantities cannot be negative for ${getItemName(item)}.` })
        return
      }
      if (receivedQty > waybillQty) {
        addToast({ type: 'error', title: 'Validation Error', message: `Received qty cannot exceed waybill qty for "${getItemName(item)}".` })
        return
      }
      if (receivedQty > item.quantity_remaining) {
        addToast({ type: 'error', title: 'Validation Error', message: `Received qty for "${getItemName(item)}" exceeds remaining (${item.quantity_remaining}).` })
        return
      }
      if (waybillQty > 0 || receivedQty > 0) {
        deliveries.push({
          purchase_item_id: item.id,
          waybill_quantity: waybillQty,
          quantity_received: receivedQty,
        })
      }
    }

    if (deliveries.length === 0) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Enter at least one quantity to receive.' })
      return
    }

    if (!receivedDate || receivedDate > todayISO()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Date received cannot be empty or in the future.' })
      return
    }

    setActionLoading('receive')
    try {
      await api.post(`purchase-orders/${poId}/receive/`, {
        deliveries,
        notes: deliveryNotes,
        received_date: receivedDate,
      })
      addToast({ type: 'success', title: 'Delivery Received', message: 'Delivery has been recorded successfully.' })
      setReceiveDialogOpen(false)
      refreshPO()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not record delivery.') })
    } finally {
      setActionLoading(null)
    }
  }

  // ── Supplier Rating ─────────────────────────────────────────────────────

  const handleRateSupplier = async () => {
    if (selectedRating < 1 || selectedRating > 5) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a rating between 1 and 5.' })
      return
    }

    setActionLoading('rate')
    try {
      await api.post(`purchase-orders/${poId}/rate-supplier/`, { rating: selectedRating })
      addToast({ type: 'success', title: 'Supplier Rated', message: `Supplier has been rated ${selectedRating}/5 stars.` })
      setRatingDialogOpen(false)
      refreshPO()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not rate supplier.') })
    } finally {
      setActionLoading(null)
    }
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  const getSupplierName = () => {
    if (!po) return '-'
    if (po.supplier_name) return po.supplier_name
    if (po.supplier_detail?.name) return po.supplier_detail.name
    return `Supplier #${po.supplier}`
  }

  const getMemoNumber = () => {
    if (!po) return null
    if (po.memo_number) return po.memo_number
    if (po.memo_detail?.memo_number) return po.memo_detail.memo_number
    return po.memo ? `#${po.memo}` : null
  }

  const getItemName = (item: PurchaseOrderItem) => {
    return item.item_name || item.product_name || '-'
  }

  const getItemType = (item: PurchaseOrderItem): 'item' | 'product' => {
    return item.item ? 'item' : 'product'
  }

  // Compute waybill qty and transit loss per purchase item from GRNs
  const getGrnTotalsForItem = (purchaseItemId: number) => {
    if (!po?.grns) return { totalWaybill: 0, totalTransitLoss: 0 }
    let totalWaybill = 0
    let totalTransitLoss = 0
    for (const grn of po.grns) {
      for (const grnItem of grn.grn_items) {
        if (grnItem.purchase_item === purchaseItemId) {
          totalWaybill += grnItem.waybill_quantity || 0
          totalTransitLoss += grnItem.transit_loss || 0
        }
      }
    }
    return { totalWaybill, totalTransitLoss }
  }

  // ── Loading State ────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-10 bg-gray-200 rounded-lg animate-pulse" />
            <div className="space-y-2">
              <div className="w-48 h-7 bg-gray-200 rounded animate-pulse" />
              <div className="w-72 h-5 bg-gray-100 rounded animate-pulse" />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-48 bg-gray-100 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />
        </div>
      </AppLayout>
    )
  }

  // ── Not Found ────────────────────────────────────────────────────────────

  if (!po) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-24 text-gray-500">
          <AlertCircle className="w-16 h-16 mb-4 text-gray-300" />
          <h2 className="text-2xl font-bold text-gray-900">Purchase Order Not Found</h2>
          <p className="text-gray-500 mt-2">The purchase order you&apos;re looking for doesn&apos;t exist.</p>
          <Button variant="outline" onClick={() => router.push('/procurement/purchase-orders')} className="mt-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Purchase Orders
          </Button>
        </div>
      </AppLayout>
    )
  }

  const memoNumber = getMemoNumber()
  const items = po.items || []
  const grns = po.grns || []
  const totalOrdered = items.reduce((sum, i) => sum + i.quantity, 0)
  const totalDelivered = items.reduce((sum, i) => sum + i.quantity_delivered, 0)
  const deliveryPercent = totalOrdered > 0 ? Math.round((totalDelivered / totalOrdered) * 100) : 0
  const hasDeliveries = totalDelivered > 0

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.push('/procurement/purchase-orders')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900 font-mono">{po.po_number}</h1>
                {statusBadge(po.status)}
                {deliveryBadge(po.delivery_status)}
              </div>
              <p className="text-gray-500 text-sm mt-0.5">{po.title || 'Purchase Order Details'}</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleDownloadPdf}>
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </Button>
        </div>

        {/* Memo Link */}
        {memoNumber && (
          <div className="flex items-center gap-2 text-sm">
            <FileText className="w-4 h-4 text-[#D6892E]" />
            <span className="text-gray-500">From Memo:</span>
            <Link
              href={`/procurement/memos`}
              className="font-semibold text-[#780E20] hover:underline"
            >
              {memoNumber}
            </Link>
          </div>
        )}

        {/* Three-Column Top Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Supplier Info */}
          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-[#780E20] to-[#D6892E]" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <Package className="w-5 h-5 text-[#780E20]" />
                Supplier Info
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Supplier</span>
                  <span className="font-semibold text-gray-900">{getSupplierName()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Terms</span>
                  <span className="font-medium text-gray-900">{po.payment_terms || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Method</span>
                  <span className="font-medium text-gray-900">{po.payment_method || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Expected Delivery</span>
                  <span className="font-medium text-gray-900">
                    {po.expected_delivery ? formatDate(po.expected_delivery) : '-'}
                  </span>
                </div>
                {po.sent_at && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Sent At</span>
                    <span className="font-medium text-gray-900">{formatDate(po.sent_at)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Financial Summary */}
          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-[#164E20] to-[#D6892E]" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <DollarSign className="w-5 h-5 text-[#164E20]" />
                Financial Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 text-sm">Total Amount</span>
                  <span className="font-bold text-2xl text-[#780E20]">{formatCurrency(po.total_amount)}</span>
                </div>

                <div className="border-t border-gray-100 pt-4">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-gray-500">Delivery Progress</span>
                    <span className="font-semibold text-gray-700">{deliveryPercent}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        deliveryPercent >= 100
                          ? 'bg-[#164E20]'
                          : deliveryPercent > 0
                          ? 'bg-[#D6892E]'
                          : 'bg-gray-300'
                      }`}
                      style={{ width: `${Math.min(100, deliveryPercent)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>{totalDelivered} delivered</span>
                    <span>{totalOrdered} ordered</span>
                  </div>
                </div>

                {po.notes && (
                  <div className="border-t border-gray-100 pt-3">
                    <p className="text-xs text-gray-400 mb-1">Notes</p>
                    <p className="text-sm text-gray-700">{po.notes}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Status & Actions */}
          <div className="space-y-6">
            <Card className="overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-[#D6892E] to-[#780E20]" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-gray-800">
                  <ClipboardList className="w-5 h-5 text-[#D6892E]" />
                  Status & Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Status</span>
                    {statusBadge(po.status)}
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Delivery</span>
                    {deliveryBadge(po.delivery_status)}
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Created</span>
                    <span className="font-medium text-gray-900">{formatDate(po.created_at)}</span>
                  </div>

                  <div className="border-t border-gray-100 pt-4 space-y-2">
                    {po.status === 'draft' && (
                      <Button
                        className="w-full"
                        onClick={handleSend}
                        loading={actionLoading === 'send'}
                        disabled={!!actionLoading}
                      >
                        <Send className="w-4 h-4 mr-2" />
                        Send to Supplier
                      </Button>
                    )}

                    {po.status === 'confirmed' && (
                      <Button
                        className="w-full bg-[#164E20] hover:bg-[#164E20]/90"
                        onClick={openReceiveDialog}
                        disabled={!!actionLoading}
                      >
                        <PackageCheck className="w-4 h-4 mr-2" />
                        Receive Delivery
                      </Button>
                    )}

                    {(po.status === 'confirmed' || po.status === 'draft') && (
                      <Button
                        variant="outline"
                        className="w-full border-red-300 text-red-600 hover:bg-red-50"
                        onClick={handleCancel}
                        loading={actionLoading === 'cancel'}
                        disabled={!!actionLoading}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Cancel PO
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleDownloadPdf}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Supplier Rating Card */}
            <Card className="overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-[#D6892E] to-[#164E20]" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-gray-800">
                  <Star className="w-5 h-5 text-[#D6892E]" />
                  Supplier Rating
                </CardTitle>
              </CardHeader>
              <CardContent>
                {po.supplier_rating ? (
                  <div className="space-y-2">
                    <StarRating rating={po.supplier_rating} />
                    <p className="text-sm text-gray-500">{po.supplier_rating}/5 stars</p>
                  </div>
                ) : hasDeliveries ? (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-500">No rating yet. Rate the supplier based on this order.</p>
                    <Button
                      variant="outline"
                      className="w-full border-[#D6892E] text-[#D6892E] hover:bg-[#D6892E]/10"
                      onClick={() => {
                        setSelectedRating(0)
                        setRatingDialogOpen(true)
                      }}
                    >
                      <Star className="w-4 h-4 mr-2" />
                      Rate Supplier
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">Rating available after deliveries are received.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <SupplierInvoiceCard po={po} onSaved={refreshPO} />

        {/* Items Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <Box className="w-5 h-5 text-[#780E20]" />
              Order Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                <Package className="w-10 h-10 mb-3 text-gray-300" />
                <p className="text-sm">No items in this purchase order.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Qty Ordered</TableHead>
                    <TableHead className="text-right">Qty Delivered</TableHead>
                    <TableHead className="text-right">Qty Remaining</TableHead>
                    <TableHead className="text-right">Waybill Qty</TableHead>
                    <TableHead className="text-right">Transit Loss</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => {
                    const type = getItemType(item)
                    const isFullyDelivered = item.quantity_remaining === 0
                    const hasRemaining = item.quantity_remaining > 0
                    const grnTotals = getGrnTotalsForItem(item.id)

                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{getItemName(item)}</TableCell>
                        <TableCell>
                          {type === 'item' ? (
                            <Badge variant="outline" className="border-[#780E20] text-[#780E20] bg-[#780E20]/5">
                              <Tag className="w-3 h-3 mr-1" />
                              Item
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5">
                              <Box className="w-3 h-3 mr-1" />
                              Product
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-semibold">{item.quantity}</TableCell>
                        <TableCell className="text-right">
                          <span className={isFullyDelivered ? 'text-green-600 font-semibold' : ''}>
                            {item.quantity_delivered}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={`font-semibold ${
                            isFullyDelivered
                              ? 'text-green-600'
                              : hasRemaining
                              ? 'text-amber-600'
                              : ''
                          }`}>
                            {item.quantity_remaining}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          {grnTotals.totalWaybill > 0 ? grnTotals.totalWaybill : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {grnTotals.totalTransitLoss > 0 ? (
                            <span className="text-red-600 font-semibold">{grnTotals.totalTransitLoss}</span>
                          ) : (
                            <span>{grnTotals.totalWaybill > 0 ? '0' : '-'}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(item.unit_price)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(item.total)}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Goods Received Notes (GRN) Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <TruckIcon className="w-5 h-5 text-[#164E20]" />
              Goods Received Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {grns.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                <TruckIcon className="w-10 h-10 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No deliveries recorded yet</p>
                <p className="text-sm mt-1">GRN records will appear here after receiving deliveries.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {grns.map((grn) => {
                  const grnTotalWaybill = grn.total_waybill_quantity ?? grn.grn_items.reduce((sum, gi) => sum + (gi.waybill_quantity || 0), 0)
                  const grnTotalReceived = grn.total_received_quantity ?? grn.grn_items.reduce((sum, gi) => sum + (gi.quantity_received || 0), 0)
                  const grnTotalLoss = grn.total_transit_loss ?? grn.grn_items.reduce((sum, gi) => sum + (gi.transit_loss || 0), 0)

                  return (
                    <div key={grn.id} className="rounded-xl border border-gray-200 overflow-hidden">
                      {/* GRN Header */}
                      <div className="bg-gray-50 px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-200">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-[#780E20]">{grn.grn_number}</span>
                          <span className="text-sm text-gray-500">
                            {formatDate(grn.received_date || grn.created_at || '')}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">Waybill: </span>
                            <span className="font-semibold">{grnTotalWaybill}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Received: </span>
                            <span className="font-semibold text-[#164E20]">{grnTotalReceived}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Transit Loss: </span>
                            <span className={`font-semibold ${grnTotalLoss > 0 ? 'text-red-600' : ''}`}>
                              {grnTotalLoss}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* GRN Items Table */}
                      <div className="px-5 py-3">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Item</TableHead>
                              <TableHead className="text-right">Waybill Qty</TableHead>
                              <TableHead className="text-right">Received Qty</TableHead>
                              <TableHead className="text-right">Transit Loss</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {grn.grn_items.map((grnItem) => {
                              const itemName = grnItem.item_name || grnItem.product_name || grnItem.purchase_item_name || '-'
                              const loss = grnItem.transit_loss || 0

                              return (
                                <TableRow key={grnItem.id}>
                                  <TableCell className="font-medium">{itemName}</TableCell>
                                  <TableCell className="text-right">{grnItem.waybill_quantity}</TableCell>
                                  <TableCell className="text-right text-[#164E20] font-semibold">
                                    {grnItem.quantity_received}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {loss > 0 ? (
                                      <span className="text-red-600 font-semibold">{loss}</span>
                                    ) : (
                                      <span>0</span>
                                    )}
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                        {grn.notes && (
                          <div className="mt-3 pt-3 border-t border-gray-100">
                            <p className="text-xs text-gray-400 mb-1">Notes</p>
                            <p className="text-sm text-gray-600">{grn.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Receive Delivery Dialog */}
        <Dialog open={receiveDialogOpen} onOpenChange={setReceiveDialogOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-[#164E20]" />
                Receive Delivery
              </DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2">
              <p className="text-sm text-gray-500 mb-4">
                Enter the waybill quantity and quantity received for each item. Transit loss is auto-calculated.
              </p>
              <div className="space-y-3">
                {items
                  .filter((item) => item.quantity_remaining > 0)
                  .map((item) => {
                    const transitLoss = getTransitLoss(item.id)

                    return (
                      <div key={item.id} className="rounded-lg border border-gray-200 p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <p className="font-medium text-gray-900">{getItemName(item)}</p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {getItemType(item) === 'item' ? 'Item' : 'Product'}
                            </p>
                          </div>
                          {getItemType(item) === 'item' ? (
                            <Badge variant="outline" className="border-[#780E20] text-[#780E20] bg-[#780E20]/5 text-xs">
                              Item
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5 text-xs">
                              Product
                            </Badge>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-sm mb-3">
                          <div>
                            <p className="text-gray-400 text-xs mb-1">Qty Ordered</p>
                            <p className="font-semibold">{item.quantity}</p>
                          </div>
                          <div>
                            <p className="text-gray-400 text-xs mb-1">Already Delivered</p>
                            <p className="font-semibold text-green-600">{item.quantity_delivered}</p>
                          </div>
                          <div>
                            <p className="text-gray-400 text-xs mb-1">Qty Remaining</p>
                            <p className="font-semibold text-amber-600">{item.quantity_remaining}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-sm">
                          <div>
                            <p className="text-gray-400 text-xs mb-1">Waybill Quantity</p>
                            <Input
                              type="number"
                              min={0}
                              value={waybillInputs[item.id] || ''}
                              onChange={(e) => {
                                const val = parseInt(e.target.value) || 0
                                updateWaybillInput(item.id, Math.max(0, val))
                              }}
                              placeholder="0"
                              className="h-9"
                            />
                          </div>
                          <div>
                            <p className="text-gray-400 text-xs mb-1">Quantity Received</p>
                            <Input
                              type="number"
                              min={0}
                              max={item.quantity_remaining}
                              value={receivedInputs[item.id] || ''}
                              onChange={(e) => {
                                const val = parseInt(e.target.value) || 0
                                updateReceivedInput(item.id, Math.min(Math.max(0, val), item.quantity_remaining))
                              }}
                              placeholder="0"
                              className="h-9"
                            />
                          </div>
                          <div>
                            <p className="text-gray-400 text-xs mb-1">Transit Loss</p>
                            <div className={`h-9 flex items-center px-3 rounded-md border ${
                              transitLoss > 0 ? 'bg-red-50 border-red-200 text-red-600 font-semibold' : 'bg-gray-50 border-gray-200 text-gray-600'
                            }`}>
                              {transitLoss > 0 ? transitLoss : 0}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                {items.filter((item) => item.quantity_remaining > 0).length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <PackageCheck className="w-10 h-10 mx-auto mb-2 text-green-400" />
                    <p className="font-medium">All items have been fully delivered.</p>
                  </div>
                )}
              </div>

              {/* Date received */}
              {items.filter((item) => item.quantity_remaining > 0).length > 0 && (
                <div className="mt-4">
                  <label htmlFor="po-received-date" className="block text-sm font-medium text-gray-700 mb-1">
                    Date Received <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="po-received-date"
                    type="date"
                    value={receivedDate}
                    max={todayISO()}
                    onChange={(e) => setReceivedDate(e.target.value)}
                    className="max-w-[12rem]"
                  />
                  <p className="text-xs text-gray-400 mt-1">The day the truck discharged. Stock is added on this date.</p>
                </div>
              )}

              {/* Delivery Notes */}
              {items.filter((item) => item.quantity_remaining > 0).length > 0 && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Notes</label>
                  <Textarea
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="Any notes about this delivery (condition, driver info, etc.)..."
                    rows={3}
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setReceiveDialogOpen(false)}
                disabled={actionLoading === 'receive'}
              >
                Cancel
              </Button>
              <Button
                className="bg-[#164E20] hover:bg-[#164E20]/90"
                onClick={handleReceiveDelivery}
                loading={actionLoading === 'receive'}
                disabled={items.filter((item) => item.quantity_remaining > 0).length === 0}
              >
                <PackageCheck className="w-4 h-4 mr-2" />
                Confirm Delivery
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Rating Dialog */}
        <Dialog open={ratingDialogOpen} onOpenChange={setRatingDialogOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Star className="w-5 h-5 text-[#D6892E]" />
                Rate Supplier
              </DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-4">
              <p className="text-sm text-gray-500 mb-4">
                Rate <span className="font-semibold text-gray-700">{getSupplierName()}</span> for this purchase order.
              </p>
              <div className="flex justify-center py-4">
                <StarRating rating={selectedRating} onRate={setSelectedRating} interactive />
              </div>
              {selectedRating > 0 && (
                <p className="text-center text-sm text-gray-600 mt-2">
                  {selectedRating === 1 && 'Poor'}
                  {selectedRating === 2 && 'Below Average'}
                  {selectedRating === 3 && 'Average'}
                  {selectedRating === 4 && 'Good'}
                  {selectedRating === 5 && 'Excellent'}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setRatingDialogOpen(false)}
                disabled={actionLoading === 'rate'}
              >
                Cancel
              </Button>
              <Button
                className="bg-[#D6892E] hover:bg-[#D6892E]/90"
                onClick={handleRateSupplier}
                loading={actionLoading === 'rate'}
                disabled={selectedRating === 0}
              >
                <Star className="w-4 h-4 mr-2" />
                Submit Rating
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}

/** The supplier's own invoice for this order, as NRS cleared it. Its IRN is what lets Bayscom claim the VAT it paid. */
function SupplierInvoiceCard({ po, onSaved }: { po: PurchaseOrderDetail; onSaved: () => void }) {
  const { addToast } = useToast()
  const canEdit = useCan()('finance.view')
  const blank = () => ({ supplier_invoice_number: po.supplier_invoice_number || '', supplier_invoice_date: po.supplier_invoice_date || '',
    supplier_irn: po.supplier_irn || '', supplier_vat: po.supplier_vat ?? '' })
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(blank)
  const [saving, setSaving] = useState(false)
  const save = async () => {
    setSaving(true)
    try {
      await api.post(`purchase-orders/${po.id}/supplier-invoice/`, {
        supplier_invoice_number: form.supplier_invoice_number.trim(), supplier_invoice_date: form.supplier_invoice_date || null,
        supplier_irn: form.supplier_irn.trim(), supplier_vat: form.supplier_vat === '' ? null : form.supplier_vat })
      addToast({ type: 'success', title: 'Saved', message: "Supplier's invoice recorded" })
      setEditing(false); onSaved()
    } catch (e) {
      addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e) })
    } finally { setSaving(false) }
  }
  const field = (label: string, value: React.ReactNode) => (
    <div><p className="text-xs text-gray-500">{label}</p><p className="font-medium text-gray-900 break-all">{value || '—'}</p></div>)
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-gray-800 text-base">Supplier&apos;s invoice (NRS)
          {po.supplier_irn
            ? <Badge className="bg-green-50 text-green-700 border-green-200">IRN recorded</Badge>
            : <Badge className="bg-amber-50 text-amber-700 border-amber-200">No IRN yet</Badge>}</CardTitle>
        {canEdit && !editing && <Button variant="outline" size="sm" onClick={() => { setForm(blank()); setEditing(true) }}>{po.supplier_irn || po.supplier_invoice_number ? 'Edit' : 'Record invoice'}</Button>}
      </CardHeader>
      <CardContent>
        {!editing ? (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
            {field('Supplier TIN', po.supplier_tin)}
            {field('Invoice number', po.supplier_invoice_number)}
            {field('Invoice date', po.supplier_invoice_date ? formatDate(po.supplier_invoice_date) : '')}
            {field('IRN', po.supplier_irn && <span className="font-mono text-xs">{po.supplier_irn}</span>)}
            {field('VAT on the invoice', po.supplier_vat != null && po.supplier_vat !== '' ? formatCurrency(Number(po.supplier_vat)) : '')}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div><label className="block text-xs text-gray-600 mb-1">Invoice number</label>
                <Input value={form.supplier_invoice_number} onChange={e => setForm({ ...form, supplier_invoice_number: e.target.value })} /></div>
              <div><label className="block text-xs text-gray-600 mb-1">Invoice date</label>
                <Input type="date" value={form.supplier_invoice_date} onChange={e => setForm({ ...form, supplier_invoice_date: e.target.value })} /></div>
              <div><label className="block text-xs text-gray-600 mb-1">IRN</label>
                <Input value={form.supplier_irn} onChange={e => setForm({ ...form, supplier_irn: e.target.value })} placeholder="e.g. INV001-94ND90NR-20270104" /></div>
              <div><label className="block text-xs text-gray-600 mb-1">VAT on the invoice (₦)</label>
                <Input type="number" step="0.01" min="0" value={form.supplier_vat} onChange={e => setForm({ ...form, supplier_vat: e.target.value })} /></div>
            </div>
            <p className="text-xs text-gray-500">Copy these from the supplier&apos;s e-invoice. The IRN is printed under its QR code.</p>
            <div className="flex gap-2">
              <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
              <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
