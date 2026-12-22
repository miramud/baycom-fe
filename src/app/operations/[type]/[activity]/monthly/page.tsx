'use client'

import { useOperationParams } from '@/hooks/useOperationParams'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ACTIVITY_LABELS } from '@/constants/activities'
import { CalendarRange, CheckCircle2, Loader2, Lock, Unlock } from 'lucide-react'

type N = number | null

interface StockDay {
  date: string; opening: number; receipts: number; transit_loss: number; sold: number
  internal_use: number; transfer_out: number; book_closing: number; physical: N; diff: N; change: N
}
interface Pack {
  stock: {
    summary: {
      opening: number; opening_basis: string; opening_date: string | null; receipts: number; transit_loss: number
      sold: number; internal_use: number; transfer_out: number; lost_on_loads?: number; book_closing: number
      physical_closing: N; physical_date: string | null; overage: N; unit_cost: N; overage_value: N
      days_counted: number; days: number
    }
    days: StockDay[]
  }
  margin: {
    tiers: { unit_price: number; cost_price: N; volume: number; sales_value: number; gross_margin: N }[]
    totals: { volume: number; sales_value: number; gross_margin: number; uncosted_volume: number; shortage_value: number; net_margin: number }
    internal_use: { volume: number; value_at_cost: number }
    cash: { customer_sales: number; accessory_sales?: number; banked: number; difference: number; still_owed_by_customers: number
            unexplained: number; inter_unit_sales: number; inter_unit_unsettled: number }
  }
  pnl: {
    revenue: number; cost_of_sales: number; gross_margin: number; shortage_value: number
    expenses: { key: string; label: string; amount: number }[]; total_expenses: number; net_profit: number
    uncosted_volume: number
    transfers_out?: { quantity: number; revenue: number; cost: number; margin: number; units: { to: string; quantity: number; revenue: number; cost: number; margin: number }[] }
    total_gross_margin?: number
    batch_losses?: { quantity: number; value: number; on_loads: number; on_receipt: number }
  }
  close: Close | null
}
interface Close {
  id: number; status: 'prepared' | 'checked' | 'approved' | 'reopened'; is_locked: boolean
  prepared_by_name: string | null; prepared_at: string | null
  checked_by_name: string | null; checked_at: string | null
  approved_by_name: string | null; approved_at: string | null
  reopened_by_name: string | null; reopened_at: string | null; reopen_reason: string
}

const TABS = [
  ['stock', 'Stock reconciliation'],
  ['margin', 'Dealer margin'],
  ['pnl', 'Profit & loss'],
  ['close', 'Sign-off'],
] as const
type Tab = typeof TABS[number][0]

