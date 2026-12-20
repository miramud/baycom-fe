'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import api from '@/lib/api-client'

const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
export const shiftMonth = (m: string, by: number) => { const d = new Date(`${m}-01T12:00:00`); d.setMonth(d.getMonth() + by); return ym(d) }
export const monthLabel = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })

/** The month a report shows: the latest month with sales until the user picks one. */
export function useReportMonth() {
  const thisMonth = ym(new Date())
  const [month, setMonth] = useState<string | null>(null)
  const { data } = useQuery<{ latest_sales_month?: string | null }>({
    queryKey: ['finance-summary-latest'],
    queryFn: () => api.get('finance/summary/'),
    staleTime: 5 * 60_000,
  })
  useEffect(() => {
    if (month === null && data !== undefined) setMonth(data.latest_sales_month || thisMonth)
  }, [data, month, thisMonth])
  return { month, setMonth, thisMonth }
}

export function MonthStepper({ month, setMonth, thisMonth }: { month: string; setMonth: (m: string) => void; thisMonth: string }) {
  return (
    <div className="flex items-center rounded-lg bg-white ring-1 ring-gray-200">
      <button className="rounded-l-lg p-2 hover:bg-gray-50" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
      <span className="w-36 text-center text-sm font-medium">{monthLabel(month)}</span>
      <button className="rounded-r-lg p-2 hover:bg-gray-50 disabled:opacity-30" disabled={month >= thisMonth} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
    </div>
  )
}
