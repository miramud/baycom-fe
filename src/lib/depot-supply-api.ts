import api from './api-client'

/**
 * Depot supply: supply orders from internal depots, trucks in transit, and
 * receipts at the receiving unit. The receiving unit is the depot's customer:
 * a dispatch is a sale at the unit's price from the depot's price list, and it
 * raises a purchase order at the unit. The receipt is a goods received note
 * (GRN) on that order. The unit pays through the normal customer payments.
 */

export type OrderOrigin = 'request' | 'push'
export type OrderStatus = 'submitted' | 'approved' | 'partly_dispatched' | 'fulfilled' | 'closed' | 'rejected' | 'cancelled'
export type DispatchStatus = 'in_transit' | 'received' | 'returned' | 'reversed'

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  submitted: 'Waiting for approval',
  approved: 'Approved',
  partly_dispatched: 'Partly dispatched',
  fulfilled: 'Fulfilled',
  closed: 'Closed short',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}
export const DISPATCH_STATUS_LABELS: Record<DispatchStatus, string> = {
  in_transit: 'In transit',
  received: 'Received',
  returned: 'Returned to depot',
  reversed: 'Reversed',
}
export const OPEN_ORDER_STATUSES: OrderStatus[] = ['submitted', 'approved', 'partly_dispatched']

export interface SupplyOrder {
  id: number
  number: string
  depot: number
  depot_unit: number
  depot_name: string
  depot_product: number
  product: number
  product_name: string
  unit_of_measure: string
  receiving_unit: number
  receiving_unit_name: string
  origin: OrderOrigin
  status: OrderStatus
  order_date: string
  required_by: string | null
  requested_qty: string
  approved_qty: string | null
  dispatched_qty: string
  remaining_qty: string
  reserved_qty: string
  needs_approval: boolean
  approval_rule: Record<string, any>
  approved_by_name: string | null
  approved_at: string | null
  closed_by_name: string | null
  closed_at: string | null
  close_reason: string
  notes: string
  created_by_name: string | null
  created_at: string
  can_approve: boolean
}

export interface DispatchLot {
  batch: number
  batch_number: string
  quantity: string
  cost_per_unit: string
}

export interface Dispatch {
  id: number
  number: string
  order: number
  order_number: string
  status: DispatchStatus
  depot_unit: number
  depot_name: string
  receiving_unit: number
  receiving_unit_name: string
  /** The receiving unit's internal customer account at the depot. */
  customer: number
  customer_name: string
  /** The inter-unit sale entry booked at the depot on dispatch. */
  sale_entry: number | null
  product_name: string
  unit_of_measure: string
  dispatch_date: string
  dispatched_at: string
  waybill_number: string
  waybill_qty: string
  /** FIFO cost per unit of the lots dispatched. */
  unit_cost: string
  /** Selling price per unit from the depot's price list. */
  unit_price: string
  /** Waybill quantity × price: what the receiving unit owes. */
  amount: string
  /** The depot's margin on this sale. */
  profit: string
  amount_paid: string | null
  balance_due: string | null
  payment_status: 'paid' | 'partial' | 'unpaid' | null
  /** Purchase order raised at the receiving unit (supplier: the depot). */
  purchase_order: number | null
  purchase_order_number: string | null
  /** Goods received note made at receipt. */
  grn: number | null
  grn_number: string | null
  lots: DispatchLot[]
  policy_snapshot: Record<string, any>
  overdue_at: string
  is_overdue: boolean
  trip: number | null
  trip_number: string | null
  vehicle: number | null
  driver: number | null
  truck_plate: string
  driver_name: string
  haulier_name: string
  received_qty: string | null
  received_date: string | null
  received_at: string | null
  received_by_name: string | null
  receipt_remarks: string
  receiver_tank_reading: string | null
  transit_loss_qty: string | null
  transit_loss_pct: string | null
  overage_qty: string
  needs_review: boolean
  /** Dispatched and received by the same person (the LPG officer): flagged for HQ / accounts. */
  self_received: boolean
  reviewed_by_name: string | null
  reviewed_at: string | null
  cancelled_at: string | null
  cancelled_by_name: string | null
  cancel_reason: string
  notes: string
  created_by_name: string | null
  created_at: string
}

export interface DepotStock {
  depot_product: number
  product: number
  product_name: string
  unit_of_measure: string
  is_active: boolean
  on_hand: string
  reserved: string
  free: string
  in_transit: string
}

export interface NewOrderInput {
  depot_product: number
  receiving_unit: number
  quantity: string
  origin: OrderOrigin
  required_by?: string | null
  notes?: string
}

export interface DispatchInput {
  waybill_qty: string
  dispatch_date?: string | null
  waybill_number?: string
  truck_plate?: string
  driver_name?: string
  haulier_name?: string
  notes?: string
  /** Required by the backend when the unit's price is below the FIFO cost. */
  below_cost_reason?: string
}

/** What a dispatch on a date would be sold at (GET depot-supply-orders/{id}/quote/). */
export interface DispatchQuote {
  date: string
  customer: number
  customer_name: string
  unit_price: string | null
  cost: string | null
  below_cost: boolean
  price_list_activity: string
}

