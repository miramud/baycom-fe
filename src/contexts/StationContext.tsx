'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api-client'
import { mockFillingStations } from '@/data/mockStations'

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

  // Use mock data for now (replace with API call when backend is ready)
  // const { data: stationsData, isLoading } = useQuery<{ results: FillingStation[] }>({
  //   queryKey: ['filling-stations'],
  //   queryFn: () => api.get('filling-stations/', { page_size: 100 }),
  // })
  // const stations = stationsData?.results ?? []

  const stations = mockFillingStations
  const isLoading = false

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
