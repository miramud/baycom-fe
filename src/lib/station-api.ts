import apiClient from './apiClient'

// Types
export interface Station {
  id: number
  business_unit: number
  business_unit_name: string
  business_unit_code: string
  /** The business unit's sales activity (lpg_retail, lpg_mega…); null until set up */
  activity_type: string | null
  /** Set when the unit is an internal depot (Kuchikau): it supplies other units, no pumps */
  internal_depot: number | null
  station_code: string
  station_type: 'retail' | 'mega'
  location_coordinates: string
  capacity_pms: string
  capacity_ago: string
  capacity_lpg: string
  capacity_dpk: string
  manager_name: string
  manager_phone: string
  status: 'active' | 'inactive' | 'maintenance'
  created_at: string
  updated_at: string
}

export interface Pump {
  id: number
  station: number
  station_code: string
  product: number
  product_name: string
  product_code: string
  pump_number: string
  nozzle_count: number
  current_meter_reading: string
  status: 'active' | 'faulty' | 'maintenance' | 'inactive'
  last_calibrated: string | null
  created_at: string
  updated_at: string
}

export interface Tank {
  id: number
  station: number
  station_code: string
  product: number
  product_name: string
  product_code: string
  tank_number: string
  capacity: string
  current_level: string
  min_level: string
  fill_percentage: number
  calibration_chart: any
  last_calibrated: string | null
  status: 'active' | 'inactive' | 'faulty' | 'maintenance'
  created_at: string
  updated_at: string
}

export interface TankReading {
  id: number
  tank: number
  tank_number: string
  station_code: string
  product_name: string
  date: string
  time: string
  dip_measurement: string
  volume: string
  temperature: string | null
  water_level: string
  recorded_by: number
  recorded_by_name: string
  remarks: string
  created_at: string
}

/** A pump's meter reading for a day, on the station's business unit (sales/pump-readings). */
export interface PumpReading {
  id: number
  business_unit: number
  product: number
  pump_number: string
  opening_meter: string
  closing_meter: string
  volume_sold: string
  unit_price: string
  total_amount: string
  date: string
  shift: '' | 'morning' | 'afternoon' | 'night'
  created_at: string
  updated_at: string
  created_by: number | null
}

export interface AccessoryItem {
  id: number
  station: number
  station_code: string
  item_type: string
  item_type_display: string
  name: string
  brand: string
  lot: string
  label: string
  current_stock: string
  min_stock: string
  reorder_level: string
  is_low_stock: boolean
  unit_price: string
  cost_price: string | null
  inventory_value: string
  last_restocked: string | null
  created_at: string
  updated_at: string
}

export interface AccessoryTransaction {
  id: number
  accessory_item: number
  accessory_item_type: string
  accessory_item_label: string
  station_code: string
  date: string
  time: string
  transaction_type: 'sale' | 'return' | 'restock' | 'damage'
  transaction_type_display: string
  quantity: string
  unit_price: string
  cost_price: string | null
  total_amount: string
  deposit_amount: string
  remarks: string
  recorded_by: number
  recorded_by_name: string
  created_at: string
}

export interface StationExpense {
  id: number
  station: number
  station_code: string
  expense_type: 'direct' | 'memo'
  expense_type_display: string
  category: string
  category_display: string
  date: string
  amount: string
  description: string
  receipt_number: string
  memo_reference: string
  memo_approved_by: string
  memo_approved_date: string | null
  status: 'pending' | 'approved' | 'paid' | 'rejected'
  status_display: string
  payment_method: string
  payment_date: string | null
  payment_reference: string
  attachment_url: string
  remarks: string
  recorded_by: number
  recorded_by_name: string
  approved_by: number | null
  approved_by_name: string
  is_memo_based: boolean
  is_paid: boolean
  created_at: string
  updated_at: string
}

