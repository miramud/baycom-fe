'use client'

import { createContext, useContext, useState, ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import stationApi from '@/lib/station-api'

interface FillingStation {
  id: number
  name: string
  code: string
  location?: string
  products: string[] // ['PMS', 'AGO', 'LPG', 'DPK']
  is_active: boolean
}

interface StationContextType {
  currentStation: FillingStation | null
  setCurrentStation: (station: FillingStation | null) => void
  stations: FillingStation[]
  isLoading: boolean
  getStationByCode: (code: string) => FillingStation | undefined
}

const StationContext = createContext<StationContextType | undefined>(undefined)

export function StationProvider({ children }: { children: ReactNode }) {
  const [currentStation, setCurrentStation] = useState<FillingStation | null>(null)

  // Fetch real stations from API
  const { data: stationsData, isLoading } = useQuery({
    queryKey: ['stations-all'],
    queryFn: () => stationApi.getStations({ page_size: 100 }),
  })

  // Transform backend Station data to FillingStation format
  const stations: FillingStation[] = (stationsData?.results ?? []).map((station) => ({
    id: station.id,
    name: station.business_unit_name,
    code: station.station_code,
    location: station.location_coordinates || '',
    products: getStationProducts(station),
    is_active: station.status === 'active',
  }))

  // Helper function to determine which products a station has based on capacity
  function getStationProducts(station: any): string[] {
    const products: string[] = []
    if (parseFloat(station.capacity_pms || '0') > 0) products.push('PMS')
    if (parseFloat(station.capacity_ago || '0') > 0) products.push('AGO')
    if (parseFloat(station.capacity_lpg || '0') > 0) products.push('LPG')
    if (parseFloat(station.capacity_dpk || '0') > 0) products.push('DPK')
    return products
  }

  // Helper function to get station by code
  const getStationByCode = (code: string): FillingStation | undefined => {
    return stations.find(s => s.code.toLowerCase() === code.toLowerCase())
  }

  return (
    <StationContext.Provider
      value={{
        currentStation,
        setCurrentStation,
        stations,
        isLoading,
        getStationByCode,
      }}
    >
      {children}
    </StationContext.Provider>
  )
}

export function useStation() {
  const context = useContext(StationContext)
  if (context === undefined) {
    throw new Error('useStation must be used within a StationProvider')
  }
  return context
}
