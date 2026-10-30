'use client'

import { useParams } from 'next/navigation'
import { useStation, type FillingStation } from '@/contexts/StationContext'

export interface OperationParams {
  /** Operation type: peddling, trading — or, on a station, the part after the product (retail, mega). */
  type: string
  /** Product: ago, pms, dpk, lpg, lubricant. */
  activity: string
  /** The business unit's activity, e.g. lpg_trading, lpg_retail. Empty until a station is resolved. */
  activityType: string
  /** Where this screen's sibling pages live: /operations/trading/lpg or /station/grk/lpg. */
  basePath: string
  /** Set on a station route (/station/[code]/[fuel]/…). */
  station?: FillingStation
  isStation: boolean
}

/**
 * The activity a sales screen runs on.
 *
 * The same screens serve /operations/[type]/[activity]/… (activity from the
 * URL) and /station/[code]/[fuel]/… (activity from the station's business
 * unit — Garki is lpg_retail, Kuchikau lpg_mega). Station routes render the
 * screen inside <StationActivityGate>, so the station is resolved by then.
 */
export function useOperationParams(): OperationParams {
  const params = useParams()
  const { getStationByCode } = useStation()
  const code = params.code as string | undefined

  if (code) {
    const fuel = String(params.fuel || '').toLowerCase()
    const station = getStationByCode(code)
    const activityType = station?.activity_type || ''
    const [activity, ...rest] = activityType ? activityType.split('_') : [fuel]
    return {
      type: rest.join('_') || 'station',
      activity: activity || fuel,
      activityType,
      basePath: `/station/${code.toLowerCase()}/${fuel}`,
      station,
      isStation: true,
    }
  }

  const type = params.type as string
  const activity = params.activity as string
  return {
    type,
    activity,
    activityType: `${activity}_${type}`,
    basePath: `/operations/${type}/${activity}`,
    isStation: false,
  }
}
