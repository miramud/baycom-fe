'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { AlertTriangle, ArrowRight, Loader2, Search, Users } from 'lucide-react'

const DEBTOR_UNITS = [
  ['', 'All units'],
  ['ago_peddling', 'AGO Peddling'],
  ['ago_trading', 'AGO Trading'],
  ['lpg_retail', 'LPG Retail (Garki)'],
  ['lpg_mega', 'LPG Mega Station (Kuchikau)'],
  ['lpg_trading', 'LPG Trading (dealers)'],
] as const

const BUCKETS = [
  ['current', '0–30 days', 'text-gray-900'],
  ['days_31_60', '31–60 days', 'text-amber-600'],
  ['days_61_90', '61–90 days', 'text-orange-600'],
  ['over_90', 'Over 90 days', 'text-red-600'],
] as const
type BucketKey = typeof BUCKETS[number][0]

interface Debtor extends Record<BucketKey, number> {
  customer_id: number | null; customer: string; phone: string; inter_unit: boolean
  credit_given: number; settled: number; outstanding: number; open_sales: number
  oldest_unpaid: string; days_outstanding: number; units: string[]
  last_payment: { date: string; amount: number } | null
}
/** One page of debtors (``results``); ``totals`` and ``by_month`` cover every debtor. */
interface DebtorsReport {
  count: number; next: string | null; previous: string | null
  as_of: string
  totals: { debtors: number; outstanding: number } & Record<BucketKey, number>
  results: Debtor[]
  by_month: { year: number; month: number; credit_given: number; settled: number; outstanding: number; debtors: number }[]
}

const todayIso = () => new Date().toISOString().slice(0, 10)
const PAGE_SIZE = 25

