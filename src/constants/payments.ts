/**
 * Payment Constants
 * Centralized payment types, methods, and status configurations
 */

import { PaymentStatus } from './status'

// Re-export PaymentStatus for convenience
export type { PaymentStatus }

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
  { value: 'pending' as PaymentStatus, label: 'Pending', color: 'yellow' },
  { value: 'completed' as PaymentStatus, label: 'Completed', color: 'green' },
  { value: 'failed' as PaymentStatus, label: 'Failed', color: 'red' },
  { value: 'cancelled' as PaymentStatus, label: 'Cancelled', color: 'gray' },
  { value: 'paid' as PaymentStatus, label: 'Paid', color: 'green' },
  { value: 'unpaid' as PaymentStatus, label: 'Unpaid', color: 'red' },
  { value: 'partial' as PaymentStatus, label: 'Partial', color: 'amber' },
] as const

export type PaymentType = typeof PAYMENT_TYPES[number]
export type PaymentMethod = typeof PAYMENT_METHODS[number]
