/**
 * Payment Constants
 * Centralized payment types, methods, and status configurations
 */

export const PAYMENT_TYPES = [
  'Supplier Payment',
  'Salary',
  'Utility Bill',
  'Maintenance',
  'Transportation',
  'Office Supplies',
  'Fuel Purchase',
  'Equipment',
  'Insurance',
  'Tax',
  'Rent',
  'Other',
] as const

export const PAYMENT_METHODS = [
  'Cash',
  'Bank Transfer',
  'Cheque',
  'POS',
  'Mobile Transfer',
] as const

export const PAYMENT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', color: 'yellow' },
  { value: 'completed', label: 'Completed', color: 'green' },
  { value: 'failed', label: 'Failed', color: 'red' },
  { value: 'cancelled', label: 'Cancelled', color: 'gray' },
] as const

export type PaymentType = typeof PAYMENT_TYPES[number]
export type PaymentMethod = typeof PAYMENT_METHODS[number]
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'cancelled'

export interface PaymentStatusConfig {
  value: PaymentStatus
  label: string
  color: string
}

export const getPaymentStatusConfig = (status: PaymentStatus): PaymentStatusConfig | undefined => {
  return PAYMENT_STATUS_OPTIONS.find(s => s.value === status)
}
