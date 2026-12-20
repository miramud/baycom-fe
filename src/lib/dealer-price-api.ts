import api from './api-client'

/**
 * Price lists: each customer's own price per kg, effective-dated, else the
 * default price. Used by LPG Trading for its dealers, and by the Kuchikau
 * depot (lpg_mega) for the units it supplies (their internal customer
 * accounts). Below-cost prices and sales need a reason; over-limit sales are flagged.
 */

export const PRICED_ACTIVITIES = ['lpg_trading', 'lpg_mega']

export interface ResolvedPrice {
  priced: boolean
  price: string | null
  source: 'dealer' | 'default' | 'wholesale' | null
  price_id: number | null
  effective_from: string | null
  cost: string | null
  below_cost: boolean
  credit: { credit_limit: string; balance: string; available: string | null; has_limit: boolean } | null
}

export interface PriceVersionSummary {
  id: number
  price: string
  effective_from: string
  margin: string | null
  below_cost: boolean
  below_cost_reason: string
  note: string
  set_by: string | null
}

export interface PriceListRow {
  customer: number | null
  customer_name: string
  current: PriceVersionSummary | null
  upcoming: PriceVersionSummary | null
  versions: number
}

export interface PriceList {
  business_unit: number
  product: number
  date: string
  cost: string | null
  rows: PriceListRow[]
}

export interface DealerPrice {
  id: number
  business_unit: number
  product: number
  customer: number | null
  customer_name: string
  price_per_unit: string
  effective_from: string
  cost_at_setting: string | null
  is_below_cost: boolean
  below_cost_reason: string
  note: string
  set_by: string | null
  created_at: string
}

export type FlagKind = 'price_below_cost' | 'sale_below_cost' | 'over_credit_limit'

export interface DealerSaleFlag {
  id: number
  kind: FlagKind
  customer: number | null
  customer_name: string
  product_name: string | null
  sale_entry: number | null
  date: string
  quantity: string | null
  price: string | null
  cost: string | null
  loss_per_unit: string | null
  credit_limit: string | null
  balance_after: string | null
  reason: string
  recorded_by: string | null
  created_at: string
}

interface Paginated<T> { results: T[]; count: number }

/** The backend's code for "below cost: give a reason". */
export const BELOW_COST_CODE = 'below_cost_reason_required'
export const errorCode = (error: any): string | undefined =>
  error?.response?.data?.code ?? error?.data?.code ?? error?.code

const dealerPriceApi = {
  resolve: (params: { activity_type: string; customer?: number | null; date?: string }) =>
    api.get<ResolvedPrice>('dealer-prices/resolve/', {
      activity_type: params.activity_type,
      ...(params.customer ? { customer: params.customer } : {}),
      ...(params.date ? { date: params.date } : {}),
    }),
  priceList: (activity_type: string, date?: string) =>
    api.get<PriceList>('dealer-prices/price-list/', { activity_type, ...(date ? { date } : {}) }),
  history: (params: { business_unit: number; product: number; customer?: number | null }) =>
    api.get<Paginated<DealerPrice>>('dealer-prices/', {
      business_unit: params.business_unit, product: params.product, page_size: 100,
      ...(params.customer ? { customer: params.customer } : { default: 1 }),
    }),
  setPrice: (data: {
    business_unit: number; product: number; customer?: number | null; price_per_unit: string
    effective_from: string; below_cost_reason?: string; note?: string
  }) => api.post<DealerPrice>('dealer-prices/', data),
  flags: (params: { activity_type: string; kind?: string; date_from?: string; date_to?: string }) =>
    api.get<Paginated<DealerSaleFlag>>('dealer-prices/flags/', { page_size: 100, ...params }),
}

export default dealerPriceApi
