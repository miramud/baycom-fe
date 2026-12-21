import apiClient from './apiClient'

// Types
export interface Vehicle {
  id: number
  registration_number: string
  truck_type: string
  capacity_liters: number
  purchase_price: string
  purchase_date: string
  total_trips: number
  total_earnings: string
  total_revenue: string
  total_expenses: string
  roi_percentage: number
  is_active: boolean
  fleet_manager: string
  fleet: '' | 'main' | 'chinese'
  default_driver: number | null
  default_driver_name: string | null
  business_entity: 'BAYSCOM' | 'AYM-SHAFA'
  created_at: string
  updated_at: string
}

export interface Trip {
  id: number
  trip_number: string
  waybill_number: string
  vehicle: number
  vehicle_registration: string
  driver: number
  product: number | null
  product_name: string
  product_code: string
  business_entity: 'BAYSCOM' | 'AYM-SHAFA'
  loading_depot: string
  origin: string
  destination: string
  origin_state: string
  destination_state: string
  volume_liters: string
  quantity_unit: 'litres' | 'tonnes'
  rate_per_liter: string
  total_revenue: string
  fuel_expenses: string
  driver_allowances: string
  maintenance_expenses: string
  tolls_levies: string
  other_expenses: string
  total_expenses: string
  net_profit: string
  profit_margin: number
  charged_amount: string
  amount_paid: string
  amount_due: string
  trip_date: string
  driver_name: string
  driver_phone: string
  status: 'draft' | 'in-transit' | 'completed' | 'cancelled'
  remarks: string
  created_by: number
  created_by_name: string
  created_at: string
  updated_at: string
}

export interface TripTotals {
  trips: number
  completed: number
  revenue: string
  expenses: string
  profit: string
}

export interface TripsSummary extends TripTotals {
  by_company: Record<'BAYSCOM' | 'AYM-SHAFA', TripTotals>
  aym_shafa_account?: { charged: string; paid: string; owed: string }
}

export interface LogisticsDriver {
  id: number
  name: string
  phone: string
  license_number: string
  status: 'active' | 'on_trip' | 'inactive'
  assigned_plates: string[]
}

export interface TripRate {
  id: number
  origin_state: string
  destination_state: string
  product: number
  product_name: string
  product_code: string
  rate_per_liter: string
  effective_from: string
  effective_to: string | null
  is_active: boolean
  created_by: number
  created_by_name: string
  created_at: string
  updated_at: string
}

export interface TripExpense {
  id: number
  trip: number
  trip_number: string
  expense_type: 'fuel' | 'feeding' | 'admin_charges' | 'other' | 'driver_allowance' | 'maintenance' | 'tolls_levies'
  expense_type_display: string
  amount: string
  description: string
  receipt_number: string
  date: string
  recorded_by: number
  recorded_by_name: string
  created_at: string
  updated_at: string
}

export interface MonthlyPL {
  month: string
  total_trips: number
  bayscom_trips: number
  shafa_trips: number
  bayscom_revenue: string
  shafa_revenue: string
  month_total_income: string
  month_total_expense: string
  /** the fleet's groups */
  fuel: string
  feeding: string
  admin_charges: string
  other_trip: string
  trip_expenses: string
  maintenance: string
  salary: string
  bonus: string
  general_expenses: string
  totals_only: boolean
  total_revenue: string
  fuel_expenses: string
  driver_allowances: string
  maintenance_expenses: string
  tolls_levies: string
  other_expenses: string
  total_expenses: string
  net_profit: string
  profit_margin: number
}

export interface FleetExpense {
  id: number
  fleet: 'main' | 'chinese'
  fleet_display: string
  vehicle: number | null
  vehicle_registration: string | null
  category: 'salary' | 'bonus' | 'other'
  category_display: string
  date: string
  amount: string
  description: string
  receipt_number: string
}

export interface ProductBreakdown {
  product_code: string
  product_name: string
  trips: number
  revenue: string
  expenses: string
  profit: string
  profit_margin: number
}

export interface TruckPerformance {
  vehicle_id: number
  registration_number: string
  truck_type: string
  fleet?: string
  trips: number
  revenue: string
  expenses: string
  profit: string
  roi_percentage: number
}

export interface RouteAnalysis {
  origin_state: string
  destination_state: string
  product_code: string
  trips: number
  total_volume: string
  average_rate: string
  revenue: string
  expenses: string
  profit: string
}

