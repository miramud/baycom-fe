'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'
import {
  Plus, Search, Loader2, Landmark, Camera, Upload,
  CheckCircle, Clock, AlertTriangle, Calendar, TrendingUp,
} from 'lucide-react'

const COLORS = ['#780E20', '#D6892E', '#164E20', '#3b82f6', '#8b5cf6', '#14b8a6']
const PAGE_SIZE = 15

interface BU { id: number; name: string; activity_type: string | null }
interface SaleForLodgement {
  sale_entry_id: number
  date: string
  business_unit_id: number
  business_unit_name: string
  customer_id: number
  customer_name: string
  customer_phone: string | null
  total_amount: number
  already_lodged: number
  outstanding: number
  payment_status: string
}
interface Summary {
  total_deposited: number; total_sales: number; total_remaining: number
  completed_days: number; pending_days: number; lodgement_rate_pct: number
  by_business_unit: { name: string; deposited: number }[]
}

const statusBadge = (s: string) => {
  switch (s) {
    case 'completed': return <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-green-300 text-green-700 bg-green-50"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>
    case 'partial': return <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-amber-300 text-amber-700 bg-amber-50"><Clock className="w-3 h-3 mr-1" />Partial</Badge>
    case 'pending': return <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-gray-300 text-gray-600"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
    default: return <Badge variant="secondary" className="text-[10px]">{s}</Badge>
  }
}

