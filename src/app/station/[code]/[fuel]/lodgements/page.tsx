'use client'

import { useParams } from 'next/navigation'
import Screen from '@/app/operations/[type]/[activity]/lodgements/page'
import { StationActivityGate } from '@/components/station/StationActivityGate'
import StationCash from '@/components/station/StationCash'
import { useStation } from '@/contexts/StationContext'

/** A pump station banks its takings a day at a time; a unit with customers keeps the per-customer screen. */
export default function StationLodgements() {
  const params = useParams()
  const station = useStation().getStationByCode(String(params.code || ''))
  return (
    <StationActivityGate>
      {station?.station_type === 'retail' && !station.internal_depot ? <StationCash /> : <Screen />}
    </StationActivityGate>
  )
}