export interface VehicleMaintenance {
  id: number
  vehicle: number
  vehicle_registration: string
  maintenance_type: 'tire_replacement' | 'servicing' | 'insurance' | 'road_tax' | 'accident_repair' | 'parts' | 'other'
  description: string
  amount: string
  receipt_number: string
  date: string
  recorded_by: number
  recorded_by_name: string
  created_at: string
  updated_at: string
}

export interface VehicleLedgerEntry {
  id: string  // e.g. 'trip-12', 'maintenance-3'
  date: string
  waybill_number: string | null  // null for maintenance
  loading_depot: string | null
  destination: string | null
  description: string
  qty_discharged: number | null
  rate: number | null
  debit: string  // expenses/maintenance
  credit: string  // trip revenue
  balance: string  // running balance
  type: 'trip' | 'maintenance' | 'expense' | 'month_total'
  reference_id: number  // trip_id or maintenance_id
  expense_category?: string  // for expense type entries
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface VehicleLedgerResponse extends PaginatedResponse<VehicleLedgerEntry> {
  total_credit: string
  total_debit: string
  closing_balance: string
}

export interface VehicleMaintenanceResponse extends PaginatedResponse<VehicleMaintenance> {
  total_amount: string
}

// Logistics API
export const logisticsApi = {
  // Drivers
  getDrivers: async (params?: Record<string, any>): Promise<PaginatedResponse<LogisticsDriver>> => {
    return apiClient.get('/logistics/drivers/', { params })
  },

  // Salaries, bonuses and other fleet expenses (not tied to a trip)
  getFleetExpenses: async (params?: Record<string, any>): Promise<PaginatedResponse<FleetExpense>> => {
    return apiClient.get('/logistics/fleet-expenses/', { params })
  },
  createFleetExpense: async (data: Partial<FleetExpense>): Promise<FleetExpense> => {
    return apiClient.post('/logistics/fleet-expenses/', data)
  },
  deleteFleetExpense: async (id: number): Promise<void> => {
    return apiClient.delete(`/logistics/fleet-expenses/${id}/`)
  },

  // Vehicles (Fleet Management)
  getVehicles: async (params?: Record<string, any>): Promise<PaginatedResponse<Vehicle>> => {
    return apiClient.get('/logistics/vehicles/', { params })
  },

  getVehicle: async (id: number): Promise<Vehicle> => {
    return apiClient.get(`/logistics/vehicles/${id}/`)
  },

  createVehicle: async (data: Partial<Vehicle>): Promise<Vehicle> => {
    return apiClient.post('/logistics/vehicles/', data)
  },

  updateVehicle: async (id: number, data: Partial<Vehicle>): Promise<Vehicle> => {
    return apiClient.patch(`/logistics/vehicles/${id}/`, data)
  },

  deleteVehicle: async (id: number): Promise<void> => {
    return apiClient.delete(`/logistics/vehicles/${id}/`)
  },

  getVehiclePerformance: async (id: number, params?: Record<string, any>): Promise<TruckPerformance> => {
    return apiClient.get(`/logistics/vehicles/${id}/performance/`, { params })
  },

  // Trips
  getTrips: async (params?: Record<string, any>): Promise<PaginatedResponse<Trip>> => {
    return apiClient.get('/logistics/trips/', { params })
  },

  // Totals over every trip matching the same filters as getTrips (all pages)
  getTripsSummary: async (params?: Record<string, any>): Promise<TripsSummary> => {
    return apiClient.get('/logistics/trips/summary/', { params })
  },

  getTrip: async (id: number): Promise<Trip> => {
    return apiClient.get(`/logistics/trips/${id}/`)
  },

  createTrip: async (data: Partial<Trip>): Promise<Trip> => {
    return apiClient.post('/logistics/trips/', data)
  },

  updateTrip: async (id: number, data: Partial<Trip>): Promise<Trip> => {
    return apiClient.patch(`/logistics/trips/${id}/`, data)
  },

  deleteTrip: async (id: number): Promise<void> => {
    return apiClient.delete(`/logistics/trips/${id}/`)
  },

  updateTripStatus: async (id: number, status: string): Promise<Trip> => {
    return apiClient.post(`/logistics/trips/${id}/update_status/`, { status })
  },

  completeTrip: async (id: number): Promise<Trip> => {
    return apiClient.post(`/logistics/trips/${id}/complete/`)
  },

  cancelTrip: async (id: number, reason: string): Promise<Trip> => {
    return apiClient.post(`/logistics/trips/${id}/cancel/`, { reason })
  },

  // Trip Expenses
  getTripExpenses: async (params?: Record<string, any>): Promise<PaginatedResponse<TripExpense>> => {
    return apiClient.get('/logistics/trip-expenses/', { params })
  },

  createTripExpense: async (data: Partial<TripExpense>): Promise<TripExpense> => {
    return apiClient.post('/logistics/trip-expenses/', data)
  },

  updateTripExpense: async (id: number, data: Partial<TripExpense>): Promise<TripExpense> => {
    return apiClient.patch(`/logistics/trip-expenses/${id}/`, data)
  },

  deleteTripExpense: async (id: number): Promise<void> => {
    return apiClient.delete(`/logistics/trip-expenses/${id}/`)
  },

  // Trip Rates
  getTripRates: async (params?: Record<string, any>): Promise<PaginatedResponse<TripRate>> => {
    return apiClient.get('/logistics/trip-rates/', { params })
  },

  getTripRate: async (id: number): Promise<TripRate> => {
    return apiClient.get(`/logistics/trip-rates/${id}/`)
  },

  createTripRate: async (data: Partial<TripRate>): Promise<TripRate> => {
    return apiClient.post('/logistics/trip-rates/', data)
  },

  updateTripRate: async (id: number, data: Partial<TripRate>): Promise<TripRate> => {
    return apiClient.patch(`/logistics/trip-rates/${id}/`, data)
  },

  deleteTripRate: async (id: number): Promise<void> => {
    return apiClient.delete(`/logistics/trip-rates/${id}/`)
  },

  deactivateTripRate: async (id: number): Promise<TripRate> => {
    return apiClient.post(`/logistics/trip-rates/${id}/deactivate/`)
  },

  getActiveTripRate: async (params: {
    origin_state: string
    destination_state: string
    product: number
    date?: string
  }): Promise<TripRate> => {
    return apiClient.get('/logistics/trip-rates/get_active_rate/', { params })
  },

  // Reports
  getMonthlyPL: async (params?: Record<string, any>): Promise<MonthlyPL[]> => {
    return apiClient.get('/logistics/reports/monthly_pl/', { params })
  },

  getProductBreakdown: async (params?: Record<string, any>): Promise<ProductBreakdown[]> => {
    return apiClient.get('/logistics/reports/product_breakdown/', { params })
  },

  getTruckPerformance: async (params?: Record<string, any>): Promise<TruckPerformance[]> => {
    return apiClient.get('/logistics/reports/truck_performance/', { params })
  },

  getRouteAnalysis: async (params?: Record<string, any>): Promise<RouteAnalysis[]> => {
    return apiClient.get('/logistics/reports/route_analysis/', { params })
  },

  getDashboardSummary: async (params?: Record<string, any>): Promise<any> => {
    return apiClient.get('/logistics/reports/dashboard_summary/', { params })
  },

  // Export Reports
  exportTripsReport: async (params?: Record<string, any>): Promise<Blob> => {
    return apiClient.get('/logistics/reports/export_trips/', {
      params,
      responseType: 'blob'
    })
  },

  exportPLReport: async (params?: Record<string, any>): Promise<Blob> => {
    return apiClient.get('/logistics/reports/export_pl/', {
      params,
      responseType: 'blob'
    })
  },

  // Vehicle Maintenance
  getVehicleMaintenance: async (vehicleId: number, params?: Record<string, any>): Promise<VehicleMaintenanceResponse> => {
    return apiClient.get(`/logistics/vehicles/${vehicleId}/maintenance/`, { params })
  },

  getAllVehicleMaintenance: async (params?: Record<string, any>): Promise<PaginatedResponse<VehicleMaintenance>> => {
    return apiClient.get('/logistics/vehicle-maintenance/', { params })
  },

  createVehicleMaintenance: async (data: Partial<VehicleMaintenance>): Promise<VehicleMaintenance> => {
    return apiClient.post('/logistics/vehicle-maintenance/', data)
  },

  updateVehicleMaintenance: async (id: number, data: Partial<VehicleMaintenance>): Promise<VehicleMaintenance> => {
    return apiClient.patch(`/logistics/vehicle-maintenance/${id}/`, data)
  },

  deleteVehicleMaintenance: async (id: number): Promise<void> => {
    return apiClient.delete(`/logistics/vehicle-maintenance/${id}/`)
  },

  // Vehicle Ledger
  // Paginated (page, page_size); balances run over the whole ledger. order: 'desc' lists newest first.
  getVehicleLedger: async (vehicleId: number, params?: Record<string, any>): Promise<VehicleLedgerResponse> => {
    return apiClient.get(`/logistics/vehicles/${vehicleId}/ledger/`, { params })
  },
}

export default logisticsApi
