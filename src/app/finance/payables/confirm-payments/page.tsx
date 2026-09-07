'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Textarea } from '@/components/ui/Textarea'
import { Label } from '@/components/ui/Label'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import { useToast } from '@/components/ui/Toast'
import { useAuthStore } from '@/store/authStore'
import {
  Search, Loader2, CheckCircle, Clock, FileText,
  Banknote, Upload, User, Building2, CreditCard, Eye,
} from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api-client'

const PAGE_SIZE = 15

interface PaymentVoucher {
  id: number
  voucher_number: string
  memo: number
  memo_number: string | null
  memo_title: string | null
  supplier: number | null
  supplier_name: string | null
  business_unit: number | null
  business_unit_name: string | null
  payee_name: string
  amount: string | number
  payment_method: string
  bank_name: string
  bank_account_number: string
  bank_account_name: string
  description: string
  payment_reference: string
  status: string
  approved_by_name: string | null
  approved_at: string | null
  created_at: string
  created_by_name: string | null
}

interface BusinessUnit {
  id: number
  name: string
  activity_type: string | null
}

interface ConfirmPaymentFormData {
  transaction_reference: string
  transaction_date: string
  amount_paid: number
  bank_charges?: number
  payment_proof?: File
  notes: string
}

const fmtMethod = (m: string) =>
  m ? m.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : '—'

