'use client'

import { useParams } from 'next/navigation'
import { StockManagementView } from '@/components/stock/StockManagementView'

const FUEL_NAMES: Record<string, string> = {
  pms: 'PMS (Petrol)',
  ago: 'AGO (Diesel)',
  lpg: 'LPG (Gas)',
  dpk: 'DPK (Kerosene)',
}

export default function StationStockManagementPage() {
  const params = useParams()
  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const fuelName = FUEL_NAMES[fuelType.toLowerCase()] || fuelType.toUpperCase()
  const title = `${stationCode.toUpperCase()} - ${fuelName} Stock Management`

  return <StockManagementView scope="station" title={title} stationCode={stationCode} fuelCode={fuelType} />
}
