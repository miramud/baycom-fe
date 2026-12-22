'use client'

/**
 * PREVIEW of the simplified memo form, for the owner to try before the real form is rebuilt.
 * Nothing here is saved: it shows the three sections, the three cost choices and how each maps
 * to today's memo types (procurement, expense/activity, imprest).
 */
import { useMemo, useState } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { formatCurrency } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { ChevronDown, ChevronRight, Paperclip, Plus, ShoppingCart, Wallet, HandCoins, Trash2, Info } from 'lucide-react'

type Kind = 'supplier' | 'spending' | 'float'
interface Line { what: string; qty: string; unit: string; price: string; receipt: string }

const KINDS: { key: Kind; title: string; sub: string; icon: any; becomes: string }[] = [
  { key: 'supplier', title: 'Buying from a supplier', sub: 'Gas, diesel, parts, anything a supplier delivers', icon: ShoppingCart,
    becomes: 'A procurement memo. On approval a purchase order goes to the supplier, and the unit receives the goods against it.' },
  { key: 'spending', title: 'Our own spending', sub: 'Trip costs, repairs, fuel, admin, an activity', icon: Wallet,
    becomes: 'An expense memo. On approval Finance raises the payment voucher; the lines become the unit’s expenses.' },
  { key: 'float', title: 'A float to account for later', sub: 'Cash given now, spent, then retired with receipts', icon: HandCoins,
    becomes: 'An imprest. On approval Finance pays the float; the holder retires it later with what was spent.' },
]

// What the "What" box finds by itself: stock products, catalogue items, or plain words
const SUGGEST = ['LPG', 'AGO (Diesel)', 'PMS (Petrol)', 'Tyre 315/80R22.5', 'Engine oil 20W-50 (drum)', 'Brake pads (set)',
  'Fuelling for trip', 'Driver feeding', 'Admin charges', 'Toll and levies', 'Printing and stationery']
const SUPPLIERS = ['RANO', 'ZEN GAS LTD', 'NNPC Retail', 'Total Energies']

const blank = (): Line => ({ what: '', qty: '', unit: '', price: '', receipt: '' })

