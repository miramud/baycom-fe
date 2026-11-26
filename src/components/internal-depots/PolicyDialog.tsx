'use client'

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { AlertTriangle, Plus, Trash2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { extractErrorMessage } from '@/lib/errorUtils'
import internalDepotApi, {
  APPROVAL_MODE_LABELS,
  APPROVER_ROLE_LABELS,
  type ApprovalMode,
  type ApproverRole,
  type DepotPolicy,
  type DepotProduct,
  type PolicyVersionInput,
} from '@/lib/internal-depot-api'

interface UnitOption {
  id: number
  name: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  depotName: string
  depotUnitId: number
  product: DepotProduct
  units: UnitOption[]
}

type RouteRow = { receiving_unit: string; min_cover_days: string; target_cover_days: string }
type Form = Omit<PolicyVersionInput, 'routes' | 'receipt_overdue_hours' | 'approval_threshold_qty'> & {
  receipt_overdue_hours: string
  approval_threshold_qty: string
  routes: RouteRow[]
}

const today = () => format(new Date(), 'yyyy-MM-dd') // local date, not UTC
const num = (v: string | null | undefined) => (v === null || v === undefined ? '' : String(Number(v)))

function fromPolicy(p: DepotPolicy | null): Form {
  return {
    effective_from: today(),
    change_reason: '',
    approval_mode: p?.approval_mode ?? 'off',
    approval_threshold_qty: num(p?.approval_threshold_qty),
    approver_role: p?.approver_role ?? 'depot_manager',
    receipt_overdue_hours: String(p?.receipt_overdue_hours ?? 48),
    min_cover_days: num(p?.min_cover_days ?? '3'),
    target_cover_days: num(p?.target_cover_days ?? '7'),
    routes: (p?.routes ?? []).map((r) => ({
      receiving_unit: String(r.receiving_unit),
      min_cover_days: num(r.min_cover_days),
      target_cover_days: num(r.target_cover_days),
    })),
  }
}

const orNull = (v: string) => (v.trim() === '' ? null : v.trim())

/** Client-side checks that mirror the server's rules, so mistakes show before saving. */
function problems(f: Form): string[] {
  const out: string[] = []
  if (f.approval_mode === 'above_threshold' && !(Number(f.approval_threshold_qty) > 0)) out.push('Give the quantity above which orders need approval.')
  if (!(Number(f.receipt_overdue_hours) >= 1)) out.push('Receipt overdue alert must be at least 1 hour.')
  const min = Number(f.min_cover_days)
  const target = Number(f.target_cover_days)
  if (!(min > 0) || !(target > 0)) out.push('Days of cover must be above 0.')
  else if (target < min) out.push('Target days of cover must be at least the minimum.')
  const seen = new Set<string>()
  f.routes.forEach((r, i) => {
    if (!r.receiving_unit) out.push(`Route ${i + 1}: choose a receiving unit.`)
    else if (seen.has(r.receiving_unit)) out.push('Each receiving unit can appear only once.')
    seen.add(r.receiving_unit)
  })
  if (!f.change_reason.trim()) out.push('Give a reason for this change.')
  return out
}

function toPayload(f: Form): PolicyVersionInput {
  return {
    effective_from: f.effective_from,
    change_reason: f.change_reason.trim(),
    approval_mode: f.approval_mode,
    approval_threshold_qty: f.approval_mode === 'above_threshold' ? f.approval_threshold_qty : null,
    approver_role: f.approver_role,
    receipt_overdue_hours: Number(f.receipt_overdue_hours),
    min_cover_days: f.min_cover_days,
    target_cover_days: f.target_cover_days,
    routes: f.routes.map((r) => ({
      receiving_unit: Number(r.receiving_unit),
      min_cover_days: orNull(r.min_cover_days),
      target_cover_days: orNull(r.target_cover_days),
    })),
  }
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  )
}

function Choice<T extends string>({ value, labels, onChange }: { value: T; labels: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger>
        <SelectValue />
        <SelectContent>
          {(Object.keys(labels) as T[]).map((k) => (
            <SelectItem key={k} value={k}>{labels[k]}</SelectItem>
          ))}
        </SelectContent>
      </SelectTrigger>
    </Select>
  )
}

