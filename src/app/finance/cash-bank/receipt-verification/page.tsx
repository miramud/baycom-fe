'use client'

import { useState } from 'react'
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
import {
  CheckCircle,
  XCircle,
  Search,
  Loader2,
  Clock,
  Wallet,
  CreditCard,
  Calendar,
  Building,
  FileText,
} from 'lucide-react'

interface PendingLodgement {
  id: number
  lodgement_date: string
  customer_id: number
  customer_name: string
  business_unit_id: number
  business_unit_name: string
  amount: number
  payment_method: 'Cash' | 'Bank Transfer' | 'Cheque' | 'POS' | 'Mobile Transfer'
  bank_name?: string
  reference_number?: string
  verification_status: 'pending_verification' | 'verified' | 'rejected' | 'posted'
  recorded_by_name?: string
  recorded_at: string
  notes?: string
}

interface VerificationStats {
  total_pending: number
  total_amount_pending: number
  total_verified_today: number
  total_rejected_today: number
}

interface VerifyActionDialogProps {
  lodgement: PendingLodgement | null
  action: 'approve' | 'reject' | null
  onClose: () => void
  onConfirm: (notes: string) => void
  isLoading: boolean
}

function VerifyActionDialog({ lodgement, action, onClose, onConfirm, isLoading }: VerifyActionDialogProps) {
  const [notes, setNotes] = useState('')

  if (!lodgement || !action) return null

  return (
    <Dialog open={!!lodgement && !!action} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {action === 'approve' ? 'Verify Receipt' : 'Reject Receipt'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Customer:</span>
              <span className="font-semibold">{lodgement.customer_name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Business Unit:</span>
              <span className="font-semibold">{lodgement.business_unit_name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Payment Method:</span>
              <span className="font-semibold">{lodgement.payment_method}</span>
            </div>
            {lodgement.bank_name && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Bank:</span>
                <span className="font-semibold">{lodgement.bank_name}</span>
              </div>
            )}
            {lodgement.reference_number && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Reference:</span>
                <span className="font-semibold font-mono">{lodgement.reference_number}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Amount:</span>
              <span className="font-semibold text-lg text-green-600">{formatCurrency(lodgement.amount)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Date:</span>
              <span className="font-semibold">{formatDate(lodgement.lodgement_date)}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {action === 'approve' ? 'Verification Notes (Optional)' : 'Rejection Reason (Required)'}
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={action === 'approve'
                ? 'Confirmed receipt matches bank statement...'
                : 'Explain why this receipt is being rejected...'}
              rows={3}
              required={action === 'reject'}
            />
          </div>

          {action === 'approve' && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> Approving this receipt will automatically create a journal entry:
              </p>
              <ul className="text-xs text-blue-700 mt-2 ml-4 space-y-1">
                <li>Dr. {lodgement.payment_method === 'Cash' ? 'Cash Account' : 'Bank Account'}: {formatCurrency(lodgement.amount)}</li>
                <li>Cr. Accounts Receivable: {formatCurrency(lodgement.amount)}</li>
              </ul>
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
                    Verify Receipt
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject Receipt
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

export default function ReceiptVerificationPage() {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [businessUnit, setBusinessUnit] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedLodgement, setSelectedLodgement] = useState<PendingLodgement | null>(null)
  const [verifyAction, setVerifyAction] = useState<'approve' | 'reject' | null>(null)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const queryParams: Record<string, any> = {
    page,
    page_size: 20,
    search,
    verification_status: 'pending_verification',
    ...(businessUnit && { business_unit: businessUnit }),
    ...(paymentMethod && { payment_method: paymentMethod }),
    ...(dateFrom && { date_from: dateFrom }),
    ...(dateTo && { date_to: dateTo }),
  }

  // Filter by business units if user doesn't have all_unit_access
  if (user && !user.has_all_unit_access && user.accessible_business_units_details) {
    const businessUnitIds = user.accessible_business_units_details.map(bu => bu.id)
    if (businessUnitIds.length > 0) {
      queryParams.business_unit__in = businessUnitIds.join(',')
    }
  }

  const { data: lodgementsData, isLoading } = useQuery({
    queryKey: ['pending-lodgements-verification', queryParams],
    queryFn: () => api.get<{ count: number; results: PendingLodgement[] }>('sales/lodgements/', queryParams),
  })

  const { data: stats } = useQuery({
    queryKey: ['lodgements-verification-stats'],
    queryFn: () => api.get<VerificationStats>('sales/lodgements/verification-stats/'),
  })

  const { data: businessUnitsData } = useQuery({
    queryKey: ['business-units-list'],
    queryFn: () => api.get<{ results: { id: number; name: string }[] }>('business-units/', { page_size: 100 }),
  })

  const verifyMutation = useMutation({
    mutationFn: ({ id, action, notes }: { id: number; action: 'approve' | 'reject'; notes: string }) =>
      api.post(`sales/lodgements/${id}/verify/`, { action, notes }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['pending-lodgements-verification'] })
      queryClient.invalidateQueries({ queryKey: ['lodgements-verification-stats'] })
      addToast({
        type: 'success',
        title: variables.action === 'approve' ? 'Receipt Verified' : 'Receipt Rejected',
        message: variables.action === 'approve'
          ? 'Receipt has been verified and posted to General Ledger.'
          : 'Receipt has been rejected and returned to operations.',
      })
      setSelectedLodgement(null)
      setVerifyAction(null)
    },
    onError: (error) => {
      addToast({
        type: 'error',
        title: 'Verification Failed',
        message: extractErrorMessage(error, 'Failed to process verification.'),
      })
    },
  })

  const bulkVerifyMutation = useMutation({
    mutationFn: (ids: number[]) =>
      api.post('sales/lodgements/bulk-verify/', { lodgement_ids: ids, action: 'approve' }),
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['pending-lodgements-verification'] })
      queryClient.invalidateQueries({ queryKey: ['lodgements-verification-stats'] })
      addToast({
        type: 'success',
        title: 'Bulk Verification Successful',
        message: `${ids.length} receipts verified and posted to General Ledger.`,
      })
      setSelectedIds([])
    },
    onError: (error) => {
      addToast({
        type: 'error',
        title: 'Bulk Verification Failed',
        message: extractErrorMessage(error, 'Failed to verify selected receipts.'),
      })
    },
  })

  const lodgements = lodgementsData?.results || []
  const totalCount = lodgementsData?.count || 0
  const totalPages = Math.ceil(totalCount / 20)
  const businessUnits = businessUnitsData?.results || []

  const paymentMethods = ['Cash', 'Bank Transfer', 'Cheque', 'POS', 'Mobile Transfer']

  const handleVerifyAction = (lodgement: PendingLodgement, action: 'approve' | 'reject') => {
    setSelectedLodgement(lodgement)
    setVerifyAction(action)
  }

  const handleConfirmVerify = (notes: string) => {
    if (selectedLodgement && verifyAction) {
      verifyMutation.mutate({ id: selectedLodgement.id, action: verifyAction, notes })
    }
  }

  const handleBulkVerify = () => {
    if (selectedIds.length === 0) return
    bulkVerifyMutation.mutate(selectedIds)
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === lodgements.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(lodgements.map(l => l.id))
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
            <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Receipt Verification</h1>
              <p className="text-gray-600 text-sm mt-0.5">Review and verify cash/bank receipts from operations</p>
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
                  <p className="text-xs text-slate-600">Pending Verification</p>
                  <p className="text-xl font-bold text-slate-900">{stats?.total_pending || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-blue-600" />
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
                  <p className="text-xs text-slate-600">Verified Today</p>
                  <p className="text-xl font-bold text-slate-900">{stats?.total_verified_today || 0}</p>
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
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search customer..."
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

              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="All Payment Methods" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Payment Methods</SelectItem>
                  {paymentMethods.map((method) => (
                    <SelectItem key={method} value={method}>
                      {method}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Button
                variant="outline"
                onClick={() => {
                  setSearch('')
                  setBusinessUnit('')
                  setPaymentMethod('')
                  setDateFrom('')
                  setDateTo('')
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
                  <strong>{selectedIds.length}</strong> receipts selected
                </p>
                <Button
                  onClick={handleBulkVerify}
                  disabled={bulkVerifyMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {bulkVerifyMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Verify Selected ({selectedIds.length})
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Lodgements Table */}
        <Card>
          <CardHeader>
            <CardTitle>Pending Receipts ({totalCount})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
              </div>
            ) : lodgements.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600 font-medium">No pending receipts for verification</p>
                <p className="text-sm text-slate-500 mt-1">All receipts have been verified or there are no new receipts.</p>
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
                            checked={selectedIds.length === lodgements.length}
                            onChange={toggleSelectAll}
                            className="rounded border-gray-300"
                          />
                        </TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Business Unit</TableHead>
                        <TableHead>Payment Method</TableHead>
                        <TableHead>Bank/Ref</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Recorded By</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lodgements.map((lodgement) => (
                        <TableRow key={lodgement.id}>
                          <TableCell>
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(lodgement.id)}
                              onChange={() => toggleSelect(lodgement.id)}
                              className="rounded border-gray-300"
                            />
                          </TableCell>
                          <TableCell className="text-sm">
                            {formatDate(lodgement.lodgement_date)}
                          </TableCell>
                          <TableCell className="font-medium">{lodgement.customer_name}</TableCell>
                          <TableCell className="text-sm text-slate-600">{lodgement.business_unit_name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {lodgement.payment_method === 'Cash' ? (
                                <Wallet className="w-4 h-4 text-green-600" />
                              ) : (
                                <CreditCard className="w-4 h-4 text-blue-600" />
                              )}
                              <span className="text-sm">{lodgement.payment_method}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-slate-600">
                            {lodgement.bank_name || lodgement.reference_number || '-'}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-green-600">
                            {formatCurrency(lodgement.amount)}
                          </TableCell>
                          <TableCell className="text-sm text-slate-600">
                            {lodgement.recorded_by_name || 'Unknown'}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleVerifyAction(lodgement, 'approve')}
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleVerifyAction(lodgement, 'reject')}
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

      {/* Verify Action Dialog */}
      <VerifyActionDialog
        lodgement={selectedLodgement}
        action={verifyAction}
        onClose={() => {
          setSelectedLodgement(null)
          setVerifyAction(null)
        }}
        onConfirm={handleConfirmVerify}
        isLoading={verifyMutation.isPending}
      />
    </AppLayout>
  )
}
