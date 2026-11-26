'use client'

import { createContext, useContext, useState, ReactNode, useMemo, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import stationApi from '@/lib/station-api'
import { useAuthStore } from '@/store/authStore'

export interface FillingStation {
  id: number
  name: string
  code: string
  location?: string
  products: string[] // ['PMS', 'AGO', 'LPG', 'DPK']
  is_active: boolean
  station_type: 'retail' | 'mega'
  business_unit: number
  /** The business unit's sales activity (lpg_retail, lpg_mega…); null until set up */
  activity_type: string | null
  /** Internal depot id when the unit is an internal depot (Kuchikau); null for stations */
  internal_depot: number | null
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

  // Get authentication status and hydration state from auth store
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const hasHydrated = useAuthStore((state) => state._hasHydrated)

  // Fetch real stations from API - only if authenticated AND hydrated
  const { data: stationsData, isLoading } = useQuery({
    queryKey: ['stations-all'],
    queryFn: () => stationApi.getStations({ page_size: 100 }),
    enabled: isAuthenticated && hasHydrated,
  })

  // Helper function to determine which products a station has based on capacity
  const getStationProducts = useCallback((station: any): string[] => {
    const products: string[] = []
    if (parseFloat(station.capacity_pms || '0') > 0) products.push('PMS')
    if (parseFloat(station.capacity_ago || '0') > 0) products.push('AGO')
    if (parseFloat(station.capacity_lpg || '0') > 0) products.push('LPG')
    if (parseFloat(station.capacity_dpk || '0') > 0) products.push('DPK')
    return products
  }, [])

  // Transform backend Station data to FillingStation format - memoized to prevent infinite renders
  const stations: FillingStation[] = useMemo(() =>
    (stationsData?.results ?? []).map((station) => ({
      id: station.id,
      name: station.business_unit_name,
      code: station.station_code,
      location: station.location_coordinates || '',
      products: getStationProducts(station),
      is_active: station.status === 'active',
      station_type: station.station_type || 'retail',
      business_unit: station.business_unit,
      activity_type: station.activity_type ?? null,
      internal_depot: station.internal_depot ?? null,
    })),
    [stationsData, getStationProducts]
  )

  // Helper function to get station by code - memoized to prevent infinite renders
  const getStationByCode = useCallback((code: string): FillingStation | undefined => {
    return stations.find(s => s.code.toLowerCase() === code.toLowerCase())
  }, [stations])

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({
    currentStation,
    setCurrentStation,
    stations,
    isLoading,
    getStationByCode,
  }), [currentStation, stations, isLoading, getStationByCode])

  return (
    <StationContext.Provider value={contextValue}>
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
