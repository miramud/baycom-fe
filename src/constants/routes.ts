export const ROUTES = {
  HOME: '/',
  DASHBOARD: '/dashboard',

  AUTH: {
    LOGIN: '/auth/login',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    CHANGE_PASSWORD: '/auth/change-password',
    MFA_VERIFY: '/auth/mfa-verify',
  },

  // Users & Roles
  USERS: {
    INDEX: '/users',
    ROLES: '/users/roles',
  },

  // Business Units
  BUSINESS_UNITS: {
    INDEX: '/business-units',
    SETTINGS: '/business-units/settings',
  },

  // Filling Stations
  FILLING_STATIONS: {
    INDEX: '/filling-stations',
  },

  // Items (categorized stock items)
  ITEMS: {
    INDEX: '/items',
    CATEGORIES: '/items/categories',
  },

  // Products (standalone — no categories)
  PRODUCTS: {
    INDEX: '/products',
  },

  // Inventory
  INVENTORY: {
    STOCK_LEDGER: '/inventory/stock-ledger',
    BATCH_TRACKING: '/inventory/batches',
    DAILY_STOCK: '/inventory/daily-stock',
  },

  // Sales
  SALES: {
    PUMP_SALES: '/sales/pump-sales',
    CUSTOMER_SALES: '/sales/customer-sales',
    LODGEMENTS: '/sales/lodgements',
  },

  // Procurement
  PROCUREMENT: {
    MEMOS: '/procurement/memos',
    PURCHASE_ORDERS: '/procurement/purchase-orders',
    SUPPLIERS: '/procurement/suppliers',
  },

  // Logistics
  LOGISTICS: {
    FLEET: '/logistics/fleet',
    TRIPS: '/logistics/trips',
  },

  // Customers
  CUSTOMERS: {
    INDEX: '/customers',
  },

  // Finance
  FINANCE: {
    EXPENSES: '/finance/expenses',
    PAYMENTS: '/finance/payments',
  },

  // Reports
  REPORTS: {
    INDEX: '/reports',
    INVENTORY: '/reports/inventory',
    SALES: '/reports/sales',
    PNL: '/reports/pnl',
    EXECUTIVE: '/reports/executive-dashboard',
  },
} as const