export function PolicyDialog({ open, onOpenChange, depotName, depotUnitId, product, units }: Props) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<Form>(() => fromPolicy(product.current_policy))
  const [showErrors, setShowErrors] = useState(false)

  useEffect(() => {
    if (open) {
      setForm(fromPolicy(product.current_policy))
      setShowErrors(false)
    }
  }, [open, product])

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const issues = useMemo(() => problems(form), [form])
  const backdated = form.effective_from < today()
  const routeUnits = units.filter((u) => u.id !== depotUnitId)
  const unitLabel = product.unit_of_measure?.toLowerCase().startsWith('k') ? 'kg' : product.unit_of_measure || 'units'

  const save = useMutation({
    mutationFn: () => internalDepotApi.createPolicyVersion(product.id, toPayload(form)),
    onSuccess: (policy) => {
      queryClient.invalidateQueries({ queryKey: ['internal-depots'] })
      queryClient.invalidateQueries({ queryKey: ['depot-policy-history', product.id] })
      addToast({ type: 'success', title: 'Policy saved', message: `Version ${policy.version} applies from ${policy.effective_from}.` })
      onOpenChange(false)
    },
    onError: (error: any) => addToast({ type: 'error', title: 'Could not save policy', message: extractErrorMessage(error, 'Please check the values.') }),
  })

  const submit = () => {
    setShowErrors(true)
    if (issues.length === 0) save.mutate()
  }

  const updateRoute = (i: number, patch: Partial<RouteRow>) =>
    set('routes', form.routes.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Change policy: {depotName} · {product.product_name}</DialogTitle>
          <DialogDescription>
            Saving creates a new version from the date you choose. Earlier versions are kept, and dispatches
            keep the policy they were made under.
          </DialogDescription>
        </DialogHeader>

        <div className="px-7 pb-4 space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Applies from">
              <Input type="date" value={form.effective_from} onChange={(e) => set('effective_from', e.target.value)} />
            </Field>
            {backdated && (
              <div className="flex gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 self-end">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>This date is in the past. The change will be recorded as back-dated, and the reason is required.</span>
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Internal orders</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Depot approval">
                <Choice<ApprovalMode> value={form.approval_mode} labels={APPROVAL_MODE_LABELS} onChange={(v) => set('approval_mode', v)} />
              </Field>
              {form.approval_mode !== 'off' && (
                <Field label="Approved by">
                  <Choice<ApproverRole> value={form.approver_role} labels={APPROVER_ROLE_LABELS} onChange={(v) => set('approver_role', v)} />
                </Field>
              )}
              {form.approval_mode === 'above_threshold' && (
                <Field label={`Needs approval above (${unitLabel})`}>
                  <Input type="number" min="0" step="0.01" value={form.approval_threshold_qty}
                    onChange={(e) => set('approval_threshold_qty', e.target.value)} />
                </Field>
              )}
              <Field label="Receipt overdue alert (hours)" hint="Alert when a truck is not received within this time.">
                <Input type="number" min="1" step="1" value={form.receipt_overdue_hours}
                  onChange={(e) => set('receipt_overdue_hours', e.target.value)} />
              </Field>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Restocking</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Suggest restocking below (days of cover)">
                <Input type="number" min="0" step="0.5" value={form.min_cover_days} onChange={(e) => set('min_cover_days', e.target.value)} />
              </Field>
              <Field label="Restock up to (days of cover)">
                <Input type="number" min="0" step="0.5" value={form.target_cover_days} onChange={(e) => set('target_cover_days', e.target.value)} />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Per-unit overrides</h3>
                <p className="text-xs text-gray-500">Leave a box empty to use the value above.</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => set('routes', [...form.routes, { receiving_unit: '', min_cover_days: '', target_cover_days: '' }])}>
                <Plus className="w-4 h-4 mr-1" /> Add unit
              </Button>
            </div>
            {form.routes.length === 0 ? (
              <p className="text-sm text-gray-500">No overrides: every receiving unit uses the values above.</p>
            ) : (
              <div className="space-y-2">
                <div className="hidden sm:grid grid-cols-[2fr_1fr_1fr_auto] gap-2 text-xs text-gray-500 px-1">
                  <span>Receiving unit</span><span>Min cover</span><span>Target cover</span><span />
                </div>
                {form.routes.map((r, i) => (
                  <div key={i} className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_auto] gap-2 items-center">
                    <Select value={r.receiving_unit} onValueChange={(v) => updateRoute(i, { receiving_unit: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose unit" />
                        <SelectContent>
                          {routeUnits.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}
                        </SelectContent>
                      </SelectTrigger>
                    </Select>
                    <Input type="number" min="0" step="0.5" placeholder={form.min_cover_days} value={r.min_cover_days} onChange={(e) => updateRoute(i, { min_cover_days: e.target.value })} />
                    <Input type="number" min="0" step="0.5" placeholder={form.target_cover_days} value={r.target_cover_days} onChange={(e) => updateRoute(i, { target_cover_days: e.target.value })} />
                    <Button variant="ghost" size="sm" aria-label="Remove override" onClick={() => set('routes', form.routes.filter((_, idx) => idx !== i))}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <Field label="Reason for this change *">
            <Textarea value={form.change_reason} onChange={(e) => set('change_reason', e.target.value)}
              placeholder="e.g. Approval needed for orders above 20,000 kg" />
          </Field>

          {showErrors && issues.length > 0 && (
            <ul className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 list-disc pl-6 space-y-1">
              {issues.map((m) => <li key={m}>{m}</li>)}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>Cancel</Button>
          <Button onClick={submit} loading={save.isPending}>Save as new version</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
