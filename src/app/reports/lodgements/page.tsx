'use client'

import { Fragment, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import api from '@/lib/api-client'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Landmark, Loader2 } from 'lucide-react'

type N = number | null

const UNITS = [
  ['ago_peddling', 'AGO Peddling'],
  ['ago_trading', 'AGO Trading'],
  ['lpg_retail', 'LPG Retail (Garki)'],
  ['lpg_mega', 'LPG Mega Station (Kuchikau)'],
  ['lpg_trading', 'LPG Trading (dealers)'],
] as const
type Unit = typeof UNITS[number][0]

interface Summary {
  customer_sales: number; paid_at_sale: number; credit_at_sale: number
  lodged: N; lodgement_variance: N
  settled_since: number; still_owed: number; settlements_received: number
  internal_use: number; inter_unit: number; exception_days: number; days_traded?: number
  paid_out: number
  shortfall: N; fully_lodged_days: number; partially_lodged_days: number; not_lodged_days: number
  over_lodged_days: number; lodged_without_sales_days: number
}
type Status = 'fully_lodged' | 'partially_lodged' | 'not_lodged' | 'over_lodged' | 'lodged_without_sales'
interface Owing {
  sale_id: number; customer_id: number | null; customer: string; total: number
  credit: number; settled_since: number; balance: number
}
interface Day {
  date: string; sales: number; paid_at_sale: number; credit: number; lodged: number; settled: number
  internal_use: number; inter_unit: number; variance: N; status: Status | null; shortfall: N; owing: Owing[]
  paid_out: number; paid_out_lines: { amount: number; category: string; description: string }[]
}

const STATUS: Record<Status, [string, string]> = {
  fully_lodged: ['Fully lodged', 'border-green-300 text-green-700 bg-green-50'],
  partially_lodged: ['Part lodged', 'border-amber-300 text-amber-700 bg-amber-50'],
  not_lodged: ['Not lodged', 'border-red-300 text-red-700 bg-red-50'],
  over_lodged: ['Over lodged', 'border-blue-300 text-blue-700 bg-blue-50'],
  lodged_without_sales: ['No sales', 'border-gray-300 text-gray-600 bg-gray-50'],
}
function StatusBadge({ status }: { status: Status | null }) {
  if (!status) return <span className="text-gray-300">—</span>
  const [label, cls] = STATUS[status]
  return <Badge variant="outline" className={`text-[10px] px-1.5 py-0 whitespace-nowrap ${cls}`}>{label}</Badge>
}
interface Exception extends Day {
  sales_lines: { customer: string; quantity: number; unit_price: number; total: number; paid_at_sale: number; balance: number }[]
  deposits: { amount: number; bank: string; reference: string; customer: string | null }[]
}
interface MonthReport {
  business_unit: string; year: number; month: number; uses_lodgements: boolean
  pays_from_takings: boolean; rounding: number
  summary: Summary; days: Day[]; exceptions: Exception[]
  debtors: { customer: string; amount: number; sales: number; oldest: string }[]
}
interface YearReport {
  business_unit: string; year: number; uses_lodgements: boolean
  months: ({ month: number } & Summary)[]; totals: Summary
}

const monthName = (y: number, m: number) => new Date(y, m - 1, 1).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })
const signed = (n: N) => n === null ? '—' : n === 0 ? '0' : `${n > 0 ? '+' : '−'}${formatCurrency(Math.abs(n))}`
const amt = (n: number) => (n ? formatCurrency(n) : '—')

