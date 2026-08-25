import React from 'react'
import { Badge } from './Badge'
import {
  MemoStatus,
  PurchaseOrderStatus,
  PaymentStatus,
  LodgementStatus,
  InventoryStatus,
  DeliveryStatus,
  MEMO_STATUS_CONFIG,
  PURCHASE_ORDER_STATUS_CONFIG,
  PAYMENT_STATUS_CONFIG,
  LODGEMENT_STATUS_CONFIG,
  INVENTORY_STATUS_CONFIG,
  DELIVERY_STATUS_CONFIG,
  StatusConfig,
} from '@/constants/status'

type StatusType = MemoStatus | PurchaseOrderStatus | PaymentStatus | LodgementStatus | InventoryStatus | DeliveryStatus

interface StatusBadgeProps {
  status: StatusType
  type: 'memo' | 'purchase_order' | 'payment' | 'lodgement' | 'inventory' | 'delivery'
  customLabel?: string
}

const getStatusConfig = (status: StatusType, type: StatusBadgeProps['type']): StatusConfig => {
  switch (type) {
    case 'memo':
      return MEMO_STATUS_CONFIG[status as MemoStatus] || { variant: 'secondary', label: status }
    case 'purchase_order':
      return PURCHASE_ORDER_STATUS_CONFIG[status as PurchaseOrderStatus] || { variant: 'secondary', label: status }
    case 'payment':
      return PAYMENT_STATUS_CONFIG[status as PaymentStatus] || { variant: 'secondary', label: status }
    case 'lodgement':
      return LODGEMENT_STATUS_CONFIG[status as LodgementStatus] || { variant: 'secondary', label: status }
    case 'inventory':
      return INVENTORY_STATUS_CONFIG[status as InventoryStatus] || { variant: 'secondary', label: status }
    case 'delivery':
      return DELIVERY_STATUS_CONFIG[status as DeliveryStatus] || { variant: 'secondary', label: status }
    default:
      return { variant: 'secondary', label: status }
  }
}

export function StatusBadge({ status, type, customLabel }: StatusBadgeProps) {
  const config = getStatusConfig(status, type)

  return (
    <Badge variant={config.variant} className={config.className}>
      {customLabel || config.label}
    </Badge>
  )
}
