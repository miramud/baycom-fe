// Auth Types
export interface User {
  id: number
  name: string
  email: string
  email_verified_at?: string
  created_at: string
  updated_at: string
  avatar?: string
  /** What the user's role lets them do (permission codenames): menus and buttons follow it */
  permissions?: string[]
  assigned_role_name?: string | null
  roles?: Role[]
  accessible_business_units_details?: { id: number; name: string; code: string }[]
  has_all_unit_access?: boolean
}

export interface Role {
  id: number
  name: string
  guard_name: string
  permissions?: Permission[]
}

export interface Permission {
  id: number
  name: string
  guard_name: string
}

export interface LoginForm {
  email: string
  password: string
}

// Business Types
export interface BusinessUnit {
  id: number
  unit_name: string
  unit_code: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// Item Types (categorized stock items)
export interface Item {
  id: number
  name: string
  code: string
  description?: string
  category: number
  category_name?: string
  unit_of_measure: string
  unit_of_measure_display?: string
  cost_price: number
  selling_price: number
  minimum_stock_level: number
  reorder_point: number
  track_inventory: boolean
  is_active: boolean
  image?: string
  created_at: string
  updated_at: string
}

export interface ItemCategory {
  id: number
  name: string
  category_type: string
  category_type_display?: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// Product Types (standalone products — no categories)
export interface Product {
  id: number
  name: string
  code: string
  description?: string
  unit_of_measure: string
  unit_of_measure_display?: string
  cost_price: number
  selling_price: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export type CustomerType = 'peddling' | 'lubricant' | 'trading'

export interface Customer {
  id: number
  customer_type: CustomerType
  customer_type_display: string
  customer_name: string
  customer_code: string
  phone: string
  email?: string
  address?: string
  credit_limit: number
  balance: number
  categories?: CustomerCategory[]
  created_at: string
  updated_at: string
}

export interface CustomerCategory {
  id: number
  category_name: string
  created_at: string
  updated_at: string
}

export interface Supplier {
  id: number
  supplier_name: string
  supplier_code: string
  phone: string
  email?: string
  address?: string
  balance: number
  created_at: string
  updated_at: string
}

// Inventory Types
export interface InventoryBatch {
  id: number
  item_id: number
  item?: Item
  business_unit_id: number
  business_unit?: BusinessUnit
  batch_number: string
  quantity: number
  remaining_quantity: number
  cost_per_unit: number
  total_cost: number
  received_date: string
  created_at: string
  updated_at: string
}

export interface DailyStockControl {
  id: number
  item_id: number
  item?: Item
  business_unit_id: number
  date: string
  opening_stock: number
  receipts: number
  sales: number
  book_closing: number
  physical_closing: number
  variance: number
  created_at: string
}

export interface InventoryTransaction {
  id: number
  item_id: number
  item?: Item
  business_unit_id: number
  transaction_type: 'receipt' | 'sale' | 'adjustment' | 'transfer' | 'transit_loss'
  quantity: number
  reference?: string
  notes?: string
  created_at: string
}

// Sales Types
export interface PumpReading {
  id: number
  business_unit_id: number
  item_id: number
  pump_number: string
  opening_meter: number
  closing_meter: number
  volume_sold: number
  date: string
  created_at: string
}

export interface SalesOrder {
  id: number
  customer_id: number
  customer?: Customer
  business_unit_id: number
  order_number: string
  total_amount: number
  status: string
  items?: SalesItem[]
  created_at: string
  updated_at: string
}

export interface SalesItem {
  id: number
  sales_order_id: number
  item_id?: number
  item?: Item
  product_id?: number
  product?: Product
  quantity: number
  unit_price: number
  total: number
}

export interface Lodgement {
  id: number
  business_unit_id: number
  sales_amount: number
  bank_deposit: number
  variance: number
  date: string
  bank_name?: string
  reference?: string
  created_at: string
}

// Procurement Types
export interface Memo {
  id: number
  memo_number: string
  supplier_id: number
  supplier?: Supplier
  business_unit_id: number
  total_amount: number
  status: 'draft' | 'pending' | 'approved' | 'rejected'
  items?: MemoItem[]
  created_at: string
  updated_at: string
}

export interface MemoItem {
  id: number
  memo_id: number
  item?: number | Item | null
  item_name?: string | null
  product?: number | Product | null
  product_name?: string | null
  quantity: number
  unit_price: number
  total: number
}

export interface PurchaseOrder {
  id: number
  po_number: string
  memo_id: number
  supplier_id: number
  supplier?: Supplier
  total_amount: number
  status: string
  items?: PurchaseItem[]
  created_at: string
  updated_at: string
}

export interface PurchaseItem {
  id: number
  purchase_order_id: number
  item?: number | Item | null
  item_name?: string | null
  product?: number | Product | null
  product_name?: string | null
  quantity: number
  unit_price: number
  total: number
}

// Logistics Types
export type VehicleActivity =
  | 'ago_peddling' | 'ago_trading'
  | 'pms_peddling' | 'pms_trading'
  | 'dpk_peddling' | 'dpk_trading'
  | 'lpg_peddling' | 'lpg_trading'
  | 'lubricant_peddling' | 'lubricant_trading'
  | 'general'

export interface Vehicle {
  id: number
  plate_number: string
  vehicle_type: string
  capacity: number
  activity: VehicleActivity | null
  status: 'active' | 'maintenance' | 'inactive'
  created_at: string
  updated_at: string
}

export interface Driver {
  id: number
  driver_name: string
  phone: string
  license_number: string
  status: 'active' | 'on_trip' | 'inactive'
  created_at: string
  updated_at: string
}

export interface Trip {
  id: number
  vehicle_id: number
  vehicle?: Vehicle
  driver_id: number
  driver?: Driver
  origin: string
  destination: string
  status: 'planned' | 'in_transit' | 'delivered' | 'completed'
  products?: TripProduct[]
  departure_date: string
  arrival_date?: string
  created_at: string
  updated_at: string
}

export interface TripProduct {
  id: number
  trip_id: number
  product_id: number
  product?: Product
  quantity_loaded: number
  quantity_delivered: number
  transit_loss: number
}

// Finance Types
export interface Expense {
  id: number
  business_unit_id: number
  category_id: number
  category?: ExpenseCategory
  amount: number
  description: string
  date: string
  created_at: string
}

export interface ExpenseCategory {
  id: number
  category_name: string
  created_at: string
}

export interface Payment {
  id: number
  supplier_id?: number
  supplier?: Supplier
  amount: number
  payment_method: string
  reference?: string
  date: string
  created_at: string
}

// API Types
export interface PaginatedResponse<T> {
  results: T[]
  count: number
  next: string | null
  previous: string | null
}

export interface ApiError {
  message: string
  errors?: Record<string, string[]>
}
