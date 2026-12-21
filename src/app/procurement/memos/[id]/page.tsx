'use client'

import { useState } from 'react'
import Link from 'next/link'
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
import { MemoDocumentView } from '@/components/memo/MemoDocumentView'
import { PaymentVoucherDocumentView } from '@/components/memo/PaymentVoucherDocumentView'
import { MemoInvoicesCard, type MemoAttachment } from '@/components/memo/MemoInvoices'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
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
  ClipboardList,
  CreditCard,
  Eye,
  Edit2,
} from 'lucide-react'

interface MemoItem {
  id: number
  item: number | null
  item_name: string | null
  product: number | null
  product_name: string | null
  description?: string
  quantity: number
  unit_price: number
  total: number
}

interface PaymentVoucherSummary {
  id: number
  voucher_number: string
  memo: number
  supplier: number | null
  payee_name: string
  amount: number
  payment_method: string
  bank_name: string
  bank_account_number: string
  bank_account_name: string
  description: string
  status: string
  paid_at: string | null
  created_at: string
  created_by: number | null
  created_by_name?: string | null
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
  reviewed_by: number | null
  reviewed_by_name?: string
  approved_by: number | null
  approved_by_name?: string
  submitted_at: string | null
  reviewed_at: string | null
  approved_at: string | null
  review_notes?: string
  approval_notes?: string
  created_at: string
  updated_at: string
  items: MemoItem[]
  // expense and activity memos carry their own details instead of supplier items
  memo_type?: 'procurement' | 'expense' | 'activity' | 'imprest'
  imprest?: {
    advanced: string; retired: string; awaiting_approval: string; left: string
    retirements: { id: number; number: string; period: string; status: string; status_display: string; total_amount: string; replenishment_number: string | null }[]
    replenishes: { id: number; number: string } | null
  } | null
  justification?: string
  related_trip?: string
  expense_lines?: { id: number; expense_type_name?: string; amount: string | number; description?: string; receipt_number?: string }[]
  activity_title?: string
  activity_description?: string
  estimated_cost?: string | number
  expected_start_date?: string | null
  attachments?: MemoAttachment[]
  payment_vouchers?: PaymentVoucherSummary[]
  purchase_order?: { id: number; po_number: string } | null
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

const REVIEWER_ROLES = ['admin', 'coo']
const APPROVER_ROLES = ['admin', 'managing_director']

type TabKey = 'details' | 'pdf' | 'vouchers'

const statusConfig: Record<string, { label: string; color: string; bgColor: string; borderColor: string }> = {
  draft: { label: 'Draft', color: 'text-gray-700', bgColor: 'bg-gray-100', borderColor: 'border-gray-300' },
  pending_review: { label: 'Pending Review', color: 'text-blue-700', bgColor: 'bg-blue-50', borderColor: 'border-blue-400' },
  reviewed: { label: 'Reviewed: Pending Approval', color: 'text-amber-700', bgColor: 'bg-amber-50', borderColor: 'border-amber-400' },
  pending: { label: 'Pending Approval', color: 'text-amber-700', bgColor: 'bg-amber-50', borderColor: 'border-amber-400' },
  approved: { label: 'Approved', color: 'text-green-700', bgColor: 'bg-green-50', borderColor: 'border-green-500' },
  rejected: { label: 'Rejected', color: 'text-red-700', bgColor: 'bg-red-50', borderColor: 'border-red-400' },
}

const statusBadge = (status: string) => {
  const s = statusConfig[status] || statusConfig.draft
  return (
    <Badge variant="outline" className={`${s.borderColor} ${s.color} ${s.bgColor}`}>
      {s.label}
    </Badge>
  )
}

const voucherStatusBadge = (status: string) => {
  const map: Record<string, { cls: string; label: string }> = {
    draft: { cls: 'bg-gray-100 text-gray-700 border-gray-300', label: 'Draft' },
    paid: { cls: 'bg-green-50 text-green-700 border-green-500', label: 'Paid' },
    cancelled: { cls: 'bg-red-50 text-red-700 border-red-400', label: 'Cancelled' },
  }
  const s = map[status] || map.draft
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${s.cls}`}>{s.label}</span>
}

export default function MemoDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const memoId = params.id as string

  const user = useAuthStore((s) => s.user)
  const userRole = (user as any)?.role as string | undefined
  const canReview = userRole ? REVIEWER_ROLES.includes(userRole) : false
  const canApprove = userRole ? APPROVER_ROLES.includes(userRole) : false

  const [activeTab, setActiveTab] = useState<TabKey>('details')
  const [sending, setSending] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [reviewDialog, setReviewDialog] = useState<null | 'accept' | 'reject'>(null)
  const [reviewNotes, setReviewNotes] = useState('')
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
    return memo.supplier ? `Supplier #${memo.supplier}` : '—'
  }

