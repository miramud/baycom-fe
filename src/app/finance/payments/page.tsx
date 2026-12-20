'use client'

import { activityLabel } from '@/constants/activities'
import { useState, useMemo, useEffect } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { fetchAllPages } from '@/lib/fetchAllPages'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Plus, Search, Loader2, ArrowDownCircle, ArrowUpCircle,
  Eye, CreditCard, Users, AlertTriangle, Truck, Building2,
  ChevronDown, ChevronUp, Phone, Mail, MapPin, Package,
  FileText, Receipt,
} from 'lucide-react'

// ── Types ───────────────────────────────────────────────────────────────────

interface Payment {
  id: number; supplier: number | null; supplier_name?: string
  customer: number | null; customer_name?: string; amount: number
  payment_method: string; reference: string; date: string
  description: string; payment_type: string; status: string
}
interface Supplier { id: number; name: string }
interface Customer { id: number; name: string }

interface SalesEarningRow {
  id: number; date: string; customer_name: string; customer_code: string | null
  customer_type: string | null; customer_phone: string | null
  activity_type: string; business_unit: string | null
  quantity: number; unit_price: number; total_sales: number
  amount_paid: number; balance: number; payment_status: string
  cost_price: number | null; profit: number; recorded_by: string | null
}

interface DebtorBU {
  business_unit_name: string; activity_type: string
  owed: number; total_sales: number; paid: number; quantity: number; entries: number
}
interface DebtorUnpaid {
  id: number; date: string; activity_type: string
  quantity: number; unit_price: number; total: number
  amount_paid: number; balance: number
}
interface DebtorRow {
  id: number; name: string; code: string; customer_type: string
  phone: string; email: string; address: string
  credit_limit: number; current_balance: number
  total_sales: number; total_paid: number; total_balance: number
  entry_count: number; collection_rate: number
  business_units: DebtorBU[]; recent_unpaid: DebtorUnpaid[]
}

interface SupplierProduct { name: string; quantity: number; value: number; delivered: number }
interface SupplierPO {
  id: number; po_number: string; title: string; total_amount: number
  status: string; delivery_status: string; business_unit: string | null; date: string | null
}
interface SupplierPaymentRow {
  supplier_id: number; supplier_name: string; supplier_code: string
  phone: string; email: string; contact_person: string; address: string
  bank_name: string; bank_account_number: string
  total_po_value: number; total_paid: number; outstanding: number
  po_count: number; grn_count: number; total_received_qty: number
  products: SupplierProduct[]; recent_pos: SupplierPO[]
}

/** A server page plus the whole-set totals the endpoint sends alongside it. */
interface PageOf<T, Totals> { count: number; next: string | null; previous: string | null; results: T[]; totals: Totals }
type EarningsPage = PageOf<SalesEarningRow, { sales: number; paid: number; balance: number; profit: number; entries: number }>
type DebtorsPage = PageOf<DebtorRow, { owed: number; sales: number; paid: number; count: number }>
type SupplierSpendPage = PageOf<SupplierPaymentRow, { po: number; paid: number; outstanding: number; suppliers: number }>

// ── Constants ───────────────────────────────────────────────────────────────

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' }, { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' }, { value: 'pos', label: 'POS' },
  { value: 'internal_settlement', label: 'Internal settlement' },
]
const PAGE_SIZE = 10
type TabKey = 'payments' | 'customer-payments' | 'debtors' | 'supplier-payments'
const TABS: { key: TabKey; label: string; icon: typeof CreditCard }[] = [
  { key: 'customer-payments', label: 'Sales Earnings', icon: Users },
  { key: 'debtors', label: 'Debtors', icon: AlertTriangle },
  { key: 'supplier-payments', label: 'Supplier Spending', icon: Truck },
  { key: 'payments', label: 'All Payments', icon: CreditCard },
]

// ── Helpers ─────────────────────────────────────────────────────────────────

