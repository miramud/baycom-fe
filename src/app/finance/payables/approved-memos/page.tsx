'use client'

import { useState, useEffect } from 'react'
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
  Search,
  Loader2,
  Eye,
  Clock,
  FileText,
  Calendar,
  CreditCard,
  Building,
  Wallet,
  Banknote,
  Download,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface ApprovedMemo {
  id: number
  memo_number: string
  title: string
  description: string
  supplier_id: number
  supplier_name: string
  business_unit_id: number
  business_unit_name: string
  total_amount: number
  approved_at: string
  approved_by_name: string
  has_payment_voucher: boolean
  items_count: number
  attachments?: MemoAttachment[]
}

interface CreatePVFormData {
  memo_id: number
  payee_name: string
  amount: number
  payment_method: 'Cash' | 'Bank Transfer' | 'Cheque' | 'POS' | 'Mobile Transfer'
  bank_name: string
  bank_account_number: string
  bank_account_name: string
  description: string
}

interface CreatePVDialogProps {
  memo: ApprovedMemo | null
  onClose: () => void
  onConfirm: (data: CreatePVFormData) => void
  isLoading: boolean
}

function CreatePVDialog({ memo, onClose, onConfirm, isLoading }: CreatePVDialogProps) {
  const [formData, setFormData] = useState<Partial<CreatePVFormData>>({
    payment_method: 'Bank Transfer',
  })

  useEffect(() => {
    if (memo) {
      setFormData({
        payee_name: memo.supplier_name,
        amount: memo.total_amount,
        payment_method: 'Bank Transfer',
        description: `Payment for ${memo.title}`,
      })
    }
  }, [memo])

  const handleSubmit = () => {
    if (!memo || !formData.payee_name || !formData.amount || !formData.payment_method || !formData.description) {
      return
    }

    if (formData.payment_method !== 'Cash' && (!formData.bank_name || !formData.bank_account_number || !formData.bank_account_name)) {
      return
    }

    onConfirm({
      memo_id: memo.id,
      payee_name: formData.payee_name,
      amount: formData.amount,
      payment_method: formData.payment_method,
      bank_name: formData.bank_name || '',
      bank_account_number: formData.bank_account_number || '',
      bank_account_name: formData.bank_account_name || '',
      description: formData.description,
    })
  }

  if (!memo) return null

  return (
    <Dialog open={!!memo} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Payment Voucher</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Memo Details */}
          <div className="p-4 bg-slate-50 rounded-lg space-y-2">
            <h3 className="font-semibold text-sm text-slate-700">Memo Details</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-slate-600">Memo Number:</span>
                <p className="font-semibold">{memo.memo_number}</p>
              </div>
              <div>
                <span className="text-slate-600">Title:</span>
                <p className="font-semibold">{memo.title}</p>
              </div>
              <div>
                <span className="text-slate-600">Supplier:</span>
                <p className="font-semibold">{memo.supplier_name}</p>
              </div>
              <div>
                <span className="text-slate-600">Total Amount:</span>
                <p className="font-semibold text-lg text-green-600">{formatCurrency(memo.total_amount)}</p>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <p className="text-xs font-semibold text-slate-600 mb-2">Invoices:</p>
              <MemoInvoiceList attachments={memo.attachments ?? []} compact />
            </div>
            <div className="pt-2">
              <Link
                href={`/procurement/memos/${memo.id}`}
                target="_blank"
                className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <Eye className="w-3 h-3" />
                View Full Memo Details & Attachments
              </Link>
            </div>
          </div>

          {/* PV Form */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payee Name <span className="text-red-500">*</span>
              </label>
              <Input
                value={formData.payee_name || ''}
                onChange={(e) => setFormData({ ...formData, payee_name: e.target.value })}
                placeholder="Enter payee name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                value={formData.amount || ''}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Method <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.payment_method}
                onValueChange={(value) => setFormData({ ...formData, payment_method: value as any })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                  <SelectItem value="POS">POS</SelectItem>
                  <SelectItem value="Mobile Transfer">Mobile Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.payment_method !== 'Cash' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bank Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={formData.bank_name || ''}
                    onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                    placeholder="e.g., GTBank"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Account Number <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={formData.bank_account_number || ''}
                      onChange={(e) => setFormData({ ...formData, bank_account_number: e.target.value })}
                      placeholder="0123456789"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Account Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={formData.bank_account_name || ''}
                      onChange={(e) => setFormData({ ...formData, bank_account_name: e.target.value })}
                      placeholder="Account holder name"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description <span className="text-red-500">*</span>
              </label>
              <Textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Payment description..."
                rows={3}
              />
            </div>
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> The Payment Voucher will be created in "Pending Approval" status.
              It must be approved before payment can be made.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !formData.payee_name || !formData.amount || !formData.description}
            className="bg-green-600 hover:bg-green-700"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4 mr-2" />
                Create Payment Voucher
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function ApprovedMemosPage() {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [businessUnit, setBusinessUnit] = useState('')
  const [selectedMemo, setSelectedMemo] = useState<ApprovedMemo | null>(null)

  const queryParams: Record<string, any> = {
    page,
    page_size: 20,
    search,
    status: 'approved',
    has_payment_voucher: false,
    ...(businessUnit && { business_unit: businessUnit }),
  }

  // Filter by business units if user doesn't have all_unit_access
  if (user && !user.has_all_unit_access && user.accessible_business_units_details) {
    const businessUnitIds = user.accessible_business_units_details.map(bu => bu.id)
    if (businessUnitIds.length > 0) {
      queryParams.business_unit__in = businessUnitIds.join(',')
    }
  }

  const { data: memosData, isLoading } = useQuery({
    queryKey: ['approved-memos-no-pv', queryParams],
    queryFn: () => api.get<{ count: number; results: ApprovedMemo[] }>('memos/', queryParams),
  })

  const { data: businessUnitsData } = useQuery({
    queryKey: ['business-units-list'],
    queryFn: () => api.get<{ results: { id: number; name: string }[] }>('business-units/', { page_size: 100 }),
  })

  const createPVMutation = useMutation({
    mutationFn: (data: CreatePVFormData) =>
      api.post('payment-vouchers/', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approved-memos-no-pv'] })
      addToast({
        type: 'success',
        title: 'Payment Voucher Created',
        message: 'Payment voucher created successfully and is pending approval.',
      })
      setSelectedMemo(null)
    },
    onError: (error) => {
      addToast({
        type: 'error',
        title: 'Creation Failed',
        message: extractErrorMessage(error, 'Failed to create payment voucher.'),
      })
    },
  })

  const memos = memosData?.results || []
  const totalCount = memosData?.count || 0
  const totalPages = Math.ceil(totalCount / 20)
  const businessUnits = businessUnitsData?.results || []

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
              <FileText className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Approved Memos</h1>
              <p className="text-gray-600 text-sm mt-0.5">Create payment vouchers from approved memos</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-yellow-50 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-600">Awaiting PV Creation</p>
                  <p className="text-xl font-bold text-slate-900">{totalCount}</p>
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
                  <p className="text-xs text-slate-600">Total Value</p>
                  <p className="text-xl font-bold text-slate-900">
                    {formatCurrency(memos.reduce((sum, m) => sum + (Number(m.total_amount) || 0), 0))}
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
                  <p className="text-xs text-slate-600">Approved This Month</p>
                  <p className="text-xl font-bold text-slate-900">{totalCount}</p>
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
                  placeholder="Search memo title or number..."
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

        {/* Memos Table */}
        <Card>
          <CardHeader>
            <CardTitle>Approved Memos Awaiting Payment Voucher ({totalCount})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
              </div>
            ) : memos.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600 font-medium">No approved memos awaiting PV</p>
                <p className="text-sm text-slate-500 mt-1">All approved memos have payment vouchers created.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Memo #</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Supplier</TableHead>
                        <TableHead>Business Unit</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Approved Date</TableHead>
                        <TableHead>Approved By</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {memos.map((memo) => (
                        <TableRow key={memo.id}>
                          <TableCell className="font-mono font-semibold">
                            {memo.memo_number}
                          </TableCell>
                          <TableCell className="font-medium max-w-xs truncate">
                            {memo.title}
                          </TableCell>
                          <TableCell>{memo.supplier_name}</TableCell>
                          <TableCell className="text-sm text-slate-600">
                            {memo.business_unit_name}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-green-600">
                            {formatCurrency(memo.total_amount)}
                          </TableCell>
                          <TableCell className="text-sm">
                            {formatDate(memo.approved_at)}
                          </TableCell>
                          <TableCell className="text-sm text-slate-600">
                            {memo.approved_by_name}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link href={`/procurement/memos/${memo.id}`} target="_blank">
                                <Button size="sm" variant="ghost">
                                  <Eye className="w-4 h-4" />
                                </Button>
                              </Link>
                              <Button
                                size="sm"
                                onClick={() => setSelectedMemo(memo)}
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                <CreditCard className="w-4 h-4 mr-1" />
                                Create PV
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

      {/* Create PV Dialog */}
      <CreatePVDialog
        memo={selectedMemo}
        onClose={() => setSelectedMemo(null)}
        onConfirm={(data) => createPVMutation.mutate(data)}
        isLoading={createPVMutation.isPending}
      />
    </AppLayout>
  )
}
