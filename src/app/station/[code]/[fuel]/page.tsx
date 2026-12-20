'use client'

import { Suspense } from 'react'
import { useParams } from 'next/navigation'
import Screen from '@/app/operations/[type]/[activity]/page'
import { StationActivityGate } from '@/components/station/StationActivityGate'
import StationDay from '@/components/station/StationDay'
import DepotDay from '@/components/station/DepotDay'
import { useStation } from '@/contexts/StationContext'

/**
 * A filling station opens on its day at a glance (tank, pumps, cash, the
 * truck's drops, the month); an internal depot (Kuchikau) on its depot day.
 */
export default function StationHome() {
  const params = useParams()
  const { getStationByCode } = useStation()
  const station = getStationByCode(String(params.code || ''))
  return (
    <StationActivityGate>
      {!station ? <Screen /> : station.internal_depot ? <Suspense><DepotDay /></Suspense> : <Suspense><StationDay /></Suspense>}
    </StationActivityGate>
  )
}
