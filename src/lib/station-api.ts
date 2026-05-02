import apiClient from './apiClient'

// Types
export interface Station {
  id: number
  business_unit: number
  business_unit_name: string
  business_unit_code: string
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

export interface PumpReading {
  id: number
  pump: number
  pump_number: string
  station_code: string
  product_name: string
  date: string
  shift: 'morning' | 'afternoon' | 'night'
  opening_meter: string
  closing_meter: string
  volume_sold: string
  unit_price: string
  revenue: string
  attendant_name: string
  recorded_by: number
  recorded_by_name: string
  created_at: string
  updated_at: string
}

export interface AccessoryItem {
  id: number
  station: number
  station_code: string
  item_type: string
  item_type_display: string
  current_stock: number
  min_stock: number
  reorder_level: number
  is_low_stock: boolean
  unit_price: string
  inventory_value: string
  last_restocked: string | null
  created_at: string
  updated_at: string
}

export interface AccessoryTransaction {
  id: number
  accessory_item: number
  accessory_item_type: string
  station_code: string
  date: string
  time: string
  transaction_type: 'sale' | 'return' | 'restock' | 'damage'
  transaction_type_display: string
  quantity: number
  unit_price: string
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

  // Pumps
  getPumps: async (params?: Record<string, any>): Promise<PaginatedResponse<Pump>> => {
    return apiClient.get('/pumps/', { params })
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

  getLowStockAccessories: async (): Promise<AccessoryItem[]> => {
    return apiClient.get('/accessories/items/low_stock/')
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
