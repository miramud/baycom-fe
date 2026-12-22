'use client'

import { useOperationParams } from '@/hooks/useOperationParams'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { formatCurrency, formatDate, todayISO } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import {
  Plus, Search, Loader2, Landmark, Wallet,
  CheckCircle, Clock, AlertTriangle, Calendar, TrendingUp, Fuel, XCircle,
} from 'lucide-react'

const PAGE_SIZE = 15

interface BusinessUnit {
  id: number
  name: string
  activity_type: string | null
}

interface SaleRow {
  sale_entry_id: number
  date: string
  business_unit_id: number
  business_unit_name: string
  customer_id: number | null
  customer_name: string
  customer_phone: string | null
  sale_type: 'customer' | 'inter_unit'
  total_amount: number
  paid_at_sale: number
  already_lodged: number     // covered by the day's deposits
  settled: number            // paid later
  outstanding: number
  customer_owes: number
  cash_not_lodged: number    // cash taken but not banked
  payment_status: 'completed' | 'partial' | 'pending'
}

interface Summary {
  total_sales: number
  total_deposited: number
  total_lodged_against_sales: number
  total_settled: number
  total_remaining: number
  customers_owe: number
  cash_not_lodged: number
  completed_days: number
  partial_days: number
  not_lodged_days: number
  lodgement_rate_pct: number
}

const statusBadge = (s: SaleRow['payment_status']) => {
  switch (s) {
    case 'completed': return <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-green-300 text-green-700 bg-green-50"><CheckCircle className="w-3 h-3 mr-1" />Paid &amp; lodged</Badge>
    case 'partial': return <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-amber-300 text-amber-700 bg-amber-50"><Clock className="w-3 h-3 mr-1" />Part received</Badge>
    default: return <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-red-300 text-red-700 bg-red-50"><XCircle className="w-3 h-3 mr-1" />Nothing received</Badge>
  }
}