export default function LodgementReconciliationPage() {
  const now = new Date()
  const [unit, setUnit] = useState<Unit>('ago_peddling')
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState<number | null>(null)
  const label = UNITS.find(([k]) => k === unit)?.[1] ?? unit

  const yearQ = useQuery<YearReport>({
    queryKey: ['lodgement-recon-year', unit, year],
    queryFn: () => api.get('reports/operations/lodgements/', { activity_type: unit, year }),
    enabled: month === null,
  })
  const monthQ = useQuery<MonthReport>({
    queryKey: ['lodgement-recon-month', unit, year, month],
    queryFn: () => api.get('reports/operations/lodgements/', { activity_type: unit, year, month }),
    enabled: month !== null,
  })
  const q = month === null ? yearQ : monthQ

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#780E20]/10 flex items-center justify-center">
              <Landmark className="w-5 h-5 text-[#780E20]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Lodgement Reconciliation</h1>
              <p className="text-gray-500 text-sm mt-0.5">
                Each day&apos;s cash sales against what was lodged, with credit settled later and what is still owed.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {month === null ? (
              <>
                <label htmlFor="year" className="text-sm text-gray-500">Year</label>
                <Input id="year" type="number" min={2020} max={2100} value={year}
                       onChange={e => e.target.value && setYear(Number(e.target.value))} className="w-28" />
              </>
            ) : (
              <>
                <button onClick={() => setMonth(null)} className="text-sm text-[#780E20] hover:underline mr-2">
                  ← {year} overview
                </button>
                <label htmlFor="period" className="sr-only">Month</label>
                <Input id="period" type="month" className="w-44"
                       value={`${year}-${String(month).padStart(2, '0')}`}
                       onChange={e => {
                         if (!e.target.value) return
                         const [y, m] = e.target.value.split('-').map(Number)
                         setYear(y); setMonth(m)
                       }} />
              </>
            )}
          </div>
        </div>

        <div className="flex gap-1 border-b border-gray-200 overflow-x-auto" role="tablist">
          {UNITS.map(([key, name]) => (
            <button
              key={key}
              role="tab"
              aria-selected={unit === key}
              onClick={() => setUnit(key)}
              className={`px-4 py-2 text-sm font-medium -mb-px border-b-2 whitespace-nowrap ${unit === key ? 'border-[#780E20] text-[#780E20]' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              {name}
            </button>
          ))}
        </div>

        {q.isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#D6892E]" />
            <span className="ml-3 text-gray-500">Reconciling {label}…</span>
          </div>
        ) : q.error || !q.data ? (
          <p className="text-sm text-red-600">{extractErrorMessage(q.error, 'Could not load the reconciliation.')}</p>
        ) : month === null ? (
          <YearView data={yearQ.data!} onOpen={setMonth} />
        ) : (
          <MonthView data={monthQ.data!} />
        )}
      </div>
    </AppLayout>
  )
}

// ── Year overview ────────────────────────────────────────────────────────────

function YearView({ data, onOpen }: { data: YearReport; onOpen: (m: number) => void }) {
  const lodges = data.uses_lodgements
  const takings = lodges && data.totals.paid_out > 0      // expenses paid out of takings (Garki)
  const t = data.totals
  return (
    <Card className="border-0 shadow-sm ring-1 ring-gray-100">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{data.business_unit}: {data.year} by month</CardTitle>
        <p className="text-xs text-gray-500">
          {lodges
            ? 'Cash taken at the sale should be lodged against the same sales date. Click a month for the daily detail.'
            : 'This unit banks customer payments directly, not through lodgements; credit is cleared by payments received.'}
        </p>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Month</TableHead>
              <TableHead className="text-right">Customer sales</TableHead>
              <TableHead className="text-right">Paid at sale</TableHead>
              {lodges && <TableHead className="text-right">Lodged</TableHead>}
              {takings && <TableHead className="text-right">Expenses from takings</TableHead>}
              {lodges && <TableHead className="text-right">{takings ? 'Unexplained' : 'Lodged − paid'}</TableHead>}
              <TableHead className="text-right">Credit at sale</TableHead>
              <TableHead className="text-right">Settled since</TableHead>
              <TableHead className="text-right">Still owed</TableHead>
              <TableHead className="text-right">Payments received</TableHead>
              {lodges && <TableHead className="text-center whitespace-nowrap">Days: full / part / none</TableHead>}
              {lodges && <TableHead className="text-center">Exceptions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.months.map(m => {
              const empty = !m.customer_sales && !m.lodged && !m.settlements_received && !m.internal_use && !m.inter_unit
              return (
                <TableRow key={m.month} onClick={() => onOpen(m.month)}
                          className={`cursor-pointer hover:bg-gray-50 ${empty ? 'text-gray-400' : ''}`}>
                  <TableCell className="font-medium whitespace-nowrap">{monthName(data.year, m.month)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(m.customer_sales)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(m.paid_at_sale)}</TableCell>
                  {lodges && <TableCell className="text-right tabular-nums">{amt(m.lodged ?? 0)}</TableCell>}
                  {takings && <TableCell className="text-right tabular-nums">{amt(m.paid_out)}</TableCell>}
                  {lodges && (
                    <TableCell className={`text-right tabular-nums font-medium ${m.lodgement_variance ? 'text-red-600' : 'text-[#164E20]'}`}>
                      {empty ? '—' : signed(m.lodgement_variance)}
                    </TableCell>
                  )}
                  <TableCell className="text-right tabular-nums">{amt(m.credit_at_sale)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(m.settled_since)}</TableCell>
                  <TableCell className={`text-right tabular-nums ${m.still_owed ? 'text-amber-700 font-medium' : ''}`}>{amt(m.still_owed)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(m.settlements_received)}</TableCell>
                  {lodges && (
                    <TableCell className="text-center text-sm tabular-nums whitespace-nowrap">
                      {empty ? '—' : <>
                        <span className="text-[#164E20]">{m.fully_lodged_days}</span>{' / '}
                        <span className="text-amber-700">{m.partially_lodged_days}</span>{' / '}
                        <span className="text-red-600">{m.not_lodged_days}</span>
                      </>}
                    </TableCell>
                  )}
                  {lodges && (
                    <TableCell className="text-center">
                      {empty ? '—' : m.exception_days
                        ? <Badge variant="outline" className="border-red-300 text-red-700 bg-red-50">{m.exception_days} day{m.exception_days > 1 ? 's' : ''}</Badge>
                        : <CheckCircle2 className="w-4 h-4 text-[#164E20] inline" aria-label="Balanced" />}
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
            <TableRow className="font-semibold bg-gray-50">
              <TableCell>Total</TableCell>
              <TableCell className="text-right tabular-nums">{formatCurrency(t.customer_sales)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatCurrency(t.paid_at_sale)}</TableCell>
              {lodges && <TableCell className="text-right tabular-nums">{formatCurrency(t.lodged ?? 0)}</TableCell>}
              {takings && <TableCell className="text-right tabular-nums">{formatCurrency(t.paid_out)}</TableCell>}
              {lodges && <TableCell className={`text-right tabular-nums ${t.lodgement_variance ? 'text-red-600' : ''}`}>{signed(t.lodgement_variance)}</TableCell>}
              <TableCell className="text-right tabular-nums">{formatCurrency(t.credit_at_sale)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatCurrency(t.settled_since)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatCurrency(t.still_owed)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatCurrency(t.settlements_received)}</TableCell>
              {lodges && (
                <TableCell className="text-center tabular-nums whitespace-nowrap">
                  {t.fully_lodged_days} / {t.partially_lodged_days} / {t.not_lodged_days}
                </TableCell>
              )}
              {lodges && <TableCell className="text-center">{t.exception_days || '—'}</TableCell>}
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// ── One month ────────────────────────────────────────────────────────────────

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'good' | 'bad' | 'warn' }) {
  const color = tone === 'good' ? 'text-[#164E20]' : tone === 'bad' ? 'text-red-600' : tone === 'warn' ? 'text-amber-700' : 'text-gray-900'
  return (
    <div className={`flex justify-between gap-4 py-1.5 text-sm ${strong ? 'border-t border-gray-200 pt-2 font-semibold' : ''}`}>
      <span className="text-gray-600">{label}</span>
      <span className={`tabular-nums ${color}`}>{value}</span>
    </div>
  )
}

function MonthView({ data }: { data: MonthReport }) {
  const s = data.summary
  const lodges = data.uses_lodgements
  const takings = lodges && data.pays_from_takings
  const [open, setOpen] = useState<string | null>(null)
  const exceptionDates = new Set(data.exceptions.map(e => e.date))
  const label = monthName(data.year, data.month)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-1"><CardTitle className="text-base">Where {label}&apos;s sales went</CardTitle></CardHeader>
          <CardContent>
            <Row label="Customer sales" value={formatCurrency(s.customer_sales)} />
            <Row label="Paid at the sale" value={formatCurrency(s.paid_at_sale)} />
            <Row label="Sold on credit" value={formatCurrency(s.credit_at_sale)} />
            <Row label="   settled since" value={formatCurrency(s.settled_since)} tone="good" />
            <Row label="   still owed" value={formatCurrency(s.still_owed)} strong tone={s.still_owed ? 'warn' : 'good'} />
            {s.inter_unit > 0 && (
              <p className="text-[11px] text-gray-400 mt-2">
                Includes {formatCurrency(s.inter_unit)} sold to other units (e.g. the LPG truck), who pay or owe like a customer.
              </p>
            )}
            {s.internal_use > 0 && (
              <p className="text-[11px] text-gray-400 mt-1">
                Not included: company use of {formatCurrency(s.internal_use)} at cost, never expected at the bank.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-1"><CardTitle className="text-base">{lodges ? 'Cash to bank' : 'Payments'}</CardTitle></CardHeader>
          <CardContent>
            {lodges ? (
              <>
                <Row label="Sales (expected lodgement)" value={formatCurrency(s.customer_sales)} />
                <Row label="Lodged against these sales dates" value={formatCurrency(s.lodged ?? 0)} />
                {data.pays_from_takings && (
                  <Row label="Expenses paid from takings" value={formatCurrency(s.paid_out)} />
                )}
                <Row label={data.pays_from_takings ? 'Not lodged and not spent' : 'Not lodged (owed by debtors)'}
                     value={formatCurrency(s.shortfall ?? 0)} strong tone={s.shortfall ? 'warn' : 'good'} />
                {data.pays_from_takings && (
                  <p className="text-[11px] text-gray-400 -mt-0.5 mb-1">
                    The station pays its expenses out of the day&apos;s takings and banks the rest; a day balances when
                    lodged + expenses = sales (±{formatCurrency(data.rounding)} rounding).
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 my-2">
                  <Badge variant="outline" className={STATUS.fully_lodged[1]}>{s.fully_lodged_days} fully lodged</Badge>
                  <Badge variant="outline" className={STATUS.partially_lodged[1]}>{s.partially_lodged_days} part lodged</Badge>
                  <Badge variant="outline" className={STATUS.not_lodged[1]}>{s.not_lodged_days} not lodged</Badge>
                  {s.over_lodged_days > 0 && <Badge variant="outline" className={STATUS.over_lodged[1]}>{s.over_lodged_days} over lodged</Badge>}
                </div>
                <Row label="Cash taken at sales" value={formatCurrency(s.paid_at_sale)} />
                <Row label={data.pays_from_takings ? 'Lodged + expenses − cash taken' : 'Lodged − cash taken'}
                     value={signed(s.lodgement_variance)} strong
                     tone={s.lodgement_variance ? 'bad' : 'good'} />
                <p className={`text-xs mt-3 flex items-center gap-1.5 ${s.exception_days ? 'text-red-600' : 'text-[#164E20]'}`}>
                  {s.exception_days
                    ? <><AlertTriangle className="w-3.5 h-3.5" />{s.exception_days} day{s.exception_days > 1 ? 's' : ''} where the lodgement differs from the cash sales</>
                    : <><CheckCircle2 className="w-3.5 h-3.5" />Every day&apos;s lodgement matches its cash sales</>}
                </p>
              </>
            ) : (
              <>
                <Row label="Paid at the sale" value={formatCurrency(s.paid_at_sale)} />
                <Row label="Payments received this month" value={formatCurrency(s.settlements_received)} />
                <p className="text-[11px] text-gray-400 mt-2">
                  Payments received may settle sales from earlier months. This unit does not use lodgements.
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-1"><CardTitle className="text-base">Still owed on {label}&apos;s sales</CardTitle></CardHeader>
          <CardContent>
            {data.debtors.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">Nothing owed</p>
            ) : (
              <div className="max-h-64 overflow-y-auto">
                {data.debtors.map(d => (
                  <div key={d.customer} className="flex justify-between gap-4 py-1.5 text-sm border-b border-gray-50 last:border-0">
                    <span className="text-gray-700 truncate">
                      {d.customer}
                      <span className="text-[11px] text-gray-400 ml-1.5">since {formatDate(d.oldest)}</span>
                    </span>
                    <span className="tabular-nums text-amber-700 font-medium">{formatCurrency(d.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {lodges && data.exceptions.length > 0 && (
        <Card className="border-0 shadow-sm ring-1 ring-red-100">
          <CardHeader className="pb-1">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" /> Exceptions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.exceptions.map(e => (
              <div key={e.date} className="rounded-lg border border-red-100 p-3">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-semibold text-gray-900">{formatDate(e.date)}</span>
                  <span className="tabular-nums text-gray-600">
                    cash sales {formatCurrency(e.paid_at_sale)} · lodged {formatCurrency(e.lodged)} ·{' '}
                    <span className="font-semibold text-red-600">{signed(e.variance)}</span>
                  </span>
                </div>
                <div className="grid md:grid-cols-2 gap-3 mt-2 text-xs">
                  <div>
                    <p className="text-gray-400 uppercase font-medium mb-1">Sales</p>
                    {e.sales_lines.map((l, i) => (
                      <p key={i} className="text-gray-700">
                        {l.customer}: {formatNumber(l.quantity)} @ {formatCurrency(l.unit_price)} = {formatCurrency(l.total)}
                        <span className={l.paid_at_sale >= l.total ? 'text-[#164E20]' : 'text-amber-700'}>
                          {' '}({l.paid_at_sale >= l.total ? 'paid' : l.paid_at_sale > 0 ? `${formatCurrency(l.paid_at_sale)} paid` : 'credit'})
                        </span>
                      </p>
                    ))}
                    {e.sales_lines.length === 0 && <p className="text-gray-400">No customer sales on this date</p>}
                  </div>
                  <div>
                    <p className="text-gray-400 uppercase font-medium mb-1">Lodgements</p>
                    {e.deposits.map((d, i) => (
                      <p key={i} className="text-gray-700">
                        {formatCurrency(d.amount)} {d.bank}{d.reference ? ` · ${d.reference}` : ''}{d.customer ? ` · ${d.customer}` : ''}
                      </p>
                    ))}
                    {e.deposits.length === 0 && <p className="text-red-600">Nothing lodged for this date</p>}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-sm ring-1 ring-gray-100">
        <CardHeader className="pb-1"><CardTitle className="text-base">Day by day</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-6" />
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Sales{lodges ? ' (expected)' : ''}</TableHead>
                {lodges && <TableHead className="text-right">Lodged</TableHead>}
                {takings && <TableHead className="text-right">Expenses</TableHead>}
                {lodges && <TableHead>Status</TableHead>}
                <TableHead className="text-right">{takings ? 'Unexplained' : lodges ? 'Not lodged' : 'Credit'}</TableHead>
                {lodges && <TableHead className="text-right">{takings ? 'Accounted − cash taken' : 'Lodged − cash taken'}</TableHead>}
                <TableHead className="text-right">Payments received</TableHead>
                <TableHead className="text-right">Company use</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.days.map(d => {
                const flagged = exceptionDates.has(d.date)
                const exc = flagged ? data.exceptions.find(e => e.date === d.date) : undefined
                const expandable = flagged || d.owing.length > 0 || d.paid_out_lines.length > 0
                const isOpen = open === d.date
                const tint = flagged ? 'bg-red-50/60' : d.status === 'not_lodged' ? 'bg-red-50/30'
                  : d.status === 'partially_lodged' ? 'bg-amber-50/40' : ''
                return (
                  <Fragment key={d.date}>
                    <TableRow className={`${tint} ${expandable ? 'cursor-pointer' : ''}`}
                              onClick={() => expandable && setOpen(isOpen ? null : d.date)}>
                      <TableCell>{expandable && (isOpen ? <ChevronDown className="w-3.5 h-3.5 text-gray-500" /> : <ChevronRight className="w-3.5 h-3.5 text-gray-500" />)}</TableCell>
                      <TableCell className="text-sm whitespace-nowrap">{formatDate(d.date)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{amt(d.sales)}</TableCell>
                      {lodges && <TableCell className="text-right text-sm tabular-nums">{amt(d.lodged)}</TableCell>}
                      {takings && <TableCell className="text-right text-sm tabular-nums text-gray-600">{amt(d.paid_out)}</TableCell>}
                      {lodges && <TableCell><StatusBadge status={d.status} /></TableCell>}
                      <TableCell className="text-right text-sm tabular-nums text-amber-700">{amt(lodges ? d.shortfall ?? 0 : d.credit)}</TableCell>
                      {lodges && (
                        <TableCell className={`text-right text-sm tabular-nums font-medium ${d.variance ? 'text-red-600' : 'text-gray-300'}`}>
                          {d.variance ? signed(d.variance) : '✓'}
                        </TableCell>
                      )}
                      <TableCell className="text-right text-sm tabular-nums text-[#164E20]">{amt(d.settled)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums text-gray-500">{amt(d.internal_use)}</TableCell>
                    </TableRow>
                    {isOpen && (
                      <TableRow className="bg-gray-50/60">
                        <TableCell />
                        <TableCell colSpan={(lodges ? 8 : 5) + (takings ? 1 : 0)} className="text-xs text-gray-600 space-y-1.5 py-3">
                          {d.paid_out_lines.length > 0 && (
                            <div>
                              <p className="text-gray-400 uppercase font-medium mb-1">Paid out of takings</p>
                              {d.paid_out_lines.map((x, i) => (
                                <p key={i}>{formatCurrency(x.amount)} — {x.category}{x.description ? `: ${x.description.replace(/^\[[^\]]+\]\s*/, '')}` : ''}</p>
                              ))}
                            </div>
                          )}
                          {d.owing.length > 0 && (
                            <div>
                              <p className="text-gray-400 uppercase font-medium mb-1">Owed by</p>
                              {d.owing.map(o => (
                                <p key={o.sale_id}>
                                  {o.customer_id
                                    ? <Link href={`/finance/receivables/debtors/${o.customer_id}`} className="text-[#780E20] hover:underline font-medium">{o.customer}</Link>
                                    : <span className="font-medium">{o.customer}</span>}
                                  {' '}— credit {formatCurrency(o.credit)}, settled since {formatCurrency(o.settled_since)},{' '}
                                  <span className={o.balance > 0 ? 'text-red-600 font-medium' : 'text-[#164E20]'}>
                                    {o.balance > 0 ? `still owes ${formatCurrency(o.balance)}` : 'cleared'}
                                  </span>
                                </p>
                              ))}
                            </div>
                          )}
                          {exc && (
                            <p className="text-red-700">
                              Cash taken {formatCurrency(exc.paid_at_sale)} but lodged{' '}
                              {exc.deposits.map(x => `${formatCurrency(x.amount)} ${x.bank}`).join(', ') || 'nothing'}
                              {takings ? ` and ${formatCurrency(exc.paid_out)} spent on expenses` : ''}.
                            </p>
                          )}
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })}
              {data.days.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center text-sm text-gray-400 py-8">No sales or lodgements in {label}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
