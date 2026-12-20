'use client'

import { activityLabel } from '@/constants/activities'
import { ComponentType, ReactNode } from 'react'
import { useParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { useStation } from '@/contexts/StationContext'
import { Loader2, AlertTriangle } from 'lucide-react'

/**
 * Renders a station's sales screen once the station — and so its business
 * unit's activity — is known. The screens query by activity type, so they must
 * not run with it unresolved (an empty activity_type filter matches every unit).
 */
export function StationActivityGate({ children }: { children: ReactNode }) {
  const params = useParams()
  const code = String(params.code || '')
  const fuel = String(params.fuel || '').toLowerCase()
  const { getStationByCode, isLoading } = useStation()
  const station = getStationByCode(code)

  let problem: string | null = null
  if (!station && !isLoading) problem = `No station with code ${code.toUpperCase()}.`
  else if (station && !station.activity_type)
    problem = `${station.name} has no ${fuel.toUpperCase()} sales activity set up yet. Ask an administrator to set its business unit's activity type.`
  else if (station && station.activity_type && !station.activity_type.startsWith(`${fuel}_`))
    problem = `${station.name} runs ${activityLabel(station.activity_type)}, not ${fuel.toUpperCase()}.`

  if (station && !problem) return <>{children}</>

  return (
    <AppLayout>
      <Card className="max-w-xl mx-auto mt-12">
        <CardContent className="py-10 flex flex-col items-center gap-3 text-center">
          {problem ? (
            <>
              <AlertTriangle className="w-8 h-8 text-amber-500" />
              <p className="text-gray-700">{problem}</p>
            </>
          ) : (
            <>
              <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              <p className="text-gray-500 text-sm">Loading station…</p>
            </>
          )}
        </CardContent>
      </Card>
    </AppLayout>
  )
}

/** Wrap an operations screen so it serves a station route. */
export function stationScreen(Screen: ComponentType) {
  return function StationScreen() {
    return (
      <StationActivityGate>
        <Screen />
      </StationActivityGate>
    )
  }
}
