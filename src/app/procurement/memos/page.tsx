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
import { useToast } from '@/components/ui/Toast'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { useAuthStore } from '@/store/authStore'
import {
  Plus,
  Search,
  Loader2,
  FileText,
  Eye,
  Send,
  Download,
  ClipboardCheck,
  Clock,
  CheckCircle,
  DollarSign,
  FileSpreadsheet,
} from 'lucide-react'
import { ImportDialog } from '@/components/ui/ImportDialog'

interface Memo {
  id: number
  business_unit: number
  memo_number: string
  title: string
  description: string
  supplier_type: string
  target_activity: string | null
  supplier: number
  supplier_name?: string
  supplier_detail?: { id: number; name: string }
  total_amount: number
  status: string
  submitted_by: number | null
  approved_by: number | null
  submitted_at: string | null
  approved_at: string | null
  created_at: string
  updated_at: string
}

const ACTIVITY_LABELS: Record<string, string> = {
  ago_peddling: 'AGO Peddling', ago_trading: 'AGO Trading',
  pms_peddling: 'PMS Peddling', pms_trading: 'PMS Trading',
  dpk_peddling: 'DPK Peddling', dpk_trading: 'DPK Trading',
  lpg_peddling: 'LPG Peddling', lpg_trading: 'LPG Trading',
  lubricant_peddling: 'Lubricant Peddling', lubricant_trading: 'Lubricant Trading',
}

const PAGE_SIZE = 10

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

