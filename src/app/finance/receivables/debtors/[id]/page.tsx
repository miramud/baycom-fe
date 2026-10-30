'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { fetchAllPages } from '@/lib/fetchAllPages'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ArrowLeft, Loader2, Phone, Wallet } from 'lucide-react'

interface SaleLine {
  sale_id: number; date: string; business_unit: string; quantity: number; unit_price: number; total: number
  paid_at_sale: number; credit: number; settlements: { date: string; amount: number }[]; balance: number
  days_outstanding: number | null; day_sales: number; day_lodged: number; day_status: string | null
}
interface PaymentRow {
  id: number; date: string; amount: number; method: string; reference: string
  allocated: number; unallocated: number; description: string
}
/**
 * ``results`` is one page of the credit sales (``page``); ``payments`` is its own page,
 * paged by ``payments_page``. ``totals`` cover every sale and payment.
 */
interface Detail {
  count: number; next: string | null; previous: string | null
  customer_id: number; customer: string; phone: string; as_of: string
  totals: { credit_given: number; settled: number; outstanding: number; unallocated_credit: number; open_sales: number }
  results: SaleLine[]
  payments: { count: number; next: string | null; previous: string | null; results: PaymentRow[] }
}

const SALES_PAGE_SIZE = 20
const PAYMENTS_PAGE_SIZE = 10

const DAY_STATUS: Record<string, [string, string]> = {
  fully_lodged: ['Day fully lodged', 'border-green-300 text-green-700 bg-green-50'],
  partially_lodged: ['Day part lodged', 'border-amber-300 text-amber-700 bg-amber-50'],
  not_lodged: ['Day not lodged', 'border-red-300 text-red-700 bg-red-50'],
  over_lodged: ['Day over lodged', 'border-blue-300 text-blue-700 bg-blue-50'],
}

export default function DebtorDetailPage() {
  return (
    <Suspense fallback={<AppLayout><div className="flex justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-[#D6892E]" /></div></AppLayout>}>
      <DebtorDetail />
    </Suspense>
  )
}

