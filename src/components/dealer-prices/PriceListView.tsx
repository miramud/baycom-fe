'use client'

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, History, Loader2, Pencil, Plus, Tag } from 'lucide-react'
import { format, startOfMonth } from 'date-fns'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { CustomerSelect, type CustomerOption } from '@/components/ui/CustomerSelect'
import { useToast } from '@/components/ui/Toast'
import { extractErrorMessage } from '@/lib/errorUtils'
import dealerPriceApi, { type DealerSaleFlag, type PriceList, type PriceListRow } from '@/lib/dealer-price-api'

const n = (v: string | number | null | undefined) => Number(v ?? 0)
const money = (v: string | number | null | undefined) => `₦${n(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const today = () => format(new Date(), 'yyyy-MM-dd')

/** The words a price list uses for the people it prices: dealers in LPG Trading, units at the depot. */
export interface PriceListWords {
  /** Singular, lower case: "dealer", "unit". */
  party: string
  /** Column heading: "Dealer", "Unit". */
  heading: string
  /** Search box placeholder. */
  search: string
}

const DEALER_WORDS: PriceListWords = { party: 'dealer', heading: 'Dealer', search: 'Search dealer...' }

function SetPriceDialog({ open, list, row, customers, words, onClose, onDone }: {
  open: boolean
  list: PriceList
  row: PriceListRow | null            // null → choose a customer (or the default)
  customers: CustomerOption[]
  words: PriceListWords
  onClose: () => void
  onDone: () => void
}) {
  const { addToast } = useToast()
  const [customerName, setCustomerName] = useState('')
  const [customerId, setCustomerId] = useState<number | null>(null)
  const [isDefault, setIsDefault] = useState(false)
  const [form, setForm] = useState({ price: '', effective_from: today(), reason: '', note: '' })
  useEffect(() => {
    if (!open) return
    setIsDefault(row ? row.customer === null : false)
    setCustomerId(row?.customer ?? null)
    setCustomerName(row?.customer ? row.customer_name : '')
    setForm({ price: row?.current ? String(n(row.current.price)) : '', effective_from: today(), reason: '', note: '' })
  }, [open, row])

  const cost = list.cost !== null ? n(list.cost) : null
  const price = n(form.price)
  const below = cost !== null && price > 0 && price < cost
  const submit = useMutation({
    mutationFn: () => dealerPriceApi.setPrice({
      business_unit: list.business_unit, product: list.product, customer: isDefault ? null : customerId,
      price_per_unit: form.price, effective_from: form.effective_from,
      below_cost_reason: below ? form.reason.trim() : '', note: form.note,
    }),
    onSuccess: () => { onDone(); onClose() },
    onError: (e: any) => addToast({ type: 'error', title: 'Could not set the price', message: extractErrorMessage(e, 'Please try again.') }),
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{row ? `New price: ${row.customer_name}` : `Set a ${words.party} price`}</DialogTitle>
          <DialogDescription>
            A new version from the date you choose; earlier prices stay in the history. Sales already entered keep their price.
          </DialogDescription>
        </DialogHeader>
        <div className="px-7 pb-4 space-y-4">
          {!row && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
                Default price ({words.party}s without their own)
              </label>
              {!isDefault && (
                <CustomerSelect customers={customers} value={customerName}
                  onChange={(name) => { setCustomerName(name); setCustomerId(customers.find((c) => c.name === name)?.id ?? null) }}
                  onCreateNew={async () => null} placeholder={words.search} />
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Price per kg (₦) *</label>
              <Input type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Effective from *</label>
              <Input type="date" value={form.effective_from} onChange={(e) => setForm({ ...form, effective_from: e.target.value })} />
            </div>
          </div>
          {cost !== null && price > 0 && (
            <p className={`text-sm rounded-lg px-3 py-2 ${below ? 'bg-amber-50 text-amber-800' : 'bg-gray-50 text-gray-600'}`}>
              Current FIFO cost {money(cost)}: {below ? `${money(cost - price)} loss per kg. A reason is required, and the price goes on the below-cost report.` : `margin ${money(price - cost)} per kg.`}
            </p>
          )}
          {below && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reason for pricing below cost *</label>
              <Textarea rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="e.g. clearing aged stock, volume deal" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Optional" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={submit.isPending}>Cancel</Button>
          <Button onClick={() => submit.mutate()} loading={submit.isPending}
            disabled={price <= 0 || !form.effective_from || (!isDefault && !customerId) || (below && !form.reason.trim())}>
            Save price
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function HistoryDialog({ row, list, onClose }: { row: PriceListRow | null; list: PriceList; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ['dealer-price-history', list.business_unit, list.product, row?.customer],
    queryFn: () => dealerPriceApi.history({ business_unit: list.business_unit, product: list.product, customer: row?.customer }),
    enabled: !!row,
  })
  return (
    <Dialog open={!!row} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><History className="w-5 h-5" /> Price history: {row?.customer_name}</DialogTitle>
          <DialogDescription>Every price ever set, newest first.</DialogDescription>
        </DialogHeader>
        <div className="px-7 pb-7">
          {isLoading ? <Loader2 className="w-5 h-5 animate-spin text-gray-400" /> : (data?.results ?? []).length === 0 ? (
            <p className="text-sm text-gray-500">No price set yet.</p>
          ) : (
            <table className="min-w-full text-sm divide-y divide-gray-100">
              <thead><tr className="text-xs text-gray-500 uppercase"><th className="py-2 text-left">From</th><th className="py-2 text-right">Price</th>
                <th className="py-2 text-right">Cost then</th><th className="py-2 text-left pl-4">Set by</th><th className="py-2 text-left">Reason / note</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {(data?.results ?? []).map((v) => (
                  <tr key={v.id}>
                    <td className="py-2">{v.effective_from}</td>
                    <td className={`py-2 text-right tabular-nums ${v.is_below_cost ? 'text-red-700 font-medium' : ''}`}>{money(v.price_per_unit)}</td>
                    <td className="py-2 text-right tabular-nums text-gray-500">{v.cost_at_setting ? money(v.cost_at_setting) : '—'}</td>
                    <td className="py-2 pl-4">{v.set_by ?? '—'}<div className="text-xs text-gray-400">{new Date(v.created_at).toLocaleString()}</div></td>
                    <td className="py-2 text-gray-600">{v.below_cost_reason || v.note || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function FlagTable({ rows, kind, words }: { rows: DealerSaleFlag[]; kind: 'below_cost' | 'credit'; words: PriceListWords }) {
  if (rows.length === 0) return <p className="px-5 py-8 text-sm text-gray-500 text-center">Nothing in this period.</p>
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-100 text-sm">
        <thead className="bg-gray-50">
          <tr className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            <th className="px-3 py-2 text-left">Date</th><th className="px-3 py-2 text-left">{words.heading}</th>
            {kind === 'below_cost' ? <>
              <th className="px-3 py-2 text-left">What</th><th className="px-3 py-2 text-right">Price</th><th className="px-3 py-2 text-right">Cost</th>
              <th className="px-3 py-2 text-right">Loss / kg</th><th className="px-3 py-2 text-right">Qty</th><th className="px-3 py-2 text-left">Reason</th>
            </> : <>
              <th className="px-3 py-2 text-right">Qty</th><th className="px-3 py-2 text-right">Price</th>
              <th className="px-3 py-2 text-right">Owed after</th><th className="px-3 py-2 text-right">Limit</th>
            </>}
            <th className="px-3 py-2 text-left">By</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((f) => (
            <tr key={f.id}>
              <td className="px-3 py-2">{f.date}</td>
              <td className="px-3 py-2 font-medium">{f.customer_name}</td>
              {kind === 'below_cost' ? <>
                <td className="px-3 py-2">{f.kind === 'price_below_cost' ? 'Price set' : 'Sale'}</td>
                <td className="px-3 py-2 text-right tabular-nums">{money(f.price)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{money(f.cost)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-red-700">{money(f.loss_per_unit)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{f.quantity ? n(f.quantity).toLocaleString() : '—'}</td>
                <td className="px-3 py-2 text-gray-600">{f.reason}</td>
              </> : <>
                <td className="px-3 py-2 text-right tabular-nums">{n(f.quantity).toLocaleString()}</td>
                <td className="px-3 py-2 text-right tabular-nums">{money(f.price)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-red-700">{money(f.balance_after)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{money(f.credit_limit)}</td>
              </>}
              <td className="px-3 py-2 text-gray-500">{f.recorded_by ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * A unit's price list: the default and each customer's own price per kg, the
 * history of every price, and the below-cost / over-credit-limit reports.
 * LPG Trading uses it for its dealers; the Kuchikau depot for its units.
 */
export function PriceListView({ activity, title, intro, customers, words = DEALER_WORDS, showUnpriced = false }: {
  /** The priced unit's activity type, e.g. `lpg_trading` or `lpg_mega`. */
  activity: string
  title: string
  intro: React.ReactNode
  /** Who can be given a price. */
  customers: CustomerOption[]
  words?: PriceListWords
  /** List every customer, including those with no price of their own yet. */
  showUnpriced?: boolean
}) {
  const queryClient = useQueryClient()
  const [setting, setSetting] = useState<{ row: PriceListRow | null } | null>(null)
  const [history, setHistory] = useState<PriceListRow | null>(null)
  const [tab, setTab] = useState<'below_cost' | 'credit'>('below_cost')
  const [range, setRange] = useState({ date_from: format(startOfMonth(new Date()), 'yyyy-MM-dd'), date_to: today() })

  const listQ = useQuery({ queryKey: ['dealer-price-list', activity], queryFn: () => dealerPriceApi.priceList(activity) })
  const list = listQ.data
  const flagsQ = useQuery({
    queryKey: ['dealer-flags', activity, tab, range],
    queryFn: () => dealerPriceApi.flags({
      activity_type: activity, kind: tab === 'below_cost' ? 'price_below_cost,sale_below_cost' : 'over_credit_limit', ...range,
    }),
  })
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['dealer-price-list'] })
    queryClient.invalidateQueries({ queryKey: ['dealer-price-history'] })
    queryClient.invalidateQueries({ queryKey: ['dealer-flags'] })
    queryClient.invalidateQueries({ queryKey: ['dealer-price-resolve'] })
  }

  const rows = useMemo<PriceListRow[]>(() => {
    const priced = list?.rows ?? []
    if (!showUnpriced) return priced
    const have = new Set(priced.map((r) => r.customer))
    const unpriced = customers.filter((c) => !have.has(c.id)).map((c) => ({
      customer: c.id, customer_name: c.name, current: null, upcoming: null, versions: 0,
    }))
    return [...priced, ...unpriced]
  }, [list, customers, showUnpriced])
  const defaultRow = rows.find((r) => r.customer === null)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2"><Tag className="w-7 h-7 text-[#780E20]" /> {title}</h1>
          <p className="text-gray-600 mt-1 max-w-3xl">{intro}</p>
        </div>
        <Button onClick={() => setSetting({ row: null })} disabled={!list}><Plus className="w-4 h-4 mr-2" /> Set a price</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Price list</h2>
            {list?.cost && <span className="text-sm text-gray-500">Current FIFO cost <span className="font-medium text-gray-900">{money(list.cost)}</span> per kg</span>}
          </div>
          {listQ.isLoading || !list ? (
            <div className="flex items-center justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-[#780E20]" /></div>
          ) : rows.length === 0 ? (
            <p className="px-5 py-10 text-sm text-gray-500 text-center">No prices yet. Start with the default {words.party} price.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100 text-sm">
                <thead className="bg-gray-50">
                  <tr className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    <th className="px-3 py-2 text-left">{words.heading}</th><th className="px-3 py-2 text-right">Price / kg</th>
                    <th className="px-3 py-2 text-left">Since</th><th className="px-3 py-2 text-right">Margin / kg</th>
                    <th className="px-3 py-2 text-left">Scheduled</th><th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((row) => (
                    <tr key={row.customer ?? 'default'} className={row.customer === null ? 'bg-gray-50/60' : ''}>
                      <td className="px-3 py-2 font-medium text-gray-900">{row.customer_name}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {row.current ? money(row.current.price) : row.customer !== null && defaultRow?.current
                          ? <span className="text-gray-500">Default ({money(defaultRow.current.price)})</span>
                          : row.versions === 0 ? <span className="text-amber-700">No price</span> : '—'}
                      </td>
                      <td className="px-3 py-2">{row.current?.effective_from ?? '—'}</td>
                      <td className={`px-3 py-2 text-right tabular-nums ${row.current?.below_cost ? 'text-red-700 font-medium' : ''}`}>
                        {row.current?.margin !== undefined && row.current?.margin !== null ? money(row.current.margin) : '—'}
                        {row.current?.below_cost && <Badge className="ml-2 bg-red-600">Below cost</Badge>}
                      </td>
                      <td className="px-3 py-2">{row.upcoming ? `${money(row.upcoming.price)} from ${row.upcoming.effective_from}` : '—'}</td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => setSetting({ row })}><Pencil className="w-4 h-4 mr-1" />New price</Button>
                          <Button size="sm" variant="ghost" title="History" onClick={() => setHistory(row)}><History className="w-4 h-4" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-end justify-between gap-3 px-5 py-3 border-b border-gray-100">
            <div className="flex gap-1">
              {([['below_cost', 'Below-cost prices and sales'], ['credit', 'Sales over credit limit']] as const).map(([key, label]) => (
                <button key={key} onClick={() => setTab(key)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm ${tab === key ? 'bg-[#780E20] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                  <AlertTriangle className="w-4 h-4" />{label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input type="date" value={range.date_from} max={range.date_to} onChange={(e) => setRange({ ...range, date_from: e.target.value })} />
              <Input type="date" value={range.date_to} onChange={(e) => setRange({ ...range, date_to: e.target.value })} />
            </div>
          </div>
          {flagsQ.isLoading ? (
            <div className="flex items-center justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-[#780E20]" /></div>
          ) : <FlagTable rows={flagsQ.data?.results ?? []} kind={tab} words={words} />}
        </CardContent>
      </Card>

      {list && (
        <>
          <SetPriceDialog open={!!setting} list={list} row={setting?.row ?? null} customers={customers} words={words}
            onClose={() => setSetting(null)} onDone={refresh} />
          <HistoryDialog row={history} list={list} onClose={() => setHistory(null)} />
        </>
      )}
    </div>
  )
}