export default function MemoNewDesignPreview() {
  const user = useAuthStore((s) => s.user) as any
  const units: { id: number; name: string }[] = user?.accessible_business_units_details ?? []
  const [unit, setUnit] = useState(units[0]?.name ?? 'Kuchikau')
  const [kind, setKind] = useState<Kind>('supplier')
  const [title, setTitle] = useState('LPG bulk for Kuchikau, one RANO truck')
  const [body, setBody] = useState(
    'Kuchikau is down to its last few kg and LPG Peddling needs to load this week. We request approval to buy one truck ' +
    '(about 24,650 kg) from RANO at ₦1,200 per kg, ₦29,580,000 in all.')
  const [supplier, setSupplier] = useState('RANO')
  const [lines, setLines] = useState<Line[]>([{ what: 'LPG', qty: '24650', unit: 'kg', price: '1200', receipt: '' }])
  const [floatAmount, setFloatAmount] = useState('500000')
  const [showDelivery, setShowDelivery] = useState(false)
  const [sent, setSent] = useState<string | null>(null)

  const total = useMemo(() => kind === 'float' ? Number(floatAmount || 0)
    : lines.reduce((s, l) => s + Number(l.qty || 0) * Number(l.price || 0), 0), [kind, lines, floatAmount])
  const set = (i: number, patch: Partial<Line>) => setLines(ls => ls.map((l, j) => j === i ? { ...l, ...patch } : l))
  const pick = (k: Kind) => {
    setKind(k); setSent(null)
    if (k === 'spending' && lines[0]?.what === 'LPG') {
      setTitle('Trip costs, Kano run, 18 Dec')
      setBody('The Kano run on 18 December needs fuelling, feeding for the driver and the admin charges at the depot. We request ₦265,000 to cover them.')
      setLines([{ what: 'Fuelling for trip', qty: '1', unit: '', price: '200000', receipt: '' },
                { what: 'Driver feeding', qty: '3', unit: 'days', price: '15000', receipt: '' },
                { what: 'Admin charges', qty: '1', unit: '', price: '20000', receipt: '' }])
    }
    if (k === 'float') {
      setTitle('Imprest for truck repairs, January 2027')
      setBody('Monthly float for small truck repairs, papers and running costs in January. It will be retired with receipts at month end.')
    }
    if (k === 'supplier' && lines[0]?.what !== 'LPG') {
      setTitle('LPG bulk for Kuchikau, one RANO truck')
      setBody('Kuchikau is down to its last few kg and LPG Peddling needs to load this week. We request approval to buy one truck (about 24,650 kg) from RANO at ₦1,200 per kg, ₦29,580,000 in all.')
      setLines([{ what: 'LPG', qty: '24650', unit: 'kg', price: '1200', receipt: '' }])
    }
  }
  const k = KINDS.find(x => x.key === kind)!
  const section = 'flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3'
  const num = 'w-6 h-6 rounded-full bg-[#780E20] text-white text-xs flex items-center justify-center'

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
          <Info className="w-4 h-4 shrink-0" /> Preview of the simplified memo form. Nothing on this page is saved.
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">New memo</h1>
            <p className="text-sm text-gray-500">Three short steps. The PDF, review, approval and payment voucher stay as they are.</p>
          </div>
          <label className="text-sm text-gray-600">For
            <select value={unit} onChange={e => setUnit(e.target.value)}
                    className="ml-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium">
              {(units.length ? units.map(u => u.name) : ['Kuchikau', 'AGO Peddling', 'Logistics', 'Head office']).map(n => <option key={n}>{n}</option>)}
            </select>
          </label>
        </div>

        {/* 1 — the letter, written once */}
        <Card><CardContent className="p-5 space-y-3">
          <p className={section}><span className={num}>1</span>What do you need?</p>
          <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" />
          <Textarea rows={4} value={body} onChange={e => setBody(e.target.value)}
                    placeholder="The memo in your own words: what is needed, why, and the request to release the amount." />
          <p className="text-xs text-gray-400">Written once. This is the letter the reviewer and approver read and the one printed on the memo PDF.</p>
        </CardContent></Card>

        {/* 2 — the cost: one choice decides the type */}
        <Card><CardContent className="p-5 space-y-4">
          <p className={section}><span className={num}>2</span>The cost</p>
          <div className="grid sm:grid-cols-3 gap-3">
            {KINDS.map(o => (
              <button key={o.key} onClick={() => pick(o.key)}
                      className={`text-left rounded-xl border p-3 transition ${kind === o.key ? 'border-[#780E20] bg-[#780E20]/5 ring-1 ring-[#780E20]' : 'border-gray-200 hover:border-gray-300'}`}>
                <o.icon className={`w-5 h-5 mb-1.5 ${kind === o.key ? 'text-[#780E20]' : 'text-gray-400'}`} />
                <p className="text-sm font-semibold text-gray-900">{o.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{o.sub}</p>
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2"><b>This becomes:</b> {k.becomes}</p>

          {kind === 'supplier' && (
            <label className="block text-sm font-medium text-gray-700">Supplier
              <select value={supplier} onChange={e => setSupplier(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
                {SUPPLIERS.map(s => <option key={s}>{s}</option>)}
              </select>
              <span className="text-xs font-normal text-gray-400">Bank details come from the supplier’s record in Supplier Management, never typed on a memo.</span>
            </label>
          )}

          {kind === 'float' ? (
            <label className="block text-sm font-medium text-gray-700">Float requested (₦)
              <Input type="number" value={floatAmount} onChange={e => setFloatAmount(e.target.value)} className="mt-1 max-w-xs" />
            </label>
          ) : (
            <div className="overflow-x-auto">
              <datalist id="what-list">{SUGGEST.map(s => <option key={s} value={s} />)}</datalist>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-gray-500">
                  <th className="pb-2 font-medium">What</th><th className="pb-2 font-medium w-24">Qty</th>
                  <th className="pb-2 font-medium w-32">Price (₦)</th>
                  {kind === 'spending' && <th className="pb-2 font-medium w-28">Receipt no.</th>}
                  <th className="pb-2 font-medium text-right w-36">Amount</th><th className="w-8" /></tr></thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="py-2 pr-2"><Input list="what-list" value={l.what} onChange={e => set(i, { what: e.target.value })} placeholder="Product, item or describe it" /></td>
                      <td className="py-2 pr-2"><Input type="number" value={l.qty} onChange={e => set(i, { qty: e.target.value })} /></td>
                      <td className="py-2 pr-2"><Input type="number" value={l.price} onChange={e => set(i, { price: e.target.value })} /></td>
                      {kind === 'spending' && <td className="py-2 pr-2"><Input value={l.receipt} onChange={e => set(i, { receipt: e.target.value })} placeholder="Optional" /></td>}
                      <td className="py-2 text-right tabular-nums font-medium">{formatCurrency(Number(l.qty || 0) * Number(l.price || 0))}</td>
                      <td className="py-2 pl-2">{lines.length > 1 && (
                        <button onClick={() => setLines(ls => ls.filter((_, j) => j !== i))} aria-label="Remove line" className="text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button onClick={() => setLines(ls => [...ls, blank()])} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-[#780E20] hover:underline">
                <Plus className="w-4 h-4" /> Add a line</button>
              <p className="text-xs text-gray-400 mt-1">One table for every memo. The “What” box finds stock products and catalogue items by itself, or takes plain words.</p>
            </div>
          )}
          <div className="flex justify-end border-t border-gray-100 pt-3">
            <span className="text-sm text-gray-500 mr-3">Total</span>
            <span className="text-lg font-bold text-[#780E20] tabular-nums">{formatCurrency(total)}</span>
          </div>
        </CardContent></Card>

        {/* 3 — attachments, details folded away */}
        <Card><CardContent className="p-5 space-y-3">
          <p className={section}><span className={num}>3</span>Attach the quote or invoice</p>
          <button className="inline-flex items-center gap-2 rounded-lg border border-dashed border-gray-300 px-4 py-3 text-sm text-gray-600 hover:border-[#780E20]">
            <Paperclip className="w-4 h-4" /> Upload a file (PDF or photo)</button>
          {kind === 'supplier' && (
            <div>
              <button onClick={() => setShowDelivery(v => !v)} className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
                {showDelivery ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />} Delivery details (optional)</button>
              {showDelivery && (
                <div className="grid sm:grid-cols-2 gap-3 mt-2">
                  <Input placeholder={`Deliver to (default: ${unit})`} />
                  <Input type="date" />
                </div>
              )}
            </div>
          )}
        </CardContent></Card>

        {sent && <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 ring-1 ring-green-200">{sent}</p>}
        <div className="flex justify-end gap-3 pb-8">
          <Button variant="outline" onClick={() => setSent('Preview: this would save a draft you can finish later.')}>Save draft</Button>
          <Button onClick={() => setSent(`Preview: this would send “${title}” (${formatCurrency(total)}) straight to the reviewer, in one step.`)}>
            Send for review</Button>
        </div>
      </div>
    </AppLayout>
  )
}
