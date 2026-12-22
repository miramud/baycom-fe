'use client'

/** Shared pieces of the books pages: the unit picker (one unit, or all units consolidated) and money cells. */
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api-client'

export interface Unit { id: number; name: string; activity_type?: string | null }

export function useUnits() {
  const { data } = useQuery({
    queryKey: ['business-units', 'books'],
    queryFn: () => api.get<{ results: Unit[] }>('business-units/', { page_size: 100, is_active: true }),
  })
  return ((data as any)?.results || []).filter((u: Unit) => u.activity_type) as Unit[]
}

export function UnitPicker({ value, onChange, allowAll = true }: { value: string; onChange: (v: string) => void; allowAll?: boolean }) {
  const units = useUnits()
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-[#780E20] focus:outline-none">
      {allowAll && <option value="all">All units (consolidated)</option>}
      {!allowAll && <option value="">Choose a unit…</option>}
      {units.map(u => <option key={u.id} value={String(u.id)}>{u.name}</option>)}
    </select>
  )
}

const fmt = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** An amount as accountants print it: negatives in brackets, nothing for zero. */
export function money(v: number | string | null | undefined, blankZero = true): string {
  const n = Number(v || 0)
  if (n === 0) return blankZero ? '—' : '0.00'
  return n < 0 ? `(${fmt.format(-n)})` : fmt.format(n)
}

export const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