const statusBadge = (s: string) => {
  const m: Record<string, { cls: string; label: string }> = {
    pending: { cls: 'border-amber-400 text-amber-700 bg-amber-50', label: 'Pending' },
    cleared: { cls: 'border-green-500 text-green-700 bg-green-50', label: 'Cleared' },
    bounced: { cls: 'border-red-500 text-red-700 bg-red-50', label: 'Bounced' },
    cancelled: { cls: 'border-gray-400 text-gray-600 bg-gray-50', label: 'Cancelled' },
  }
  const v = m[s] || { cls: 'border-gray-300 text-gray-600', label: s }
  return <Badge variant="outline" className={v.cls}>{v.label}</Badge>
}
const typeBadge = (t: string) => t === 'incoming'
  ? <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50"><ArrowDownCircle className="w-3 h-3 mr-1" />Incoming</Badge>
  : <Badge variant="outline" className="border-red-500 text-red-700 bg-red-50"><ArrowUpCircle className="w-3 h-3 mr-1" />Outgoing</Badge>
const methodLabel = (m: string) => PAYMENT_METHODS.find((x) => x.value === m)?.label || m
const customerTypeBadge = (t: string) => {
  const s: Record<string, string> = {
    peddling: 'border-amber-400 text-amber-700 bg-amber-50',
    trading: 'border-blue-400 text-blue-700 bg-blue-50',
    lubricant: 'border-purple-400 text-purple-700 bg-purple-50',
  }
  return <Badge variant="outline" className={s[t] || 'border-gray-300 text-gray-600'}>{t || 'N/A'}</Badge>
}
const paymentStatusBadge = (s: string) => {
  if (s === 'paid') return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50 text-xs">Paid</Badge>
  if (s === 'partial') return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50 text-xs">Partial</Badge>
  return <Badge variant="outline" className="border-red-400 text-red-700 bg-red-50 text-xs">Unpaid</Badge>
}
const rateBadge = (rate: number) => (
  <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full',
    rate >= 100 ? 'bg-green-100 text-green-700' : rate >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700',
  )}>{rate}%</span>
)
const poStatusBadge = (s: string) => {
  const m: Record<string, string> = {
    draft: 'border-gray-300 text-gray-600 bg-gray-50',
    confirmed: 'border-blue-400 text-blue-700 bg-blue-50',
    partially_delivered: 'border-amber-400 text-amber-700 bg-amber-50',
    delivered: 'border-green-500 text-green-700 bg-green-50',
    cancelled: 'border-red-400 text-red-600 bg-red-50',
  }
  return <Badge variant="outline" className={cn('text-xs', m[s] || '')}>{s}</Badge>
}

const emptyForm = {
  payment_type: 'incoming', supplier: '', customer: '',
  amount: '', payment_method: 'cash',
  date: new Date().toISOString().split('T')[0],
  reference: '', description: '',
}

// ── Page ────────────────────────────────────────────────────────────────────

