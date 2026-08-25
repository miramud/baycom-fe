/**
 * Status Constants
 * Centralized status types and configurations for all entities
 */

export type MemoStatus = 'draft' | 'pending_review' | 'reviewed' | 'pending' | 'approved' | 'rejected'
export type PurchaseOrderStatus = 'draft' | 'confirmed' | 'partially_delivered' | 'delivered' | 'cancelled'
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'cancelled' | 'paid' | 'unpaid' | 'partial'
export type LodgementStatus = 'pending' | 'verified' | 'approved' | 'rejected'
export type InventoryStatus = 'active' | 'inactive' | 'out_of_stock'
export type DeliveryStatus = 'pending' | 'partial' | 'completed'

export interface StatusConfig {
  variant: 'default' | 'secondary' | 'outline' | 'destructive'
  className?: string
  label: string
}

export const MEMO_STATUS_CONFIG: Record<MemoStatus, StatusConfig> = {
  draft: {
    variant: 'secondary',
    label: 'Draft',
  },
  pending_review: {
    variant: 'outline',
    className: 'border-blue-400 text-blue-700 bg-blue-50',
    label: 'Pending Review',
  },
  reviewed: {
    variant: 'outline',
    className: 'border-[#D6892E] text-[#D6892E] bg-[#D6892E]/5',
    label: 'Reviewed',
  },
  pending: {
    variant: 'outline',
    className: 'border-amber-400 text-amber-700 bg-amber-50',
    label: 'Pending',
  },
  approved: {
    variant: 'outline',
    className: 'border-green-500 text-green-700 bg-green-50',
    label: 'Approved',
  },
  rejected: {
    variant: 'destructive',
    label: 'Rejected',
  },
}

export const PURCHASE_ORDER_STATUS_CONFIG: Record<PurchaseOrderStatus, StatusConfig> = {
  draft: {
    variant: 'secondary',
    label: 'Draft',
  },
  confirmed: {
    variant: 'outline',
    className: 'border-blue-400 text-blue-700 bg-blue-50',
    label: 'Confirmed',
  },
  partially_delivered: {
    variant: 'outline',
    className: 'border-amber-400 text-amber-700 bg-amber-50',
    label: 'Partially Delivered',
  },
  delivered: {
    variant: 'outline',
    className: 'border-green-500 text-green-700 bg-green-50',
    label: 'Delivered',
  },
  cancelled: {
    variant: 'destructive',
    label: 'Cancelled',
  },
}

export const DELIVERY_STATUS_CONFIG: Record<DeliveryStatus, StatusConfig> = {
  pending: {
    variant: 'secondary',
    label: 'Pending',
  },
  partial: {
    variant: 'outline',
    className: 'border-amber-400 text-amber-700 bg-amber-50',
    label: 'Partial',
  },
  completed: {
    variant: 'outline',
    className: 'border-green-500 text-green-700 bg-green-50',
    label: 'Completed',
  },
}

export const PAYMENT_STATUS_CONFIG: Record<PaymentStatus, StatusConfig> = {
  pending: {
    variant: 'outline',
    className: 'border-yellow-400 text-yellow-700 bg-yellow-50',
    label: 'Pending',
  },
  completed: {
    variant: 'outline',
    className: 'border-green-500 text-green-700 bg-green-50',
    label: 'Completed',
  },
  failed: {
    variant: 'destructive',
    label: 'Failed',
  },
  cancelled: {
    variant: 'outline',
    className: 'border-gray-400 text-gray-700 bg-gray-50',
    label: 'Cancelled',
  },
  paid: {
    variant: 'outline',
    className: 'border-green-500 text-green-700 bg-green-50',
    label: 'Paid',
  },
  unpaid: {
    variant: 'outline',
    className: 'border-red-400 text-red-700 bg-red-50',
    label: 'Unpaid',
  },
  partial: {
    variant: 'outline',
    className: 'border-amber-400 text-amber-700 bg-amber-50',
    label: 'Partial',
  },
}

export const LODGEMENT_STATUS_CONFIG: Record<LodgementStatus, StatusConfig> = {
  pending: {
    variant: 'outline',
    className: 'border-amber-400 text-amber-700 bg-amber-50',
    label: 'Pending',
  },
  verified: {
    variant: 'outline',
    className: 'border-blue-500 text-blue-700 bg-blue-50',
    label: 'Verified',
  },
  approved: {
    variant: 'outline',
    className: 'border-green-500 text-green-700 bg-green-50',
    label: 'Approved',
  },
  rejected: {
    variant: 'destructive',
    label: 'Rejected',
  },
}

export const INVENTORY_STATUS_CONFIG: Record<InventoryStatus, StatusConfig> = {
  active: {
    variant: 'outline',
    className: 'border-green-500 text-green-700 bg-green-50',
    label: 'Active',
  },
  inactive: {
    variant: 'outline',
    className: 'border-gray-400 text-gray-700 bg-gray-50',
    label: 'Inactive',
  },
  out_of_stock: {
    variant: 'destructive',
    label: 'Out of Stock',
  },
}