export interface Product {
  id: number
  name: string
  code: string
  category: string
  unit: string
  current_price: string
  tax_rate: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface DailyStockControl {
  id: number
  station: number
  station_code: string
  product: number
  product_name: string
  product_code: string
  date: string
  opening_stock: string
  receipts: string
  sales: string
  expected_closing: string
  physical_dipping: string
  variance: string
  variance_type: 'shortage' | 'overage' | 'balanced'
  remarks: string
  recorded_by: number
  recorded_by_name: string
  verified_by: number | null
  verified_by_name: string
  status: 'verified' | 'pending' | 'investigating'
  created_at: string
  updated_at: string
}

export interface InventoryBatch {
  id: number
  product: number
  product_name: string
  product_code: string
  business_unit: number
  business_unit_name: string
  batch_number: string
  quantity_ordered: string
  quantity_received: string
  remaining_quantity: string
  transit_loss: string
  cost_per_unit: string
  total_cost: string
  supplier_name: string
  received_date: string
  created_at: string
  updated_at: string
}

export interface PumpUsage {
  pump_number: string
  readings: number
  volume: string
  value: string
  first: string
  last: string
  last_closing_meter: string | null
}

export interface StationMonth {
  year: number
  month: number
  source_file: string | null
  carried_forward: boolean
  imported_at: string | null
}

export type ReconStatus = 'match' | 'explained' | 'differs' | null

export interface ReconRow {
  label: string
  unit: 'kg' | '₦' | ''
  workbook: number | null
  system: number | null
  diff: number | null
  match: boolean | null
  status: ReconStatus
  note: string
}

export interface ReconSection {
  key: string
  title: string
  rows: ReconRow[]
}

export interface ReconDay {
  date: string
  match?: boolean | null
  workbook: null | {
    opening: number; received: number; sold: number; closing: number; price: number; value: number
    pump_kg: number | null; gauge_pct: number | null; gauge_kg: number | null; overage: number
    pos: Record<string, number>; cash: number; takings: number; lodged: number | null; remarks: string
  }
  system: {
    opening: number | null; received: number | null; sold: number | null; value: number | null
    pump_kg: number | null; gauge_pct: number | null; gauge_kg: number | null; lodged: number | null
    physical: number | null; activity_id: number | null; count_gain?: number | null
  }
}

export interface ReconDelivery {
  day: string; dealer: string; bought: number; cost: number; sold: number; price: number; value: number
  margin: number | null; paid_flag: boolean | null; cash_short: number; overpaid: number; product_short: number
  remark: string; workbook_owed: number; where: string; match: boolean
  system: null | {
    entry_id: number; customer: string; quantity: number; total: number; amount_paid: number
    balance: number; profit: number; cost_price: number | null
  }
}

export interface ReconAccessory {
  lot: string; name: string; brand: string; stock: number; cost: number; price: number; sold: number
  sales_value: number | null; margin: number | null; left: number | null; match: boolean
  system: null | { item_id: number; sold: number; sales_value: number; left: number | null }
}

export interface MonthReconciliation {
  /** "plant" for the Kuchikau plant's template — see PlantMonthExtras */
  kind?: 'plant'
  station: { id: number; code: string; name: string; activity_type: string | null }
  year: number
  month: number
  error?: string
  report: null | {
    source_file: string; carried_forward: boolean; imported_at: string; title: string | null
    notes: string[]; prepared_by: string | null; inventory_date: string | null
  }
  sections: ReconSection[]
  days: ReconDay[]
  deliveries: ReconDelivery[]
  unmatched_deliveries?: { entry_id: number; day: string; customer: string; quantity: number; total: number }[]
  accessories: ReconAccessory[]
  purchases: { day: string | null; description: string; stated_kg: number | null; kg: number; price: number; amount: number; remark: string; where: string }[]
  expenses: {
    workbook: { day: string | null; description: string; amount: number; where: string }[]
    system: { id: number; date: string; category: string; description: string; amount: number }[]
  }
  recon_rows: {
    row: number; product: string; volume: number | null; cost: number | null; purchase_value: number | null
    supplier: string; sold: number | null; price: number | null; value: number | null; total_value: number | null
    margin: number | null; short_kg: number | null; short_cash: number | null
  }[]
  totals: { compared: number; matched: number; explained: number; differs: number; days_compared: number; days_matched: number }
  /** Every non-empty cell of every sheet: {sheet: [[row, {column: value}], …]} (with ?sheets=1) */
  sheets?: Record<string, [number, Record<string, string | number | boolean>][]>
}

/** The Kuchikau plant's month (kind: "plant") — every sheet of its workbook against the system. */
export interface PlantReconDay {
  date: string
  match: boolean | null
  workbook: null | {
    opening: number; received: number; truck: number; sold: number; dealers: number; adjustment: number
    closing: number; gauge_pct: number | null; gauge_kg: number | null; price: number; value: number
    pos: number; cash: number; transfer: number; remarks: string
  }
  system: null | {
    opening: number; book_opening: number; activity_id: number; received: number; transit_loss: number | null
    sent_out: number; sold: number; value: number | null; closing: number; physical: number | null
    shortage: number | null; lodged: number
  }
  gauge: null | { pct: number | null; kg: number | null }
}

export interface PlantLotUse {
  description: string; day: string | null; kg: number; price: number
  arrived: number; loss: number; open: number; loads: [string, number][]
}

export interface PlantMonthExtras {
  kind: 'plant'
  report: null | (MonthReconciliation['report'] & {
    days_of: [number, number] | null; purchases_of: [number, number] | null; purchases_title: string | null
  })
  sections: ReconSection[]
  purchases: { day: string | null; raw_date: string; description: string; kg: number; price: number | null; amount: number | null; where: string }[]
  lot_walk: PlantLotUse[]
  lots_source: string
  batches: { id: number; batch_number: string; received_date: string; supplier: string; kg: number; waybill: number | null; cost: number; value: number; remaining: number }[]
  days: PlantReconDay[]
  dealer_days: { date: string; match: boolean; workbook: { kg: number; price: number; value: number }; system: { kg: number; value: number } }[]
  dealer_price: number | null
  lodgement_days: {
    date: string; match: boolean
    workbook: { sales: number; lodged: number; diff: number; deposits: { kind: string; amount: number; bank: string; teller: string }[] }
    system: { expected: number; lodged: number; deposits: { bank: string; amount: number; reference: string }[] }
  }[]
  lodgement_bank: string | null
  gauge_days: {
    date: string; match: boolean
    workbook: null | { pct: number; kg: number; opening: number; variance: number | null }
    system: null | { tank: string; pct: number; kg: number; capacity: number }
  }[]
  tank: null | {
    tank_number: string; capacity: number; current_level: number; min_level: number; status: string
    others: { tank_number: string; capacity: number; status: string }[]
  }
  truck_days: { date: string; match: boolean | null; truck: number | null; sent_out: number; to_garki: number; to_dealers: number; dealers_delivered: number }[]
  inventory: [string, number | null][]
  summary: [string, number | null][]
  recon_rows: MonthReconciliation['recon_rows']
  expenses: MonthReconciliation['expenses']
}

/** Kuchikau ↔ Garki: what the plant supplied, what Garki and the dealers sold, the cost due back. */
export interface SupplyBookMonth {
  year: number; month: number; label: string
  kuchikau: {
    opening_kg: number | null; received_kg: number; received_value: number
    received_by_source: { source: string; kg: number; value: number }[]
    missing_workbook_kg: number | null
    dispatched_kg: number; dispatched_value: number; dispatched_cost_per_kg: number | null
    sold_kg: number; book_closing_kg: number | null; physical_closing_kg: number | null
  }
  garki: {
    received_kg: number; received_value: number; received_by_source: { source: string; kg: number; value: number }[]
    sold_kg: number; sales_value: number; cost_of_sales: number; margin: number; closing_kg: number | null
  }
  dealers: {
    received_kg: number; received_value: number; sold_kg: number; sales_value: number
    cost_of_sales: number; margin: number; owed_by_dealers: number
  }
  truck: { picked_up_kg: number; to_garki_kg: number; to_dealers_kg: number; difference_kg: number }
  due_to_kuchikau: number
  due_to_kuchikau_to_date: number
}

export interface SupplyBook {
  year: number
  error?: string
  units: Record<'kuchikau' | 'garki' | 'dealers', null | { id: number; name: string; code: string }>
  months: SupplyBookMonth[]
  totals: Record<string, number>
  /** Kuchikau's depot cut-over: the book covers only the months before it (Phase 7). */
  operations_start?: string | null
  note?: string
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

// Station Operations API
export const stationApi = {
  // Products
  getProducts: async (params?: Record<string, any>): Promise<PaginatedResponse<Product>> => {
    return apiClient.get('/products/', { params })
  },

  // Stations
  getStations: async (params?: Record<string, any>): Promise<PaginatedResponse<Station>> => {
    return apiClient.get('/stations/', { params })
  },

  getStation: async (id: number): Promise<Station> => {
    return apiClient.get(`/stations/${id}/`)
  },

  getStationDashboard: async (id: number): Promise<any> => {
    return apiClient.get(`/stations/${id}/dashboard/`)
  },

  // Month reconciliation: the imported workbook against the system
  getMonthReports: async (id: number): Promise<StationMonth[]> => {
    return apiClient.get(`/stations/${id}/month-reports/`)
  },

  getSupplyBook: async (year: number): Promise<SupplyBook> => {
    return apiClient.get('/stations/supply-book/', { params: { year } })
  },

  getMonthReconciliation: async (
    id: number, year: number, month: number, withSheets = false,
  ): Promise<MonthReconciliation> => {
    return apiClient.get(`/stations/${id}/month-reconciliation/`, {
      params: { year, month, ...(withSheets ? { sheets: 1 } : {}) },
    })
  },

  // Pumps
  getPumps: async (params?: Record<string, any>): Promise<PaginatedResponse<Pump>> => {
    return apiClient.get('/pumps/', { params })
  },

  /** Per pump: readings, quantity and value dispensed, first/last day, last closing meter. */
  getPumpUsage: async (stationId: number, params?: { date_from?: string; date_to?: string }): Promise<PumpUsage[]> => {
    return apiClient.get('/pumps/usage/', { params: { station: stationId, ...params } })
  },

  getPump: async (id: number): Promise<Pump> => {
    return apiClient.get(`/pumps/${id}/`)
  },

  createPump: async (data: Partial<Pump>): Promise<Pump> => {
    return apiClient.post('/pumps/', data)
  },

  updatePump: async (id: number, data: Partial<Pump>): Promise<Pump> => {
    return apiClient.patch(`/pumps/${id}/`, data)
  },

  deletePump: async (id: number): Promise<void> => {
    return apiClient.delete(`/pumps/${id}/`)
  },

  // Tanks
  getTanks: async (params?: Record<string, any>): Promise<PaginatedResponse<Tank>> => {
    return apiClient.get('/tanks/', { params })
  },

  getTank: async (id: number): Promise<Tank> => {
    return apiClient.get(`/tanks/${id}/`)
  },

  createTank: async (data: Partial<Tank>): Promise<Tank> => {
    return apiClient.post('/tanks/', data)
  },

  updateTank: async (id: number, data: Partial<Tank>): Promise<Tank> => {
    return apiClient.patch(`/tanks/${id}/`, data)
  },

  deleteTank: async (id: number): Promise<void> => {
    return apiClient.delete(`/tanks/${id}/`)
  },

  getLowLevelTanks: async (): Promise<Tank[]> => {
    return apiClient.get('/tanks/low_levels/')
  },

  // Tank Readings
  getTankReadings: async (params?: Record<string, any>): Promise<PaginatedResponse<TankReading>> => {
    return apiClient.get('/tank-readings/', { params })
  },

  createTankReading: async (data: Partial<TankReading>): Promise<TankReading> => {
    return apiClient.post('/tank-readings/', data)
  },

  getLatestTankReadingsByStation: async (stationId: number): Promise<TankReading[]> => {
    return apiClient.get('/tank-readings/latest_by_station/', { params: { station: stationId } })
  },

  // Pump Readings (from sales module)
  getPumpReadings: async (params?: Record<string, any>): Promise<PaginatedResponse<PumpReading>> => {
    return apiClient.get('/sales/pump-readings/', { params })
  },

  createPumpReading: async (data: Partial<PumpReading>): Promise<PumpReading> => {
    return apiClient.post('/sales/pump-readings/', data)
  },

  updatePumpReading: async (id: number, data: Partial<PumpReading>): Promise<PumpReading> => {
    return apiClient.patch(`/sales/pump-readings/${id}/`, data)
  },

  deletePumpReading: async (id: number): Promise<void> => {
    return apiClient.delete(`/sales/pump-readings/${id}/`)
  },

  // Daily Stock Controls (from inventory module)
  getDailyStockControls: async (params?: Record<string, any>): Promise<PaginatedResponse<DailyStockControl>> => {
    return apiClient.get('/inventory/daily-stock-controls/', { params })
  },

  getDailyStockControl: async (id: number): Promise<DailyStockControl> => {
    return apiClient.get(`/inventory/daily-stock-controls/${id}/`)
  },

  createDailyStockControl: async (data: Partial<DailyStockControl>): Promise<DailyStockControl> => {
    return apiClient.post('/inventory/daily-stock-controls/', data)
  },

  updateDailyStockControl: async (id: number, data: Partial<DailyStockControl>): Promise<DailyStockControl> => {
    return apiClient.patch(`/inventory/daily-stock-controls/${id}/`, data)
  },

  deleteDailyStockControl: async (id: number): Promise<void> => {
    return apiClient.delete(`/inventory/daily-stock-controls/${id}/`)
  },

  verifyDailyStockControl: async (id: number): Promise<DailyStockControl> => {
    return apiClient.post(`/inventory/daily-stock-controls/${id}/verify/`)
  },

  investigateDailyStockControl: async (id: number, remarks: string): Promise<DailyStockControl> => {
    return apiClient.post(`/inventory/daily-stock-controls/${id}/investigate/`, { remarks })
  },

  // Accessories
  getAccessoryItems: async (params?: Record<string, any>): Promise<PaginatedResponse<AccessoryItem>> => {
    return apiClient.get('/accessories/items/', { params })
  },

  getAccessoryItem: async (id: number): Promise<AccessoryItem> => {
    return apiClient.get(`/accessories/items/${id}/`)
  },

  createAccessoryItem: async (data: Partial<AccessoryItem>): Promise<AccessoryItem> => {
    return apiClient.post('/accessories/items/', data)
  },

  updateAccessoryItem: async (id: number, data: Partial<AccessoryItem>): Promise<AccessoryItem> => {
    return apiClient.patch(`/accessories/items/${id}/`, data)
  },

  deleteAccessoryItem: async (id: number): Promise<void> => {
    return apiClient.delete(`/accessories/items/${id}/`)
  },

  // Paginated (page, page_size); takes the item list's filters, e.g. station.
  getLowStockAccessories: async (params?: Record<string, any>): Promise<PaginatedResponse<AccessoryItem>> => {
    return apiClient.get('/accessories/items/low_stock/', { params })
  },

  getAccessoryInventorySummary: async (stationId: number): Promise<any> => {
    return apiClient.get('/accessories/items/inventory_summary/', { params: { station: stationId } })
  },

  // Accessory Transactions
  getAccessoryTransactions: async (params?: Record<string, any>): Promise<PaginatedResponse<AccessoryTransaction>> => {
    return apiClient.get('/accessories/transactions/', { params })
  },

  createAccessoryTransaction: async (data: Partial<AccessoryTransaction>): Promise<AccessoryTransaction> => {
    return apiClient.post('/accessories/transactions/', data)
  },

  getAccessorySalesReport: async (params?: Record<string, any>): Promise<any> => {
    return apiClient.get('/accessories/transactions/sales_report/', { params })
  },

  // Station Expenses
  getExpenses: async (params?: Record<string, any>): Promise<PaginatedResponse<StationExpense>> => {
    return apiClient.get('/expenses/', { params })
  },

  getExpense: async (id: number): Promise<StationExpense> => {
    return apiClient.get(`/expenses/${id}/`)
  },

  createExpense: async (data: Partial<StationExpense>): Promise<StationExpense> => {
    return apiClient.post('/expenses/', data)
  },

  updateExpense: async (id: number, data: Partial<StationExpense>): Promise<StationExpense> => {
    return apiClient.patch(`/expenses/${id}/`, data)
  },

  deleteExpense: async (id: number): Promise<void> => {
    return apiClient.delete(`/expenses/${id}/`)
  },

  approveExpense: async (id: number): Promise<StationExpense> => {
    return apiClient.post(`/expenses/${id}/approve/`)
  },

  rejectExpense: async (id: number, remarks: string): Promise<StationExpense> => {
    return apiClient.post(`/expenses/${id}/reject/`, { remarks })
  },

  markExpensePaid: async (id: number, data: { payment_method?: string; payment_date?: string; payment_reference?: string }): Promise<StationExpense> => {
    return apiClient.post(`/expenses/${id}/mark_paid/`, data)
  },

  getExpensesSummary: async (params?: Record<string, any>): Promise<any> => {
    return apiClient.get('/expenses/summary/', { params })
  },

  getPendingExpenses: async (stationId?: number): Promise<StationExpense[]> => {
    return apiClient.get('/expenses/pending_approval/', { params: stationId ? { station: stationId } : {} })
  },

  getExpensesByCategory: async (params?: Record<string, any>): Promise<any> => {
    return apiClient.get('/expenses/by_category/', { params })
  },

  // Inventory Batches (Purchases/Receipts)
  getInventoryBatches: async (params?: Record<string, any>): Promise<PaginatedResponse<InventoryBatch>> => {
    return apiClient.get('/inventory/batches/', { params })
  },

  getInventoryBatch: async (id: number): Promise<InventoryBatch> => {
    return apiClient.get(`/inventory/batches/${id}/`)
  },
}

export default stationApi
