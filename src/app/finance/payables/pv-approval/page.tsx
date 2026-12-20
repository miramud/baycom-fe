'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { useAuthStore } from '@/store/authStore'
import { MemoInvoiceList, type MemoAttachment } from '@/components/memo/MemoInvoices'
import {
  CheckCircle,
  XCircle,
  Search,
  Loader2,
  Eye,
  Clock,
  CreditCard,
  Calendar,
  FileText,
  Building,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface PendingPV {
  id: number
  voucher_number: string
  memo: number | null
  memo_number: string
  memo_title: string
  memo_attachments?: MemoAttachment[]
  supplier_name: string
  business_unit_name: string
  payee_name: string
  amount: number
  payment_method: string
  bank_name: string
  bank_account_number: string
  bank_account_name: string
  description: string
  status: 'draft' | 'pending_approval' | 'approved' | 'paid' | 'cancelled'
  created_by_name: string
  created_at: string
}

interface VerificationStats {
  total_pending: number
  total_amount_pending: number
  total_approved_today: number
  total_rejected_today: number
}

interface ApprovalDialogProps {
  pv: PendingPV | null
  action: 'approve' | 'reject' | null
  onClose: () => void
  onConfirm: (notes: string) => void
  isLoading: boolean
}

function ApprovalDialog({ pv, action, onClose, onConfirm, isLoading }: ApprovalDialogProps) {
  const [notes, setNotes] = useState('')

  if (!pv || !action) return null

  return (
    <Dialog open={!!pv && !!action} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {action === 'approve' ? 'Approve Payment Voucher' : 'Reject Payment Voucher'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* PV Details */}
          <div className="p-4 bg-slate-50 rounded-lg space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-slate-600">Voucher Number:</span>
                <p className="font-semibold font-mono">{pv.voucher_number}</p>
              </div>
              <div>
                <span className="text-slate-600">Memo:</span>
                <p className="font-semibold">{pv.memo_number} - {pv.memo_title}</p>
              </div>
              <div>
                <span className="text-slate-600">Payee:</span>
                <p className="font-semibold">{pv.payee_name}</p>
              </div>
              <div>
                <span className="text-slate-600">Supplier:</span>
                <p className="font-semibold">{pv.supplier_name}</p>
              </div>
              <div>
                <span className="text-slate-600">Payment Method:</span>
                <p className="font-semibold">{pv.payment_method}</p>
              </div>
              <div>
                <span className="text-slate-600">Amount:</span>
                <p className="font-semibold text-lg text-green-600">{formatCurrency(pv.amount)}</p>
              </div>
            </div>

            {pv.payment_method !== 'Cash' && (
              <div className="pt-2 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-600 mb-2">Bank Details:</p>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <span className="text-slate-600">Bank:</span>
                    <p className="font-semibold">{pv.bank_name}</p>
                  </div>
                  <div>
                    <span className="text-slate-600">Account Number:</span>
                    <p className="font-semibold font-mono">{pv.bank_account_number}</p>
                  </div>
                  <div>
                    <span className="text-slate-600">Account Name:</span>
                    <p className="font-semibold">{pv.bank_account_name}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200">
              <span className="text-xs text-slate-600">Description:</span>
              <p className="text-sm">{pv.description}</p>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <p className="text-xs font-semibold text-slate-600 mb-2">Memo Invoices:</p>
              <MemoInvoiceList attachments={pv.memo_attachments ?? []} compact />
            </div>

            <div className="pt-2">
              <Link
                href={`/procurement/memos/${pv.memo}`}
                target="_blank"
                className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <Eye className="w-3 h-3" />
                View Original Memo & Attachments
              </Link>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {action === 'approve' ? 'Approval Notes (Optional)' : 'Rejection Reason (Required)'}
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={action === 'approve'
                ? 'Add any notes about this approval...'
                : 'Explain why this payment voucher is being rejected...'}
              rows={3}
              required={action === 'reject'}
            />
          </div>

          {action === 'approve' && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> Approving this payment voucher will make it available for payment processing.
                Payment must be confirmed before posting to General Ledger.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(notes)}
            disabled={isLoading || (action === 'reject' && !notes.trim())}
            className={action === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {action === 'approve' ? (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve PV
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject PV
                  </>
                )}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function PVApprovalPage() {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [businessUnit, setBusinessUnit] = useState('')
  const [selectedPV, setSelectedPV] = useState<PendingPV | null>(null)
  const [approvalAction, setApprovalAction] = useState<'approve' | 'reject' | null>(null)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const queryParams: Record<string, any> = {
    page,
    page_size: 20,
    search,
    status: 'pending_approval',
    ...(businessUnit && { business_unit: businessUnit }),
  }

  // Filter by business units if user doesn't have all_unit_access
  if (user && !user.has_all_unit_access && user.accessible_business_units_details) {
    const businessUnitIds = user.accessible_business_units_details.map(bu => bu.id)
    if (businessUnitIds.length > 0) {
      queryParams.business_unit__in = businessUnitIds.join(',')
    }
  }

  const { data: pvsData, isLoading } = useQuery({
    queryKey: ['pending-pvs-approval', queryParams],
    queryFn: () => api.get<{ count: number; results: PendingPV[] }>('payment-vouchers/', queryParams),
  })

  const { data: stats } = useQuery({
    queryKey: ['pv-approval-stats'],
    queryFn: () => api.get<VerificationStats>('payment-vouchers/approval-stats/'),
  })

  const { data: businessUnitsData } = useQuery({
    queryKey: ['business-units-list'],
    queryFn: () => api.get<{ results: { id: number; name: string }[] }>('business-units/', { page_size: 100 }),
  })

  const approveMutation = useMutation({
    mutationFn: ({ id, action, notes }: { id: number; action: 'approve' | 'reject'; notes: string }) =>
      api.post(`payment-vouchers/${id}/approve/`, { action, notes }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['pending-pvs-approval'] })
      queryClient.invalidateQueries({ queryKey: ['pv-approval-stats'] })
      addToast({
        type: 'success',
        title: variables.action === 'approve' ? 'PV Approved' : 'PV Rejected',
        message: variables.action === 'approve'
          ? 'Payment voucher approved and ready for payment.'
          : 'Payment voucher rejected and returned.',
      })
      setSelectedPV(null)
      setApprovalAction(null)
    },
    onError: (error) => {
      addToast({
        type: 'error',
        title: 'Approval Failed',
        message: extractErrorMessage(error, 'Failed to process approval.'),
      })
    },
  })

  const bulkApproveMutation = useMutation({
    mutationFn: (ids: number[]) =>
      api.post('payment-vouchers/bulk-approve/', { pv_ids: ids, action: 'approve' }),
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['pending-pvs-approval'] })
      queryClient.invalidateQueries({ queryKey: ['pv-approval-stats'] })
      addToast({
        type: 'success',
        title: 'Bulk Approval Successful',
        message: `${ids.length} payment vouchers approved.`,
      })
      setSelectedIds([])
    },
    onError: (error) => {
      addToast({
        type: 'error',
        title: 'Bulk Approval Failed',
        message: extractErrorMessage(error, 'Failed to approve selected PVs.'),
      })
    },
  })

  const pvs = pvsData?.results || []
  const totalCount = pvsData?.count || 0
  const totalPages = Math.ceil(totalCount / 20)
  const businessUnits = businessUnitsData?.results || []

  const handleApprovalAction = (pv: PendingPV, action: 'approve' | 'reject') => {
    setSelectedPV(pv)
    setApprovalAction(action)
  }

  const handleConfirmApproval = (notes: string) => {
    if (selectedPV && approvalAction) {
      approveMutation.mutate({ id: selectedPV.id, action: approvalAction, notes })
    }
  }

  const handleBulkApprove = () => {
    if (selectedIds.length === 0) return
    bulkApproveMutation.mutate(selectedIds)
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === pvs.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(pvs.map(p => p.id))
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Payment Voucher Approval</h1>
              <p className="text-gray-600 text-sm mt-0.5">Review and approve payment vouchers before payment</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-yellow-50 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-600">Pending Approval</p>
                  <p className="text-xl font-bold text-slate-900">{stats?.total_pending || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-600">Amount Pending</p>
                  <p className="text-xl font-bold text-slate-900">
                    {formatCurrency(stats?.total_amount_pending || 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-600">Approved Today</p>
                  <p className="text-xl font-bold text-slate-900">{stats?.total_approved_today || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-600">Rejected Today</p>
                  <p className="text-xl font-bold text-slate-900">{stats?.total_rejected_today || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search voucher number or payee..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={businessUnit} onValueChange={setBusinessUnit}>
                <SelectTrigger>
                  <SelectValue placeholder="All Business Units" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Business Units</SelectItem>
                  {businessUnits.map((bu) => (
                    <SelectItem key={bu.id} value={String(bu.id)}>
                      {bu.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={() => {
                  setSearch('')
                  setBusinessUnit('')
                }}
              >
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedIds.length > 0 && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-green-800">
                  <strong>{selectedIds.length}</strong> payment vouchers selected
                </p>
                <Button
                  onClick={handleBulkApprove}
                  disabled={bulkApproveMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {bulkApproveMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Approving...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve Selected ({selectedIds.length})
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* PVs Table */}
        <Card>
          <CardHeader>
            <CardTitle>Pending Payment Vouchers ({totalCount})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
              </div>
            ) : pvs.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600 font-medium">No pending payment vouchers</p>
                <p className="text-sm text-slate-500 mt-1">All payment vouchers have been approved or there are no new PVs.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <input
                            type="checkbox"
                            checked={selectedIds.length === pvs.length}
                            onChange={toggleSelectAll}
                            className="rounded border-gray-300"
                          />
                        </TableHead>
                        <TableHead>PV Number</TableHead>
                        <TableHead>Memo</TableHead>
                        <TableHead>Payee</TableHead>
                        <TableHead>Business Unit</TableHead>
                        <TableHead>Payment Method</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Created By</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pvs.map((pv) => (
                        <TableRow key={pv.id}>
                          <TableCell>
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(pv.id)}
                              onChange={() => toggleSelect(pv.id)}
                              className="rounded border-gray-300"
                            />
                          </TableCell>
                          <TableCell className="font-mono font-semibold">
                            {pv.voucher_number}
                          </TableCell>
                          <TableCell className="text-sm">
                            <div className="font-semibold">{pv.memo_number}</div>
                            <div className="text-xs text-slate-500 truncate max-w-xs">{pv.memo_title}</div>
                          </TableCell>
                          <TableCell className="font-medium">{pv.payee_name}</TableCell>
                          <TableCell className="text-sm text-slate-600">{pv.business_unit_name}</TableCell>
                          <TableCell className="text-sm">
                            <Badge variant="outline" className="text-xs">
                              {pv.payment_method}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-green-600">
                            {formatCurrency(pv.amount)}
                          </TableCell>
                          <TableCell className="text-sm text-slate-600">
                            {pv.created_by_name}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link href={`/procurement/payment-vouchers/${pv.id}`} target="_blank">
                                <Button size="sm" variant="ghost">
                                  <Eye className="w-4 h-4" />
                                </Button>
                              </Link>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleApprovalAction(pv, 'approve')}
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleApprovalAction(pv, 'reject')}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {totalPages > 1 && (
                  <div className="mt-4">
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      totalCount={totalCount}
                      pageSize={20}
                      onPageChange={setPage}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Approval Dialog */}
      <ApprovalDialog
        pv={selectedPV}
        action={approvalAction}
        onClose={() => {
          setSelectedPV(null)
          setApprovalAction(null)
        }}
        onConfirm={handleConfirmApproval}
        isLoading={approveMutation.isPending}
      />
    </AppLayout>
  )
}
