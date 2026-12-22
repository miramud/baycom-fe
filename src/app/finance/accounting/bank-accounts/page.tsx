'use client'

/** Each unit's bank accounts. Registering one opens its own ledger account, so the unit's cash is kept per bank. */
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { Landmark, Loader2, Plus } from 'lucide-react'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { useCan } from '@/lib/permissions'
import { UnitPicker } from '@/components/finance/LedgerBits'

interface Bank { id: number; business_unit: number; business_unit_name: string; bank_name: string; account_name: string
  account_number: string; ledger_code: string; is_active: boolean; status: 'active' | 'dormant' | 'closed' }

export default function BankAccountsPage() {
  const qc = useQueryClient()
  const { addToast } = useToast()
  const canKeep = useCan()('finance.manage_ledger')
  const { data, isLoading } = useQuery<{ results: Bank[] }>({ queryKey: ['bank-accounts'], queryFn: () => api.get('bank-accounts/') })
  const [form, setForm] = useState({ business_unit: '', bank_name: '', account_number: '', account_name: 'Bayscom Energy Limited', status: 'active' })
  const [saving, setSaving] = useState(false)

  const add = async () => {
    setSaving(true)
    try {
      await api.post('bank-accounts/', form)
      addToast({ type: 'success', title: 'Bank account registered', message: `${form.bank_name} ${form.account_number}` })
      setForm({ ...form, bank_name: '', account_number: '' })
      qc.invalidateQueries({ queryKey: ['bank-accounts'] })
    } catch (e) {
      addToast({ type: 'error', title: 'Not registered', message: extractErrorMessage(e) })
    } finally { setSaving(false) }
  }

  const setStatus = async (b: Bank, status: string) => {
    try {
      await api.patch(`bank-accounts/${b.id}/`, { status })
      qc.invalidateQueries({ queryKey: ['bank-accounts'] })
    } catch (e) { addToast({ type: 'error', title: 'Not changed', message: extractErrorMessage(e) }) }
  }

  const byUnit = (data?.results || []).reduce<Record<string, Bank[]>>((m, b) => ((m[b.business_unit_name] ||= []).push(b), m), {})

  return (
    <AppLayout>
      <div className="space-y-5 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bank Accounts</h1>
          <p className="text-sm text-gray-500">Each unit&apos;s accounts, including dormant ones. Each has its own ledger account, so cash is kept per bank and per unit; a dormant account&apos;s balance still counts as cash.</p>
        </div>
        {canKeep && (
          <div className="bg-white rounded-xl ring-1 ring-gray-200 p-5">
            <p className="font-semibold mb-3">Register a bank account</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <UnitPicker value={form.business_unit} onChange={v => setForm({ ...form, business_unit: v })} allowAll={false} />
              <Input placeholder="Bank, e.g. Fidelity Bank" value={form.bank_name} onChange={e => setForm({ ...form, bank_name: e.target.value })} />
              <Input placeholder="Account number (10 digits)" value={form.account_number} inputMode="numeric" maxLength={10}
                onChange={e => setForm({ ...form, account_number: e.target.value.replace(/\D/g, '') })} />
              <Input placeholder="Account name" value={form.account_name} onChange={e => setForm({ ...form, account_name: e.target.value })} />
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}
                className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm">
                <option value="active">Active</option>
                <option value="dormant">Dormant (kept, not used)</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <Button className="mt-3" disabled={saving || !form.business_unit || !form.bank_name || form.account_number.length !== 10} onClick={add}>
              <Plus className="w-4 h-4 mr-2" />Register
            </Button>
          </div>
        )}
        {isLoading ? <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
          : Object.keys(byUnit).length === 0 ? <p className="text-sm text-gray-500">No bank accounts registered yet.</p>
          : Object.entries(byUnit).map(([unit, banks]) => (
            <div key={unit} className="bg-white rounded-xl ring-1 ring-gray-200 p-5">
              <p className="font-semibold mb-2">{unit}</p>
              {banks.map(b => (
                <div key={b.id} className="flex items-center gap-3 border-t border-gray-100 py-2 text-sm">
                  <Landmark className="w-4 h-4 text-gray-400" />
                  <span className="font-medium w-40">{b.bank_name}</span>
                  <span className="font-mono">{b.account_number}</span>
                  <span className="text-gray-500 flex-1">{b.account_name}</span>
                  {canKeep ? (
                    <select value={b.status} onChange={e => setStatus(b, e.target.value)}
                      className={`rounded border px-2 py-0.5 text-xs ${b.status === 'active' ? 'border-green-200 text-green-700' : 'border-gray-200 text-gray-500'}`}>
                      <option value="active">Active</option><option value="dormant">Dormant</option><option value="closed">Closed</option>
                    </select>
                  ) : <span className="text-xs capitalize text-gray-500">{b.status}</span>}
                  <span className="font-mono text-xs text-gray-400">ledger {b.ledger_code}</span>
                </div>
              ))}
            </div>
          ))}
      </div>
    </AppLayout>
  )
}
