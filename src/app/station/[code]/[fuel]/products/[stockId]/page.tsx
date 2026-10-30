'use client'

// The shared operations screen, run on this station's business unit.
import Screen from '@/app/operations/[type]/[activity]/products/[stockId]/page'
import { stationScreen } from '@/components/station/StationActivityGate'

export default stationScreen(Screen)