const signed = (n: N, unit = '') =>
  n === null ? '—' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatNumber(Math.abs(n))}${unit}`

export default function MonthlyReportPage() {
  const { type, activity, activityType } = useOperationParams()
  const title = ACTIVITY_LABELS[activityType] || `${activity.toUpperCase()} ${type}`
  const unit = activity === 'lpg' ? ' kg' : ' L'
  const { addToast } = useToast()

  const now = new Date()
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const [picked, setPeriod] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('stock')
  const { data: bu } = useQuery<{ business_unit_id: number | null; yesterday_date?: string | null }>({
    queryKey: ['opening-info', activityType],
    queryFn: () => api.get('sales/daily-activities/opening-stock/', { activity_type: activityType }),
  })
  // Open on the unit's latest recorded month (a unit whose records stop earlier is not shown an empty month)
  const period = picked ?? (bu?.yesterday_date ? bu.yesterday_date.slice(0, 7)
    : `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`)
  const [year, month] = period.split('-').map(Number)
  const pumpStation = activityType.endsWith('_retail')
  // Kuchikau moves stock at cost and keeps no expenses: its month is the stock and the sign-off
  const depot = activityType === 'lpg_mega'
  // A trading unit has no tank (loads go from the depot onto the customer's truck) and its
  // customers pay later by transfer: no physical counts and no day's cash to lodge
  const trading = activityType.endsWith('_trading')
  // The LPG peddler's truck is not dipped: its book is loads in, deliveries out
  const noCounts = trading || activityType === 'lpg_peddling'

  const { data, isLoading, refetch, error } = useQuery<Pack>({
    queryKey: ['month-pack', activityType, period],
    queryFn: () => api.get('reports/operations/month/', { activity_type: activityType, year, month }),
  })

  const [busy, setBusy] = useState(false)
  const [reopenReason, setReopenReason] = useState('')
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true)
    try { await fn(); addToast({ type: 'success', title: ok }); setReopenReason(''); refetch() }
    catch (e) { addToast({ type: 'error', title: 'Not done', message: extractErrorMessage(e) }) }
    finally { setBusy(false) }
  }
  const close = data?.close ?? null
  // On a station's page: the imported months can still be set against the old workbook
  const routeParams = useParams()
  const stationBase = routeParams.code ? `/station/${String(routeParams.code).toLowerCase()}/${String(routeParams.fuel).toLowerCase()}` : null
  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#780E20]/10 flex items-center justify-center">
              <CalendarRange className="w-5 h-5 text-[#780E20]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900"><span className="block text-sm font-medium text-gray-500">{title}</span>Monthly Report</h1>
              <p className="text-gray-500 text-sm mt-0.5">{depot ? 'Stock reconciliation and month-end sign-off.' : <>Stock {trading ? 'in and out' : 'reconciliation'}, {pumpStation ? 'gas' : trading ? 'sales' : 'dealer'} margin, P&amp;L and month-end sign-off.</>}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {stationBase && (
              <Link href={`${stationBase}/reconciliation`} className="text-sm text-gray-500 hover:underline whitespace-nowrap">
                Compare with the old workbook</Link>
            )}
            {close && (
              <Badge variant="outline" className={close.is_locked ? 'border-[#164E20] text-[#164E20] bg-[#164E20]/5' : 'border-amber-300 text-amber-700 bg-amber-50'}>
                {close.is_locked ? <Lock className="w-3 h-3 mr-1" /> : <Unlock className="w-3 h-3 mr-1" />}
                {close.status === 'approved' ? 'Approved, locked' : close.status.charAt(0).toUpperCase() + close.status.slice(1)}
              </Badge>
            )}
            <label htmlFor="period" className="sr-only">Month</label>
            <Input id="period" type="month" value={period} onChange={e => e.target.value && setPeriod(e.target.value)} className="w-44" />
          </div>
        </div>

        <div className="flex gap-1 border-b border-gray-200" role="tablist">
          {TABS.filter(([key]) => !(depot && (key === 'margin' || key === 'pnl')))
            .map(([key, label]) => [key, key === 'margin' && pumpStation ? 'Gas margin' : key === 'margin' && trading ? 'Sales margin'
              : key === 'stock' && noCounts ? 'Stock in and out' : label] as const).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-sm font-medium -mb-px border-b-2 ${tab === key ? 'border-[#780E20] text-[#780E20]' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#D6892E]" /><span className="ml-3 text-gray-500">Building {monthLabel}…</span>
          </div>
        ) : error || !data ? (
          <p className="text-sm text-red-600">{extractErrorMessage(error, 'Could not load the report.')}</p>
        ) : (
          <>
            {tab === 'stock' && <StockTab pack={data} unit={unit} noSales={depot} noCounts={noCounts} />}
            {tab === 'margin' && <MarginTab pack={data} unit={unit} trading={trading} />}
            {tab === 'pnl' && <PnlTab pack={data} monthLabel={monthLabel} unit={unit} trading={trading} />}
            {tab === 'close' && (
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-2"><CardTitle className="text-base">Sign-off for {monthLabel}</CardTitle></CardHeader>
                <CardContent className="space-y-5">
                  <ol className="grid sm:grid-cols-3 gap-3">
                    {([
                      ['Prepared by', close?.prepared_by_name, close?.prepared_at],
                      ['Checked by', close?.checked_by_name, close?.checked_at],
                      ['Approved by', close?.approved_by_name, close?.approved_at],
                    ] as [string, string | null | undefined, string | null | undefined][]).map(([label, who, when]) => (
                      <li key={label} className={`rounded-lg border p-3 ${who && close?.status !== 'reopened' ? 'border-[#164E20]/30 bg-[#164E20]/5' : 'border-gray-200'}`}>
                        <p className="text-xs font-medium text-gray-500 uppercase">{label}</p>
                        <p className="text-sm font-semibold text-gray-900 mt-1 flex items-center gap-1.5">
                          {who && close?.status !== 'reopened' ? <><CheckCircle2 className="w-4 h-4 text-[#164E20]" />{who}</> : <span className="text-gray-400 font-normal">Waiting</span>}
                        </p>
                        {who && when && close?.status !== 'reopened' && <p className="text-xs text-gray-400 mt-0.5">{formatDate(when)}</p>}
                      </li>
                    ))}
                  </ol>
                  {close?.status === 'reopened' && (
                    <p className="text-sm text-amber-700 bg-amber-50 rounded-md px-3 py-2">
                      Reopened by {close.reopened_by_name} on {close.reopened_at ? formatDate(close.reopened_at) : ''}: {close.reopen_reason}
                    </p>
                  )}
                  <p className="text-sm text-gray-500">
                    Each step must be a different person. Checking needs an accountant, COO or MD; approving needs the COO
                    or MD. Approval locks {monthLabel}: no sales, lodgements, receipts, transfers or expenses dated in it
                    can be added or changed until the month is reopened.
                  </p>
                  <div className="flex flex-wrap gap-2 items-center">
                    {(!close || close.status === 'reopened') && (
                      <Button disabled={busy || !bu?.business_unit_id} onClick={() => act(
                        () => api.post('reports/month-closes/', { business_unit: bu?.business_unit_id, year, month }),
                        'Month prepared',
                      )}>Prepare month</Button>
                    )}
                    {close?.status === 'prepared' && (
                      <Button disabled={busy} onClick={() => act(() => api.post(`reports/month-closes/${close.id}/check/`, {}), 'Month checked')}>
                        Mark checked
                      </Button>
                    )}
                    {close?.status === 'checked' && (
                      <Button disabled={busy} onClick={() => act(() => api.post(`reports/month-closes/${close.id}/approve/`, {}), 'Month approved and locked')}>
                        Approve and lock
                      </Button>
                    )}
                    {close && close.status !== 'reopened' && (
                      <div className="flex gap-2 items-center">
                        <Input
                          aria-label="Reason to reopen"
                          className="w-72"
                          placeholder="Reason to reopen (e.g. late teller)"
                          value={reopenReason}
                          onChange={e => setReopenReason(e.target.value)}
                        />
                        <Button variant="outline" disabled={busy || !reopenReason.trim()} onClick={() => act(
                          () => api.post(`reports/month-closes/${close.id}/reopen/`, { reason: reopenReason.trim() }),
                          'Month reopened',
                        )}>Reopen</Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'good' | 'bad' }) {
  return (
    <div className={`flex justify-between gap-4 py-1.5 text-sm ${strong ? 'border-t border-gray-200 pt-2 font-semibold' : ''}`}>
      <span className="text-gray-600">{label}</span>
      <span className={`tabular-nums ${tone === 'good' ? 'text-[#164E20]' : tone === 'bad' ? 'text-red-600' : 'text-gray-900'}`}>{value}</span>
    </div>
  )
}

function StockTab({ pack, unit, noSales = false, noCounts = false }: { pack: Pack; unit: string; noSales?: boolean; noCounts?: boolean }) {
  const s = pack.stock.summary
  const basis = s.opening_basis === 'physical' ? `physical count on ${s.opening_date ? formatDate(s.opening_date) : ''}`
    : s.opening_basis === 'book' ? `book closing on ${s.opening_date ? formatDate(s.opening_date) : ''}` : 'first day of records'
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <Card className="border-0 shadow-sm ring-1 ring-gray-100">
        <CardHeader className="pb-1"><CardTitle className="text-base">{noCounts ? 'Stock in and out' : 'Inventory reconciliation'}</CardTitle></CardHeader>
        <CardContent>
          <Row label="Opening stock" value={`${formatNumber(s.opening)}${unit}`} />
          <p className="text-[11px] text-gray-400 -mt-1 mb-1">From the {basis}</p>
          <Row label="+ Receipts" value={`${formatNumber(s.receipts)}${unit}`} />
          {s.transit_loss > 0 && <Row label="   of which lost in transit (already excluded)" value={`${formatNumber(s.transit_loss)}${unit}`} />}
          {(s.sold > 0 || !s.transfer_out) && <Row label="− Sales" value={`${formatNumber(s.sold)}${unit}`} />}
          {s.internal_use > 0 && <Row label="   of which company use" value={`${formatNumber(s.internal_use)}${unit}`} />}
          {s.transfer_out > 0 && <Row label="− Loaded onto trucks (to other units)" value={`${formatNumber(s.transfer_out)}${unit}`} />}
          {Number(s.lost_on_loads ?? 0) > 0 && <Row label="− Lost between loading and delivery" value={`${formatNumber(Number(s.lost_on_loads))}${unit}`} />}
          <Row label={noCounts ? '= Closing stock' : '= Closing stock (book)'} value={`${formatNumber(s.book_closing)}${unit}`} strong />
          {noCounts ? (
            <p className="text-[11px] text-gray-400 mt-2">{unit.trim() === 'kg' ? 'The truck is not dipped: its stock is the loads in less the deliveries out.' : 'Loads go from the depot straight onto the trucks, so there is no tank to count.'}</p>
          ) : <>
          <Row label={`Closing stock (physical${s.physical_date ? `, ${formatDate(s.physical_date)}` : ''})`}
               value={s.physical_closing === null ? 'Not counted' : `${formatNumber(s.physical_closing)}${unit}`} />
          <Row label="Overage / (shortage)" value={signed(s.overage, unit)}
               tone={s.overage === null ? undefined : s.overage >= 0 ? 'good' : 'bad'} strong />
          {s.overage_value !== null && (
            <Row label={`Valued at ${formatCurrency(s.unit_cost ?? 0)} cost`} value={formatCurrency(s.overage_value)}
                 tone={s.overage_value >= 0 ? 'good' : 'bad'} />
          )}
          <p className="text-[11px] text-gray-400 mt-2">{s.days_counted} of {s.days} days counted.</p>
          </>}
        </CardContent>
      </Card>
      <Card className="border-0 shadow-sm ring-1 ring-gray-100 lg:col-span-2">
        <CardHeader className="pb-1"><CardTitle className="text-base">Daily stock</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Opening</TableHead>
                <TableHead className="text-right">Receipt</TableHead>
                {!noSales && <TableHead className="text-right">Sales</TableHead>}
                <TableHead className="text-right">Sent out</TableHead>
                <TableHead className="text-right">Book</TableHead>
                {!noCounts && <TableHead className="text-right">Physical</TableHead>}
                {!noCounts && <TableHead className="text-right">Diff</TableHead>}
                {!noCounts && <TableHead className="text-right">Day&apos;s change</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {pack.stock.days.map(d => (
                <TableRow key={d.date}>
                  <TableCell className="text-sm whitespace-nowrap">{formatDate(d.date)}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{formatNumber(d.opening)}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums text-[#164E20]">{d.receipts ? `+${formatNumber(d.receipts)}` : '—'}</TableCell>
                  {!noSales && <TableCell className="text-right text-sm tabular-nums">{d.sold ? formatNumber(d.sold) : '—'}</TableCell>}
                  <TableCell className="text-right text-sm tabular-nums">{d.transfer_out ? formatNumber(d.transfer_out) : '—'}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums font-medium">{formatNumber(d.book_closing)}</TableCell>
                  {!noCounts && <>
                  <TableCell className="text-right text-sm tabular-nums">{d.physical === null ? '—' : formatNumber(d.physical)}</TableCell>
                  <TableCell className={`text-right text-sm tabular-nums ${d.diff !== null && d.diff < 0 ? 'text-red-600' : ''}`}>{signed(d.diff)}</TableCell>
                  <TableCell className={`text-right text-sm tabular-nums ${d.change !== null && d.change < 0 ? 'text-red-600' : ''}`}>{signed(d.change)}</TableCell>
                  </>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function MarginTab({ pack, unit, trading = false }: { pack: Pack; unit: string; trading?: boolean }) {
  const m = pack.margin
  const p = pack.pnl
  const loads = trading && p.transfers_out && Number(p.transfers_out.quantity) > 0 ? p.transfers_out : null
  const lost = trading ? Number(p.batch_losses?.value ?? 0) : 0
  // Trading's customers pay later by transfer: what came in against the month's sales, and what is still owed
  const paid = m.cash.customer_sales - m.cash.still_owed_by_customers
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <Card className="border-0 shadow-sm ring-1 ring-gray-100 lg:col-span-2">
        <CardHeader className="pb-1"><CardTitle className="text-base">Sales by price and cost</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">Sale price</TableHead>
                <TableHead className="text-right">Cost price</TableHead>
                <TableHead className="text-right">Volume</TableHead>
                <TableHead className="text-right">Sales value</TableHead>
                <TableHead className="text-right">Gross margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {m.tiers.map((t, i) => (
                <TableRow key={i}>
                  <TableCell className="text-right text-sm tabular-nums">{formatCurrency(t.unit_price)}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{t.cost_price === null ? <span className="text-amber-600">No cost</span> : formatCurrency(t.cost_price)}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{formatNumber(t.volume)}{unit}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{formatCurrency(t.sales_value)}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums font-medium">{t.gross_margin === null ? '—' : formatCurrency(t.gross_margin)}</TableCell>
                </TableRow>
              ))}
              <TableRow className="font-semibold">
                <TableCell colSpan={2}>Total</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(m.totals.volume)}{unit}</TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrency(m.totals.sales_value)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrency(m.totals.gross_margin)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          {m.totals.uncosted_volume > 0 && (
            <p className="text-xs text-amber-700 mt-2">
              {formatNumber(m.totals.uncosted_volume)}{unit} was sold with no batch cost on record, so it has no margin here.
            </p>
          )}
          {m.internal_use.volume > 0 && (
            <p className="text-xs text-gray-500 mt-2">
              Not in this table: {formatNumber(m.internal_use.volume)}{unit} issued for company use at cost
              ({formatCurrency(m.internal_use.value_at_cost)}), booked as an expense.
            </p>
          )}
        </CardContent>
      </Card>
      <div className="space-y-5">
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-1"><CardTitle className="text-base">{trading ? 'Sales margin' : 'Dealer margin'}</CardTitle></CardHeader>
          <CardContent>
            <Row label={trading ? 'Margin on sales to customers' : 'Gross margin'} value={formatCurrency(m.totals.gross_margin)} />
            {loads?.units.map(u => (
              <Row key={u.to} label={`+ Margin on loads to ${u.to} (${formatNumber(u.quantity)}${unit})`} value={formatCurrency(u.margin)} />
            ))}
            <Row label="− Stock shortages" value={formatCurrency(m.totals.shortage_value)} />
            {lost > 0 && <Row label={`− Batch losses (transit, ${formatNumber(Number(p.batch_losses?.quantity ?? 0))}${unit})`} value={formatCurrency(lost)} />}
            <Row label="= Net margin" value={formatCurrency(m.totals.net_margin + (loads ? Number(loads.margin) : 0) - lost)} strong />
            {trading && <p className="text-[11px] text-gray-400 mt-2">The same figures as the Profit &amp; loss tab, before expenses.</p>}
          </CardContent>
        </Card>
        {trading ? (
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-1"><CardTitle className="text-base">Customers paying</CardTitle></CardHeader>
          <CardContent>
            <Row label="Customer sales" value={formatCurrency(m.cash.customer_sales)} />
            <Row label="− Paid so far" value={formatCurrency(paid)} />
            <Row label="= Still owed for these sales" value={formatCurrency(m.cash.still_owed_by_customers)} strong
                 tone={m.cash.still_owed_by_customers > 0 ? 'bad' : 'good'} />
            {m.cash.inter_unit_sales > 0 && (
              <Row label="Loads to other units, not yet settled" value={formatCurrency(m.cash.inter_unit_unsettled)} />
            )}
            <p className="text-[11px] text-gray-400 mt-2">
              Trading customers pay later by transfer, recorded under Customer Payments, so nothing is lodged on the day.
            </p>
          </CardContent>
        </Card>
        ) : (
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-1"><CardTitle className="text-base">Cash to bank</CardTitle></CardHeader>
          <CardContent>
            <Row label="Customer sales" value={formatCurrency(m.cash.customer_sales)} />
            {(m.cash.accessory_sales ?? 0) > 0 && (
              <Row label="Accessory sales" value={formatCurrency(m.cash.accessory_sales ?? 0)} />
            )}
            <Row label="Banked (lodgements)" value={formatCurrency(m.cash.banked)} />
            <Row label="Under / (over) lodged" value={formatCurrency(-m.cash.difference || 0)} strong
                 tone={-m.cash.difference > 0 ? 'bad' : undefined} />
            <Row label="   still owed by customers" value={formatCurrency(m.cash.still_owed_by_customers)} />
            <Row label="   not explained by credit" value={formatCurrency(-m.cash.unexplained)}
                 tone={Math.abs(m.cash.unexplained) > 0.5 ? 'bad' : 'good'} />
            {m.cash.inter_unit_sales > 0 && (
              <p className="text-[11px] text-gray-400 mt-2">
                Inter-unit sales of {formatCurrency(m.cash.inter_unit_sales)} are settled internally and not expected at the bank
                ({formatCurrency(m.cash.inter_unit_unsettled)} unsettled).
              </p>
            )}
          </CardContent>
        </Card>
        )}
      </div>
    </div>
  )
}

function PnlTab({ pack, monthLabel, unit = ' L', trading = false }: { pack: Pack; monthLabel: string; unit?: string; trading?: boolean }) {
  const p = pack.pnl
  // A trading unit's loads to the peddling unit: a stock transfer, not a sale, so shown on its own
  const loads = p.transfers_out && p.transfers_out.quantity > 0 ? p.transfers_out : null
  return (
    <Card className="border-0 shadow-sm ring-1 ring-gray-100 max-w-xl">
      <CardHeader className="pb-1"><CardTitle className="text-base">Profit and loss, {monthLabel}</CardTitle></CardHeader>
      <CardContent>
        <Row label="Sales" value={formatCurrency(p.revenue)} />
        <Row label="− Cost of sales (FIFO)" value={formatCurrency(p.cost_of_sales)} />
        <Row label={loads ? 'Margin on sales to customers' : 'Dealer gross margin'} value={formatCurrency(p.gross_margin)} strong />
        {loads && <>
          {loads.units.map(u => (
            <div key={u.to}>
              <p className="text-xs font-medium text-gray-500 uppercase mt-3 mb-1">Loads to {u.to} ({formatNumber(u.quantity)} L)</p>
              <Row label="Transfer value" value={formatCurrency(u.revenue)} />
              <Row label="− Cost of the loads (FIFO)" value={formatCurrency(u.cost)} />
              <Row label={`Margin on loads to ${u.to}`} value={formatCurrency(u.margin)} strong />
            </div>
          ))}
          <Row label="Total gross margin" value={formatCurrency(p.total_gross_margin ?? p.gross_margin)} strong />
        </>}
        <Row label="− Stock shortages" value={formatCurrency(p.shortage_value)} />
        {p.batch_losses && Number(p.batch_losses.quantity) > 0 && (
          <>
            <Row label={trading
              ? `− Batch losses (transit, ${formatNumber(Number(p.batch_losses.quantity))}${unit})`
              : `− Lost between loading and delivery (${formatNumber(Number(p.batch_losses.quantity))}${unit})`}
                 value={formatCurrency(Number(p.batch_losses.value))} />
            {Number(p.batch_losses.on_receipt) > 0 && Number(p.batch_losses.on_loads) > 0 && (
              <div className="pl-4 text-xs text-gray-500">
                <div className="flex justify-between py-0.5"><span>Short on arrival from the supplier</span><span className="tabular-nums">{formatCurrency(Number(p.batch_losses.on_receipt))}</span></div>
                <div className="flex justify-between py-0.5"><span>Short on loads to customers</span><span className="tabular-nums">{formatCurrency(Number(p.batch_losses.on_loads))}</span></div>
              </div>
            )}
          </>
        )}
        <p className="text-xs font-medium text-gray-500 uppercase mt-3 mb-1">Expenses</p>
        {p.expenses.map(e => <Row key={e.key + e.label} label={e.label} value={formatCurrency(e.amount)} />)}
        <Row label="Total expenses" value={formatCurrency(p.total_expenses)} strong />
        <Row label="Net profit" value={formatCurrency(p.net_profit)} strong tone={p.net_profit >= 0 ? 'good' : 'bad'} />
        <p className="text-[11px] text-gray-400 mt-3">
          Expenses are approved or paid expenses for this unit dated in the month, including fuel issued to company trucks at cost.
        </p>
      </CardContent>
    </Card>
  )
}