  const handleSendForReview = async () => {
    setSending(true)
    try {
      await api.post(`memos/${memoId}/send-for-review/`)
      addToast({ type: 'success', title: 'Sent for Review', message: 'Reviewers have been notified.' })
      refetch()
      queryClient.invalidateQueries({ queryKey: ['memos'] })
    } catch (error: any) {
      addToast({ type: 'error', title: 'Action Failed', message: extractErrorMessage(error, 'Could not send memo for review.') })
    } finally {
      setSending(false)
    }
  }

  const handleReview = async () => {
    if (!reviewDialog) return
    const isReject = reviewDialog === 'reject'
    if (isReject && !reviewNotes.trim()) {
      addToast({ type: 'error', title: 'Note Required', message: 'Please provide a reason for rejection.' })
      return
    }
    setReviewing(true)
    try {
      if (isReject) {
        await api.post(`memos/${memoId}/reject/`, { notes: reviewNotes.trim() })
        addToast({
          type: 'warning',
          title: 'Memo Rejected',
          message: 'The submitter has been notified and may edit and resubmit.',
        })
      } else {
        await api.post(`memos/${memoId}/review/`, {
          review_notes: reviewNotes.trim() || undefined,
        })
        addToast({ type: 'success', title: 'Memo Reviewed', message: 'Approvers have been notified.' })
      }
      setReviewDialog(null)
      setReviewNotes('')
      refetch()
      queryClient.invalidateQueries({ queryKey: ['memos'] })
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Action Failed',
        message: extractErrorMessage(error, isReject ? 'Could not reject memo.' : 'Could not review memo.'),
      })
    } finally {
      setReviewing(false)
    }
  }

  const handleApprovalAction = async () => {
    if (!approvalDialog) return
    if (approvalDialog === 'reject' && !approvalNotes.trim()) {
      addToast({ type: 'error', title: 'Note Required', message: 'Please provide a reason for rejection.' })
      return
    }
    setProcessing(true)
    try {
      const isReject = approvalDialog === 'reject'
      const endpoint = isReject ? 'reject' : 'approve'
      const payload = isReject
        ? { notes: approvalNotes.trim() }
        : { approval_notes: approvalNotes.trim() || undefined }
      await api.post(`memos/${memoId}/${endpoint}/`, payload)
      addToast({
        type: approvalDialog === 'approve' ? 'success' : 'warning',
        title: approvalDialog === 'approve' ? 'Memo Approved' : 'Memo Rejected',
        message:
          approvalDialog === 'approve'
            ? 'PDF and payment voucher are now available.'
            : 'Memo has been rejected.',
      })
      setApprovalDialog(null)
      setApprovalNotes('')
      refetch()
      queryClient.invalidateQueries({ queryKey: ['memos'] })
    } catch (error: any) {
      addToast({ type: 'error', title: 'Action Failed', message: extractErrorMessage(error, 'Could not process action.') })
    } finally {
      setProcessing(false)
    }
  }

  const hasPdfForMemo = memo?.status === 'approved'

  const handleDownloadPdf = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''
    const res = await fetch(`${API_BASE_URL}/memos/${memoId}/download-pdf/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) {
      const { extractFetchErrorMessage } = await import('@/lib/errorUtils')
      const message = await extractFetchErrorMessage(res, 'Could not download the document.')
      addToast({ type: 'error', title: 'Download Failed', message })
      return
    }
    const blob = await res.blob()
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = `memo_${memo?.memo_number || memoId}.pdf`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(href)
  }

  const handleDownloadVoucher = async (voucherId: number, voucherNumber: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''
    const res = await fetch(`${API_BASE_URL}/payment-vouchers/${voucherId}/download-pdf/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) {
      const { extractFetchErrorMessage } = await import('@/lib/errorUtils')
      const message = await extractFetchErrorMessage(res, 'Could not download the document.')
      addToast({ type: 'error', title: 'Download Failed', message })
      return
    }
    const blob = await res.blob()
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = `voucher_${voucherNumber}.pdf`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(href)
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
  const hasPdf = hasPdfForMemo
  const memoType = memo.memo_type || 'procurement'
  const vouchers = memo.payment_vouchers || []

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
            {(memo.status === 'draft' || memo.status === 'rejected') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/procurement/memos/create?id=${memo.id}`)}
              >
                <Edit2 className="w-4 h-4 mr-1" />
                Edit
              </Button>
            )}
            {hasPdf && (
              <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
                <Download className="w-4 h-4 mr-1" />
                Download PDF
              </Button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-1">
          <div className="flex gap-1">
            <button
              onClick={() => setActiveTab('details')}
              className={`flex-1 px-4 py-2.5 rounded-md font-medium transition-all text-sm ${
                activeTab === 'details'
                  ? 'bg-[#780E20] text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <ClipboardList className="w-4 h-4" />
                Details
              </div>
            </button>
            <button
              onClick={() => hasPdf && setActiveTab('pdf')}
              disabled={!hasPdf}
              className={`flex-1 px-4 py-2.5 rounded-md font-medium transition-all text-sm ${
                activeTab === 'pdf'
                  ? 'bg-[#D6892E] text-white shadow-sm'
                  : hasPdf
                  ? 'text-gray-600 hover:bg-gray-100'
                  : 'text-gray-300 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <FileText className="w-4 h-4" />
                PDF Document
              </div>
            </button>
            <button
              onClick={() => hasPdf && setActiveTab('vouchers')}
              disabled={!hasPdf}
              className={`flex-1 px-4 py-2.5 rounded-md font-medium transition-all text-sm ${
                activeTab === 'vouchers'
                  ? 'bg-[#164E20] text-white shadow-sm'
                  : hasPdf
                  ? 'text-gray-600 hover:bg-gray-100'
                  : 'text-gray-300 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <CreditCard className="w-4 h-4" />
                Payment Vouchers {vouchers.length > 0 && `(${vouchers.length})`}
              </div>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'details' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left column */}
            <div className="lg:col-span-2 space-y-6">
              {/* The memo itself, in the writer's words */}
              {memo.description && (
                <Card>
                  <CardHeader>
                    <CardTitle>Memo</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="whitespace-pre-wrap leading-relaxed text-[15px] text-gray-900">{memo.description}</div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>Memo Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {memoType === 'procurement' ? (
                      <div>
                        <p className="text-sm text-gray-500">Supplier</p>
                        <p className="font-medium text-gray-900 mt-0.5">{getSupplierName()}</p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm text-gray-500">Memo type</p>
                        <p className="font-medium text-gray-900 mt-0.5">
                          {memoType === 'expense' ? 'Expense approval' : memoType === 'imprest' ? 'Imprest request' : 'Activity approval'}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-gray-500">Business Unit</p>
                      <p className="font-medium text-gray-900 mt-0.5">
                        {memo.business_unit_name || (memo.business_unit ? `Unit #${memo.business_unit}` : '—')}
                      </p>
                    </div>
                    {memoType === 'expense' && memo.related_trip && (
                      <div>
                        <p className="text-sm text-gray-500">Related trip</p>
                        <p className="font-medium text-gray-900 mt-0.5">{memo.related_trip}</p>
                      </div>
                    )}
                    {memoType === 'activity' && (
                      <>
                        <div>
                          <p className="text-sm text-gray-500">Activity</p>
                          <p className="font-medium text-gray-900 mt-0.5">{memo.activity_title || '—'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Expected start</p>
                          <p className="font-medium text-gray-900 mt-0.5">{memo.expected_start_date ? formatDate(memo.expected_start_date) : '—'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Estimated cost</p>
                          <p className="font-medium text-gray-900 mt-0.5">{formatCurrency(Number(memo.estimated_cost) || 0)}</p>
                        </div>
                        {memo.activity_description && (
                          <div className="sm:col-span-2">
                            <p className="text-sm text-gray-500">What will be done</p>
                            <p className="font-medium text-gray-900 mt-0.5 whitespace-pre-line">{memo.activity_description}</p>
                          </div>
                        )}
                      </>
                    )}
                    {memo.justification && memoType !== 'procurement' && (
                      <div className="sm:col-span-2">
                        <p className="text-sm text-gray-500">Justification</p>
                        <p className="font-medium text-gray-900 mt-0.5 whitespace-pre-line">{memo.justification}</p>
                      </div>
                    )}
                    {memo.review_notes && (
                      <div className="sm:col-span-2">
                        <p className="text-sm text-gray-500">Review Notes</p>
                        <p className="font-medium text-gray-900 mt-0.5">{memo.review_notes}</p>
                      </div>
                    )}
                    {memo.approval_notes && (
                      <div className="sm:col-span-2">
                        <p className="text-sm text-gray-500">
                          {memo.status === 'rejected' ? 'Rejection Reason' : 'Approval Notes'}
                        </p>
                        <p className="font-medium text-gray-900 mt-0.5">{memo.approval_notes}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {memoType === 'expense' && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Expense Lines</CardTitle>
                      <span className="text-sm text-gray-500">{memo.expense_lines?.length || 0} lines</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {memo.expense_lines && memo.expense_lines.length > 0 ? (
                      <>
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>#</TableHead>
                                <TableHead>Expense type</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead>Receipt #</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {memo.expense_lines.map((line, index) => (
                                <TableRow key={line.id || index}>
                                  <TableCell className="text-gray-500">{index + 1}</TableCell>
                                  <TableCell className="font-medium">{line.expense_type_name || '—'}</TableCell>
                                  <TableCell>{line.description || '—'}</TableCell>
                                  <TableCell className="text-gray-500">{line.receipt_number || '—'}</TableCell>
                                  <TableCell className="text-right font-semibold">{formatCurrency(Number(line.amount) || 0)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                        <div className="flex justify-end mt-4 pt-4 border-t">
                          <div className="text-right">
                            <span className="text-sm text-gray-500 mr-3">Total</span>
                            <span className="text-2xl font-bold text-[#780E20]">{formatCurrency(memo.total_amount)}</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8 text-gray-500"><p>No expense lines.</p></div>
                    )}
                  </CardContent>
                </Card>
              )}

              {memoType === 'procurement' && (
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
                              const name = item.item_name || item.product_name || item.description || '-'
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
              )}

              <MemoInvoicesCard attachments={memo.attachments} />
              {memoType === 'imprest' && memo.imprest && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-3">
                      <CardTitle>Imprest</CardTitle>
                      {memo.status === 'approved' && (
                        <Button size="sm" className="bg-[#780E20] hover:bg-[#5f0b19]"
                          onClick={() => router.push(`/procurement/imprest/retire?imprest=${memo.id}`)}>
                          Retire expenses
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {memo.imprest.replenishes && (
                      <p className="text-sm text-gray-600">
                        Replenishes what was spent in retirement{' '}
                        <Link className="font-medium text-[#780E20] hover:underline" href={`/procurement/imprest/${memo.imprest.replenishes.id}`}>
                          {memo.imprest.replenishes.number}
                        </Link>.
                      </p>
                    )}
                    <div className="grid grid-cols-3 gap-3 text-center">
                      {[['Advanced', memo.imprest.advanced, 'text-gray-900'], ['Retired', memo.imprest.retired, 'text-gray-900'],
                        ['Left to retire', memo.imprest.left, Number(memo.imprest.left) < 0 ? 'text-red-600' : 'text-emerald-700']].map(([k, v, c]) => (
                        <div key={k} className="rounded-lg bg-gray-50 p-3">
                          <p className="text-xs text-gray-500">{k}</p>
                          <p className={`mt-1 font-semibold tabular-nums ${c}`}>{formatCurrency(Number(v))}</p>
                        </div>
                      ))}
                    </div>
                    {Number(memo.imprest.awaiting_approval) > 0 && (
                      <p className="text-xs text-amber-700">{formatCurrency(Number(memo.imprest.awaiting_approval))} retired and awaiting approval.</p>
                    )}
                    {memo.imprest.retirements.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        {memo.status === 'approved' ? 'Nothing retired yet. Once the money is spent, retire it with the list of expenses.' : 'Retire it once it is approved and paid.'}
                      </p>
                    ) : (
                      <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
                        {memo.imprest.retirements.map(r => (
                          <li key={r.id}>
                            <Link href={`/procurement/imprest/${r.id}`} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm hover:bg-gray-50">
                              <span>
                                <span className="font-medium text-gray-900">{r.number}</span>
                                <span className="ml-2 text-gray-500">{new Date(`${r.period}T12:00:00`).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })}</span>
                                {r.replenishment_number && <span className="ml-2 text-xs text-gray-400">replenished by {r.replenishment_number}</span>}
                              </span>
                              <span className="flex items-center gap-3">
                                <Badge variant={r.status === 'approved' ? 'default' : r.status === 'rejected' ? 'destructive' : 'secondary'}>{r.status_display}</Badge>
                                <span className="tabular-nums font-medium">{formatCurrency(Number(r.total_amount))}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right column */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Status & Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className={`flex items-center gap-3 p-3 rounded-lg border ${sc.borderColor} ${sc.bgColor}`}>
                    <CircleDot className={`w-5 h-5 ${sc.color}`} />
                    <div>
                      <p className={`font-semibold ${sc.color}`}>{sc.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Current status</p>
                    </div>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Total Amount</p>
                    <p className="text-2xl font-bold text-[#780E20] mt-1">{formatCurrency(memo.total_amount)}</p>
                  </div>

                  {/* DRAFT or REJECTED → Send (or Resend) for Review */}
                  {(memo.status === 'draft' || memo.status === 'rejected') && (
                    <Button className="w-full" onClick={handleSendForReview} disabled={sending}>
                      {sending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                      {memo.status === 'rejected' ? 'Resend for Review' : 'Send for Review'}
                    </Button>
                  )}

                  {/* PENDING_REVIEW → Accept/Reject (reviewers only) */}
                  {memo.status === 'pending_review' && (
                    canReview ? (
                      <div className="space-y-2">
                        <Button
                          className="w-full bg-[#D6892E] hover:bg-[#D6892E]/90 text-white"
                          onClick={() => setReviewDialog('accept')}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Accept for Approval
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full border-red-400 text-red-600 hover:bg-red-50"
                          onClick={() => setReviewDialog('reject')}
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-700">
                        Awaiting a reviewer. You&apos;ll be notified when this memo is ready for approval.
                      </div>
                    )
                  )}

                  {/* REVIEWED or legacy PENDING → Approve/Reject */}
                  {(memo.status === 'reviewed' || memo.status === 'pending') && (
                    canApprove ? (
                      <div className="space-y-2">
                        <Button
                          className="w-full bg-[#164E20] hover:bg-[#164E20]/90 text-white"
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
                    ) : (
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-700">
                        Awaiting an approver.
                      </div>
                    )
                  )}

                  {/* APPROVED → show PDF/Voucher quick links */}
                  {memo.status === 'approved' && (
                    <div className="space-y-2">
                      <Button variant="outline" className="w-full" onClick={() => setActiveTab('pdf')}>
                        <FileText className="w-4 h-4 mr-2" />
                        View PDF
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full border-[#164E20] text-[#164E20] hover:bg-[#164E20]/5"
                        onClick={() => setActiveTab('vouchers')}
                      >
                        <CreditCard className="w-4 h-4 mr-2" />
                        View Payment Vouchers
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
                      <TimelineItem
                        icon={<FileText className="w-4 h-4 text-gray-500" />}
                        bg="bg-gray-100"
                        title="Created"
                        time={memo.created_at}
                      />
                      {memo.submitted_at ? (
                        <TimelineItem
                          icon={<Send className="w-4 h-4 text-blue-600" />}
                          bg="bg-blue-50"
                          title="Sent for Review"
                          time={memo.submitted_at}
                          by={memo.submitted_by_name}
                        />
                      ) : memo.status === 'draft' && (
                        <TimelinePlaceholder label="Awaiting submission" />
                      )}
                      {memo.reviewed_at ? (
                        <TimelineItem
                          icon={<Eye className="w-4 h-4 text-[#D6892E]" />}
                          bg="bg-amber-50"
                          title="Reviewed"
                          time={memo.reviewed_at}
                          by={memo.reviewed_by_name}
                        />
                      ) : (memo.status === 'pending_review') && (
                        <TimelinePlaceholder label="Awaiting review" />
                      )}
                      {memo.approved_at ? (
                        <TimelineItem
                          icon={
                            memo.status === 'approved'
                              ? <CheckCircle className="w-4 h-4 text-green-600" />
                              : <XCircle className="w-4 h-4 text-red-600" />
                          }
                          bg={memo.status === 'approved' ? 'bg-green-50' : 'bg-red-50'}
                          title={memo.status === 'approved' ? 'Approved' : 'Rejected'}
                          time={memo.approved_at}
                          by={memo.approved_by_name}
                        />
                      ) : (memo.status === 'reviewed' || memo.status === 'pending') && (
                        <TimelinePlaceholder label="Awaiting approval" />
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* PDF Tab — rendered as an HTML document */}
        {activeTab === 'pdf' && hasPdf && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Memo Document</CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  Print
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
                  <Download className="w-4 h-4 mr-1" />
                  Download PDF
                </Button>
              </div>
            </CardHeader>
            <CardContent className="bg-gray-50 p-6">
              <MemoDocumentView memo={memo as any} />
            </CardContent>
          </Card>
        )}

        {/* Payment Vouchers Tab — rendered as HTML document(s) */}
        {activeTab === 'vouchers' && hasPdf && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Payment Vouchers</CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                  {vouchers.length > 0
                    ? `${vouchers.length} voucher${vouchers.length !== 1 ? 's' : ''} attached to this memo`
                    : 'Auto-generated on memo approval'}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                Print
              </Button>
            </CardHeader>
            <CardContent className="bg-gray-50 p-6 space-y-6">
              {vouchers.length === 0 ? (
                <div className="text-center py-12 text-gray-500 bg-white rounded-lg border border-gray-200">
                  <CreditCard className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="font-medium">No payment vouchers yet</p>
                  <p className="text-sm mt-1">A voucher is created automatically when the memo is approved.</p>
                </div>
              ) : (
                vouchers.map((v) => (
                  <div key={v.id} className="relative">
                    <div className="max-w-[210mm] mx-auto flex items-center justify-end gap-2 mb-2 print:hidden">
                      <Link href={`/procurement/payment-vouchers/${v.id}`}>
                        <Button variant="outline" size="sm">
                          <ExternalLink className="w-4 h-4 mr-1" />
                          Open Voucher Page
                        </Button>
                      </Link>
                      <Button variant="outline" size="sm" onClick={() => handleDownloadVoucher(v.id, v.voucher_number)}>
                        <Download className="w-4 h-4 mr-1" />
                        Download PDF
                      </Button>
                    </div>
                    <PaymentVoucherDocumentView
                      voucher={v as any}
                      memo={{
                        memo_number: memo.memo_number,
                        title: memo.title,
                        reviewed_by_name: memo.reviewed_by_name,
                        reviewed_at: memo.reviewed_at ?? undefined,
                        approved_by_name: memo.approved_by_name,
                        approved_at: memo.approved_at ?? undefined,
                        business_unit_name: memo.business_unit_name,
                      }}
                      onPaid={() => refetch()}
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}

        {/* Review Dialog */}
        <Dialog open={!!reviewDialog} onOpenChange={(o) => { if (!o) { setReviewDialog(null); setReviewNotes('') } }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {reviewDialog === 'reject' ? 'Reject Memo' : 'Accept for Approval'}
              </DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <p className="text-sm text-gray-600">
                {reviewDialog === 'reject'
                  ? 'Send the memo back to the submitter with a reason. They can edit and resend it for review.'
                  : 'Mark this memo as reviewed. Approvers will be notified automatically.'}
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {reviewDialog === 'reject' ? 'Rejection Reason' : 'Review Notes'}
                  {reviewDialog === 'reject'
                    ? <span className="text-red-500 ml-1">*</span>
                    : <span className="text-gray-400 ml-1">(optional)</span>}
                </label>
                <Textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder={
                    reviewDialog === 'reject'
                      ? 'Explain why this memo is being sent back...'
                      : 'Optional notes for the approver...'
                  }
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setReviewDialog(null); setReviewNotes('') }} disabled={reviewing}>
                Cancel
              </Button>
              <Button
                onClick={handleReview}
                loading={reviewing}
                disabled={reviewDialog === 'reject' && !reviewNotes.trim()}
                className={reviewDialog === 'reject'
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-[#D6892E] hover:bg-[#D6892E]/90 text-white'}
              >
                {reviewDialog === 'reject' ? 'Reject Memo' : 'Mark as Reviewed'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
                  ? 'Approving this memo will make it available for Finance to create a Payment Voucher.'
                  : 'Are you sure you want to reject this memo? Please provide a reason below.'}
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {approvalDialog === 'approve' ? 'Approval Notes' : 'Rejection Reason'}
                  {approvalDialog === 'reject' && <span className="text-red-500 ml-1">*</span>}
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

function TimelineItem({
  icon, bg, title, time, by,
}: { icon: React.ReactNode; bg: string; title: string; time: string; by?: string | null }) {
  return (
    <div className="flex items-start gap-3">
      <div className={`w-8 h-8 rounded-full ${bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-gray-900">{title}</p>
        <p className="text-xs text-gray-500">{formatDateTime(time)}</p>
        {by && <p className="text-xs text-gray-400">by {by}</p>}
      </div>
    </div>
  )
}

function TimelinePlaceholder({ label }: { label: string }) {
  return (
    <div className="flex items-start gap-3 opacity-40">
      <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center flex-shrink-0 mt-0.5 border border-dashed border-gray-300">
        <Clock className="w-4 h-4 text-gray-400" />
      </div>
      <div>
        <p className="text-sm text-gray-400">{label}</p>
      </div>
    </div>
  )
}
