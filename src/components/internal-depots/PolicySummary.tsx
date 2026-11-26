'use client'

import { useQuery } from '@tanstack/react-query'
import { History, Loader2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Badge } from '@/components/ui/Badge'
import internalDepotApi, {
  APPROVAL_MODE_LABELS,
  APPROVER_ROLE_LABELS,
  type DepotPolicy,
  type DepotProduct,
  type PolicyRoute,
} from '@/lib/internal-depot-api'
import { format } from 'date-fns'

const n = (v: string | number | null) => (v === null ? '' : String(Number(v)))

function routeText(r: PolicyRoute) {
  const parts = [
    r.min_cover_days !== null && `restock below ${n(r.min_cover_days)} days`,
    r.target_cover_days !== null && `up to ${n(r.target_cover_days)} days`,
  ].filter(Boolean)
  return parts.length ? `: ${parts.join(', ')}` : ': same as above'
}

/** The rows that describe one policy version, in plain words. */
export function policyRows(p: DepotPolicy, unit: string): [string, string][] {
  const approval = p.approval_mode === 'off'
    ? APPROVAL_MODE_LABELS.off
    : `${p.approval_mode === 'always' ? 'Always' : `Above ${Number(p.approval_threshold_qty).toLocaleString()} ${unit}`}, by ${APPROVER_ROLE_LABELS[p.approver_role].toLowerCase()}`
  return [
    ['Order approval', approval],
    ['Receipt overdue alert', `${p.receipt_overdue_hours} hours`],
    ['Restocking', `Below ${n(p.min_cover_days)} days of cover, up to ${n(p.target_cover_days)}`],
  ]
}

export function PolicyRows({ policy, unit }: { policy: DepotPolicy; unit: string }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
      {policyRows(policy, unit).map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 border-b border-gray-100 py-1">
          <dt className="text-gray-500">{label}</dt>
          <dd className="text-gray-900 font-medium text-right">{value}</dd>
        </div>
      ))}
      {policy.routes.length > 0 && (
        <div className="sm:col-span-2 pt-1">
          <dt className="text-gray-500 mb-1">Per-unit overrides</dt>
          <dd className="space-y-1">
            {policy.routes.map((r) => (
              <div key={r.receiving_unit} className="text-gray-900">
                <span className="font-medium">{r.receiving_unit_name}</span>
                <span className="text-gray-600">{routeText(r)}</span>
              </div>
            ))}
          </dd>
        </div>
      )}
    </dl>
  )
}

export function PolicyHistoryDialog({ open, onOpenChange, product, depotName }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: DepotProduct
  depotName: string
}) {
  const { data, isLoading } = useQuery({
    queryKey: ['depot-policy-history', product.id],
    queryFn: () => internalDepotApi.policyHistory(product.id),
    enabled: open,
  })
  const unit = product.unit_of_measure?.toLowerCase().startsWith('k') ? 'kg' : product.unit_of_measure || 'units'
  const currentId = product.current_policy?.id

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><History className="w-5 h-5" /> Policy history: {depotName} · {product.product_name}</DialogTitle>
          <DialogDescription>Every version ever saved, newest first. Versions are never edited or deleted.</DialogDescription>
        </DialogHeader>
        <div className="px-7 pb-7 space-y-4">
          {isLoading && <div className="flex items-center gap-2 text-gray-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>}
          {(data ?? []).map((p) => (
            <div key={p.id} className="rounded-xl border border-gray-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-gray-900">Version {p.version}</span>
                <span className="text-sm text-gray-500">from {p.effective_from}</span>
                {p.id === currentId && <Badge className="bg-[#164E20]">In force</Badge>}
                {p.effective_from > format(new Date(), 'yyyy-MM-dd') && <Badge variant="secondary">Scheduled</Badge>}
                {p.is_backdated && <Badge className="bg-amber-600">Back-dated</Badge>}
              </div>
              <p className="text-sm text-gray-700">
                <span className="text-gray-500">Reason:</span> {p.change_reason}
                <span className="text-gray-400"> · {p.created_by_name || 'System'}, {new Date(p.created_at).toLocaleString()}</span>
              </p>
              <PolicyRows policy={p} unit={unit} />
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