export default function LodgementsPage() {
  const { addToast } = useToast()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterBU, setFilterBU] = useState('')
  const [filterStatus, setFilterStatus] = useState('pending')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Selected sale for lodgement
  const [selectedSale, setSelectedSale] = useState<SaleForLodgement | null>(null)
  const [formDeposit, setFormDeposit] = useState('')
  const [formBank, setFormBank] = useState('')
  const [formAccount, setFormAccount] = useState('')
  const [formRef, setFormRef] = useState('')
  const [formNotes, setFormNotes] = useState('')
  const [formFile, setFormFile] = useState<File | null>(null)

  const { data: buData } = useApiList<BU>('bus-lodg', 'business-units/', { page_size: 50 })
  const businessUnits = (buData?.results ?? []).filter(bu => bu.activity_type)

  const params: Record<string, any> = { page, page_size: PAGE_SIZE }
  if (search) params.search = search
  if (filterBU) params.business_unit = filterBU
  if (filterStatus) params.payment_status = filterStatus

  const { data: salesData, isLoading, refetch } = useQuery<{ count: number; results: SaleForLodgement[] }>({
    queryKey: ['sales-for-lodgement', page, search, filterBU, filterStatus],
    queryFn: () => api.get('sales/lodgements/pending-sales/', params),
  })

  const { data: summary, refetch: refetchSummary } = useQuery<Summary>({
    queryKey: ['lodgements-summary', filterBU],
    queryFn: () => api.get('sales/lodgements/summary/', filterBU ? { business_unit: filterBU } : {}),
  })

  const sales = salesData?.results ?? []
  const totalCount = salesData?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const openLodgementDialog = (sale: SaleForLodgement) => {
    setSelectedSale(sale)
    setFormDeposit(String(sale.outstanding))
    setFormBank('')
    setFormAccount('')
    setFormRef('')
    setFormNotes('')
    setFormFile(null)
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    if (!selectedSale || !formDeposit || !formBank) {
      addToast({ type: 'error', title: 'Required', message: 'Deposit amount and bank name are required.' })
      return
    }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('sale_entry_id', String(selectedSale.sale_entry_id))
      fd.append('business_unit', String(selectedSale.business_unit_id))
      fd.append('customer', String(selectedSale.customer_id))
      fd.append('sales_date', selectedSale.date)
      fd.append('bank_deposit', formDeposit)
      fd.append('bank_name', formBank)
      fd.append('account_number', formAccount)
      fd.append('reference', formRef)
      fd.append('notes', formNotes)
      if (formFile) fd.append('deposit_slip', formFile)

      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''
      const r = await fetch(`${baseUrl}/sales/lodgements/`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd,
      })
      if (!r.ok) {
        const { extractFetchErrorMessage } = await import('@/lib/errorUtils')
        const message = await extractFetchErrorMessage(r, 'Could not record lodgement.')
        throw new Error(message)
      }

      addToast({ type: 'success', title: 'Lodgement Recorded' })
      setDialogOpen(false)
      refetch()
      refetchSummary()
    } catch (e: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e) })
    } finally { setSubmitting(false) }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Lodgements</h1>
            <p className="text-gray-500 text-sm mt-0.5">Bank deposits reconciliation against customer sales.</p>
          </div>
        </div>

        {/* ── Analytics ──────────────────────────────────────────────────── */}
        {summary && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
            {/* KPIs */}
            <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-500 uppercase">Total Sales</p>
                    <Landmark className="w-4 h-4 text-gray-300" />
                  </div>
                  <p className="text-lg font-bold text-gray-900">{formatCurrency(summary.total_sales)}</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm ring-1 ring-green-100">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-500 uppercase">Deposited</p>
                    <CheckCircle className="w-4 h-4 text-green-400" />
                  </div>
                  <p className="text-lg font-bold text-[#164E20]">{formatCurrency(summary.total_deposited)}</p>
                  <div className="mt-2 w-full bg-gray-100 rounded-full h-1.5">
                    <div className="h-1.5 rounded-full bg-[#164E20]" style={{ width: `${Math.min(summary.lodgement_rate_pct, 100)}%` }} />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">{summary.lodgement_rate_pct}% lodged</p>
                </CardContent>
              </Card>
              <Card className={`border-0 shadow-sm ring-1 ${summary.total_remaining > 0 ? 'ring-red-100' : 'ring-green-100'}`}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-500 uppercase">Outstanding</p>
                    {summary.total_remaining > 0 ? <AlertTriangle className="w-4 h-4 text-red-400" /> : <CheckCircle className="w-4 h-4 text-green-400" />}
                  </div>
                  <p className={`text-lg font-bold ${summary.total_remaining > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(summary.total_remaining)}</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm ring-1 ring-green-100">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center"><CheckCircle className="w-4 h-4 text-green-500" /></div>
                  <div><p className="text-base font-bold text-green-700">{summary.completed_days}</p><p className="text-[10px] text-gray-500">Completed Days</p></div>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm ring-1 ring-amber-100">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center"><Clock className="w-4 h-4 text-amber-500" /></div>
                  <div><p className="text-base font-bold text-amber-700">{summary.pending_days}</p><p className="text-[10px] text-gray-500">Pending Days</p></div>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#780E20]/10 flex items-center justify-center"><TrendingUp className="w-4 h-4 text-[#780E20]" /></div>
                  <div><p className="text-base font-bold text-gray-900">{summary.lodgement_rate_pct}%</p><p className="text-[10px] text-gray-500">Collection Rate</p></div>
                </CardContent>
              </Card>
            </div>
            {/* Pie Chart */}
            {summary.by_business_unit.length > 0 && (
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-1"><CardTitle className="text-xs uppercase text-gray-500 font-medium tracking-wide">By Unit</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={summary.by_business_unit} dataKey="deposited" nameKey="name" cx="50%" cy="50%" innerRadius={35} outerRadius={65} paddingAngle={2}>
                          {summary.by_business_unit.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Legend iconSize={6} wrapperStyle={{ fontSize: 9 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* ── Filters ────────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px] max-w-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input className="pl-9 h-9 text-sm" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search customer..." />
            </div>
          </div>
          <div className="w-48">
            <Select value={filterBU} onValueChange={(v) => { setFilterBU(v); setPage(1) }}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All Units" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Units</SelectItem>
                {businessUnits.map(bu => <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="w-40">
            <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setPage(1) }}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {(search || filterBU || filterStatus) && (
            <Button variant="outline" size="sm" className="h-9" onClick={() => { setSearch(''); setFilterBU(''); setFilterStatus('pending'); setPage(1) }}>Reset</Button>
          )}
        </div>

        {/* ── Sales for Lodgement ─────────────────────────────────────────── */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Landmark className="w-4 h-4 text-gray-400" />
              Sales Records for Lodgement
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
              </div>
            ) : sales.length === 0 ? (
              <div className="text-center py-20">
                <Landmark className="w-14 h-14 mx-auto mb-4 text-gray-200" />
                <p className="text-lg font-medium text-gray-600">No sales found</p>
                <p className="text-sm text-gray-400 mt-1">
                  {search || filterBU ? 'Try adjusting your filters.' : 'Sales records will appear here once customer sales are recorded.'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Business Unit</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead className="text-right">Sales Amount</TableHead>
                        <TableHead className="text-right">Lodged</TableHead>
                        <TableHead className="text-right">Outstanding</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sales.map((sale) => (
                        <TableRow key={sale.sale_entry_id} className="hover:bg-gray-50/50">
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              <span className="text-sm">{formatDate(sale.date)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">{sale.business_unit_name}</Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-gray-900 text-sm">{sale.customer_name}</p>
                              {sale.customer_phone && (
                                <p className="text-xs text-gray-400 mt-0.5">{sale.customer_phone}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-semibold text-sm">
                            {formatCurrency(sale.total_amount)}
                          </TableCell>
                          <TableCell className="text-right text-sm text-[#164E20] font-medium">
                            {sale.already_lodged > 0 ? formatCurrency(sale.already_lodged) : <span className="text-gray-300">—</span>}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {sale.outstanding > 0 ? (
                              <span className="font-semibold text-red-600">{formatCurrency(sale.outstanding)}</span>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {statusBadge(sale.payment_status)}
                          </TableCell>
                          <TableCell className="text-right">
                            {sale.outstanding > 0 && (
                              <Button variant="outline" size="sm" onClick={() => openLodgementDialog(sale)}>
                                <Plus className="w-3.5 h-3.5 mr-1.5" />
                                Record Lodgement
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {totalPages > 1 && (
                  <Pagination currentPage={page} totalPages={totalPages} totalCount={totalCount} pageSize={PAGE_SIZE} onPageChange={setPage} className="mt-4" />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Create Lodgement Dialog ──────────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-5 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#780E20]/10 flex items-center justify-center"><Landmark className="w-5 h-5 text-[#780E20]" /></div>
              <div><h2 className="text-lg font-semibold text-gray-900">Record Lodgement</h2><p className="text-sm text-gray-400">Bank deposit for sale</p></div>
            </div>
          </div>
          {selectedSale && (
            <div className="px-7 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
              {/* Sale Info */}
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Customer</span>
                  <span className="font-bold text-gray-900">{selectedSale.customer_name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Sales Date</span>
                  <span className="font-semibold text-gray-700">{formatDate(selectedSale.date)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Business Unit</span>
                  <span className="font-semibold text-gray-700">{selectedSale.business_unit_name}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-gray-200 pt-1.5">
                  <span className="text-gray-500">Sales Amount</span>
                  <span className="font-bold text-gray-900">{formatCurrency(selectedSale.total_amount)}</span>
                </div>
                {selectedSale.already_lodged > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Already Lodged</span>
                    <span className="font-semibold text-[#164E20]">{formatCurrency(selectedSale.already_lodged)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm border-t border-gray-200 pt-1.5">
                  <span className="font-medium text-gray-700">Outstanding</span>
                  <span className="font-bold text-[#780E20]">{formatCurrency(selectedSale.outstanding)}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Deposit Amount <span className="text-red-400">*</span></label>
                <Input type="number" value={formDeposit} onChange={e => setFormDeposit(e.target.value)} placeholder="0.00" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name <span className="text-red-400">*</span></label>
                <Input value={formBank} onChange={e => setFormBank(e.target.value)} placeholder="e.g. GTBank" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Account No.</label><Input value={formAccount} onChange={e => setFormAccount(e.target.value)} placeholder="Optional" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Reference</label><Input value={formRef} onChange={e => setFormRef(e.target.value)} placeholder="Teller no." /></div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Deposit Slip</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 flex items-center gap-2 p-3 border border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-[#780E20]/30 transition-colors">
                    {formFile ? <span className="text-sm text-gray-700 truncate">{formFile.name}</span> : <><Upload className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-400">Upload or take photo</span></>}
                    <input type="file" accept="image/*,application/pdf" className="hidden" onChange={e => setFormFile(e.target.files?.[0] || null)} />
                  </label>
                  <label className="p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50" title="Take photo">
                    <Camera className="w-5 h-5 text-gray-500" />
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => setFormFile(e.target.files?.[0] || null)} />
                  </label>
                </div>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Notes</label><Textarea value={formNotes} onChange={e => setFormNotes(e.target.value)} placeholder="Optional..." rows={2} /></div>
            </div>
          )}
          <div className="px-7 py-4 bg-gray-50/80 rounded-b-2xl flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" className="rounded-xl" onClick={() => setDialogOpen(false)} disabled={submitting}>Cancel</Button>
            <Button className="rounded-xl" onClick={handleSubmit} loading={submitting} disabled={!formDeposit || !formBank}>Save Lodgement</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