export default function PaymentsPage() {
  const { addToast } = useToast()
  const [activeTab, setActiveTab] = useState<TabKey>('customer-payments')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [expandedDebtor, setExpandedDebtor] = useState<number | null>(null)
  const [expandedSupplier, setExpandedSupplier] = useState<number | null>(null)
  const [earningsPage, setEarningsPage] = useState(1)
  const [debtorsPage, setDebtorsPage] = useState(1)
  const [suppliersPage, setSuppliersPage] = useState(1)
  const TAB_PAGE_SIZE = 15

  // ── All Payments data ───────────────────────────────────────────────────
  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])
  const { data, isLoading } = useApiList<Payment>('payments', 'payments/', params)
  // Option lists for the dialog: every supplier / customer, not just the first page
  const { data: suppliers = [] } = useQuery<Supplier[]>({
    queryKey: ['suppliers-options'], queryFn: () => fetchAllPages<Supplier>('suppliers/'), enabled: dialogOpen,
  })
  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ['customers-options'], queryFn: () => fetchAllPages<Customer>('customers/'), enabled: dialogOpen,
  })
  const queryClient = useQueryClient()
  const createMutation = useApiCreate<Payment>('payments/', 'payments')
  const { data: summaryData } = useQuery<any>({ queryKey: ['payments-summary'], queryFn: () => api.get('payments/summary/') })

  // ── Tab-specific data (lazy, paged on the server) ───────────────────────
  // Earnings search goes to the server, debounced so typing doesn't fire a request per key
  const [earningsSearch, setEarningsSearch] = useState('')
  const [earningsQuery, setEarningsQuery] = useState('')
  useEffect(() => {
    const t = setTimeout(() => { setEarningsQuery(earningsSearch.trim()); setEarningsPage(1) }, 300)
    return () => clearTimeout(t)
  }, [earningsSearch])

  const { data: earningsData, isLoading: earningsLoading } = useQuery<EarningsPage>({
    queryKey: ['customer-payments', earningsPage, earningsQuery],
    queryFn: () => api.get('payments/customer-payments/', {
      page: earningsPage, page_size: TAB_PAGE_SIZE, ...(earningsQuery ? { search: earningsQuery } : {}),
    }),
    enabled: activeTab === 'customer-payments',
    placeholderData: (prev) => prev,
  })
  const { data: debtorsData, isLoading: debtorsLoading } = useQuery<DebtorsPage>({
    queryKey: ['debtors', debtorsPage],
    queryFn: () => api.get('payments/debtors/', { page: debtorsPage, page_size: TAB_PAGE_SIZE }),
    enabled: activeTab === 'debtors',
    placeholderData: (prev) => prev,
  })
  const { data: spData, isLoading: spLoading } = useQuery<SupplierSpendPage>({
    queryKey: ['supplier-payments', suppliersPage],
    queryFn: () => api.get('payments/supplier-payments/', { page: suppliersPage, page_size: TAB_PAGE_SIZE }),
    enabled: activeTab === 'supplier-payments',
    placeholderData: (prev) => prev,
  })

  const payments = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const totalIncoming = summaryData?.total_incoming ?? 0
  const totalOutgoing = summaryData?.total_outgoing ?? 0
  const netCashFlow = summaryData?.net_cash_flow ?? 0

  const earnings = earningsData?.results ?? []
  const earningsCount = earningsData?.count ?? 0
  const debtors = debtorsData?.results ?? []
  const debtorsCount = debtorsData?.count ?? 0
  const supplierRows = spData?.results ?? []
  const suppliersCount = spData?.count ?? 0

  const openCreate = () => { setForm(emptyForm); setDialogOpen(true) }
  const handleSubmit = () => {
    if (!form.amount || !form.payment_method || !form.date) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Amount, method, and date required.' }); return
    }
    const payload: Record<string, any> = {
      payment_type: form.payment_type, amount: form.amount,
      payment_method: form.payment_method, date: form.date,
      reference: form.reference, description: form.description,
    }
    if (form.payment_type === 'outgoing' && form.supplier) payload.supplier = Number(form.supplier)
    if (form.payment_type === 'incoming' && form.customer) payload.customer = Number(form.customer)
    createMutation.mutate(payload, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Payment Recorded', message: 'Saved.' }); setDialogOpen(false)
        // the cards, debtors and earnings all change with a payment
        for (const key of ['payments-summary', 'customer-payments', 'debtors', 'customers-all']) queryClient.invalidateQueries({ queryKey: [key] })
      },
      onError: (e: any) => { addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e) }) },
    })
  }

  // ── Whole-set totals (sent by the server alongside each page) ──────────
  const earningsTotals = earningsData?.totals ?? { sales: 0, paid: 0, balance: 0, profit: 0, entries: 0 }
  const debtorsTotals = debtorsData?.totals ?? { owed: 0, sales: 0, paid: 0, count: 0 }
  const supplierTotals = spData?.totals ?? { po: 0, paid: 0, outstanding: 0, suppliers: 0 }

  const LoadingState = () => <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-[#780E20]" /></div>

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
            <p className="text-gray-600 mt-1">Manage supplier and customer payments.</p>
          </div>
          <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" />Record Payment</Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-gray-100"><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Incoming</p>
            <p className="text-base font-bold text-[#164E20]">{formatCurrency(totalIncoming)}</p>
          </CardContent></Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100"><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Outgoing</p>
            <p className="text-base font-bold text-red-600">{formatCurrency(totalOutgoing)}</p>
          </CardContent></Card>
          <Card className={`border-0 shadow-sm ring-1 ${netCashFlow >= 0 ? 'ring-green-100' : 'ring-red-100'}`}><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Net Cash Flow</p>
            <p className={`text-base font-bold ${netCashFlow >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>{formatCurrency(netCashFlow)}</p>
          </CardContent></Card>
          <Card className="border-0 shadow-sm ring-1 ring-red-100"><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Customer Debt</p>
            <p className="text-base font-bold text-red-600">{formatCurrency(summaryData?.total_customer_debt ?? 0)}</p>
          </CardContent></Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100"><CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Collection Rate</p>
            <p className="text-base font-bold text-gray-900">{summaryData?.collection_rate_pct ?? 0}%</p>
          </CardContent></Card>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <div className="flex gap-1 -mb-px overflow-x-auto">
            {TABS.map((tab) => {
              const Icon = tab.icon; const active = activeTab === tab.key
              return (
                <button key={tab.key} onClick={() => { setActiveTab(tab.key); setPage(1); setSearch('') }}
                  className={cn('flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer',
                    active ? 'border-[#780E20] text-[#780E20]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300')}>
                  <Icon className="w-4 h-4" />{tab.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* ═══ TAB: All Payments ═══ */}
        {activeTab === 'payments' && (
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle>All Payments</CardTitle>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input placeholder="Search..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="pl-10" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? <LoadingState /> : payments.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                  <CreditCard className="w-12 h-12 mb-3 text-gray-300" />
                  <p className="text-lg font-medium">No payments found</p>
                  {!search && <Button className="mt-4" onClick={openCreate}><Plus className="w-4 h-4 mr-2" />Record Payment</Button>}
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>Date</TableHead><TableHead>Type</TableHead>
                        <TableHead>Supplier / Customer</TableHead><TableHead className="text-right">Amount</TableHead>
                        <TableHead>Method</TableHead><TableHead>Reference</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {payments.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell>{formatDate(p.date)}</TableCell>
                            <TableCell>{typeBadge(p.payment_type)}</TableCell>
                            <TableCell>{p.payment_type === 'outgoing' ? (p.supplier_name || '-') : (p.customer_name || '-')}</TableCell>
                            <TableCell className="text-right font-semibold">{formatCurrency(p.amount)}</TableCell>
                            <TableCell><Badge variant="secondary">{methodLabel(p.payment_method)}</Badge></TableCell>
                            <TableCell className="font-mono text-sm">{p.reference || '-'}</TableCell>
                            <TableCell>{statusBadge(p.status)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <Pagination currentPage={page} totalPages={totalPages} totalCount={totalCount} pageSize={PAGE_SIZE} onPageChange={setPage} className="mt-4" />
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* ═══ TAB: Sales Earnings ═══ */}
        {activeTab === 'customer-payments' && (
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2"><Users className="w-5 h-5 text-[#780E20]" />Sales Earnings</CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Every sale entry — what we earned, from whom, for what product</p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input placeholder="Search customer, BU, activity..." value={earningsSearch} onChange={(e) => setEarningsSearch(e.target.value)} className="pl-10" />
                </div>
              </div>
            </CardHeader>
            {/* Totals bar */}
            {earningsCount > 0 && (
              <div className="px-6 pb-2">
                <div className="flex flex-wrap gap-6 p-3 bg-gray-50 rounded-xl text-sm">
                  <div><span className="text-gray-500">Total Sales:</span> <span className="font-bold">{formatCurrency(earningsTotals.sales)}</span></div>
                  <div><span className="text-gray-500">Collected:</span> <span className="font-bold text-[#164E20]">{formatCurrency(earningsTotals.paid)}</span></div>
                  <div><span className="text-gray-500">Outstanding:</span> <span className="font-bold text-red-600">{formatCurrency(earningsTotals.balance)}</span></div>
                  <div><span className="text-gray-500">Profit:</span> <span className="font-bold text-[#164E20]">{formatCurrency(earningsTotals.profit)}</span></div>
                  <div><span className="text-gray-500">Entries:</span> <span className="font-bold">{earningsTotals.entries}</span></div>
                </div>
              </div>
            )}
            <CardContent>
              {earningsLoading ? <LoadingState /> : !earnings.length ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                  <Users className="w-12 h-12 mb-3" /><p className="text-lg font-medium">No sales data</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Product / BU</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead className="text-right">Profit</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {earnings.map((e) => (
                        <TableRow key={e.id}>
                          <TableCell className="text-sm">{formatDate(e.date)}</TableCell>
                          <TableCell>
                            <div className="font-medium text-gray-900">{e.customer_name}</div>
                            {e.customer_phone && <div className="text-xs text-gray-400">{e.customer_phone}</div>}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm font-medium">{activityLabel(e.activity_type)}</div>
                            <div className="text-xs text-gray-400 flex items-center gap-1"><Building2 className="w-3 h-3" />{e.business_unit || 'N/A'}</div>
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm">{e.quantity.toLocaleString()}</TableCell>
                          <TableCell className="text-right text-sm">{formatCurrency(e.unit_price)}</TableCell>
                          <TableCell className="text-right font-semibold text-sm">{formatCurrency(e.total_sales)}</TableCell>
                          <TableCell className="text-right text-sm font-semibold text-[#164E20]">{formatCurrency(e.amount_paid)}</TableCell>
                          <TableCell className="text-right text-sm">
                            {e.balance > 0 ? <span className="font-semibold text-red-600">{formatCurrency(e.balance)}</span> : <span className="text-green-600">—</span>}
                          </TableCell>
                          <TableCell className={cn('text-right text-sm font-semibold', e.profit >= 0 ? 'text-[#164E20]' : 'text-red-600')}>
                            {formatCurrency(e.profit)}
                          </TableCell>
                          <TableCell>{paymentStatusBadge(e.payment_status)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              {earningsCount > TAB_PAGE_SIZE && (
                <Pagination currentPage={earningsPage} totalPages={Math.ceil(earningsCount / TAB_PAGE_SIZE)} totalCount={earningsCount} pageSize={TAB_PAGE_SIZE} onPageChange={setEarningsPage} className="mt-4" />
              )}
            </CardContent>
          </Card>
        )}

        {/* ═══ TAB: Debtors ═══ */}
        {activeTab === 'debtors' && (
          <>
            {/* Debtors summary bar */}
            {debtorsCount > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card className="border-0 shadow-sm ring-1 ring-red-100"><CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Total Owed</p>
                  <p className="text-xl font-bold text-red-600">{formatCurrency(debtorsTotals.owed)}</p>
                </CardContent></Card>
                <Card className="border-0 shadow-sm ring-1 ring-gray-100"><CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Total Sales to Debtors</p>
                  <p className="text-xl font-bold text-gray-900">{formatCurrency(debtorsTotals.sales)}</p>
                </CardContent></Card>
                <Card className="border-0 shadow-sm ring-1 ring-green-100"><CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Total Paid by Debtors</p>
                  <p className="text-xl font-bold text-[#164E20]">{formatCurrency(debtorsTotals.paid)}</p>
                </CardContent></Card>
                <Card className="border-0 shadow-sm ring-1 ring-gray-100"><CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Debtors Count</p>
                  <p className="text-xl font-bold text-gray-900">{debtorsTotals.count}</p>
                </CardContent></Card>
              </div>
            )}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-red-500" />Debtors — Outstanding Balances</CardTitle>
                <p className="text-sm text-gray-500 mt-1">How much each customer owes, what they bought, and per-product breakdown</p>
              </CardHeader>
              <CardContent>
                {debtorsLoading ? <LoadingState /> : !debtors.length ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                    <AlertTriangle className="w-12 h-12 mb-3" />
                    <p className="text-lg font-medium">No outstanding debtors</p>
                    <p className="text-sm mt-1">All customers are paid up</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead className="w-8"></TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead className="text-right">Total Sales</TableHead>
                        <TableHead className="text-right">Total Paid</TableHead>
                        <TableHead className="text-right">Outstanding</TableHead>
                        <TableHead className="text-right">Rate</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {debtors.map((d) => {
                          const isExp = expandedDebtor === d.id
                          const overLimit = d.credit_limit > 0 && d.current_balance > d.credit_limit
                          return (
                            <>
                              <TableRow key={d.id} className={cn('cursor-pointer hover:bg-gray-50/80', isExp && 'bg-gray-50')}
                                onClick={() => setExpandedDebtor(isExp ? null : d.id)}>
                                <TableCell>
                                  {isExp ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                                </TableCell>
                                <TableCell>
                                  <div className="font-medium text-gray-900">{d.name}</div>
                                  <div className="text-xs text-gray-400 font-mono">{d.code}</div>
                                </TableCell>
                                <TableCell>{customerTypeBadge(d.customer_type)}</TableCell>
                                <TableCell>
                                  {d.phone && <div className="text-sm text-gray-600 flex items-center gap-1"><Phone className="w-3 h-3" />{d.phone}</div>}
                                  {d.email && <div className="text-xs text-gray-400 flex items-center gap-1"><Mail className="w-3 h-3" />{d.email}</div>}
                                </TableCell>
                                <TableCell className="text-right font-semibold text-sm">{formatCurrency(d.total_sales)}</TableCell>
                                <TableCell className="text-right text-sm font-semibold text-[#164E20]">{formatCurrency(d.total_paid)}</TableCell>
                                <TableCell className="text-right">
                                  <span className="font-bold text-red-600">{formatCurrency(d.current_balance)}</span>
                                  {overLimit && <div className="text-[10px] text-red-500 mt-0.5">Over limit ({formatCurrency(d.credit_limit)})</div>}
                                </TableCell>
                                <TableCell className="text-right">{rateBadge(d.collection_rate)}</TableCell>
                              </TableRow>
                              {isExp && (
                                <TableRow key={`${d.id}-x`}>
                                  <TableCell></TableCell>
                                  <TableCell colSpan={7} className="bg-gray-50/80 py-4">
                                    <div className="space-y-4">
                                      {/* Per-product breakdown */}
                                      {d.business_units.length > 0 && (
                                        <div>
                                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Breakdown by Product / Business Unit</p>
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {d.business_units.map((bu, i) => (
                                              <div key={i} className="p-3 bg-white rounded-lg border border-gray-100">
                                                <div className="flex items-center justify-between mb-1.5">
                                                  <div className="flex items-center gap-1.5">
                                                    <Package className="w-3.5 h-3.5 text-gray-400" />
                                                    <span className="text-sm font-medium text-gray-700">{bu.business_unit_name}</span>
                                                  </div>
                                                  <span className="text-sm font-bold text-red-600">{formatCurrency(bu.owed)}</span>
                                                </div>
                                                <div className="flex gap-4 text-xs text-gray-400">
                                                  <span>Sales: {formatCurrency(bu.total_sales)}</span>
                                                  <span>Paid: {formatCurrency(bu.paid)}</span>
                                                  <span>Qty: {bu.quantity.toLocaleString()}</span>
                                                  <span>{bu.entries} entries</span>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                      {/* Recent unpaid */}
                                      {d.recent_unpaid.length > 0 && (
                                        <div>
                                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Recent Unpaid Entries</p>
                                          <div className="space-y-1">
                                            {d.recent_unpaid.map((u) => (
                                              <div key={u.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100 text-sm">
                                                <div className="flex items-center gap-3">
                                                  <span className="text-gray-500">{formatDate(u.date)}</span>
                                                  <Badge variant="outline" className="text-xs">{activityLabel(u.activity_type)}</Badge>
                                                  <span className="text-gray-600">{u.quantity.toLocaleString()} @ {formatCurrency(u.unit_price)}</span>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                  <span className="font-medium">{formatCurrency(u.total)}</span>
                                                  <span className="text-[#164E20]">-{formatCurrency(u.amount_paid)}</span>
                                                  <span className="font-bold text-red-600">{formatCurrency(u.balance)}</span>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                      {/* Contact/address */}
                                      {d.address && (
                                        <div className="text-xs text-gray-400 flex items-center gap-1"><MapPin className="w-3 h-3" />{d.address}</div>
                                      )}
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                            </>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
                {debtorsCount > TAB_PAGE_SIZE && (
                  <Pagination currentPage={debtorsPage} totalPages={Math.ceil(debtorsCount / TAB_PAGE_SIZE)} totalCount={debtorsCount} pageSize={TAB_PAGE_SIZE} onPageChange={setDebtorsPage} className="mt-4" />
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* ═══ TAB: Supplier Spending ═══ */}
        {activeTab === 'supplier-payments' && (
          <>
            {suppliersCount > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <Card className="border-0 shadow-sm ring-1 ring-gray-100"><CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Total PO Value</p>
                  <p className="text-xl font-bold text-gray-900">{formatCurrency(supplierTotals.po)}</p>
                </CardContent></Card>
                <Card className="border-0 shadow-sm ring-1 ring-green-100"><CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Total Paid to Suppliers</p>
                  <p className="text-xl font-bold text-[#164E20]">{formatCurrency(supplierTotals.paid)}</p>
                </CardContent></Card>
                <Card className="border-0 shadow-sm ring-1 ring-red-100"><CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Outstanding to Suppliers</p>
                  <p className="text-xl font-bold text-red-600">{formatCurrency(supplierTotals.outstanding)}</p>
                </CardContent></Card>
              </div>
            )}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Truck className="w-5 h-5 text-[#780E20]" />Supplier Spending</CardTitle>
                <p className="text-sm text-gray-500 mt-1">What we bought, from whom, how much we paid, what we still owe — with product and PO details</p>
              </CardHeader>
              <CardContent>
                {spLoading ? <LoadingState /> : !supplierRows.length ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                    <Truck className="w-12 h-12 mb-3" /><p className="text-lg font-medium">No supplier data</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead className="w-8"></TableHead>
                        <TableHead>Supplier</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead className="text-center">POs / GRNs</TableHead>
                        <TableHead className="text-right">Total Value</TableHead>
                        <TableHead className="text-right">Total Paid</TableHead>
                        <TableHead className="text-right">Outstanding</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {supplierRows.map((s) => {
                          const isExp = expandedSupplier === s.supplier_id
                          const paidPct = s.total_po_value > 0 ? Math.round((s.total_paid / s.total_po_value) * 100) : 0
                          return (
                            <>
                              <TableRow key={s.supplier_id} className={cn('cursor-pointer hover:bg-gray-50/80', isExp && 'bg-gray-50')}
                                onClick={() => setExpandedSupplier(isExp ? null : s.supplier_id)}>
                                <TableCell>
                                  {isExp ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                                </TableCell>
                                <TableCell>
                                  <div className="font-medium text-gray-900">{s.supplier_name}</div>
                                  <div className="text-xs text-gray-400 font-mono">{s.supplier_code}</div>
                                </TableCell>
                                <TableCell>
                                  {s.contact_person && <div className="text-sm text-gray-700">{s.contact_person}</div>}
                                  {s.phone && <div className="text-xs text-gray-400 flex items-center gap-1"><Phone className="w-3 h-3" />{s.phone}</div>}
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex items-center justify-center gap-2">
                                    <span className="text-xs font-medium bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{s.po_count} POs</span>
                                    <span className="text-xs font-medium bg-green-50 text-green-700 px-2 py-0.5 rounded-full">{s.grn_count} GRNs</span>
                                  </div>
                                </TableCell>
                                <TableCell className="text-right font-semibold">{formatCurrency(s.total_po_value)}</TableCell>
                                <TableCell className="text-right font-semibold text-[#164E20]">{formatCurrency(s.total_paid)}</TableCell>
                                <TableCell className="text-right">
                                  {s.outstanding > 0
                                    ? <span className="font-bold text-red-600">{formatCurrency(s.outstanding)}</span>
                                    : <span className="text-green-600 font-medium">Settled</span>}
                                </TableCell>
                                <TableCell className="text-right">{rateBadge(paidPct)}</TableCell>
                              </TableRow>
                              {isExp && (
                                <TableRow key={`${s.supplier_id}-x`}>
                                  <TableCell></TableCell>
                                  <TableCell colSpan={7} className="bg-gray-50/80 py-4">
                                    <div className="space-y-4">
                                      {/* Supplier details */}
                                      <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                                        {s.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{s.email}</span>}
                                        {s.address && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{s.address}</span>}
                                        {s.bank_name && <span className="flex items-center gap-1"><CreditCard className="w-3 h-3" />{s.bank_name} — {s.bank_account_number}</span>}
                                      </div>

                                      {/* Products purchased */}
                                      {s.products.length > 0 && (
                                        <div>
                                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Products / Items Purchased</p>
                                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                            {s.products.map((p, i) => (
                                              <div key={i} className="p-3 bg-white rounded-lg border border-gray-100">
                                                <div className="flex items-center justify-between mb-1">
                                                  <span className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                                                    <Package className="w-3.5 h-3.5 text-[#780E20]" />{p.name}
                                                  </span>
                                                  <span className="text-sm font-bold">{formatCurrency(p.value)}</span>
                                                </div>
                                                <div className="flex gap-3 text-xs text-gray-400">
                                                  <span>Ordered: {p.quantity.toLocaleString()}</span>
                                                  <span>Delivered: {p.delivered.toLocaleString()}</span>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      {/* Recent POs */}
                                      {s.recent_pos.length > 0 && (
                                        <div>
                                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Recent Purchase Orders</p>
                                          <div className="space-y-1.5">
                                            {s.recent_pos.map((po) => (
                                              <div key={po.id} className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-gray-100 text-sm">
                                                <div className="flex items-center gap-3">
                                                  <FileText className="w-4 h-4 text-gray-400" />
                                                  <div>
                                                    <span className="font-medium text-[#780E20]">{po.po_number}</span>
                                                    {po.title && <span className="text-gray-500 ml-2">{po.title}</span>}
                                                  </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                  {po.business_unit && <span className="text-xs text-gray-400">{po.business_unit}</span>}
                                                  {poStatusBadge(po.status)}
                                                  <span className="font-semibold">{formatCurrency(po.total_amount)}</span>
                                                  <span className="text-xs text-gray-400">{formatDate(po.date || '')}</span>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                            </>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
                {suppliersCount > TAB_PAGE_SIZE && (
                  <Pagination currentPage={suppliersPage} totalPages={Math.ceil(suppliersCount / TAB_PAGE_SIZE)} totalCount={suppliersCount} pageSize={TAB_PAGE_SIZE} onPageChange={setSuppliersPage} className="mt-4" />
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Create Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Type <span className="text-red-500">*</span></label>
                <Select value={form.payment_type} onValueChange={(v) => setForm({ ...form, payment_type: v, supplier: '', customer: '' })}>
                  <SelectTrigger><SelectValue placeholder="Select type" />
                    <SelectContent><SelectItem value="incoming">Incoming</SelectItem><SelectItem value="outgoing">Outgoing</SelectItem></SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
              {form.payment_type === 'outgoing' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
                  <Select value={form.supplier} onValueChange={(v) => setForm({ ...form, supplier: v })}>
                    <SelectTrigger><SelectValue placeholder="Select supplier" />
                      <SelectContent>{suppliers.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}</SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              )}
              {form.payment_type === 'incoming' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
                  <Select value={form.customer} onValueChange={(v) => setForm({ ...form, customer: v })}>
                    <SelectTrigger><SelectValue placeholder="Select customer" />
                      <SelectContent>{customers.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount <span className="text-red-500">*</span></label>
                  <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Method <span className="text-red-500">*</span></label>
                  <Select value={form.payment_method} onValueChange={(v) => setForm({ ...form, payment_method: v })}>
                    <SelectTrigger><SelectValue placeholder="Method" />
                      <SelectContent>{PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date <span className="text-red-500">*</span></label>
                  <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reference</label>
                  <Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="e.g. CHQ-001234" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Payment description..." rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={createMutation.isPending}>Cancel</Button>
              <Button onClick={handleSubmit} loading={createMutation.isPending}>Save Payment</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
