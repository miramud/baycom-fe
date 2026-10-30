'use client'

import { useParams } from 'next/navigation'
import { StockManagementView } from '@/components/stock/StockManagementView'
import { StationActivityGate } from '@/components/station/StationActivityGate'
import { useStation } from '@/contexts/StationContext'

const FUEL_NAMES: Record<string, string> = {
  pms: 'PMS (Petrol)',
  ago: 'AGO (Diesel)',
  lpg: 'LPG (Gas)',
  dpk: 'DPK (Kerosene)',
}

function StationStockManagement() {
  const params = useParams()
  const stationCode = params.code as string
  const fuelType = params.fuel as string
  const station = useStation().getStationByCode(stationCode)

  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const title = `${station?.name ?? stationCode.toUpperCase()} - ${fuelName} Stock Management`

  return (
    <StockManagementView
      scope="station" title={title} stationCode={stationCode} fuelCode={fuelType}
      activityType={station?.activity_type ?? undefined}
    />
  )
}

export default function StationStockManagementPage() {
  return (
    <StationActivityGate>
      <StationStockManagement />
    </StationActivityGate>
  )
}