export default function ConfirmPaymentsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterBU, setFilterBU] = useState('')
  const [selectedPV, setSelectedPV] = useState<PaymentVoucher | null>(null)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [formData, setFormData] = useState<ConfirmPaymentFormData>({
    transaction_reference: '',
    transaction_date: new Date().toISOString().split('T')[0],
    amount_paid: 0,
    bank_charges: 0,
    notes: '',
  })
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)

  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()

  const params = useMemo(() => {
    const p: Record<string, any> = {
      page,
      page_size: PAGE_SIZE,
      ordering: '-approved_at',
      status: 'approved', // Only show approved PVs ready for payment
    }
    if (search) p.search = search
    if (filterBU) p.business_unit = filterBU

    // Filter by business units if user doesn't have all_unit_access
    if (user && !user.has_all_unit_access && user.accessible_business_units_details) {
      const businessUnitIds = user.accessible_business_units_details.map(bu => bu.id)
      if (businessUnitIds.length > 0) {
        p.business_unit__in = businessUnitIds.join(',')
      }
    }

    return p
  }, [page, search, filterBU, user?.accessible_business_units_details, user?.has_all_unit_access])

  const { data, isLoading } = useApiList<PaymentVoucher>(
    'approved-pvs-payment',
    'payment-vouchers/',
    params,
  )
  const vouchers = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const { data: buData } = useApiList<BusinessUnit>('bus-payment-confirm', 'business-units/', { page_size: 50 })
  const businessUnits = (buData?.results ?? []).filter(b => b.activity_type)

  // Stats
  const totalApproved = totalCount
  const totalAmount = vouchers.reduce((s, v) => s + Number(v.amount || 0), 0)

  const confirmPaymentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: FormData }) => {
      return api.post(`payment-vouchers/${id}/confirm-payment/`, data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approved-pvs-payment'] })
      addToast({
        type: 'success',
        title: 'Payment Confirmed',
        message: 'Payment has been confirmed and journal entry has been posted to GL.',
      })
      setShowConfirmDialog(false)
      setSelectedPV(null)
      setFormData({
        transaction_reference: '',
        transaction_date: new Date().toISOString().split('T')[0],
        amount_paid: 0,
        bank_charges: 0,
        notes: '',
      })
      setUploadedFile(null)
    },
    onError: (error: any) => {
      addToast({
        type: 'error',
        title: 'Error',
        message: error?.response?.data?.detail || 'Failed to confirm payment. Please try again.',
      })
    },
  })

  const handleOpenConfirm = (pv: PaymentVoucher) => {
    setSelectedPV(pv)
    setFormData({
      transaction_reference: '',
      transaction_date: new Date().toISOString().split('T')[0],
      amount_paid: Number(pv.amount),
      bank_charges: 0,
      notes: '',
    })
    setUploadedFile(null)
    setShowConfirmDialog(true)
  }

  const handleConfirmPayment = () => {
    if (!selectedPV) return
    if (!formData.transaction_reference.trim()) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please enter transaction reference.',
      })
      return
    }
    if (!formData.transaction_date) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please enter transaction date.',
      })
      return
    }

    const payload = new FormData()
    payload.append('transaction_reference', formData.transaction_reference)
    payload.append('transaction_date', formData.transaction_date)
    payload.append('amount_paid', String(formData.amount_paid))
    if (formData.bank_charges) {
      payload.append('bank_charges', String(formData.bank_charges))
    }
    if (formData.notes.trim()) {
      payload.append('notes', formData.notes)
    }
    if (uploadedFile) {
      payload.append('payment_proof', uploadedFile)
    }

    confirmPaymentMutation.mutate({ id: selectedPV.id, data: payload })
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        addToast({
          type: 'error',
          title: 'File Too Large',
          message: 'Please upload a file smaller than 5MB.',
        })
        return
      }
      setUploadedFile(file)
    }
  }

  const hasFilters = !!search || !!filterBU

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Confirm Payments</h1>
            <p className="text-gray-500 text-sm mt-0.5">
              Record bank transfers and confirm payment for approved vouchers. GL entries will be auto-posted.
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-blue-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Approved PVs</p>
                <CheckCircle className="w-4 h-4 text-blue-400" />
              </div>
              <p className="text-xl font-bold text-blue-700">{totalApproved}</p>
              <p className="text-[10px] text-gray-400 mt-1">Ready for payment</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-green-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Total Amount</p>
                <Banknote className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-xl font-bold text-[#164E20]">{formatCurrency(totalAmount)}</p>
              <p className="text-[10px] text-gray-400 mt-1">On this page</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-gray-500 uppercase">Workflow</p>
                <FileText className="w-4 h-4 text-gray-300" />
              </div>
              <p className="text-sm font-semibold text-gray-900 leading-tight">
                Confirm → Post to GL
              </p>
              <p className="text-[10px] text-gray-400 mt-1">Auto-creates journal entries</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px] max-w-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                className="pl-9 h-9 text-sm"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search by voucher #, payee, memo #..."
              />
            </div>
          </div>
          <div className="w-48">
            <Select value={filterBU} onValueChange={(v) => { setFilterBU(v); setPage(1) }}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All business units" />
                <SelectContent>
                  <SelectItem value="">All business units</SelectItem>
                  {businessUnits.map(bu => (
                    <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                  ))}
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
          {hasFilters && (
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => { setSearch(''); setFilterBU(''); setPage(1) }}
            >
              Reset
            </Button>
          )}
        </div>

        {/* Table */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
              </div>
            ) : vouchers.length === 0 ? (
              <div className="text-center py-20 text-gray-500">
                <CheckCircle className="w-14 h-14 mx-auto mb-3 text-gray-200" />
                <p className="text-lg font-medium text-gray-600">No approved vouchers</p>
                <p className="text-sm mt-1">
                  {hasFilters
                    ? 'Try clearing your filters to see all approved vouchers.'
                    : 'All approved vouchers have been paid.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Voucher #</TableHead>
                      <TableHead>Memo</TableHead>
                      <TableHead>Payee</TableHead>
                      <TableHead>Bank Details</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Approved</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vouchers.map(v => (
                      <TableRow key={v.id} className="hover:bg-gray-50">
                        <TableCell className="font-medium font-mono text-sm">{v.voucher_number}</TableCell>
                        <TableCell>
                          <Link
                            href={`/procurement/memos/${v.memo}`}
                            className="text-[#780E20] hover:underline text-sm font-medium"
                          >
                            {v.memo_number || '—'}
                          </Link>
                          {v.memo_title && (
                            <p className="text-xs text-gray-400 truncate max-w-[150px]">{v.memo_title}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span className="text-sm">{v.payee_name || '—'}</span>
                          </div>
                          {v.business_unit_name && (
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <Building2 className="w-3 h-3 text-gray-300 shrink-0" />
                              <span className="text-xs text-gray-400">{v.business_unit_name}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <p className="text-sm font-medium">{v.bank_name || '—'}</p>
                          <p className="text-xs text-gray-400 font-mono">{v.bank_account_number || '—'}</p>
                          {v.bank_account_name && (
                            <p className="text-xs text-gray-400">{v.bank_account_name}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-[#164E20]">
                          {formatCurrency(Number(v.amount))}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">{fmtMethod(v.payment_method)}</TableCell>
                        <TableCell>
                          <p className="text-sm">{formatDate(v.approved_at || '')}</p>
                          {v.approved_by_name && (
                            <p className="text-xs text-gray-400">{v.approved_by_name}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link href={`/procurement/payment-vouchers/${v.id}`}>
                              <Button variant="ghost" size="sm">
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                            </Link>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenConfirm(v)}
                              className="border-green-500 text-green-700 hover:bg-green-50"
                            >
                              <CheckCircle className="w-3.5 h-3.5 mr-1" />
                              Confirm
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {totalPages > 1 && (
              <div className="p-4">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Confirm Payment Dialog */}
        <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Confirm Payment</DialogTitle>
              <p className="text-sm text-gray-500 mt-1">
                Record bank transfer details. A journal entry will be posted to the General Ledger automatically.
              </p>
            </DialogHeader>

            {selectedPV && (
              <div className="space-y-4 py-4">
                {/* PV Summary */}
                <Card className="bg-gray-50 border-0">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">Voucher Number:</span>
                      <span className="text-sm font-mono font-medium">{selectedPV.voucher_number}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">Payee:</span>
                      <span className="text-sm font-medium">{selectedPV.payee_name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">Amount:</span>
                      <span className="text-sm font-bold text-[#164E20]">
                        {formatCurrency(Number(selectedPV.amount))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">Bank:</span>
                      <span className="text-sm">{selectedPV.bank_name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">Account:</span>
                      <span className="text-sm font-mono">{selectedPV.bank_account_number}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Payment Details Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="txn-ref" className="text-xs font-medium">
                      Transaction Reference <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="txn-ref"
                      value={formData.transaction_reference}
                      onChange={(e) => setFormData({ ...formData, transaction_reference: e.target.value })}
                      placeholder="e.g., TXN123456789"
                      className="h-9 text-sm"
                    />
                    <p className="text-[10px] text-gray-400">Bank transfer reference number</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="txn-date" className="text-xs font-medium">
                      Transaction Date <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="txn-date"
                      type="date"
                      value={formData.transaction_date}
                      onChange={(e) => setFormData({ ...formData, transaction_date: e.target.value })}
                      className="h-9 text-sm"
                    />
                    <p className="text-[10px] text-gray-400">Date payment was made</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="amount-paid" className="text-xs font-medium">
                      Amount Paid <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="amount-paid"
                      type="number"
                      step="0.01"
                      value={formData.amount_paid}
                      onChange={(e) => setFormData({ ...formData, amount_paid: Number(e.target.value) })}
                      className="h-9 text-sm"
                    />
                    <p className="text-[10px] text-gray-400">Actual amount transferred</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="bank-charges" className="text-xs font-medium">
                      Bank Charges (Optional)
                    </Label>
                    <Input
                      id="bank-charges"
                      type="number"
                      step="0.01"
                      value={formData.bank_charges || 0}
                      onChange={(e) => setFormData({ ...formData, bank_charges: Number(e.target.value) })}
                      className="h-9 text-sm"
                    />
                    <p className="text-[10px] text-gray-400">Any bank fees incurred</p>
                  </div>
                </div>

                {/* Payment Proof Upload */}
                <div className="space-y-1.5">
                  <Label htmlFor="payment-proof" className="text-xs font-medium">
                    Payment Proof (Optional)
                  </Label>
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="payment-proof"
                      className="flex-1 flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:border-[#780E20] hover:bg-gray-50 transition-colors"
                    >
                      <Upload className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {uploadedFile ? uploadedFile.name : 'Upload receipt or transfer proof'}
                      </span>
                      <input
                        id="payment-proof"
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <p className="text-[10px] text-gray-400">
                    Upload bank receipt, screenshot, or PDF (max 5MB)
                  </p>
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <Label htmlFor="notes" className="text-xs font-medium">
                    Notes (Optional)
                  </Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Any additional notes about this payment..."
                    className="h-20 text-sm resize-none"
                  />
                </div>

                {/* GL Posting Info */}
                <Card className="bg-blue-50 border-blue-200">
                  <CardContent className="p-4">
                    <p className="text-xs font-medium text-blue-900 mb-2">Accounting Impact:</p>
                    <div className="space-y-1 text-xs text-blue-800">
                      <p>Dr. Expense Account (from memo items)</p>
                      <p>Cr. Cash/Bank Account</p>
                      <p className="text-[10px] text-blue-600 mt-2">
                        Journal entry will be automatically created and posted to GL when you confirm this payment.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowConfirmDialog(false)}
                disabled={confirmPaymentMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmPayment}
                disabled={confirmPaymentMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                {confirmPaymentMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Confirming...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Confirm Payment
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
