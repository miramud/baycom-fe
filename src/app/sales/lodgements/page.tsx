'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'
import {
  Plus, Search, Loader2, Landmark, Camera, Upload, ArrowRight,
  CheckCircle, Clock, AlertTriangle, Calendar, TrendingUp, User, FileSpreadsheet,
} from 'lucide-react'
import { ImportDialog } from '@/components/ui/ImportDialog'

const COLORS = ['#780E20', '#D6892E', '#164E20', '#3b82f6', '#8b5cf6', '#14b8a6']
const PAGE_SIZE = 12

interface BU { id: number; name: string; activity_type: string | null }
interface GroupedLodgement {
  sales_date: string; business_unit_id: number; business_unit_name: string | null
  sales_amount: number; total_lodged: number; remaining: number
  lodgement_count: number; status: string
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
  const [dialogOpen, setDialogOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [formBU, setFormBU] = useState('')
  const [formSalesDate, setFormSalesDate] = useState('')
  const [formCustomer, setFormCustomer] = useState('')
  const [formDeposit, setFormDeposit] = useState('')
  const [formBank, setFormBank] = useState('')
  const [formAccount, setFormAccount] = useState('')
  const [formRef, setFormRef] = useState('')
  const [formNotes, setFormNotes] = useState('')
  const [formFile, setFormFile] = useState<File | null>(null)

  const { data: buData } = useApiList<BU>('bus-lodg', 'business-units/', { page_size: 50 })
  const businessUnits = (buData?.results ?? []).filter(bu => bu.activity_type)

  // Fetch available sales dates for selected BU in create dialog
  interface SalesDateOption { date: string; revenue: number; quantity_sold: number; already_lodged: number; remaining: number; fully_lodged: boolean }
  const { data: salesDatesData } = useQuery<SalesDateOption[]>({
    queryKey: ['sales-dates-lodgement', formBU],
    queryFn: () => api.get('sales/lodgements/sales-dates/', { business_unit: formBU }),
    enabled: !!formBU,
  })
  const salesDates = salesDatesData ?? []
  const selectedDateInfo = salesDates.find(d => d.date === formSalesDate)

  // Fetch customer options for selected (BU, sales_date)
  interface CustomerOption {
    customer_id: number
    customer_name: string
    customer_code: string
    customer_phone: string
    expected_amount: number
    total_quantity: number
    amount_paid: number
    already_lodged: number
    remaining: number
    status: string
  }
  const { data: customerOptionsData } = useQuery<CustomerOption[]>({
    queryKey: ['lodgement-customer-options', formBU, formSalesDate],
    queryFn: () => api.get('sales/lodgements/customer-options/', {
      business_unit: formBU, sales_date: formSalesDate,
    }),
    enabled: !!formBU && !!formSalesDate,
  })
  const customerOptions = customerOptionsData ?? []
  const selectedCustomer = customerOptions.find(c => String(c.customer_id) === formCustomer)

  const gParams: Record<string, any> = { page, page_size: PAGE_SIZE }
  if (search) gParams.search = search
  if (filterBU) gParams.business_unit = filterBU

  const { data: groupedData, isLoading, refetch } = useQuery<{ count: number; results: GroupedLodgement[] }>({
    queryKey: ['lodgements-grouped', page, search, filterBU],
    queryFn: () => api.get('sales/lodgements/grouped/', gParams),
  })

  const { data: summary, refetch: refetchSummary } = useQuery<Summary>({
    queryKey: ['lodgements-summary', filterBU],
    queryFn: () => api.get('sales/lodgements/summary/', filterBU ? { business_unit: filterBU } : {}),
  })

  const groups = groupedData?.results ?? []
  const totalCount = groupedData?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const resetForm = () => {
    setFormBU(''); setFormSalesDate(''); setFormCustomer('')
    setFormDeposit(''); setFormBank(''); setFormAccount(''); setFormRef(''); setFormNotes(''); setFormFile(null)
  }

  const handleSubmit = async () => {
    if (!formBU || !formSalesDate || !formCustomer || !formDeposit || !formBank) {
      addToast({ type: 'error', title: 'Required', message: 'Business unit, sales date, customer, deposit amount, and bank are required.' })
      return
    }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('business_unit', formBU)
      fd.append('customer', formCustomer)
      fd.append('sales_date', formSalesDate)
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
      setDialogOpen(false); resetForm(); refetch(); refetchSummary()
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
            <p className="text-gray-500 text-sm mt-0.5">Bank deposit reconciliation against daily sales.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Import Lodgements
            </Button>
            <Button onClick={() => { resetForm(); setDialogOpen(true) }}>
              <Plus className="w-4 h-4 mr-2" /> Record Lodgement
            </Button>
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
              <Input className="pl-9 h-9 text-sm" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search bank, reference..." />
            </div>
          </div>
          <div className="w-48">
            <Select value={filterBU} onValueChange={(v) => { setFilterBU(v); setPage(1) }}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All Units" />
                <SelectContent>
                  <SelectItem value="">All Units</SelectItem>
                  {businessUnits.map(bu => <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>)}
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
          {(search || filterBU) && (
            <Button variant="outline" size="sm" className="h-9" onClick={() => { setSearch(''); setFilterBU(''); setPage(1) }}>Reset</Button>
          )}
        </div>

        {/* ── Grouped Sales Days ──────────────────────────────────────────── */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#780E20]" /></div>
        ) : groups.length === 0 ? (
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="py-20 text-center">
              <Landmark className="w-14 h-14 mx-auto mb-4 text-gray-200" />
              <p className="text-lg font-medium text-gray-600">No lodgements yet</p>
              <p className="text-sm text-gray-400 mt-1 mb-4">Record your first bank deposit against daily sales.</p>
              <Button onClick={() => { resetForm(); setDialogOpen(true) }}><Plus className="w-4 h-4 mr-2" />Record Lodgement</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {groups.map((g) => {
              const pct = g.sales_amount > 0 ? Math.min((g.total_lodged / g.sales_amount) * 100, 100) : 0
              return (
                <Link key={g.sales_date + g.business_unit_id} href={`/sales/lodgements/${g.business_unit_id}/${g.sales_date}`}>
                  <Card className="border-0 shadow-sm ring-1 ring-gray-100 hover:ring-[#780E20]/20 hover:shadow-md transition-all cursor-pointer group">
                    <CardContent className="p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        {/* Left: Date & BU */}
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-gray-50 flex flex-col items-center justify-center shrink-0 group-hover:bg-[#780E20]/5 transition-colors">
                            <span className="text-lg font-bold text-gray-800 leading-none">{new Date(g.sales_date).getDate()}</span>
                            <span className="text-[9px] text-gray-400 uppercase">{new Date(g.sales_date).toLocaleDateString('en-NG', { month: 'short' })}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-900 truncate">{g.business_unit_name}</p>
                            <p className="text-xs text-gray-400">{formatDate(g.sales_date)} &middot; {g.lodgement_count} deposit{g.lodgement_count !== 1 ? 's' : ''}</p>
                          </div>
                        </div>

                        {/* Middle: Progress */}
                        <div className="flex-1 hidden lg:block">
                          <div className="flex items-center gap-3">
                            <div className="flex-1">
                              <div className="w-full bg-gray-100 rounded-full h-2">
                                <div className="h-2 rounded-full transition-all" style={{
                                  width: `${pct}%`,
                                  backgroundColor: pct >= 100 ? '#164E20' : pct > 0 ? '#D6892E' : '#e5e7eb',
                                }} />
                              </div>
                            </div>
                            <span className="text-xs font-semibold text-gray-500 w-10 text-right">{Math.round(pct)}%</span>
                          </div>
                        </div>

                        {/* Right: Amounts */}
                        <div className="flex items-center gap-5 sm:gap-6">
                          <div className="text-right">
                            <p className="text-xs text-gray-400">Sales</p>
                            <p className="text-sm font-semibold text-gray-900">{formatCurrency(g.sales_amount)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-400">Lodged</p>
                            <p className="text-sm font-semibold text-[#164E20]">{formatCurrency(g.total_lodged)}</p>
                          </div>
                          <div className="text-right min-w-[80px]">
                            {g.remaining > 0 ? (
                              <><p className="text-xs text-gray-400">Remaining</p><p className="text-sm font-bold text-red-600">{formatCurrency(g.remaining)}</p></>
                            ) : (
                              <><p className="text-xs text-gray-400">Status</p>{statusBadge(g.status)}</>
                            )}
                          </div>
                          <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-[#780E20] transition-colors shrink-0" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
            {totalPages > 1 && (
              <Pagination currentPage={page} totalPages={totalPages} totalCount={totalCount} pageSize={PAGE_SIZE} onPageChange={setPage} />
            )}
          </div>
        )}
      </div>

      {/* ── Create Dialog ────────────────────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-5 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#780E20]/10 flex items-center justify-center"><Landmark className="w-5 h-5 text-[#780E20]" /></div>
              <div><h2 className="text-lg font-semibold text-gray-900">Record Lodgement</h2><p className="text-sm text-gray-400">Deposit against a day&apos;s sales</p></div>
            </div>
          </div>
          <div className="px-7 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business Unit <span className="text-red-400">*</span></label>
              <Select value={formBU} onValueChange={(v) => { setFormBU(v); setFormSalesDate('') }}>
                <SelectTrigger><SelectValue placeholder="Select operation" />
                  <SelectContent>{businessUnits.map(bu => <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>)}</SelectContent>
                </SelectTrigger>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sales Date <span className="text-red-400">*</span></label>
              {!formBU ? (
                <p className="text-sm text-gray-400 p-2.5 border border-gray-200 rounded-lg bg-gray-50">Select a business unit first</p>
              ) : salesDates.length === 0 ? (
                <p className="text-sm text-gray-400 p-2.5 border border-gray-200 rounded-lg bg-gray-50">No sales dates available</p>
              ) : (
                <Select value={formSalesDate} onValueChange={(v) => { setFormSalesDate(v); setFormCustomer('') }}>
                  <SelectTrigger><SelectValue placeholder="Select sales date" />
                    <SelectContent>
                      {salesDates.map(sd => (
                        <SelectItem key={sd.date} value={sd.date}>
                          <div className="flex items-center justify-between w-full gap-3">
                            <span>{formatDate(sd.date)}</span>
                            <span className={`text-xs ${
                              sd.fully_lodged ? 'text-green-600' : 'text-amber-600'
                            }`}>
                              {sd.fully_lodged ? '✓ Fully lodged' : `${formatCurrency(sd.remaining)} outstanding`}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              )}
              <p className="text-xs text-gray-400 mt-1">Pick any date — even fully-lodged days allow late customer payments.</p>
            </div>
            {/* Sales info for selected date */}
            {selectedDateInfo && (
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Day&apos;s Sales Revenue</span>
                  <span className="font-bold text-gray-900">{formatCurrency(selectedDateInfo.revenue)}</span>
                </div>
                {selectedDateInfo.already_lodged > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Already Lodged (Day)</span>
                    <span className="font-semibold text-[#164E20]">{formatCurrency(selectedDateInfo.already_lodged)}</span>
                  </div>
                )}
              </div>
            )}

            {/* Customer dropdown */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Customer <span className="text-red-400">*</span>
              </label>
              {!formSalesDate ? (
                <p className="text-sm text-gray-400 p-2.5 border border-gray-200 rounded-lg bg-gray-50">Select a sales date first</p>
              ) : customerOptions.length === 0 ? (
                <p className="text-sm text-gray-400 p-2.5 border border-gray-200 rounded-lg bg-gray-50">No customers with sales on this date</p>
              ) : (
                <Select value={formCustomer} onValueChange={(v) => {
                  setFormCustomer(v)
                  const c = customerOptions.find(x => String(x.customer_id) === v)
                  if (c && c.remaining > 0 && !formDeposit) setFormDeposit(String(c.remaining))
                }}>
                  <SelectTrigger><SelectValue placeholder="Select customer" />
                    <SelectContent>
                      {customerOptions.map(c => (
                        <SelectItem key={c.customer_id} value={String(c.customer_id)}>
                          <div className="flex items-center justify-between w-full gap-3">
                            <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-gray-400" />{c.customer_name}</span>
                            <span className={`text-xs ${
                              c.status === 'completed' ? 'text-green-600'
                              : c.status === 'partial' ? 'text-amber-600'
                              : 'text-[#780E20]'
                            }`}>
                              {c.status === 'completed' ? '✓ Settled' : `${formatCurrency(c.remaining)} left`}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              )}
            </div>

            {/* Selected-customer reconciliation preview */}
            {selectedCustomer && (
              <div className="p-3 bg-[#780E20]/5 rounded-xl border border-[#780E20]/15 space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Expected (qty × price)</span>
                  <span className="font-bold text-gray-900">{formatCurrency(selectedCustomer.expected_amount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Already Lodged</span>
                  <span className="font-semibold text-[#164E20]">{formatCurrency(selectedCustomer.already_lodged)}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-[#780E20]/15 pt-1.5">
                  <span className="font-medium text-gray-700">Outstanding</span>
                  <span className={`font-bold ${selectedCustomer.remaining > 0 ? 'text-[#780E20]' : 'text-green-600'}`}>
                    {formatCurrency(selectedCustomer.remaining)}
                  </span>
                </div>
              </div>
            )}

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
          <div className="px-7 py-4 bg-gray-50/80 rounded-b-2xl flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" className="rounded-xl" onClick={() => setDialogOpen(false)} disabled={submitting}>Cancel</Button>
            <Button className="rounded-xl" onClick={handleSubmit} loading={submitting} disabled={!formBU || !formSalesDate || !formCustomer || !formDeposit || !formBank}>Save Lodgement</Button>
          </div>
        </DialogContent>
      </Dialog>

      {importOpen && (
        <ImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          title="Import Lodgements"
          description="CSV columns: business_unit_code, customer_code, sales_date, bank_deposit, bank_name, account_number, reference, notes. Each row creates a lodgement; expected_amount is auto-computed from the customer's sales on that date."
          templatePath="sales/lodgements/import-template/"
          uploadPath="sales/lodgements/bulk-import/"
          templateFileName="lodgements_template"
          onSuccess={() => { setImportOpen(false); refetch(); refetchSummary() }}
        />
      )}
    </AppLayout>
  )
}
