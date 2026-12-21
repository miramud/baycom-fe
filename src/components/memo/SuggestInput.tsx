'use client'

import { useEffect, useRef, useState } from 'react'
import { History } from 'lucide-react'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'

export interface Suggestion {
  description: string
  times: number
  last_price: string
  last_date: string | null
  source: string
  last_quantity: string | null
}

/**
 * A description box that remembers: as you type it offers what was bought or spent before
 * (memos, imprest retirements, truck repairs) with the last price paid. Picking one fills it in.
 */
export function SuggestInput({
  value, onChange, onPick, placeholder, className = '', autoFocus,
}: {
  value: string
  onChange: (v: string) => void
  onPick?: (s: Suggestion) => void
  placeholder?: string
  className?: string
  autoFocus?: boolean
}) {
  const [hits, setHits] = useState<Suggestion[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const typed = useRef(false)

  useEffect(() => {
    if (!typed.current || value.trim().length < 2) { setHits([]); return }
    const q = value.trim()
    const t = setTimeout(async () => {
      try {
        const res = await api.get<Suggestion[]>('memos/suggestions/', { q })
        setHits(Array.isArray(res) ? res : [])
        setActive(-1)
      } catch { setHits([]) }
    }, 250)
    return () => clearTimeout(t)
  }, [value])

  const pick = (s: Suggestion) => {
    typed.current = false
    onChange(s.description)
    onPick?.(s)
    setOpen(false)
  }

  const exact = hits.length === 1 && hits[0].description.toLowerCase() === value.trim().toLowerCase()
  const show = open && hits.length > 0 && !exact

  return (
    <div className="relative">
      <input
        value={value}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={e => { typed.current = true; onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={e => {
          if (!show) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, hits.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
          if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(hits[active]) }
          if (e.key === 'Escape') setOpen(false)
        }}
        className={`flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm focus:border-[#780E20] focus:outline-none focus:ring-1 focus:ring-[#780E20] ${className}`}
      />
      {show && (
        <ul className="absolute z-30 mt-1 max-h-64 w-full min-w-[18rem] overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
          <li className="flex items-center gap-1.5 px-3 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-wide text-gray-400">
            <History className="h-3 w-3" /> Bought or spent before
          </li>
          {hits.map((s, i) => (
            <li key={s.description}>
              <button type="button" onMouseDown={e => { e.preventDefault(); pick(s) }}
                className={`flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-sm ${i === active ? 'bg-[#780E20]/5' : 'hover:bg-gray-50'}`}>
                <span className="min-w-0">
                  <span className="block truncate text-gray-800">{s.description}</span>
                  <span className="text-xs text-gray-400">{s.times}× · last {s.last_date ? new Date(`${s.last_date}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : ''} ({s.source})</span>
                </span>
                <span className="shrink-0 tabular-nums text-gray-700">{formatCurrency(Number(s.last_price))}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default SuggestInput