export default function DebtorsPage() {
  const [unit, setUnit] = useState('')
  const [asOf, setAsOf] = useState(todayIso())
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  // Search runs on the server (across every debtor), debounced
  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(1) }, 300)
    return () => clearTimeout(t)
  }, [search])

  const { data, isLoading, error } = useQuery<DebtorsReport>({
    queryKey: ['debtors-report', unit, asOf, query, page],
    queryFn: () => api.get('reports/debtors/', {
      ...(unit ? { activity_type: unit } : {}), as_of: asOf,
      ...(query ? { search: query } : {}), page, page_size: PAGE_SIZE,
    }),
    placeholderData: (prev) => prev,
  })

  const rows = data?.results ?? []
  const totalCount = data?.count ?? 0

  const detailHref = (d: Debtor) =>
    `/finance/receivables/debtors/${d.customer_id}${unit ? `?unit=${unit}` : ''}`

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
              <Users className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Debtors</h1>
              <p className="text-gray-500 text-sm mt-0.5">
                Customers owing for sales that were not paid at the sale, so not in that day&apos;s lodgement.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="unit" className="sr-only">Business unit</label>
            <select id="unit" value={unit} onChange={e => { setUnit(e.target.value); setPage(1) }}
                    className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm">
              {DEBTOR_UNITS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <label htmlFor="as-of" className="text-sm text-gray-500">As of</label>
            <Input id="as-of" type="date" value={asOf} onChange={e => { if (e.target.value) { setAsOf(e.target.value); setPage(1) } }} className="w-40" />
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#D6892E]" /><span className="ml-3 text-gray-500">Loading debtors…</span>
          </div>
        ) : error || !data ? (
          <p className="text-sm text-red-600">{extractErrorMessage(error, 'Could not load debtors.')}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="col-span-2 p-4 bg-white rounded-xl ring-1 ring-red-100 shadow-sm">
                <p className="text-xs font-medium text-gray-500 uppercase">Total owed</p>
                <p className="text-2xl font-bold text-red-600 mt-1 tabular-nums">{formatCurrency(data.totals.outstanding)}</p>
                <p className="text-xs text-gray-400 mt-0.5">{data.totals.debtors} debtor{data.totals.debtors === 1 ? '' : 's'}
                  {(() => {
                    const own = rows.filter(r => r.inter_unit).reduce((t, r) => t + Number((r as any).outstanding || 0), 0)
                    return own > 0 ? <> · incl. {formatCurrency(own)} our own units owe (e.g. the LPG truck)</> : null
                  })()}</p>
              </div>
              {BUCKETS.map(([key, label, color]) => (
                <div key={key} className="p-4 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
                  <p className="text-xs font-medium text-gray-500 uppercase">{label}</p>
                  <p className={`text-lg font-bold mt-1 tabular-nums ${color}`}>{formatCurrency(data.totals[key])}</p>
                </div>
              ))}
            </div>

            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardHeader className="pb-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500" /> Who owes
                  </CardTitle>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input aria-label="Search customer" placeholder="Search customer" value={search}
                           onChange={e => setSearch(e.target.value)} className="pl-9" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead className="text-right">Owed</TableHead>
                      <TableHead className="text-right">Credit given</TableHead>
                      <TableHead className="text-right">Settled</TableHead>
                      <TableHead>Oldest unpaid</TableHead>
                      {BUCKETS.map(([k, l]) => <TableHead key={k} className="text-right whitespace-nowrap">{l}</TableHead>)}
                      <TableHead>Last payment</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(d => (
                      <TableRow key={d.customer_id ?? d.customer}>
                        <TableCell>
                          <div className="font-medium text-gray-900 flex items-center gap-1.5">
                            {d.customer}
                            {d.inter_unit && <Badge variant="outline" className="text-[10px] px-1.5 py-0">Other unit</Badge>}
                          </div>
                          <div className="text-[11px] text-gray-400">{d.units.join(', ')} · {d.open_sales} open sale{d.open_sales === 1 ? '' : 's'}</div>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-red-600 tabular-nums">{formatCurrency(d.outstanding)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatCurrency(d.credit_given)}</TableCell>
                        <TableCell className="text-right tabular-nums text-[#164E20]">{formatCurrency(d.settled)}</TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {formatDate(d.oldest_unpaid)}
                          <span className={`block text-[11px] ${d.days_outstanding > 90 ? 'text-red-600' : d.days_outstanding > 30 ? 'text-amber-600' : 'text-gray-400'}`}>
                            {d.days_outstanding} days
                          </span>
                        </TableCell>
                        {BUCKETS.map(([k, , color]) => (
                          <TableCell key={k} className={`text-right tabular-nums text-sm ${d[k] ? color : 'text-gray-300'}`}>
                            {d[k] ? formatCurrency(d[k]) : '—'}
                          </TableCell>
                        ))}
                        <TableCell className="text-sm whitespace-nowrap">
                          {d.last_payment ? <>{formatDate(d.last_payment.date)}<span className="block text-[11px] text-gray-400">{formatCurrency(d.last_payment.amount)}</span></>
                            : <span className="text-gray-400">Never</span>}
                        </TableCell>
                        <TableCell>
                          {d.customer_id && (
                            <Link href={detailHref(d)} className="text-xs text-[#780E20] hover:underline flex items-center gap-1 whitespace-nowrap">
                              Details <ArrowRight className="w-3 h-3" />
                            </Link>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {rows.length === 0 && (
                      <TableRow><TableCell colSpan={11} className="text-center text-gray-400 py-10">
                        {search ? 'No debtor matches the search' : 'Nobody owes the company'}
                      </TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
                {totalCount > PAGE_SIZE && (
                  <Pagination currentPage={page} totalPages={Math.ceil(totalCount / PAGE_SIZE)} totalCount={totalCount}
                              pageSize={PAGE_SIZE} onPageChange={setPage} className="mt-4" />
                )}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Month by month</CardTitle>
                <p className="text-xs text-gray-500">Credit given on each month&apos;s sales (sold but not lodged that day), what has been settled since, and what is still owed.</p>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month of sale</TableHead>
                      <TableHead className="text-right">Credit given</TableHead>
                      <TableHead className="text-right">Settled since</TableHead>
                      <TableHead className="text-right">Still owed</TableHead>
                      <TableHead className="text-right">Debtors</TableHead>
                      <TableHead className="text-right">Recovered</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.by_month.map(m => {
                      const pct = m.credit_given ? (m.settled / m.credit_given) * 100 : 0
                      return (
                        <TableRow key={`${m.year}-${m.month}`}>
                          <TableCell className="font-medium whitespace-nowrap">
                            {new Date(m.year, m.month - 1, 1).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{formatCurrency(m.credit_given)}</TableCell>
                          <TableCell className="text-right tabular-nums text-[#164E20]">{formatCurrency(m.settled)}</TableCell>
                          <TableCell className={`text-right tabular-nums font-medium ${m.outstanding ? 'text-red-600' : 'text-gray-400'}`}>{formatCurrency(m.outstanding)}</TableCell>
                          <TableCell className="text-right tabular-nums">{m.debtors || '—'}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <div className="w-20 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                                <div className="h-full bg-[#164E20]" style={{ width: `${Math.min(pct, 100)}%` }} />
                              </div>
                              <span className="text-xs tabular-nums text-gray-500 w-10">{pct.toFixed(0)}%</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {data.by_month.length === 0 && (
                      <TableRow><TableCell colSpan={6} className="text-center text-gray-400 py-8">No credit sales</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  )
}
