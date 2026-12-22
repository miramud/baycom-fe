'use client'

/**
 * Opening balances from Sage: for each unit, upload its trial balance at 31 December 2026, match
 * any Sage code the ERP does not know yet (remembered for next time), check it balances, post.
 */
import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { AlertTriangle, CheckCircle2, Circle, FileUp, Loader2 } from 'lucide-react'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { UnitPicker, money } from '@/components/finance/LedgerBits'

interface Status { cutover: string; units: { business_unit: number; name: string; opened: boolean; entry_number: string | null; total: number; banks: number }[] }
interface PRow { sage_code: string; sage_name: string; debit: number; credit: number; account_id: number | null; account: string | null; matched_by: string }
interface Preview { business_unit: { id: number; name: string }; rows: PRow[]; total_debit: number; total_credit: number
  balanced: boolean; unmatched: number; skipped: string[]; already_opened: { entry_number: string } | null }
interface Acc { id: number; code: string; name: string }

export default function OpeningBalancesPage() {
  const qc = useQueryClient()
  const { addToast } = useToast()
  const { data: status } = useQuery<Status>({ queryKey: ['opening-status'], queryFn: () => api.get('finance/opening-balances/') })
  const { data: chart } = useQuery<{ sections: { heading: string; accounts: Acc[] }[] }>({ queryKey: ['ledger-chart'], queryFn: () => api.get('finance/ledger/chart/') })
  const accounts = useMemo(() => (chart?.sections || []).flatMap(s => s.accounts.map(a => ({ ...a, group: s.heading }))), [chart])

  const [unit, setUnit] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [busy, setBusy] = useState(false)

  const send = async (path: string, extra: Record<string, string> = {}) => {
    const fd = new FormData()
    fd.append('business_unit', unit)
    if (file) fd.append('file', file)
    Object.entries(extra).forEach(([k, v]) => fd.append(k, v))
    return api.post<any>(path, fd)
  }
  const read = async () => {
    setBusy(true)
    try { setPreview(await send('finance/opening-balances/preview/')) }
    catch (e) { addToast({ type: 'error', title: 'Could not read the file', message: extractErrorMessage(e) }) }
    finally { setBusy(false) }
  }
  const matchCode = async (r: PRow, accountId: string, allUnits: boolean) => {
    try {
      await api.post('finance/opening-balances/match/', { sage_code: r.sage_code, sage_name: r.sage_name, account_id: accountId,
        business_unit: unit, all_units: allUnits ? 'true' : 'false' })
      await read()
    } catch (e) { addToast({ type: 'error', title: 'Not saved', message: extractErrorMessage(e) }) }
  }
  const post = async () => {
    setBusy(true)
    try {
      const r = await send('finance/opening-balances/post/', preview?.already_opened ? { replace: 'true' } : {})
      addToast({ type: 'success', title: 'Opening balances posted', message: `${r.business_unit}: ${r.entry_number}` })
      setPreview(null); setFile(null)
      qc.invalidateQueries({ queryKey: ['opening-status'] })
    } catch (e) { addToast({ type: 'error', title: 'Not posted', message: extractErrorMessage(e) }) }
    finally { setBusy(false) }
  }

  return (
    <AppLayout>
      <div className="space-y-5 max-w-5xl">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Opening Balances from Sage</h1>
          <p className="text-sm text-gray-500">Each unit&apos;s Sage trial balance at 31 December 2026 becomes its opening position in the ERP.</p>
        </div>

        <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5">
          <p className="font-semibold mb-3">Units</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(status?.units || []).map(u => (
              <button key={u.business_unit} onClick={() => { setUnit(String(u.business_unit)); setPreview(null) }}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm ${String(u.business_unit) === unit ? 'border-[#780E20] bg-[#780E20]/5' : 'border-gray-200 hover:bg-gray-50'}`}>
                {u.opened ? <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" /> : <Circle className="w-4 h-4 text-gray-300 shrink-0" />}
                <span className="flex-1">{u.name}</span>
                <span className="text-xs text-gray-400">{u.opened ? u.entry_number : `${u.banks} bank${u.banks === 1 ? '' : 's'}`}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5 space-y-3">
          <p className="font-semibold">Upload a unit&apos;s trial balance</p>
          <div className="flex flex-wrap items-center gap-2">
            <UnitPicker value={unit} onChange={v => { setUnit(v); setPreview(null) }} allowAll={false} />
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-gray-300 px-3 text-sm hover:bg-gray-50">
              <FileUp className="w-4 h-4" />{file ? file.name : 'Choose the Sage export (CSV or Excel)'}
              <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={e => { setFile(e.target.files?.[0] || null); setPreview(null) }} />
            </label>
            <Button disabled={!unit || !file || busy} onClick={read}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Read it'}</Button>
          </div>
          <p className="text-xs text-gray-500">From Sage, export the unit&apos;s trial balance at 31/12/2026 with its account code (N/C), name, debit and credit.
            Bank balances: match each bank&apos;s Sage code to the unit&apos;s bank account (register it first under Bank Accounts).</p>
        </div>

        {preview && (
          <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-semibold flex-1">{preview.business_unit.name}: {preview.rows.length} accounts</p>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${preview.balanced ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                {preview.balanced ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                Debits {money(preview.total_debit, false)} · Credits {money(preview.total_credit, false)}
              </span>
              {preview.unmatched > 0 && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">{preview.unmatched} to match</span>}
            </div>
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-gray-500">
                <th className="py-2">Sage account</th><th className="text-right">Debit</th><th className="text-right">Credit</th><th className="pl-4">ERP account</th></tr></thead>
              <tbody>
                {preview.rows.map(r => (
                  <tr key={r.sage_code} className={`border-b border-gray-100 ${!r.account_id ? 'bg-amber-50/50' : ''}`}>
                    <td className="py-1.5"><span className="font-mono text-xs text-gray-500 mr-2">{r.sage_code}</span>{r.sage_name}</td>
                    <td className="text-right tabular-nums">{money(r.debit)}</td>
                    <td className="text-right tabular-nums">{money(r.credit)}</td>
                    <td className="pl-4 py-1">
                      <select value={r.account_id ?? ''} onChange={e => e.target.value && matchCode(r, e.target.value, !accounts.find(a => String(a.id) === e.target.value)?.code.startsWith('1420-'))}
                        className="w-full max-w-sm rounded border border-gray-300 px-2 py-1 text-xs">
                        <option value="">Match to…</option>
                        {accounts.map(a => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                      </select>
                      {r.matched_by && <span className="ml-2 text-[10px] text-gray-400">{r.matched_by}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {preview.skipped.length > 0 && <p className="text-xs text-gray-400">Skipped (not accounts): {preview.skipped.join('; ')}</p>}
            {preview.already_opened && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                This unit already has opening balances ({preview.already_opened.entry_number}). Posting again voids those and posts these.
              </p>
            )}
            <Button disabled={busy || preview.unmatched > 0 || !preview.balanced} onClick={post}>
              {preview.already_opened ? 'Replace the opening balances' : 'Post the opening balances'}
            </Button>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
