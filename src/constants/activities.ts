/**
 * Activity Labels and Types
 * Centralized constants for business activities across all operations
 */

export const ACTIVITY_LABELS: Record<string, string> = {
  ago_peddling: 'AGO Peddling',
  ago_trading: 'AGO Trading',
  ago_station: 'AGO Station',
  pms_peddling: 'PMS Peddling',
  pms_trading: 'PMS Trading',
  pms_station: 'PMS Station',
  dpk_peddling: 'DPK Peddling',
  dpk_trading: 'DPK Trading',
  dpk_station: 'DPK Station',
  lpg_peddling: 'LPG Peddling',
  lpg_trading: 'LPG Trading',
  lpg_station: 'LPG Station',
  lpg_retail: 'LPG Retail (Garki)',
  lpg_mega: 'LPG Internal Depot (Kuchikau)',
  lubricant_peddling: 'Lubricant Peddling',
  lubricant_trading: 'Lubricant Trading',
  lubricant_station: 'Lubricant Station',
  logistics: 'Logistics',
  general: 'General',
}

/** Abbreviations always written in capitals */
const ABBREVIATIONS = new Set(['ago', 'pms', 'dpk', 'lpg', 'cng', 'po', 'grn', 'lpo', 'nnpc', 'hq', 'md', 'ceo', 'cfo', 'coo', 'vat', 'qa', 'qc', 'hse'])

/** A readable name for an activity type ("lpg_peddling" → "LPG Peddling"), abbreviations in capitals. */
export function activityLabel(type: string | null | undefined): string {
  if (!type) return ''
  if (ACTIVITY_LABELS[type]) return ACTIVITY_LABELS[type]
  return type.split(/[_\s]+/).filter(Boolean)
    .map(w => (ABBREVIATIONS.has(w.toLowerCase()) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ')
}

export const TARGET_OPERATIONS = [
  { value: 'ago_peddling', label: 'AGO Peddling' },
  { value: 'ago_trading', label: 'AGO Trading' },
  { value: 'ago_station', label: 'AGO Station' },
  { value: 'pms_peddling', label: 'PMS Peddling' },
  { value: 'pms_trading', label: 'PMS Trading' },
  { value: 'pms_station', label: 'PMS Station' },
  { value: 'dpk_peddling', label: 'DPK Peddling' },
  { value: 'dpk_trading', label: 'DPK Trading' },
  { value: 'dpk_station', label: 'DPK Station' },
  { value: 'lpg_peddling', label: 'LPG Peddling' },
  { value: 'lpg_trading', label: 'LPG Trading' },
  { value: 'lpg_station', label: 'LPG Station' },
  { value: 'lubricant_peddling', label: 'Lubricant Peddling' },
  { value: 'lubricant_trading', label: 'Lubricant Trading' },
  { value: 'lubricant_station', label: 'Lubricant Station' },
]

export type ActivityType = keyof typeof ACTIVITY_LABELS

export const FUEL_TYPES = ['AGO', 'PMS', 'DPK', 'LPG', 'Lubricant'] as const
export const OPERATION_TYPES = ['peddling', 'trading', 'station'] as const

export type FuelType = typeof FUEL_TYPES[number]
export type OperationType = typeof OPERATION_TYPES[number]