function DebtorDetail() {
  const { id } = useParams() as { id: string }
  const unit = useSearchParams().get('unit') || ''
  const qc = useQueryClient()
  const { addToast } = useToast()

  const [salesPage, setSalesPage] = useState(1)
  const [paymentsPage, setPaymentsPage] = useState(1)
  const unitParam = unit ? { activity_type: unit } : {}

  const { data, isLoading, error } = useQuery<Detail>({
    queryKey: ['debtor-detail', id, unit, salesPage, paymentsPage],
    queryFn: () => api.get(`reports/debtors/${id}/`, {
      ...unitParam, page: salesPage, page_size: SALES_PAGE_SIZE,
      payments_page: paymentsPage, payments_page_size: PAYMENTS_PAGE_SIZE,
    }),
    placeholderData: (prev) => prev,
  })
  // Every open sale for the "For the sale of" options — must not stop at the table's page
  const { data: allSales = [] } = useQuery<SaleLine[]>({
    queryKey: ['debtor-detail', id, unit, 'all-sales'],
    queryFn: () => fetchAllPages<SaleLine>(`reports/debtors/${id}/`, unitParam),
  })

  const [amount, setAmount] = useState('')
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10))
  const [reference, setReference] = useState('')
  const [forSale, setForSale] = useState('')
  const [busy, setBusy] = useState(false)

  const record = async () => {
    const value = Number(amount)
    if (!value || value <= 0) return
    setBusy(true)
    try {
      await api.post('payments/customer-settlement/', {
        customer: Number(id), amount: value.toFixed(2), date: payDate, reference: reference.trim(),
        ...(forSale ? { sales_date: forSale } : {}),
      })
      addToast({ type: 'success', title: 'Payment recorded', message: `${formatCurrency(value)} applied to the oldest unpaid sales${forSale ? ` (from ${formatDate(forSale)} first)` : ''}.` })
      setAmount(''); setReference(''); setForSale('')
      qc.invalidateQueries({ queryKey: ['debtor-detail', id] })
      qc.invalidateQueries({ queryKey: ['debtors-report'] })
    } catch (e) {
      addToast({ type: 'error', title: 'Payment not recorded', message: extractErrorMessage(e) })
    } finally {
      setBusy(false)
    }
  }

  const open = allSales.filter(s => s.balance > 0)
  const sales = data?.results ?? []
  const salesCount = data?.count ?? 0
  const payments = data?.payments.results ?? []
  const paymentsCount = data?.payments.count ?? 0

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/finance/receivables/debtors"><Button variant="outline" size="sm" aria-label="Back to debtors"><ArrowLeft className="w-4 h-4" /></Button></Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{data?.customer ?? 'Debtor'}</h1>
            {data?.phone && <p className="text-gray-500 text-sm flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />{data.phone}</p>}
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-[#D6892E]" /></div>
        ) : error || !data ? (
          <p className="text-sm text-red-600">{extractErrorMessage(error, 'Could not load this debtor.')}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Stat label="Owed now" value={formatCurrency(data.totals.outstanding)} tone="text-red-600" sub={`${data.totals.open_sales} open sale${data.totals.open_sales === 1 ? '' : 's'}`} />
              <Stat label="Credit given" value={formatCurrency(data.totals.credit_given)} sub="sold, not paid at the sale" />
              <Stat label="Settled since" value={formatCurrency(data.totals.settled)} tone="text-[#164E20]" />
              <Stat label="Unapplied credit" value={formatCurrency(data.totals.unallocated_credit)}
                    sub="paid but not matched to a sale" tone={data.totals.unallocated_credit ? 'text-blue-700' : undefined} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
              <Card className="border-0 shadow-sm ring-1 ring-gray-100 xl:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Sales not paid at the sale</CardTitle>
                  <p className="text-xs text-gray-500">Each sale with the day&apos;s lodgement position: the day&apos;s sales were the expected lodgement.</p>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sale date</TableHead>
                        <TableHead className="text-right">Sale</TableHead>
                        <TableHead className="text-right">Paid at sale</TableHead>
                        <TableHead className="text-right">Credit</TableHead>
                        <TableHead>Settled</TableHead>
                        <TableHead className="text-right">Owed</TableHead>
                        <TableHead>That day</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sales.map(s => {
                        const st = s.day_status ? DAY_STATUS[s.day_status] : null
                        return (
                          <TableRow key={s.sale_id}>
                            <TableCell className="whitespace-nowrap text-sm">
                              {formatDate(s.date)}
                              <span className="block text-[11px] text-gray-400">{s.business_unit}</span>
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums">
                              {formatCurrency(s.total)}
                              <span className="block text-[11px] text-gray-400">{formatNumber(s.quantity)} @ {formatCurrency(s.unit_price)}</span>
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums">{s.paid_at_sale ? formatCurrency(s.paid_at_sale) : '—'}</TableCell>
                            <TableCell className="text-right text-sm tabular-nums text-amber-700">{formatCurrency(s.credit)}</TableCell>
                            <TableCell className="text-xs text-[#164E20]">
                              {s.settlements.length ? s.settlements.map((x, i) => <div key={i} className="whitespace-nowrap">{formatCurrency(x.amount)} · {formatDate(x.date)}</div>)
                                : <span className="text-gray-400">—</span>}
                            </TableCell>
                            <TableCell className={`text-right text-sm tabular-nums font-semibold ${s.balance > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                              {s.balance > 0 ? formatCurrency(s.balance) : 'Paid'}
                              {s.days_outstanding !== null && <span className="block text-[11px] font-normal text-gray-400">{s.days_outstanding} days</span>}
                            </TableCell>
                            <TableCell>
                              {st && <Badge variant="outline" className={`text-[10px] px-1.5 py-0 whitespace-nowrap ${st[1]}`}>{st[0]}</Badge>}
                              <span className="block text-[11px] text-gray-400 mt-0.5 whitespace-nowrap">
                                {formatCurrency(s.day_lodged)} of {formatCurrency(s.day_sales)}
                              </span>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                      {salesCount === 0 && (
                        <TableRow><TableCell colSpan={7} className="text-center text-gray-400 py-8">Every sale was paid at the sale</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                  {salesCount > SALES_PAGE_SIZE && (
                    <Pagination currentPage={salesPage} totalPages={Math.ceil(salesCount / SALES_PAGE_SIZE)} totalCount={salesCount}
                                pageSize={SALES_PAGE_SIZE} onPageChange={setSalesPage} className="mt-4" />
                  )}
                </CardContent>
              </Card>

              <div className="space-y-5">
                <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                  <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Wallet className="w-4 h-4" />Record a payment</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <label htmlFor="amt" className="text-xs font-medium text-gray-600">Amount (₦)</label>
                      <Input id="amt" type="number" min={0} step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder={data.totals.outstanding ? String(data.totals.outstanding) : '0'} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="pdate" className="text-xs font-medium text-gray-600">Date paid</label>
                        <Input id="pdate" type="date" value={payDate} onChange={e => setPayDate(e.target.value)} />
                      </div>
                      <div>
                        <label htmlFor="ref" className="text-xs font-medium text-gray-600">Teller / reference</label>
                        <Input id="ref" value={reference} onChange={e => setReference(e.target.value)} />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="for" className="text-xs font-medium text-gray-600">For the sale of</label>
                      <select id="for" value={forSale} onChange={e => setForSale(e.target.value)}
                              className="w-full h-10 rounded-md border border-gray-300 bg-white px-3 text-sm">
                        <option value="">Oldest unpaid first</option>
                        {Array.from(new Set(open.map(s => s.date))).map(d => (
                          <option key={d} value={d}>{formatDate(d)} — {formatCurrency(open.filter(s => s.date === d).reduce((a, s) => a + s.balance, 0))} owed</option>
                        ))}
                      </select>
                    </div>
                    <Button className="w-full" disabled={busy || !Number(amount)} onClick={record}>
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Record payment'}
                    </Button>
                    <p className="text-[11px] text-gray-400">The payment clears that day&apos;s sales first, then the oldest unpaid sales.</p>
                  </CardContent>
                </Card>

                <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                  <CardHeader className="pb-2"><CardTitle className="text-base">Payments received</CardTitle></CardHeader>
                  <CardContent>
                    {paymentsCount === 0 ? <p className="text-sm text-gray-400 text-center py-4">None</p> : (
                      <div className="space-y-2 max-h-96 overflow-y-auto">
                        {payments.map(p => (
                          <div key={p.id} className="flex justify-between gap-3 text-sm border-b border-gray-50 pb-2 last:border-0">
                            <div>
                              <p className="text-gray-800">{formatDate(p.date)}</p>
                              <p className="text-[11px] text-gray-400 truncate max-w-[12rem]">{p.reference || p.method}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium tabular-nums text-[#164E20]">{formatCurrency(p.amount)}</p>
                              {p.unallocated > 0 && <p className="text-[11px] text-blue-700">{formatCurrency(p.unallocated)} unapplied</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {paymentsCount > PAYMENTS_PAGE_SIZE && (
                      <Pagination currentPage={paymentsPage} totalPages={Math.ceil(paymentsCount / PAYMENTS_PAGE_SIZE)}
                                  totalCount={paymentsCount} pageSize={PAYMENTS_PAGE_SIZE} onPageChange={setPaymentsPage}
                                  maxVisiblePages={5} showFirstLast={false} className="mt-3" />
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
      <p className="text-xs font-medium text-gray-500 uppercase">{label}</p>
      <p className={`text-lg font-bold mt-1 tabular-nums ${tone ?? 'text-gray-900'}`}>{value}</p>
      {sub && <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}