export default function LodgementsPage() {
  const { type, activity, activityType } = useOperationParams()

  const pageTitle = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`

  const { addToast } = useToast()
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('outstanding')
  const [month, setMonth] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Fetch business unit for this activity type
  const { data: buData } = useApiList<BusinessUnit>(`bus-${activityType}`, 'business-units/', {
    page_size: 50,
    activity_type: activityType
  })
  const businessUnit = buData?.results?.[0]

  const queryParams = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (businessUnit) p.business_unit = businessUnit.id
    if (filterStatus) p.payment_status = filterStatus
    if (month) p.month = month
    return p
  }, [page, search, businessUnit, filterStatus, month])

  const { data: salesData, isLoading } = useQuery<{ count: number; results: SaleRow[] }>({
    queryKey: ['sales-for-lodgement', activityType, page, search, filterStatus, month, businessUnit?.id],
    queryFn: () => api.get('sales/lodgements/pending-sales/', queryParams),
    enabled: !!businessUnit,
  })

  const { data: summary } = useQuery<Summary>({
    queryKey: ['lodgements-summary', activityType, businessUnit?.id, month],
    queryFn: () => api.get('sales/lodgements/summary/', { business_unit: businessUnit!.id, ...(month ? { month } : {}) }),
    enabled: !!businessUnit,
  })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['sales-for-lodgement', activityType] })
    qc.invalidateQueries({ queryKey: ['lodgements-summary', activityType] })
    qc.invalidateQueries({ queryKey: ['debtors-report'] })
  }

  // ── Whole-day deposit (one teller for the day's cash, no customer) ──────
  const [dayOpen, setDayOpen] = useState(false)
  const [daySalesDate, setDaySalesDate] = useState(todayISO())
  const [dayAmount, setDayAmount] = useState('')
  const [dayBank, setDayBank] = useState('')
  const [dayRef, setDayRef] = useState('')
  const [dayTellerDate, setDayTellerDate] = useState('')

  // What the day's deposit should be: the cash taken at that day's sales (credit is
  // settled later, on its own), and the bank used last time
  const [dayExpected, setDayExpected] = useState<{ sales: string; cash_taken: string; credit: string; already_lodged: string; to_lodge: string; last_bank: string } | null>(null)
  const loadDayExpected = async (salesDate: string, fillAmount: boolean) => {
    if (!businessUnit || !salesDate) return
    try {
      const r = await api.get<any>('sales/lodgements/day-expected/', { business_unit: businessUnit.id, sales_date: salesDate }) as any
      setDayExpected(r)
      if (fillAmount && Number(r.to_lodge) > 0) setDayAmount(String(Number(r.to_lodge)))
      if (r.last_bank) setDayBank(b => b || r.last_bank)
    } catch { setDayExpected(null) }
  }
  const openDayDialog = (salesDate = todayISO(), amount = '') => {
    setDaySalesDate(salesDate); setDayAmount(amount); setDayRef(''); setDayTellerDate('')
    setDayExpected(null)
    loadDayExpected(salesDate, !amount)
    setDayOpen(true)
  }

  const submitDayDeposit = async () => {
    if (!businessUnit || !dayAmount || !dayBank.trim() || !daySalesDate) {
      addToast({ type: 'error', title: 'Required', message: 'Sales date, amount and bank are required.' })
      return
    }
    setSubmitting(true)
    try {
      const r = await api.post<{ expected_amount: string; status: string }>('sales/lodgements/', {
        business_unit: businessUnit.id,
        sales_date: daySalesDate,
        lodgement_date: dayTellerDate || null,
        bank_deposit: dayAmount,
        bank_name: dayBank.trim(),
        reference: dayRef,
      }) as any
      addToast({
        type: 'success',
        title: 'Day deposit recorded',
        message: `Day's sales ${formatCurrency(Number(r.expected_amount))}: ${r.status}`,
      })
      setDayOpen(false)
      refresh()
    } catch (e: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not record deposit.') })
    } finally { setSubmitting(false) }
  }

  // ── Customer paying for a credit sale (settles the sale's balance) ──────
  const [paySale, setPaySale] = useState<SaleRow | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [payDate, setPayDate] = useState(todayISO())
  const [payRef, setPayRef] = useState('')

  const openPayment = (sale: SaleRow) => {
    setPaySale(sale); setPayAmount(String(sale.customer_owes)); setPayDate(todayISO()); setPayRef('')
  }

  const submitPayment = async () => {
    if (!paySale?.customer_id || !Number(payAmount) || !payDate) return
    setSubmitting(true)
    try {
      await api.post('payments/customer-settlement/', {
        customer: paySale.customer_id,
        amount: Number(payAmount).toFixed(2),
        date: payDate,
        sales_date: paySale.date,
        reference: payRef.trim(),
      })
      addToast({ type: 'success', title: 'Payment recorded', message: `${formatCurrency(Number(payAmount))} from ${paySale.customer_name} applied to the ${formatDate(paySale.date)} sale first. Accounts will confirm it against the bank.` })
      setPaySale(null)
      refresh()
    } catch (e: any) {
      addToast({ type: 'error', title: 'Payment not recorded', message: extractErrorMessage(e) })
    } finally { setSubmitting(false) }
  }

  const sales = salesData?.results ?? []
  const totalCount = salesData?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const filtersOn = search || filterStatus !== 'outstanding' || month

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#D6892E]/10 flex items-center justify-center">
              <Fuel className="w-5 h-5 text-[#D6892E]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900"><span className="block text-sm font-medium text-gray-500">{pageTitle}</span>Lodgements</h1>
              <p className="text-gray-500 text-sm mt-0.5">
                Each sale against the day&apos;s bank deposit, what customers paid later and what is still outstanding.
              </p>
            </div>
          </div>
          <Button onClick={() => openDayDialog()} disabled={!businessUnit}>
            <Plus className="w-4 h-4 mr-2" />Record Day Deposit
          </Button>
        </div>

        {/* ── Analytics ──────────────────────────────────────────────────── */}
        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-gray-500 uppercase">Sales</p>
                  <Landmark className="w-4 h-4 text-gray-300" />
                </div>
                <p className="text-lg font-bold text-gray-900">{formatCurrency(summary.total_sales)}</p>
                <p className="text-[11px] text-gray-400 mt-1">{month ? new Date(`${month}-01`).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' }) : 'All dates'}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-green-100">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-gray-500 uppercase">Lodged on the day</p>
                  <CheckCircle className="w-4 h-4 text-green-400" />
                </div>
                <p className="text-lg font-bold text-[#164E20]">{formatCurrency(summary.total_lodged_against_sales)}</p>
                <p className="text-[11px] text-gray-400 mt-1">
                  Deposits recorded {formatCurrency(summary.total_deposited)}
                </p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-blue-100">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-gray-500 uppercase">Paid later</p>
                  <Wallet className="w-4 h-4 text-blue-400" />
                </div>
                <p className="text-lg font-bold text-blue-700">{formatCurrency(summary.total_settled)}</p>
                <p className="text-[11px] text-gray-400 mt-1">Credit sales customers have settled</p>
              </CardContent>
            </Card>
            <Card className={`border-0 shadow-sm ring-1 ${summary.total_remaining > 0 ? 'ring-red-100' : 'ring-green-100'}`}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-gray-500 uppercase">Outstanding</p>
                  {summary.total_remaining > 0 ? <AlertTriangle className="w-4 h-4 text-red-400" /> : <CheckCircle className="w-4 h-4 text-green-400" />}
                </div>
                <p className={`text-lg font-bold ${summary.total_remaining > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(summary.total_remaining)}</p>
                <p className="text-[11px] text-gray-500 mt-1">
                  Customers owe {formatCurrency(summary.customers_owe)}
                  {summary.cash_not_lodged > 0 && <> · <span className="text-red-600">not banked {formatCurrency(summary.cash_not_lodged)}</span></>}
                </p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-green-100">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center"><CheckCircle className="w-4 h-4 text-green-500" /></div>
                <div><p className="text-base font-bold text-green-700">{summary.completed_days}</p><p className="text-[10px] text-gray-500">Days fully lodged</p></div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-amber-100">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center"><Clock className="w-4 h-4 text-amber-500" /></div>
                <div><p className="text-base font-bold text-amber-700">{summary.partial_days}</p><p className="text-[10px] text-gray-500">Days part lodged (credit)</p></div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-red-100">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center"><XCircle className="w-4 h-4 text-red-500" /></div>
                <div><p className="text-base font-bold text-red-700">{summary.not_lodged_days}</p><p className="text-[10px] text-gray-500">Days nothing lodged</p></div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-[#D6892E]/20">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#D6892E]/10 flex items-center justify-center"><TrendingUp className="w-4 h-4 text-[#D6892E]" /></div>
                <div><p className="text-base font-bold text-gray-900">{summary.lodgement_rate_pct}%</p><p className="text-[10px] text-gray-500">Collected (lodged + paid later)</p></div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ── Filters ────────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px] max-w-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input aria-label="Search customer" className="pl-9 h-9 text-sm" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search customer..." />
            </div>
          </div>
          <div className="w-48">
            <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setPage(1) }}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All sales" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="outstanding">Outstanding</SelectItem>
                <SelectItem value="pending">Nothing received</SelectItem>
                <SelectItem value="partial">Part received</SelectItem>
                <SelectItem value="completed">Paid &amp; lodged</SelectItem>
                <SelectItem value="">All sales</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="lodg-month" className="sr-only">Month</label>
            <Input id="lodg-month" type="month" className="h-9 w-44 text-sm" value={month} onChange={(e) => { setMonth(e.target.value); setPage(1) }} />
          </div>
          {filtersOn && (
            <Button variant="outline" size="sm" className="h-9" onClick={() => { setSearch(''); setFilterStatus('outstanding'); setMonth(''); setPage(1) }}>Reset</Button>
          )}
        </div>

        {/* ── Sales ─────────────────────────────────────────────────────── */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Landmark className="w-4 h-4 text-gray-400" />
              Sales and lodgements
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading || !businessUnit ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-[#D6892E]" />
                <span className="ml-3 text-gray-500">Loading lodgement records...</span>
              </div>
            ) : sales.length === 0 ? (
              <div className="text-center py-20">
                <CheckCircle className="w-14 h-14 mx-auto mb-4 text-gray-200" />
                <p className="text-lg font-medium text-gray-600">
                  {filterStatus === 'outstanding' && !search ? 'Nothing outstanding' : 'No sales found'}
                </p>
                <p className="text-sm text-gray-400 mt-1">
                  {filterStatus === 'outstanding' && !search
                    ? 'Every sale here was lodged on the day or paid for later.'
                    : 'Try adjusting your filters.'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead className="text-right">Sale</TableHead>
                        <TableHead className="text-right">Lodged on the day</TableHead>
                        <TableHead className="text-right">Paid later</TableHead>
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
                              <span className="text-sm whitespace-nowrap">{formatDate(sale.date)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              {sale.customer_id
                                ? <Link href={`/finance/receivables/debtors/${sale.customer_id}`} className="font-medium text-gray-900 text-sm hover:text-[#780E20] hover:underline">{sale.customer_name}</Link>
                                : <p className="font-medium text-gray-900 text-sm">{sale.customer_name}</p>}
                              {sale.sale_type === 'inter_unit' && <Badge variant="outline" className="ml-1.5 text-[10px] px-1.5 py-0">Other unit</Badge>}
                              {sale.customer_phone && (
                                <p className="text-xs text-gray-400 mt-0.5">{sale.customer_phone}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-semibold text-sm tabular-nums">
                            {formatCurrency(sale.total_amount)}
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums text-[#164E20] font-medium">
                            {sale.already_lodged > 0 ? formatCurrency(sale.already_lodged) : <span className="text-gray-300">—</span>}
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums text-blue-700">
                            {sale.settled > 0 ? formatCurrency(sale.settled) : <span className="text-gray-300">—</span>}
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums">
                            {sale.outstanding > 0 ? (
                              <div>
                                <span className="font-semibold text-red-600">{formatCurrency(sale.outstanding)}</span>
                                <p className="text-[11px] text-gray-400 whitespace-nowrap">
                                  {sale.customer_owes > 0 && sale.cash_not_lodged > 0
                                    ? `owes ${formatCurrency(sale.customer_owes)} · not banked ${formatCurrency(sale.cash_not_lodged)}`
                                    : sale.cash_not_lodged > 0 ? 'cash taken, not banked' : 'customer owes'}
                                </p>
                              </div>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {statusBadge(sale.payment_status)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1.5">
                              {/* One way to record what a customer paid: Customer Payments (accounts confirm it) */}
                              {sale.customer_owes > 0 && sale.customer_id && (
                                <Link href={`/operations/${type}/${activity}/payments?customer=${sale.customer_id}`}>
                                  <Button variant="outline" size="sm">
                                    <Wallet className="w-3.5 h-3.5 mr-1.5" />Customer paid
                                  </Button>
                                </Link>
                              )}
                              {sale.cash_not_lodged > 0 && (
                                <Button variant="outline" size="sm" onClick={() => openDayDialog(sale.date, String(sale.cash_not_lodged))}>
                                  <Landmark className="w-3.5 h-3.5 mr-1.5" />Record deposit
                                </Button>
                              )}
                            </div>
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

      {/* ── Customer payment dialog ──────────────────────────────────────── */}
      <Dialog open={!!paySale} onOpenChange={(o) => !o && setPaySale(null)}>
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-5 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center"><Wallet className="w-5 h-5 text-blue-600" /></div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Record customer payment</h2>
                <p className="text-sm text-gray-400">Money paid later for a credit sale</p>
              </div>
            </div>
          </div>
          {paySale && (
            <div className="px-7 py-5 space-y-4">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1.5 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">Customer</span><span className="font-bold text-gray-900">{paySale.customer_name}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Sale of</span><span className="font-semibold text-gray-700">{formatDate(paySale.date)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Sale</span><span className="font-semibold text-gray-700">{formatCurrency(paySale.total_amount)}</span></div>
                {paySale.settled > 0 && (
                  <div className="flex justify-between"><span className="text-gray-500">Paid already</span><span className="font-semibold text-blue-700">{formatCurrency(paySale.settled)}</span></div>
                )}
                <div className="flex justify-between border-t border-gray-200 pt-1.5"><span className="font-medium text-gray-700">Owed</span><span className="font-bold text-red-600">{formatCurrency(paySale.customer_owes)}</span></div>
              </div>
              <div>
                <label htmlFor="pay-amount" className="block text-sm font-medium text-gray-700 mb-1">Amount paid <span className="text-red-400">*</span></label>
                <Input id="pay-amount" type="number" value={payAmount} onChange={e => setPayAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pay-date" className="block text-sm font-medium text-gray-700 mb-1">Date paid <span className="text-red-400">*</span></label>
                  <Input id="pay-date" type="date" value={payDate} max={todayISO()} onChange={e => setPayDate(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="pay-ref" className="block text-sm font-medium text-gray-700 mb-1">Teller / reference</label>
                  <Input id="pay-ref" value={payRef} onChange={e => setPayRef(e.target.value)} />
                </div>
              </div>
              <p className="text-[11px] text-gray-400">It clears this sale first; anything over goes to the customer&apos;s oldest unpaid sales.</p>
            </div>
          )}
          <div className="px-7 py-4 bg-gray-50/80 flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" onClick={() => setPaySale(null)} disabled={submitting}>Cancel</Button>
            <Button onClick={submitPayment} loading={submitting} disabled={!Number(payAmount) || !payDate}>Save payment</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Whole-day deposit dialog ─────────────────────────────────────── */}
      <Dialog open={dayOpen} onOpenChange={setDayOpen}>
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-5 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Record Day Deposit</h2>
            <p className="text-sm text-gray-400">
              One bank deposit for the cash taken at the day&apos;s sales. Credit sales are not
              expected at the bank that day: record them when the customer pays.
            </p>
          </div>
          <div className="px-7 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="day-sales-date" className="block text-sm font-medium text-gray-700 mb-1">Sales date <span className="text-red-400">*</span></label>
                <Input id="day-sales-date" type="date" value={daySalesDate} max={todayISO()} onChange={e => { setDaySalesDate(e.target.value); loadDayExpected(e.target.value, true) }} />
              </div>
              <div>
                <label htmlFor="day-teller-date" className="block text-sm font-medium text-gray-700 mb-1">Teller date</label>
                <Input id="day-teller-date" type="date" value={dayTellerDate} max={todayISO()} onChange={e => setDayTellerDate(e.target.value)} />
                <p className="text-[11px] text-gray-400 mt-1">Blank = same as sales date</p>
              </div>
            </div>
            {dayExpected && (
              <div className="rounded-xl bg-gray-50 p-3 text-sm space-y-1">
                <div className="flex justify-between"><span className="text-gray-500">Sales that day</span><span className="tabular-nums">{formatCurrency(Number(dayExpected.sales))}</span></div>
                {Number(dayExpected.credit) > 0 && (
                  <div className="flex justify-between"><span className="text-gray-500">On credit (not banked today)</span><span className="tabular-nums text-gray-500">−{formatCurrency(Number(dayExpected.credit))}</span></div>
                )}
                {Number(dayExpected.already_lodged) > 0 && (
                  <div className="flex justify-between"><span className="text-gray-500">Already lodged</span><span className="tabular-nums text-gray-500">−{formatCurrency(Number(dayExpected.already_lodged))}</span></div>
                )}
                <div className="flex justify-between border-t border-gray-200 pt-1 font-semibold"><span>To lodge</span><span className="tabular-nums">{formatCurrency(Number(dayExpected.to_lodge))}</span></div>
                {Number(dayExpected.already_lodged) > Number(dayExpected.cash_taken) + 0.5 && (
                  <p className="pt-1 text-xs text-amber-800">
                    {formatCurrency(Number(dayExpected.already_lodged) - Number(dayExpected.cash_taken))} more than the cash taken is already lodged
                    for this day. If credit customers paid, record each under{' '}
                    <Link href={`/operations/${type}/${activity}/payments`} className="font-semibold underline">Customer Payments</Link> so their debt comes down.
                  </p>
                )}
              </div>
            )}
            <div>
              <label htmlFor="day-amount" className="block text-sm font-medium text-gray-700 mb-1">Amount deposited <span className="text-red-400">*</span></label>
              <Input id="day-amount" type="number" value={dayAmount} onChange={e => setDayAmount(e.target.value)} placeholder="0.00" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="day-bank" className="block text-sm font-medium text-gray-700 mb-1">Bank <span className="text-red-400">*</span></label>
                <Input id="day-bank" list="lodgement-banks" value={dayBank} onChange={e => setDayBank(e.target.value)} placeholder="e.g. Fidelity" />
                <datalist id="lodgement-banks">
                  <option value="UBA" />
                  <option value="Fidelity" />
                </datalist>
              </div>
              <div>
                <label htmlFor="day-ref" className="block text-sm font-medium text-gray-700 mb-1">Teller / reference</label>
                <Input id="day-ref" value={dayRef} onChange={e => setDayRef(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="px-7 py-4 bg-gray-50/80 flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" onClick={() => setDayOpen(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={submitDayDeposit} loading={submitting} disabled={!dayAmount || !dayBank.trim()}>Save Deposit</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
