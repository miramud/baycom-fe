'use client'

import { useEffect, useMemo, useState } from 'react'

export type FleetChoice = '' | 'main' | 'chinese'

export const FLEET_LABEL: Record<string, string> = { '': 'All trucks', main: 'Bayscom trucks', chinese: 'Chinese trucks' }
export const fleetName = (f?: string | null) => (f ? FLEET_LABEL[f] || f : '')

const KEY = 'logistics-fleet-period'
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/**
 * The two fleets keep separate books, as in their workbooks: every logistics page can be
 * narrowed to Bayscom trucks or Chinese trucks, and to a year or one month. The choice
 * follows you from page to page.
 */
export function useFleetPeriod(defaults?: { year?: string }) {
  const [state, setState] = useState<{ fleet: FleetChoice; year: string; month: string }>(() => {
    const now = String(new Date().getFullYear())
    if (typeof window === 'undefined') return { fleet: '', year: defaults?.year ?? now, month: '' }
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null')
      if (saved && typeof saved === 'object') return { fleet: saved.fleet ?? '', year: saved.year ?? now, month: saved.month ?? '' }
    } catch { /* ignore */ }
    return { fleet: '', year: defaults?.year ?? now, month: '' }
  })
  useEffect(() => { sessionStorage.setItem(KEY, JSON.stringify(state)) }, [state])

  const params = useMemo(() => {
    const p: Record<string, string> = {}
    if (state.fleet) p.fleet = state.fleet
    if (state.month) p.month = `${state.year}-${state.month}`
    else if (state.year) p.year = state.year
    return p
  }, [state])

  const label = `${FLEET_LABEL[state.fleet]}, ${state.month ? `${MONTHS[Number(state.month) - 1]} ${state.year}` : state.year || 'all years'}`
  return { ...state, params, label, set: (patch: Partial<typeof state>) => setState(s => ({ ...s, ...patch })) }
}

export function FleetPeriodBar({ fp, years = [2025, 2026, 2027], allowAllYears = false }: {
  fp: ReturnType<typeof useFleetPeriod>
  years?: number[]
  allowAllYears?: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex overflow-hidden rounded-lg border border-gray-200 bg-white text-sm" role="tablist" aria-label="Fleet">
        {(['', 'main', 'chinese'] as FleetChoice[]).map(f => (
          <button key={f || 'all'} type="button" role="tab" aria-selected={fp.fleet === f} onClick={() => fp.set({ fleet: f })}
            className={`px-3 py-1.5 font-medium transition-colors ${fp.fleet === f ? 'bg-[#780E20] text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
            {FLEET_LABEL[f]}
          </button>
        ))}
      </div>
      <select aria-label="Year" value={fp.year} onChange={e => fp.set({ year: e.target.value, month: e.target.value ? fp.month : '' })}
        className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm">
        {allowAllYears && <option value="">All years</option>}
        {years.map(y => <option key={y} value={String(y)}>{y}</option>)}
      </select>
      <select aria-label="Month" value={fp.month} disabled={!fp.year} onChange={e => fp.set({ month: e.target.value })}
        className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm disabled:opacity-50">
        <option value="">Whole year</option>
        {MONTHS.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
      </select>
    </div>
  )
}
