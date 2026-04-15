'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useQueryClient } from '@tanstack/react-query'
import { useApiDetail } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import api from '@/lib/api-client'
import {
  ArrowLeft,
  Send,
  CheckCircle,
  XCircle,
  Download,
  Loader2,
  FileText,
  Clock,
  CircleDot,
  ExternalLink,
} from 'lucide-react'

interface MemoItem {
  id: number
  item: number | null
  item_name: string | null
  product: number | null
  product_name: string | null
  quantity: number
  unit_price: number
  total: number
}

interface MemoDetail {
  id: number
  business_unit: number
  business_unit_name?: string
  memo_number: string
  title: string
  description: string
  supplier: number
  supplier_name?: string
  supplier_detail?: { id: number; name: string }
  total_amount: number
  status: string
  submitted_by: number | null
  submitted_by_name?: string
  approved_by: number | null
  approved_by_name?: string
  submitted_at: string | null
  approved_at: string | null
  created_at: string
  updated_at: string
  items: MemoItem[]
  purchase_order?: { id: number; po_number: string } | null
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

const statusConfig: Record<string, { label: string; color: string; bgColor: string; borderColor: string }> = {
  draft: { label: 'Draft', color: 'text-gray-700', bgColor: 'bg-gray-100', borderColor: 'border-gray-300' },
  pending: { label: 'Pending Approval', color: 'text-amber-700', bgColor: 'bg-amber-50', borderColor: 'border-amber-400' },
  approved: { label: 'Approved', color: 'text-green-700', bgColor: 'bg-green-50', borderColor: 'border-green-500' },
  rejected: { label: 'Rejected', color: 'text-red-700', bgColor: 'bg-red-50', borderColor: 'border-red-400' },
}

const statusBadge = (status: string) => {
  switch (status) {
    case 'draft':
      return <Badge variant="secondary">Draft</Badge>
    case 'pending':
      return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50">Pending</Badge>
    case 'approved':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Approved</Badge>
    case 'rejected':
      return <Badge variant="destructive">Rejected</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

export default function MemoDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const memoId = params.id as string

  const [submitting, setSubmitting] = useState(false)
  const [approvalDialog, setApprovalDialog] = useState<'approve' | 'reject' | null>(null)
  const [approvalNotes, setApprovalNotes] = useState('')
  const [processing, setProcessing] = useState(false)

  const { data: memo, isLoading, refetch } = useApiDetail<MemoDetail>(
    `memo-${memoId}`,
    `memos/${memoId}/`,
    !!memoId
  )

  const getSupplierName = () => {
    if (!memo) return '-'
    if (memo.supplier_name) return memo.supplier_name
    if (memo.supplier_detail?.name) return memo.supplier_detail.name
    return `Supplier #${memo.supplier}`
  }

  const handleSubmitMemo = async () => {
    setSubmitting(true)
    try {
      await api.post(`memos/${memoId}/submit/`)
      addToast({ type: 'success', title: 'Memo Submitted', message: 'Memo has been submitted for approval.' })
      refetch()
      queryClient.invalidateQueries({ queryKey: ['memos'] })
    } catch (error: any) {
      addToast({ type: 'error', title: 'Submit Failed', message: error?.message || 'Could not submit memo.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleApprovalAction = async () => {
    if (!approvalDialog) return
    setProcessing(true)
    try {
      const endpoint = approvalDialog === 'approve' ? 'approve' : 'reject'
      await api.post(`memos/${memoId}/${endpoint}/`, {
        approval_notes: approvalNotes.trim() || undefined,
      })
      addToast({
        type: approvalDialog === 'approve' ? 'success' : 'warning',
        title: approvalDialog === 'approve' ? 'Memo Approved' : 'Memo Rejected',
        message: `Memo has been ${approvalDialog === 'approve' ? 'approved' : 'rejected'}.`,
      })
      setApprovalDialog(null)
      setApprovalNotes('')
      refetch()
      queryClient.invalidateQueries({ queryKey: ['memos'] })
    } catch (error: any) {
      addToast({ type: 'error', title: 'Action Failed', message: error?.message || 'Could not process action.' })
    } finally {
      setProcessing(false)
    }
  }

  const handleDownloadPdf = () => {
    window.open(`${API_BASE_URL}/memos/${memoId}/download-pdf/`, '_blank')
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading memo details...</span>
        </div>
      </AppLayout>
    )
  }

  if (!memo) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-32 text-gray-500">
          <FileText className="w-12 h-12 mb-3 text-gray-300" />
          <p className="text-lg font-medium">Memo not found</p>
          <Button className="mt-4" variant="outline" onClick={() => router.push('/procurement/memos')}>
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Memos
          </Button>
        </div>
      </AppLayout>
    )
  }

  const sc = statusConfig[memo.status] || statusConfig.draft

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <Button variant="outline" size="sm" onClick={() => router.push('/procurement/memos')}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold text-gray-900">{memo.memo_number}</h1>
                {statusBadge(memo.status)}
              </div>
              <p className="text-gray-600 mt-1">{memo.title}</p>
              <p className="text-sm text-gray-400 mt-0.5">Created {formatDate(memo.created_at)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
              <Download className="w-4 h-4 mr-1" />
              Download PDF
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - 2/3 */}
          <div className="lg:col-span-2 space-y-6">
            {/* Memo Details */}
            <Card>
              <CardHeader>
                <CardTitle>Memo Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Supplier</p>
                    <p className="font-medium text-gray-900 mt-0.5">{getSupplierName()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Business Unit</p>
                    <p className="font-medium text-gray-900 mt-0.5">{memo.business_unit_name || `Unit #${memo.business_unit}`}</p>
                  </div>
                  {memo.description && (
                    <div className="sm:col-span-2">
                      <p className="text-sm text-gray-500">Description</p>
                      <p className="font-medium text-gray-900 mt-0.5">{memo.description}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Items Table */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Line Items</CardTitle>
                  <span className="text-sm text-gray-500">{memo.items?.length || 0} items</span>
                </div>
              </CardHeader>
              <CardContent>
                {memo.items && memo.items.length > 0 ? (
                  <>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>#</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead className="text-right">Qty</TableHead>
                            <TableHead className="text-right">Unit Price</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {memo.items.map((item, index) => {
                            const isProduct = !!item.product
                            const name = item.item_name || item.product_name || '-'
                            return (
                              <TableRow key={item.id || index}>
                                <TableCell className="text-gray-500">{index + 1}</TableCell>
                                <TableCell className="font-medium">{name}</TableCell>
                                <TableCell>
                                  {isProduct ? (
                                    <Badge variant="outline" className="border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5 text-xs">
                                      Product
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="border-[#780E20] text-[#780E20] bg-[#780E20]/5 text-xs">
                                      Item
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell className="text-right">{item.quantity}</TableCell>
                                <TableCell className="text-right">{formatCurrency(item.unit_price)}</TableCell>
                                <TableCell className="text-right font-semibold">{formatCurrency(item.total)}</TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>
                    <div className="flex justify-end mt-4 pt-4 border-t">
                      <div className="text-right">
                        <span className="text-sm text-gray-500 mr-3">Grand Total</span>
                        <span className="text-2xl font-bold text-[#780E20]">{formatCurrency(memo.total_amount)}</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>No line items found.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - 1/3 */}
          <div className="space-y-6">
            {/* Status & Actions Card */}
            <Card>
              <CardHeader>
                <CardTitle>Status & Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Current Status */}
                <div className={`flex items-center gap-3 p-3 rounded-lg border ${sc.borderColor} ${sc.bgColor}`}>
                  <CircleDot className={`w-5 h-5 ${sc.color}`} />
                  <div>
                    <p className={`font-semibold ${sc.color}`}>{sc.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Current status</p>
                  </div>
                </div>

                {/* Total Amount */}
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500">Total Amount</p>
                  <p className="text-2xl font-bold text-[#780E20] mt-1">{formatCurrency(memo.total_amount)}</p>
                </div>

                {/* Action Buttons */}
                {memo.status === 'draft' && (
                  <Button
                    className="w-full"
                    onClick={handleSubmitMemo}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4 mr-2" />
                    )}
                    Submit for Approval
                  </Button>
                )}

                {memo.status === 'pending' && (
                  <div className="space-y-2">
                    <Button
                      className="w-full bg-[#164E20] hover:bg-[#164E20]/90"
                      onClick={() => setApprovalDialog('approve')}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full border-red-400 text-red-600 hover:bg-red-50"
                      onClick={() => setApprovalDialog('reject')}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject
                    </Button>
                  </div>
                )}

                {memo.status === 'approved' && (
                  <div className="space-y-2">
                    <Button variant="outline" className="w-full" onClick={handleDownloadPdf}>
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                    {memo.purchase_order && (
                      <Button
                        variant="outline"
                        className="w-full border-[#780E20] text-[#780E20] hover:bg-[#780E20]/5"
                        onClick={() => router.push(`/procurement/purchase-orders/${memo.purchase_order!.id}`)}
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        View Purchase Order
                      </Button>
                    )}
                  </div>
                )}

                {/* Timeline */}
                <div className="border-t pt-4">
                  <p className="text-sm font-semibold text-gray-700 mb-3">Timeline</p>
                  <div className="space-y-3">
                    {/* Created */}
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <FileText className="w-4 h-4 text-gray-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">Created</p>
                        <p className="text-xs text-gray-500">{formatDateTime(memo.created_at)}</p>
                      </div>
                    </div>

                    {/* Submitted */}
                    {memo.submitted_at ? (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Send className="w-4 h-4 text-amber-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">Submitted</p>
                          <p className="text-xs text-gray-500">{formatDateTime(memo.submitted_at)}</p>
                          {memo.submitted_by_name && (
                            <p className="text-xs text-gray-400">by {memo.submitted_by_name}</p>
                          )}
                        </div>
                      </div>
                    ) : memo.status !== 'draft' ? null : (
                      <div className="flex items-start gap-3 opacity-40">
                        <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center flex-shrink-0 mt-0.5 border border-dashed border-gray-300">
                          <Clock className="w-4 h-4 text-gray-400" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Awaiting submission</p>
                        </div>
                      </div>
                    )}

                    {/* Approved / Rejected */}
                    {memo.approved_at ? (
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          memo.status === 'approved' ? 'bg-green-50' : 'bg-red-50'
                        }`}>
                          {memo.status === 'approved' ? (
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-600" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {memo.status === 'approved' ? 'Approved' : 'Rejected'}
                          </p>
                          <p className="text-xs text-gray-500">{formatDateTime(memo.approved_at)}</p>
                          {memo.approved_by_name && (
                            <p className="text-xs text-gray-400">by {memo.approved_by_name}</p>
                          )}
                        </div>
                      </div>
                    ) : (memo.status === 'pending' || memo.status === 'draft') && (
                      <div className="flex items-start gap-3 opacity-40">
                        <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center flex-shrink-0 mt-0.5 border border-dashed border-gray-300">
                          <Clock className="w-4 h-4 text-gray-400" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Awaiting approval</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Approval Dialog */}
        <Dialog open={!!approvalDialog} onOpenChange={() => { setApprovalDialog(null); setApprovalNotes('') }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {approvalDialog === 'approve' ? 'Approve Memo' : 'Reject Memo'}
              </DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <p className="text-sm text-gray-600">
                {approvalDialog === 'approve'
                  ? 'Are you sure you want to approve this procurement memo? This will allow a purchase order to be created.'
                  : 'Are you sure you want to reject this procurement memo? Please provide a reason below.'}
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Approval Notes {approvalDialog === 'reject' && <span className="text-red-500">*</span>}
                </label>
                <Textarea
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  placeholder={approvalDialog === 'approve' ? 'Optional notes...' : 'Reason for rejection...'}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setApprovalDialog(null); setApprovalNotes('') }} disabled={processing}>
                Cancel
              </Button>
              <Button
                onClick={handleApprovalAction}
                loading={processing}
                className={approvalDialog === 'approve' ? 'bg-[#164E20] hover:bg-[#164E20]/90' : 'bg-red-600 hover:bg-red-700'}
                disabled={approvalDialog === 'reject' && !approvalNotes.trim()}
              >
                {approvalDialog === 'approve' ? 'Approve' : 'Reject'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