const statusBadge = (status: string) => {
  switch (status) {
    case 'draft':
      return <Badge variant="secondary">Draft</Badge>
    case 'pending_review':
      return <Badge variant="outline" className="border-blue-400 text-blue-700 bg-blue-50">Pending Review</Badge>
    case 'reviewed':
      return <Badge variant="outline" className="border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5">Reviewed</Badge>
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

export default function ProcurementMemosPage() {
  const { addToast } = useToast()
  const { user } = useAuthStore()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterActivity, setFilterActivity] = useState('')
  const [submittingId, setSubmittingId] = useState<number | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const TARGET_OPERATIONS = [
    { value: 'ago_peddling', label: 'AGO Peddling' },
    { value: 'ago_trading', label: 'AGO Trading' },
    { value: 'pms_peddling', label: 'PMS Peddling' },
    { value: 'pms_trading', label: 'PMS Trading' },
    { value: 'dpk_peddling', label: 'DPK Peddling' },
    { value: 'dpk_trading', label: 'DPK Trading' },
    { value: 'lpg_peddling', label: 'LPG Peddling' },
    { value: 'lpg_trading', label: 'LPG Trading' },
    { value: 'lubricant_peddling', label: 'Lubricant Peddling' },
    { value: 'lubricant_trading', label: 'Lubricant Trading' },
  ]

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (filterActivity) p.target_activity = filterActivity

    // Filter by business units if user doesn't have all_unit_access
    if (user && !user.has_all_unit_access && user.accessible_business_units_details) {
      const businessUnitIds = user.accessible_business_units_details.map(bu => bu.id)
      if (businessUnitIds.length > 0) {
        p.business_unit__in = businessUnitIds.join(',')
      }
    }

    return p
  }, [page, search, filterActivity, user?.accessible_business_units_details, user?.has_all_unit_access])

  const { data, isLoading, refetch } = useApiList<Memo>('memos', 'memos/', params)

  const memos = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // Summary stats
  const totalMemos = totalCount
  const pendingCount = memos.filter((m) =>
    ['pending', 'pending_review', 'reviewed'].includes(m.status)
  ).length
  const approvedCount = memos.filter((m) => m.status === 'approved').length
  const totalValue = memos.reduce((sum, m) => sum + Number(m.total_amount || 0), 0)

  const getSupplierName = (memo: Memo) => {
    if (memo.supplier_name) return memo.supplier_name
    if (memo.supplier_detail?.name) return memo.supplier_detail.name
    return `Supplier #${memo.supplier}`
  }

  const handleSubmit = async (memoId: number) => {
    setSubmittingId(memoId)
    try {
      await api.post(`memos/${memoId}/send-for-review/`)
      addToast({ type: 'success', title: 'Sent for Review', message: 'Reviewers have been notified.' })
      refetch()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Action Failed', message: extractErrorMessage(error, 'Could not send memo for review.') })
    } finally {
      setSubmittingId(null)
    }
  }

  const handleDownloadPdf = (memoId: number) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    const url = `${API_BASE_URL}/memos/${memoId}/download-pdf/`
    window.open(url, '_blank')
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Procurement Memos</h1>
            <p className="text-gray-600 mt-1">Create and manage procurement memos for approval.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Import Memos
            </Button>
            <Link href="/procurement/memos/create">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Memo
              </Button>
            </Link>
          </div>
        </div>

        {importOpen && (
          <ImportDialog
            open={importOpen}
            onOpenChange={setImportOpen}
            title="Import Memos"
            description="CSV columns: memo_ref, date, title, description, supplier_type, trading_activity, target_activity, supplier_name, supplier_contact, product_code, product_name, quantity, unit_price, memo_status, voucher_status. Rows sharing the same memo_ref collapse into one memo. On approved + paid imports, voucher + PO + GRN are auto-created."
            templatePath="memos/import-template/"
            uploadPath="memos/bulk-import/"
            templateFileName="memos_template"
            onSuccess={() => { setImportOpen(false); refetch() }}
          />
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-[#780E20]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Memos</p>
                  <p className="text-2xl font-bold text-[#780E20] mt-1">{totalMemos}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#780E20]/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-[#780E20]" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Pending Approval</p>
                  <p className="text-2xl font-bold text-amber-600 mt-1">{pendingCount}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-[#164E20]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Approved</p>
                  <p className="text-2xl font-bold text-[#164E20] mt-1">{approvedCount}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#164E20]/10 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-[#164E20]" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-[#D6892E]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Value</p>
                  <p className="text-2xl font-bold text-[#D6892E] mt-1">{formatCurrency(totalValue)}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#D6892E]/10 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-[#D6892E]" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Memos</CardTitle>
              <div className="flex items-center gap-3">
                <div className="w-48">
                  <Select value={filterActivity} onValueChange={(v) => { setFilterActivity(v); setPage(1) }}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Operations" />
                      <SelectContent>
                        <SelectItem value="">All Operations</SelectItem>
                        {TARGET_OPERATIONS.map((op) => (
                          <SelectItem key={op.value} value={op.value}>{op.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search memos..."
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
                <span className="ml-3 text-gray-500">Loading memos...</span>
              </div>
            ) : memos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <FileText className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No memos found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Create your first procurement memo.'}
                </p>
                {!search && (
                  <Link href="/procurement/memos/create">
                    <Button className="mt-4">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Memo
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Memo #</TableHead>
                        <TableHead>Operation</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Supplier</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {memos.map((memo) => (
                        <TableRow key={memo.id}>
                          <TableCell className="font-medium">{memo.memo_number}</TableCell>
                          <TableCell>
                            {memo.target_activity ? (
                              <Badge variant="outline" className="border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5 text-xs">
                                {ACTIVITY_LABELS[memo.target_activity] || memo.target_activity}
                              </Badge>
                            ) : (
                              <span className="text-gray-400 text-sm">-</span>
                            )}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate">{memo.title}</TableCell>
                          <TableCell>{getSupplierName(memo)}</TableCell>
                          <TableCell className="text-right font-semibold">{formatCurrency(memo.total_amount)}</TableCell>
                          <TableCell>{statusBadge(memo.status)}</TableCell>
                          <TableCell>{formatDate(memo.created_at)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Link href={`/procurement/memos/${memo.id}`}>
                                <Button variant="outline" size="sm">
                                  <Eye className="w-3.5 h-3.5 mr-1" />
                                  View
                                </Button>
                              </Link>
                              {(memo.status === 'draft' || memo.status === 'rejected') && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="border-[#780E20] text-[#780E20] hover:bg-[#780E20]/5"
                                  onClick={() => handleSubmit(memo.id)}
                                  disabled={submittingId === memo.id}
                                >
                                  {submittingId === memo.id ? (
                                    <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                                  ) : (
                                    <Send className="w-3.5 h-3.5 mr-1" />
                                  )}
                                  {memo.status === 'rejected' ? 'Resend for Review' : 'Send for Review'}
                                </Button>
                              )}
                              {memo.status === 'approved' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDownloadPdf(memo.id)}
                                >
                                  <Download className="w-3.5 h-3.5 mr-1" />
                                  PDF
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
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
