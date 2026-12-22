'use client'

/**
 * E-invoicing with the Nigeria Revenue Service (MBS): what is still missing before Bayscom can send,
 * the e-invoices and their status (cleared, waiting, rejected), and Bayscom's tax settings.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { AlertTriangle, CheckCircle2, Circle, Loader2, Play, RefreshCw, Search } from 'lucide-react'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { useCan } from '@/lib/permissions'
import { money } from '@/components/finance/LedgerBits'

interface Overview { checks: { key: string; ok: boolean; label: string; detail?: string[] }[]; customers_without_tin: number
  mode: string; counts: Record<string, number> }
interface Row { id: number; number: string; kind: string; channel: string; source_type: string; business_unit: string | null
  buyer_name: string; buyer_tin: string; issue_date: string; subtotal: number; vat: number; total: number; status: string
  status_label: string; problems: string[]; irn: string; attempts: number; corrects: string | null; reason?: string }
interface Detail extends Row { lines: any[]; payload: any; response: any; csid: string; qr_svg: string }
interface Item { key: string; label: string; is_service: boolean; unit: string; classification_code: string; vat_category: string; vat_rate: number }

const STATUS: Record<string, string> = {
  cleared: 'bg-green-50 text-green-700', queued: 'bg-blue-50 text-blue-700', blocked: 'bg-amber-50 text-amber-700',
  rejected: 'bg-red-50 text-red-700', failed: 'bg-red-50 text-red-700',
}
const TABS = [['queue', 'E-invoices'], ['tins', 'Missing TINs'], ['settings', 'Settings'], ['items', 'Items & VAT']] as const

export default function EInvoicingPage() {
  const qc = useQueryClient()
  const { addToast } = useToast()
  const canKeep = useCan()('finance.manage_ledger')
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('queue')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<Detail | null>(null)
  const [crediting, setCrediting] = useState('')
  const [busy, setBusy] = useState(false)

  const { data: ov } = useQuery<Overview>({ queryKey: ['einv-overview'], queryFn: () => api.get('einvoicing/overview/') })
  const { data: list, isLoading } = useQuery<{ count: number; results: Row[] }>({
    queryKey: ['einv-queue', status, search], queryFn: () => api.get('einvoicing/invoices/', { status, search, page_size: 100 }),
  })
  const refresh = () => { qc.invalidateQueries({ queryKey: ['einv-overview'] }); qc.invalidateQueries({ queryKey: ['einv-queue'] }) }

  const runNow = async () => {
    setBusy(true)
    try {
      const r = await api.post<any>('einvoicing/run/')
      addToast({ type: 'success', title: 'E-invoicing run', message: `Built ${r.built}; cleared ${r.cleared}, rejected ${r.rejected}, failed ${r.failed}, missing details ${r.blocked}${r.mode === 'off' ? ' (mode is off: prepared, not sent)' : ''}.` })
      refresh()
    } catch (e) { addToast({ type: 'error', title: 'Not run', message: extractErrorMessage(e) }) } finally { setBusy(false) }
  }
  const openRow = async (id: number) => setOpen(await api.get(`einvoicing/invoices/${id}/`))
  const resend = async (id: number) => {
    try { const r = await api.post<Detail>(`einvoicing/invoices/${id}/resend/`); setOpen(r); refresh()
      addToast({ type: r.status === 'cleared' ? 'success' : 'error', title: r.status_label, message: r.problems.join(' ') || r.irn })
    } catch (e) { addToast({ type: 'error', title: 'Not sent', message: extractErrorMessage(e) }) }
  }
  const creditNote = async () => {
    if (!open) return
    try { const r = await api.post<Detail>(`einvoicing/invoices/${open.id}/credit-note/`, { reason: crediting }); setCrediting(''); setOpen(r); refresh()
      addToast({ type: 'success', title: 'Credit note issued', message: `${r.number}: ${r.status_label}` })
    } catch (e) { addToast({ type: 'error', title: 'Not issued', message: extractErrorMessage(e) }) }
  }

  const ready = ov?.checks.every(c => c.ok)
  return (
    <AppLayout>
      <div className="space-y-5 max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">E-invoicing (NRS)</h1>
            <p className="text-sm text-gray-500">Invoices to businesses are cleared with the Nigeria Revenue Service (MBS) and carry its IRN and QR code; sales to the public are reported.</p>
          </div>
          {canKeep && <Button onClick={runNow} disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Play className="w-4 h-4 mr-2" />}Run now</Button>}
        </div>

        {ov && (
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 bg-white rounded-xl ring-1 ring-gray-200 p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="font-semibold">{ready ? 'Ready to send to NRS' : 'Before e-invoices can be sent'}</p>
                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">Mode: {ov.mode}</span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {ov.checks.map(c => (
                  <div key={c.key} className="flex items-start gap-2 text-sm">
                    {c.ok ? <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 shrink-0" /> : <Circle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />}
                    <span className={c.ok ? 'text-gray-600' : 'text-gray-900'}>{c.label}
                      {!c.ok && c.detail && c.detail.length > 0 && <span className="block text-xs text-gray-500">{c.detail.join(', ')}</span>}</span>
                  </div>
                ))}
                <div className="flex items-start gap-2 text-sm">
                  {ov.customers_without_tin === 0 ? <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5" /> : <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5" />}
                  <span>{ov.customers_without_tin} customer{ov.customers_without_tin === 1 ? '' : 's'} without a TIN <span className="block text-xs text-gray-500">Business customers need one: see the Missing TINs tab. Sales to people without one are reported as B2C.</span></span>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5 grid grid-cols-2 gap-3 content-start">
              {[['cleared', 'Cleared'], ['queued', 'Ready to send'], ['blocked', 'Missing details'], ['rejected', 'Rejected'], ['failed', 'Not sent (retrying)']].map(([k, l]) => (
                <button key={k} onClick={() => { setTab('queue'); setStatus(status === k ? '' : k) }}
                  className={`rounded-lg p-3 text-left ${status === k ? 'ring-2 ring-[#780E20]' : 'bg-gray-50 hover:bg-gray-100'}`}>
                  <p className="text-xs text-gray-500">{l}</p><p className="text-xl font-bold">{(ov.counts[k] || 0).toLocaleString()}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-1 border-b border-gray-200">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${tab === k ? 'border-[#780E20] text-[#780E20]' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>{l}</button>
          ))}
        </div>

        {tab === 'queue' && (
          <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="relative"><Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Number, customer, IRN…" className="h-10 w-72 rounded-lg border border-gray-300 pl-9 pr-3 text-sm" /></div>
              {status && <button onClick={() => setStatus('')} className="text-xs text-[#780E20] underline">Show all</button>}
            </div>
            {isLoading ? <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
              : !list?.results.length ? <p className="py-12 text-center text-sm text-gray-500">No e-invoices yet. They are built for invoices and sales from the go-live date (Settings), each time &quot;Run now&quot; or the hourly run goes.</p>
              : (
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-left text-xs uppercase text-gray-500">
                    <th className="py-2">Number</th><th>Date</th><th>Buyer</th><th>Type</th><th className="text-right">VAT</th><th className="text-right">Total</th><th className="pl-4">Status</th></tr></thead>
                  <tbody>
                    {list.results.map(r => (
                      <tr key={r.id} className="border-b border-gray-100 cursor-pointer hover:bg-gray-50" onClick={() => openRow(r.id)}>
                        <td className="py-2 font-mono text-xs">{r.number}{r.kind === 'credit_note' && <span className="ml-1 rounded bg-purple-50 px-1 text-[10px] text-purple-700">credit note</span>}</td>
                        <td>{r.issue_date}</td>
                        <td>{r.buyer_name}{r.buyer_tin && <span className="block text-[11px] text-gray-400">TIN {r.buyer_tin}</span>}</td>
                        <td className="text-xs uppercase text-gray-500">{r.channel}</td>
                        <td className="text-right tabular-nums">{money(r.vat)}</td>
                        <td className="text-right tabular-nums">{money(r.total, false)}</td>
                        <td className="pl-4"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[r.status]}`}>{r.status_label}</span>
                          {r.problems.length > 0 && <span className="block text-[11px] text-gray-500 max-w-xs truncate">{r.problems[0]}</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
          </div>
        )}

        {tab === 'settings' && <><ConnectionCard canKeep={canKeep} onSaved={refresh} /><SettingsTab canKeep={canKeep} onSaved={refresh} /></>}
        {tab === 'tins' && <MissingTins />}
        {tab === 'items' && <ItemsTab canKeep={canKeep} onSaved={refresh} />}
      </div>

      <Dialog open={!!open} onOpenChange={o => !o && setOpen(null)}>
        <DialogContent className="max-w-2xl">
          {open && (<>
            <DialogHeader>
              <DialogTitle>{open.kind === 'credit_note' ? 'Credit note' : 'E-invoice'} {open.number}</DialogTitle>
              <DialogDescription>{open.buyer_name}{open.buyer_tin ? ` · TIN ${open.buyer_tin}` : ''} · {open.issue_date} · {open.channel.toUpperCase()}</DialogDescription>
            </DialogHeader>
            <div className="px-7 pb-4 space-y-3 text-sm max-h-[60vh] overflow-y-auto">
              <div className="flex items-start gap-4">
                {open.qr_svg && <img src={open.qr_svg} alt="NRS QR code" className="w-28 h-28 border rounded" />}
                <div className="space-y-1">
                  <p><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[open.status]}`}>{open.status_label}</span></p>
                  {open.irn && <p className="font-mono text-xs break-all">IRN {open.irn}</p>}
                  {open.corrects && <p className="text-xs text-gray-500">Corrects {open.corrects}: {open.reason}</p>}
                  {open.problems.map(p => <p key={p} className="text-xs text-amber-700">• {p}</p>)}
                </div>
              </div>
              <table className="w-full text-xs">
                <thead><tr className="border-b text-left text-gray-500"><th className="py-1">Item</th><th>VAT</th><th className="text-right">Net</th><th className="text-right">VAT</th><th className="text-right">Total</th></tr></thead>
                <tbody>{open.lines.map((l, i) => (
                  <tr key={i} className="border-b border-gray-100"><td className="py-1">{l.description}<span className="block text-gray-400">{l.classification_code || 'no code'}</span></td>
                    <td>{l.vat_category || '—'} {l.vat_category === 'standard' ? `${l.vat_rate}%` : ''}</td>
                    <td className="text-right tabular-nums">{money(l.net)}</td><td className="text-right tabular-nums">{money(l.vat)}</td><td className="text-right tabular-nums">{money(l.gross)}</td></tr>
                ))}</tbody>
              </table>
              <details><summary className="cursor-pointer text-xs text-gray-500">Document sent to NRS</summary>
                <pre className="mt-2 max-h-64 overflow-auto rounded bg-gray-50 p-2 text-[10px]">{JSON.stringify(open.payload, null, 2)}</pre></details>
              {open.status === 'cleared' && open.kind === 'invoice' && canKeep && (
                <div className="rounded-lg bg-gray-50 p-3 space-y-2">
                  <p className="text-xs text-gray-600">A cleared invoice cannot be changed. To correct it, issue a credit note (it is cleared with NRS too), then a new invoice.</p>
                  <Input value={crediting} onChange={e => setCrediting(e.target.value)} placeholder="Reason, e.g. wrong rate on one trip" />
                </div>
              )}
            </div>
            <DialogFooter>
              {canKeep && open.status !== 'cleared' && <Button variant="outline" onClick={() => resend(open.id)}><RefreshCw className="w-4 h-4 mr-2" />Check and send again</Button>}
              {canKeep && open.status === 'cleared' && open.kind === 'invoice' && <Button variant="outline" disabled={!crediting.trim()} onClick={creditNote}>Issue credit note</Button>}
              <a href={`/tax-invoice?einvoice=${open.id}`} target="_blank" rel="noreferrer"><Button variant="outline">Print {open.kind === 'credit_note' ? 'credit note' : 'invoice'}</Button></a>
              <Button onClick={() => setOpen(null)}>Close</Button>
            </DialogFooter>
          </>)}
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}

function SettingsTab({ canKeep, onSaved }: { canKeep: boolean; onSaved: () => void }) {
  const { addToast } = useToast()
  const { data } = useQuery<any>({ queryKey: ['einv-profile'], queryFn: () => api.get('einvoicing/profile/') })
  const [f, setF] = useState<any>(null)
  useEffect(() => { if (data) setF(data) }, [data])
  if (!f) return <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
  const field = (k: string, label: string, hint = '') => (
    <div><label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <Input value={f[k] ?? ''} disabled={!canKeep} onChange={e => setF({ ...f, [k]: e.target.value })} />
      {hint && <p className="text-[11px] text-gray-400 mt-0.5">{hint}</p>}</div>)
  const save = async () => {
    try { await api.patch('einvoicing/profile/', f); addToast({ type: 'success', title: 'Saved', message: 'E-invoicing settings' }); onSaved() }
    catch (e) { addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e) }) }
  }
  return (
    <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5 space-y-4 max-w-3xl">
      <div className="grid gap-3 sm:grid-cols-2">
        {field('legal_name', 'Legal name')}
        {field('tin', 'Bayscom TIN', 'As registered with NRS')}
        {field('nrs_business_id', 'NRS business ID', 'Given on MBS onboarding')}
        {field('nrs_service_id', 'NRS service ID', '8 characters, part of every IRN')}
        {field('email', 'Email on invoices')}
        {field('phone', 'Phone on invoices')}
        {field('street', 'Street')}
        {field('city', 'City')}
        {field('state', 'State')}
        {field('postal_code', 'Postal code')}
        <div><label className="block text-xs font-medium text-gray-600 mb-1">Go-live date</label>
          <input type="date" value={f.go_live_date || ''} disabled={!canKeep} onChange={e => setF({ ...f, go_live_date: e.target.value })}
            className="h-10 w-full rounded-lg border border-gray-300 px-2 text-sm" />
          <p className="text-[11px] text-gray-400 mt-0.5">Invoices and sales from this day are e-invoiced</p></div>
        <div><label className="block text-xs font-medium text-gray-600 mb-1">Mode</label>
          <select value={f.mode} disabled={!canKeep} onChange={e => setF({ ...f, mode: e.target.value })} className="h-10 w-full rounded-lg border border-gray-300 px-2 text-sm">
            {(f.modes || []).map(([v, l]: [string, string]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <p className="text-[11px] text-gray-400 mt-0.5">Live needs the access point&apos;s URL and keys on the server</p></div>
      </div>
      {canKeep && <Button onClick={save}>Save settings</Button>}
    </div>
  )
}

function ItemsTab({ canKeep, onSaved }: { canKeep: boolean; onSaved: () => void }) {
  const { addToast } = useToast()
  const { data } = useQuery<{ results: Item[] }>({ queryKey: ['einv-items'], queryFn: () => api.get('einvoicing/items/') })
  const [rows, setRows] = useState<Item[]>([])
  useEffect(() => { if (data) setRows(data.results) }, [data])
  const set = (key: string, patch: Partial<Item>) => setRows(rs => rs.map(r => r.key === key ? { ...r, ...patch } : r))
  const save = async () => {
    try { await api.patch('einvoicing/items/', { items: rows }); addToast({ type: 'success', title: 'Saved', message: 'VAT treatments' }); onSaved() }
    catch (e) { addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e) }) }
  }
  return (
    <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5 space-y-3">
      <p className="text-xs text-gray-500">How each thing Bayscom sells is taxed. Confirm the VAT treatment of each product with your tax adviser. Prices are taken to include any VAT.</p>
      <table className="w-full text-sm">
        <thead><tr className="border-b text-left text-xs uppercase text-gray-500"><th className="py-2">Item</th><th>Classification code</th><th>VAT</th><th>Rate %</th></tr></thead>
        <tbody>{rows.map(r => (
          <tr key={r.key} className="border-b border-gray-100">
            <td className="py-2">{r.label}<span className="block text-[11px] text-gray-400">{r.is_service ? 'service' : 'goods'} · {r.unit}</span></td>
            <td><input value={r.classification_code} disabled={!canKeep} onChange={e => set(r.key, { classification_code: e.target.value })}
              placeholder={r.is_service ? 'service code' : 'HS code, e.g. 2710.19'} className="h-9 w-44 rounded border border-gray-300 px-2 text-sm" /></td>
            <td><select value={r.vat_category} disabled={!canKeep} onChange={e => set(r.key, { vat_category: e.target.value })} className="h-9 rounded border border-gray-300 px-2 text-sm">
              <option value="">Not set</option><option value="standard">Standard-rated</option><option value="zero">Zero-rated</option><option value="exempt">Exempt</option></select></td>
            <td><input type="number" step="0.01" value={r.vat_rate} disabled={!canKeep || r.vat_category !== 'standard'} onChange={e => set(r.key, { vat_rate: Number(e.target.value) })}
              className="h-9 w-20 rounded border border-gray-300 px-2 text-sm" /></td>
          </tr>
        ))}</tbody>
      </table>
      {canKeep && <Button onClick={save}>Save</Button>}
    </div>
  )
}


/** The link to NRS: crypto keys from the MBS portal, the server's API keys (status only), the test, the schedule. */
function ConnectionCard({ canKeep, onSaved }: { canKeep: boolean; onSaved: () => void }) {
  const qc = useQueryClient()
  const { addToast } = useToast()
  const { data } = useQuery<any>({ queryKey: ['einv-profile'], queryFn: () => api.get('einvoicing/profile/') })
  const [busy, setBusy] = useState('')
  if (!data) return null
  const after = () => { qc.invalidateQueries({ queryKey: ['einv-profile'] }); onSaved() }
  const upload = async (file: File) => {
    setBusy('keys')
    try {
      const fd = new FormData(); fd.append('file', file)
      await api.post('einvoicing/crypto-keys/', fd)
      addToast({ type: 'success', title: 'Crypto keys uploaded', message: 'QR stamps will be made with them.' }); after()
    } catch (e) { addToast({ type: 'error', title: 'Not uploaded', message: extractErrorMessage(e) }) } finally { setBusy('') }
  }
  const test = async () => {
    setBusy('test')
    try {
      const r = await api.post<any>('einvoicing/test-connection/')
      addToast({ type: r.connection.ok ? 'success' : 'error', title: r.connection.ok ? 'Connected' : 'Not connected', message: r.connection.message }); after()
    } catch (e) { addToast({ type: 'error', title: 'Test failed', message: extractErrorMessage(e) }) } finally { setBusy('') }
  }
  const Row = ({ ok, label, children }: { ok: boolean; label: string; children?: React.ReactNode }) => (
    <div className="flex items-start gap-2 py-2 border-t border-gray-100 first:border-t-0">
      {ok ? <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 shrink-0" /> : <Circle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />}
      <div className="flex-1 text-sm"><p className="font-medium text-gray-800">{label}</p><div className="text-xs text-gray-500">{children}</div></div>
    </div>
  )
  return (
    <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5 mb-4 max-w-3xl">
      <p className="font-semibold mb-1">Connection to NRS</p>
      <p className="text-xs text-gray-500 mb-3">From the MBS portal (einvoice.nrs.gov.ng): the API keys go on the server (EINVOICE_API_URL, EINVOICE_API_KEY, EINVOICE_API_SECRET); the crypto keys file is uploaded here.</p>
      <Row ok={data.crypto_keys} label="Crypto keys (for the QR stamp)">
        {data.crypto_keys ? `Uploaded ${new Date(data.crypto_keys_uploaded_at).toLocaleString('en-GB')}.` : 'Download them in the MBS portal (Developer settings → crypto keys) and upload the file here.'}
        {canKeep && (
          <label className="ml-2 inline-flex cursor-pointer items-center rounded border border-gray-300 px-2 py-0.5 text-xs text-gray-700 hover:bg-gray-50">
            {busy === 'keys' ? 'Uploading…' : data.crypto_keys ? 'Replace' : 'Upload keys file'}
            <input type="file" accept=".json,.txt" className="hidden" onChange={e => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
        )}
      </Row>
      <Row ok={data.credentials_configured} label="API keys on the server">
        {data.credentials_configured ? `Access point: ${data.access_point_host}` : 'Not set yet: the server needs the access point URL and the API key and secret from the MBS portal.'}
      </Row>
      <Row ok={data.connection.ok} label="Connection test">
        {data.connection.checked_at ? `${data.connection.message} (${new Date(data.connection.checked_at).toLocaleString('en-GB')})` : 'Not tested yet.'}
        {canKeep && <button onClick={test} disabled={busy === 'test'} className="ml-2 rounded border border-gray-300 px-2 py-0.5 text-xs text-gray-700 hover:bg-gray-50">{busy === 'test' ? 'Testing…' : 'Test connection'}</button>}
      </Row>
      <Row ok={data.schedule_minutes > 0} label="Automatic sending">
        {data.schedule_minutes > 0 ? `Every ${data.schedule_minutes} minutes, from the go-live date, while the mode is sandbox or live.` : 'Off on this server; use Run now.'}
      </Row>
    </div>
  )
}

interface NoTin { id: number; name: string; code: string; phone: string; email: string; business_unit: string | null
  sales: number; invoices: number; trips: number; amount: number; last: string | null }

/** Customers who buy from us with no TIN: their invoices go to NRS as sales to the public, so they cannot claim the VAT. */
function MissingTins() {
  const { data, isLoading } = useQuery<{ customers: NoTin[]; missing: number; with_tin: number; amount: number }>({
    queryKey: ['einv-missing-tins'], queryFn: () => api.get('einvoicing/missing-tins/') })
  const [unit, setUnit] = useState('')
  const [q, setQ] = useState('')
  const units = useMemo(() => Array.from(new Set((data?.customers ?? []).map(c => c.business_unit || 'No unit'))).sort(), [data])
  const rows = (data?.customers ?? []).filter(c => (!unit || (c.business_unit || 'No unit') === unit)
    && (!q || `${c.name} ${c.code} ${c.phone}`.toLowerCase().includes(q.toLowerCase())))
  return (
    <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-xs text-gray-500 max-w-2xl">Customers who buy from us but have no TIN on their details, biggest buyers first. Until a TIN is added, their invoices go to NRS as sales to the public and they cannot claim the VAT. Ask each business customer for its TIN and add it on the customer&apos;s page; leave it blank if they have none.</p>
        {data && <p className="text-sm text-gray-700"><span className="font-semibold">{data.missing}</span> without a TIN · <span className="font-semibold">{data.with_tin}</span> with one</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative"><Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Customer, code, phone…" className="h-10 w-64 rounded-lg border border-gray-300 pl-9 pr-3 text-sm" /></div>
        <select value={unit} onChange={e => setUnit(e.target.value)} className="h-10 rounded-lg border border-gray-300 px-2 text-sm">
          <option value="">All units</option>{units.map(u => <option key={u} value={u}>{u}</option>)}</select>
      </div>
      {isLoading ? <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
        : !rows.length ? <p className="py-12 text-center text-sm text-gray-500">{data?.missing ? 'No customer matches.' : 'Every customer who buys from us has a TIN.'}</p>
        : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-gray-500">
                <th className="py-2">Customer</th><th>Unit</th><th className="text-right">Sales</th><th className="text-right">Bought (₦)</th><th className="pl-4">Last</th><th>Contact</th><th /></tr></thead>
              <tbody>{rows.map(c => (
                <tr key={c.id} className="border-b border-gray-100">
                  <td className="py-2">{c.name}<span className="block text-[11px] text-gray-400">{c.code}</span></td>
                  <td className="text-xs text-gray-600">{c.business_unit || '—'}</td>
                  <td className="text-right tabular-nums text-xs text-gray-600">
                    {[c.sales && `${c.sales} sales`, c.invoices && `${c.invoices} invoices`, c.trips && `${c.trips} haulage trips`].filter(Boolean).join(' · ')}</td>
                  <td className="text-right tabular-nums">{money(c.amount)}</td>
                  <td className="pl-4 text-xs text-gray-600">{c.last || '—'}</td>
                  <td className="text-xs text-gray-600">{c.phone || c.email || '—'}</td>
                  <td className="text-right"><Link href={`/customers/${c.id}`} className="text-xs font-medium text-[#780E20] hover:underline">Add TIN</Link></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
    </div>
  )
}
