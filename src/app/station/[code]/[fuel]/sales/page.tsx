'use client'

// The station's sales book: the shared operations screen, run on this station's business unit.
import Screen from '@/app/operations/[type]/[activity]/page'
import { stationScreen } from '@/components/station/StationActivityGate'

export default stationScreen(Screen)