/** Backend error codes on dispatch. */
export const NO_PRICE_CODE = 'no_price'

export interface ReceiveInput {
  received_qty: string
  received_date?: string | null
  remarks?: string
  receiver_tank_reading?: string | null
}

export const AGEING_LABELS = ['0-7', '8-30', '31-60', '60+'] as const
export type AgeingBucket = typeof AGEING_LABELS[number]

/** One receiving unit's account with a depot (GET depot-statements/). */
export interface UnitAccount {
  depot_unit: number
  depot_name: string
  customer: number
  customer_name: string
  customer_code: string
  receiving_unit: number
  receiving_unit_name: string
  dispatches: number
  quantity: string
  sales: string
  profit: string
  paid: string
  balance: string
  ageing: Record<AgeingBucket, string>
  oldest_unpaid: string | null
  oldest_unpaid_days: number | null
}


export interface ReplenishmentRow {
  depot_product: number
  product_name: string
  receiving_unit: number
  receiving_unit_name: string
  on_hand: string
  in_transit: string
  on_order: string
  avg_daily_sales: string
  cover_days: string | null
  min_cover_days: string
  target_cover_days: string
  tank_capacity: string | null
  suggested_qty: string
  suggest: boolean
  reason: string | null
}

export interface ReorderSignal {
  depot_product: number
  product_name: string
  on_hand: string
  reserved: string
  free: string
  avg_daily_dispatch: string
  cover_days: string | null
  threshold_days: number
  reorder: boolean
}

export interface TankVarianceRow {
  depot_product: number
  product_name: string
  date: string
  gauge: string
  book: string | null
  variance: string | null
  variance_pct: string | null
  alert: boolean
}

export interface InTransitReport {
  as_of: string
  total_qty: string
  total_value: string
  rows: { dispatch: number; number: string; receiving_unit_name: string; product_name: string; dispatch_date: string
    truck_plate: string; waybill_qty: string; unit_price: string; value: string; days_on_road: number
    received_date: string | null; status: DispatchStatus }[]
}

interface Paginated<T> {
  results: T[]
  count: number
}

export const unitLabel = (uom?: string) => (uom?.toLowerCase().startsWith('k') ? 'kg' : uom || 'units')

const depotSupplyApi = {
  orders: (params?: Record<string, any>) =>
    api.get<Paginated<SupplyOrder>>('depot-supply-orders/', { page_size: 100, ...params }),
  raiseOrder: (data: NewOrderInput) => api.post<SupplyOrder>('depot-supply-orders/', data),
  approve: (id: number, quantity?: string) =>
    api.post<SupplyOrder>(`depot-supply-orders/${id}/approve/`, quantity ? { quantity } : {}),
  reject: (id: number, reason: string) => api.post<SupplyOrder>(`depot-supply-orders/${id}/reject/`, { reason }),
  cancel: (id: number, reason: string) => api.post<SupplyOrder>(`depot-supply-orders/${id}/cancel/`, { reason }),
  dispatch: (orderId: number, data: DispatchInput) =>
    api.post<Dispatch>(`depot-supply-orders/${orderId}/dispatch/`, data),
  quote: (orderId: number, date?: string) =>
    api.get<DispatchQuote>(`depot-supply-orders/${orderId}/quote/`, date ? { date } : {}),

  dispatches: (params?: Record<string, any>) =>
    api.get<Paginated<Dispatch>>('depot-dispatches/', { page_size: 50, ...params }),
  receive: (id: number, data: ReceiveInput) => api.post<Dispatch>(`depot-dispatches/${id}/receive/`, data),
  markReviewed: (id: number, notes = '') => api.post<Dispatch>(`depot-dispatches/${id}/mark-reviewed/`, { notes }),
  returnToDepot: (id: number, reason: string) =>
    api.post<Dispatch>(`depot-dispatches/${id}/return-to-depot/`, { reason }),
  reverse: (id: number, reason: string) => api.post<Dispatch>(`depot-dispatches/${id}/reverse/`, { reason }),

  stock: (depotId: number) => api.get<DepotStock[]>(`internal-depots/${depotId}/stock/`),

  /** Each unit's account with the depot: sales, payments, balance and ageing. */
  statements: (as_of?: string) => api.get<UnitAccount[]>('depot-statements/', as_of ? { as_of } : {}),
  replenishment: (depotId: number) => api.get<ReplenishmentRow[]>(`internal-depots/${depotId}/replenishment/`),
  pushSuggestions: (depotId: number, items: { depot_product: number; receiving_unit: number; quantity: string }[]) =>
    api.post<{ orders: { id: number; number: string; status: OrderStatus }[] }>(
      `internal-depots/${depotId}/replenishment/push/`, { items }),
  reorderSignal: (depotId: number) => api.get<ReorderSignal[]>(`internal-depots/${depotId}/reorder-signal/`),
  tankVariance: (depotId: number, params: { date_from?: string; date_to?: string }) =>
    api.get<TankVarianceRow[]>(`internal-depots/${depotId}/tank-variance/`, params),
  inTransit: (depotId: number, as_of?: string) =>
    api.get<InTransitReport>(`internal-depots/${depotId}/in-transit/`, as_of ? { as_of } : {}),
}

export default depotSupplyApi
