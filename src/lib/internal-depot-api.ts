import api from './api-client'

/**
 * Internal depots (Kuchikau): our own units that hold bulk stock and sell it
 * to other units. Each receiving unit is the depot's customer: a dispatch is a
 * sale at the unit's price, and the unit receives it on a purchase order.
 */

export type ApprovalMode = 'off' | 'always' | 'above_threshold'
export type ApproverRole = 'depot_manager' | 'hq'

export const APPROVAL_MODE_LABELS: Record<ApprovalMode, string> = {
  off: 'Off: orders approve automatically',
  always: 'Always',
  above_threshold: 'Above a quantity',
}
export const APPROVER_ROLE_LABELS: Record<ApproverRole, string> = {
  depot_manager: 'Depot manager',
  hq: 'HQ',
}

export interface PolicyRoute {
  id?: number
  receiving_unit: number
  receiving_unit_name?: string
  min_cover_days: string | null
  target_cover_days: string | null
}

export interface DepotPolicy {
  id: number
  depot_product: number
  version: number
  effective_from: string
  approval_mode: ApprovalMode
  approval_threshold_qty: string | null
  approver_role: ApproverRole
  receipt_overdue_hours: number
  min_cover_days: string
  target_cover_days: string
  change_reason: string
  is_backdated: boolean
  routes: PolicyRoute[]
  created_by: number | null
  created_by_name: string | null
  created_at: string
}

export interface DepotProduct {
  id: number
  depot: number
  product: number
  product_name: string
  product_code: string
  unit_of_measure: string
  is_active: boolean
  current_policy: DepotPolicy | null
  upcoming_policy: DepotPolicy | null
}

export interface InternalDepot {
  id: number
  business_unit: number
  business_unit_name: string
  business_unit_code: string
  activity_type: string | null
  is_active: boolean
  /** Cut-over from the workbook history: dispatches and statements from this day (Phase 7). */
  operations_start: string | null
  /** Storage capacity in the product's unit (kg for LPG); null = not checked. */
  capacity: string | null
  notes: string
  products: DepotProduct[]
  created_at: string
  updated_at: string
}

/** A new policy version. Every field is sent; `routes` replaces the route overrides. */
export interface PolicyVersionInput {
  effective_from: string
  change_reason: string
  approval_mode: ApprovalMode
  approval_threshold_qty: string | null
  approver_role: ApproverRole
  receipt_overdue_hours: number
  min_cover_days: string
  target_cover_days: string
  routes: Omit<PolicyRoute, 'id' | 'receiving_unit_name'>[]
}

/** One of the depot's customer accounts: the internal account of a unit it supplies. */
export interface DepotCustomerAccount {
  customer: number
  customer_name: string
  customer_code: string
  receiving_unit: number
  receiving_unit_name: string
  balance: string
}

interface Paginated<T> {
  results: T[]
  count: number
}

const internalDepotApi = {
  list: (params?: Record<string, any>) =>
    api.get<Paginated<InternalDepot>>('internal-depots/', { page_size: 100, ...params }),
  register: (data: { business_unit: number; product?: number | null; notes?: string; operations_start?: string | null }) =>
    api.post<InternalDepot>('internal-depots/', data),
  update: (id: number, data: { is_active?: boolean; notes?: string; capacity?: number | null }) =>
    api.patch<InternalDepot>(`internal-depots/${id}/`, data),
  enableProduct: (depotId: number, product: number) =>
    api.post<InternalDepot>(`internal-depots/${depotId}/products/`, { product }),
  setProductActive: (depotProductId: number, is_active: boolean) =>
    api.patch<DepotProduct>(`internal-depot-products/${depotProductId}/`, { is_active }),
  policyHistory: (depotProductId: number) =>
    api.get<DepotPolicy[]>(`internal-depot-products/${depotProductId}/policies/`),
  createPolicyVersion: (depotProductId: number, data: PolicyVersionInput) =>
    api.post<DepotPolicy>(`internal-depot-products/${depotProductId}/policies/`, data),
  /** The depot's customer accounts, one per unit it supplies (created when first needed). */
  customerAccounts: (depotId: number) =>
    api.get<DepotCustomerAccount[]>(`internal-depots/${depotId}/customer-accounts/`),
}

export default internalDepotApi
