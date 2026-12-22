'use client'

import { BrandLogo } from '@/components/brand/BrandLogo'
import { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { allows, permissionSet, type Perm } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { useStation } from '@/contexts/StationContext'
import {
  LayoutDashboard,
  Users,
  Building2,
  Package,
  Warehouse,
  ShieldCheck,
  ShoppingCart,
  Fuel,
  CreditCard,
  Receipt,
  Truck,
  Tag,
  Lightbulb,
  Route,
  UserCircle,
  Banknote,
  BarChart3,
  TrendingUp,
  PieChart,
  Landmark,
  Settings,
  ChevronDown,
  Activity,
  Wrench,
  Shield,
  ClipboardList,
  FileText,
  BookOpen,
  Droplets,
  Flame,
  Bell,
  Briefcase,
  Calculator,
  FileSpreadsheet,
  Layers,
  Scale,
  ArrowDownUp,
  WalletCards,
  Building,
  Upload,
  Download,
  CheckCircle,
  Wallet,
  Plus,
  Repeat,
  CalendarRange,
  ArrowLeftRight,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'



interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  children?: NavItem[]
  badge?: string
  isNew?: boolean
  color?: string
  /** The permission (or any of a list) a user's role needs to see this entry */
  perm?: Perm
  /** The unit this menu belongs to, by activity type: unit users see only their units' menus. */
  activity?: string
  /** …or by business unit id (stations, the depot). */
  unitId?: number
}

interface FillingStation {
  id: number
  name: string
  code: string
  products: string[] // ['PMS', 'AGO', 'LPG', 'DPK']
  is_active: boolean
  station_type: 'retail' | 'mega'
  internal_depot?: number | null
  business_unit?: number
}

// Helper function to generate a single station menu with all its fuel types
// An internal depot (Kuchikau) is not a filling station: it receives supplier trucks, holds
// stock, loads the units' trucks and keeps their accounts. No customers, pumps, accessories or expenses.
const generateDepotMenu = (station: FillingStation): NavItem => {
  const product = (station.products[0] || 'lpg').toLowerCase()
  const base = `/station/${station.code.toLowerCase()}/${product}`
  return {
    label: station.name,
    href: base,
    icon: Warehouse,
    color: 'from-[#780E20] to-[#9a1a30]',
    unitId: station.business_unit,
    // The bulk store's day first, then what comes in and goes out, then its accounts and records.
    // No customers, sales or expenses of its own.
    children: [
      // The officer's three: trucks are received and loaded on Depot Day itself
      { label: 'Depot Day', href: base, icon: LayoutDashboard },
      { label: 'Supplier Trucks', href: `${base}/supplier-trucks`, icon: Package },
      { label: 'Monthly Report', href: `${base}/monthly`, icon: CalendarRange },
      // Records and set-up for finance and the managers. The order flow (Load Trucks) is kept
      // for them but the officer loads a truck from Depot Day, as the workbooks were kept.
      { label: 'Stock Ledger', href: `${base}/stock-ledger`, icon: BookOpen, perm: 'operations.view_records' },
      { label: 'Tank', href: `${base}/tanks`, icon: Droplets, perm: 'operations.view_records' },
      { label: 'Load Trucks (orders)', href: '/depot-supply', icon: Truck, perm: 'operations.view_records' },
      { label: 'Unit Accounts', href: '/depot-supply/statements', icon: FileText, perm: 'operations.view_records' },
    ],
  }
}

const generateStationMenu = (station: FillingStation): NavItem => {
  if (station.internal_depot) return generateDepotMenu(station)
  const fuelMenus: NavItem[] = []

  // Helper to filter menu items based on station type
  // A station's menu follows its day: the day at a glance first, then what is recorded during it,
  // then the month and the records behind it, then the equipment.
  const getMenuItems = (fuelCode: string): NavItem[] => {
    const base = `/station/${station.code.toLowerCase()}/${fuelCode}`
    const items: NavItem[] = [
      { label: 'Station Day', href: base, icon: LayoutDashboard },
      { label: 'Pump Readings', href: `${base}/pump-readings`, icon: Activity },
    ]
    if (fuelCode === 'lpg') {
      // Garki is topped up by the peddler's truck from Kuchikau, like every LPG unit
      items.push({ label: 'Drops Received', href: `${base}/drops`, icon: Truck })
    }
    items.push({ label: 'Cash & Lodgements', href: `${base}/lodgements`, icon: CreditCard })
    if (fuelCode === 'lpg') {
      items.push({ label: 'Accessories', href: `${base}/accessories`, icon: Package })
    }
    if (station.station_type === 'mega') {
      items.push({ label: 'Customer Sales', href: `${base}/customer-sales`, icon: Users })
    }
    items.push(
      { label: 'Expenses', href: `${base}/expenses`, icon: DollarSign },
      { label: 'Monthly Report', href: `${base}/monthly`, icon: CalendarRange },
      // Records and set-up for head office, not the attendant's day
      { label: 'Stock Ledger', href: `${base}/stock-ledger`, icon: BookOpen, perm: 'operations.view_records' },
      { label: 'Pumps & Tanks', href: `${base}/pumps`, icon: Settings, perm: 'operations.view_records' },
    )
    if (fuelCode === 'lpg') {
      items.push({ label: 'Account with Kuchikau', href: `${base}/supply-book`, icon: FileText, perm: 'operations.view_records' })
    }
    return items
  }

  if (station.products.includes('PMS')) {
    fuelMenus.push({
      label: 'PMS Sales',
      href: `/station/${station.code.toLowerCase()}/pms`,
      icon: Fuel,
      color: 'from-[#164E20] to-[#1a5f28]',
      children: getMenuItems('pms'),
    })
  }

  if (station.products.includes('AGO')) {
    fuelMenus.push({
      label: 'AGO Sales',
      href: `/station/${station.code.toLowerCase()}/ago`,
      icon: Fuel,
      color: 'from-[#D6892E] to-[#c47a24]',
      children: getMenuItems('ago'),
    })
  }

  if (station.products.includes('LPG')) {
    fuelMenus.push({
      label: 'LPG Sales',
      href: `/station/${station.code.toLowerCase()}/lpg`,
      icon: Flame,
      color: 'from-[#3b82f6] to-[#2563eb]',
      children: getMenuItems('lpg'),
    })
  }

  if (station.products.includes('DPK')) {
    fuelMenus.push({
      label: 'DPK Sales',
      href: `/station/${station.code.toLowerCase()}/dpk`,
      icon: Droplets,
      color: 'from-[#780E20] to-[#9a1a30]',
      children: getMenuItems('dpk'),
    })
  }

  return {
    label: station.name,
    href: `/station/${station.code.toLowerCase()}`,
    icon: Building2,
    color: 'from-[#780E20] to-[#9a1a30]',
    unitId: station.business_unit,
    children: fuelMenus,
  }
}

// Every peddling unit has the same menu. The only difference is where its product
// comes from: AGO/PMS from their trading unit (stock transfers), LPG from Kuchikau.

const peddlingMenu = (label: string, code: string, icon: NavItem['icon']): NavItem => {
  const base = `/operations/peddling/${code}`
  const fromDepot = code === 'lpg'
  return {
    label: `${label} Peddling`,
    activity: `${code}_peddling`,
    href: base,
    icon,
    // What the officer keeps every day first (the workbook's sheets they type into), then the
    // month report; the stock, truck and supplier detail is for finance and the managers
    children: [
      { label: 'Daily Sales', href: base, icon: ShoppingCart },
      { label: 'Lodgements', href: `${base}/lodgements`, icon: CreditCard },
      { label: 'Customers', href: `${base}/customer-sales`, icon: Users },
      { label: 'Customer Payments', href: `${base}/payments`, icon: Banknote },
      // The LPG truck is loaded at Kuchikau (recorded there on Depot Day): its officer sees the loads
      { label: fromDepot ? 'Loads from Kuchikau' : 'Receive Stock', href: `${base}/transfers`, icon: Truck },
      { label: 'Expenses', href: `${base}/expenses`, icon: DollarSign },
      { label: 'Monthly Report', href: `${base}/monthly`, icon: CalendarRange },
      { label: 'Supplier Account', href: fromDepot ? '/depot-supply/statements' : `${base}/transfers?view=account`, icon: FileText, perm: 'operations.view_records' },
      { label: 'Trucks', href: `${base}/trucks`, icon: Truck, perm: 'operations.view_records' },
      { label: 'Stock Management', href: `/${code}-peddling/stock-management`, icon: Warehouse, perm: 'operations.view_records' },
      { label: 'Stock Ledger', href: `${base}/stock-ledger`, icon: BookOpen, perm: 'operations.view_records' },
      { label: 'Batch Tracking', href: `/${code}-peddling/batch-tracking`, icon: Package, perm: 'operations.view_records' },
      { label: 'Daily Stock Control', href: `${base}/daily-stock`, icon: ClipboardList, perm: 'operations.view_records' },
    ],
  }
}

// A trading unit works batch by batch, as the trading report does: each batch's loads, who
// bought them and what is still owed. Its customers pay later by transfer, so there is no
// day's cash to lodge; the stock books are for finance and the managers.
const tradingMenu = (label: string, code: string, icon: NavItem['icon']): NavItem => {
  const base = `/operations/trading/${code}`
  return {
    label: `${label} Trading`,
    activity: `${code}_trading`,
    href: base,
    icon,
    children: [
      { label: 'Batch Report', href: `${base}/batch-report`, icon: Layers },
      { label: 'Record Sale', href: base, icon: ShoppingCart },
      { label: 'Customers', href: `${base}/customer-sales`, icon: Users },
      { label: 'Customer Payments', href: `${base}/payments`, icon: Banknote },
      { label: `Loads to ${label} Peddling`, href: `${base}/transfers`, icon: Repeat },
      { label: 'Expenses', href: `${base}/expenses`, icon: DollarSign },
      { label: 'Monthly Report', href: `${base}/monthly`, icon: CalendarRange },
      { label: 'Batch Tracking', href: `/${code}-trading/batch-tracking`, icon: Package, perm: 'operations.view_records' },
      { label: 'Stock Management', href: `/${code}-trading/stock-management`, icon: Warehouse, perm: 'operations.view_records' },
      { label: 'Stock Ledger', href: `${base}/stock-ledger`, icon: BookOpen, perm: 'operations.view_records' },
      { label: 'Daily Stock Control', href: `${base}/daily-stock`, icon: ClipboardList, perm: 'operations.view_records' },
      { label: 'Lodgements', href: `${base}/lodgements`, icon: CreditCard, perm: 'operations.view_records' },
    ],
  }
}

const getNavigationSections = (fillingStations: FillingStation[] = []) => [
  {
    title: 'OPERATIONS',
    items: [
      {
        label: 'Peddling',
        href: '/operations/peddling',
        icon: Truck,
        color: 'from-[#D6892E] to-[#c47a24]',
        children: [
          peddlingMenu('AGO', 'ago', Fuel),
          peddlingMenu('PMS', 'pms', Flame),
          peddlingMenu('LPG', 'lpg', Flame),
        ],
      },
      {
        label: 'Trading',
        href: '/operations/trading',
        icon: ShoppingCart,
        color: 'from-[#780E20] to-[#9a1a30]',
        children: [
          tradingMenu('AGO', 'ago', Fuel),
          tradingMenu('PMS', 'pms', Flame),
          // LPG has no trading business (Kuchikau → the peddler's truck → dealers / Garki)
        ],
      },
      {
        label: 'Stations',
        href: '/stations',
        icon: Building2,
        color: 'from-[#164E20] to-[#1d6629]',
        children: fillingStations.filter(s => s.is_active).map(station => generateStationMenu(station)),
      },
      {
        label: 'Logistics',
        href: '/logistics',
        icon: Truck,
        perm: 'logistics.view',
        color: 'from-[#780E20] to-[#9a1a30]',
        children: [
          {
            label: 'Fleet Management',
            href: '/logistics/fleet',
            icon: Truck,
          },
          {
            label: 'Trip Management',
            href: '/logistics/trips',
            icon: Route,
          },
          {
            label: 'Trip Expenses',
            href: '/logistics/trip-expenses',
            icon: Receipt,
          },
          {
            label: 'Repairs & Maintenance',
            href: '/logistics/maintenance',
            icon: Wrench,
          },
          {
            label: 'Salaries & Other Expenses',
            href: '/logistics/fleet-expenses',
            icon: Wallet,
          },
          {
            label: 'Imprest',
            href: '/procurement/imprest',
            icon: Wallet,
          },
          {
            label: 'Trip Rates',
            href: '/logistics/trip-rates',
            icon: Settings,
          },
          {
            label: 'Logistics P&L',
            href: '/logistics/reports',
            icon: BarChart3,
          },
        ],
      },
    ] as NavItem[],
  },
  {
    title: 'FINANCE',
    perm: 'finance.view',
    items: [
      {
        label: 'Finance Dashboard',
        href: '/finance',
        icon: Calculator,
        color: 'from-emerald-600 to-emerald-700',
        perm: 'finance.view',
      },
      {
        label: 'Accounting',
        href: '/finance/accounting',
        icon: Layers,
        color: 'from-blue-600 to-blue-700',
        perm: 'finance.view',
        children: [
          { label: 'Chart of Accounts', href: '/finance/accounting/chart-of-accounts', icon: FileSpreadsheet },
          { label: 'General Ledger', href: '/finance/accounting/general-ledger', icon: BookOpen },
          { label: 'Journal Entries', href: '/finance/accounting/journal-entries', icon: FileText },
          { label: 'Trial Balance', href: '/finance/accounting/trial-balance', icon: Scale },
        ],
      },
      {
        label: 'Depot Unit Accounts',
        href: '/depot-supply/statements',
        icon: FileText,
        color: 'from-[#780E20] to-[#9a1a30]',
        perm: 'finance.view',
      },
      {
        label: 'Receivables',
        href: '/finance/receivables',
        icon: TrendingUp,
        color: 'from-green-600 to-green-700',
        perm: 'finance.view',
        children: [
          { label: 'Sales Verification', href: '/finance/receivables/sales-verification', icon: CheckCircle, badge: '0' },
          { label: 'Customer Sales', href: '/finance/receivables/sales', icon: ShoppingCart },
          { label: 'Invoices', href: '/finance/receivables/invoices', icon: Receipt },
          { label: 'Receipts & Lodgements', href: '/finance/receivables/receipts', icon: CreditCard },
          { label: 'Credit Notes', href: '/finance/receivables/credit-notes', icon: FileText },
          { label: 'Debtors', href: '/finance/receivables/debtors', icon: Wallet },
          { label: 'Aging Analysis', href: '/finance/receivables/aging', icon: BarChart3 },
        ],
      },
      {
        label: 'Payables',
        href: '/finance/payables',
        icon: Receipt,
        color: 'from-orange-600 to-orange-700',
        perm: 'finance.view',
        children: [
          { label: 'Approved Memos', href: '/finance/payables/approved-memos', icon: FileText, badge: '0' },
          { label: 'PV Approval', href: '/finance/payables/pv-approval', icon: CheckCircle, badge: '0' },
          { label: 'Confirm Payments', href: '/finance/payables/confirm-payments', icon: Wallet, badge: '0' },
          { label: 'Purchase Orders', href: '/procurement/purchase-orders', icon: ShoppingCart },
          { label: 'Supplier Invoices', href: '/finance/payables/invoices', icon: Receipt },
          { label: 'Payment Vouchers', href: '/procurement/payment-vouchers', icon: CreditCard },
          { label: 'Debit Notes', href: '/finance/payables/debit-notes', icon: FileText },
          { label: 'Supplier Aging', href: '/finance/payables/aging', icon: BarChart3 },
        ],
      },
      {
        label: 'Receipt Verification',
        href: '/finance/cash-bank/receipt-verification',
        icon: WalletCards,
        color: 'from-teal-600 to-teal-700',
        perm: 'finance.view',
      },
      {
        label: 'Confirm Customer Payments',
        href: '/finance/cash-bank/customer-payments',
        icon: Wallet,
        color: 'from-teal-600 to-teal-700',
        perm: 'finance.view',
      },
      {
        label: 'Expenses',
        href: '/finance/expenses',
        icon: DollarSign,
        color: 'from-red-600 to-red-700',
        perm: 'finance.view',
      },
      {
        label: 'Financial Reports',
        href: '/finance/reports',
        icon: PieChart,
        color: 'from-purple-600 to-purple-700',
        perm: 'finance.view',
        children: [
          { label: 'Profit & Loss', href: '/finance/reports/pnl', icon: TrendingUp },
          { label: 'Balance Sheet', href: '/finance/reports/balance-sheet', icon: Scale },
          { label: 'Cash Flow Statement', href: '/finance/reports/cash-flow', icon: BarChart3 },
        ],
      },
      {
        label: 'Sage Integration',
        href: '/finance/sage',
        icon: Upload,
        color: 'from-indigo-600 to-indigo-700',
        perm: 'finance.view',
        children: [
          { label: 'Import from Sage', href: '/finance/sage/import', icon: Upload },
          { label: 'Export to Sage', href: '/finance/sage/export', icon: Download },
          { label: 'Account Mapping', href: '/finance/sage/mapping', icon: Layers },
          { label: 'Sync History', href: '/finance/sage/history', icon: Activity },
        ],
      },
    ] as NavItem[],
  },
  {
    title: 'PROCUREMENT',
    perm: 'procurement.view',
    items: [
      {
        label: 'Purchase Orders',
        href: '/procurement/purchase-orders',
        icon: Receipt,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
      {
        label: 'Supplier Management',
        href: '/procurement/suppliers',
        icon: Building2,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
    ] as NavItem[],
  },
  {
    title: 'HR & ADMIN',
    items: [
      {
        label: 'HR & Admin Dashboard',
        perm: 'hr.view',
        href: '/hr',
        icon: Briefcase,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
      {
        label: 'Employees',
        perm: 'hr.view',
        href: '/hr/employees',
        icon: Users,
        color: 'from-blue-600 to-blue-700',
        children: [
          { label: 'All Employees', href: '/hr/employees', icon: Users },
          { label: 'Add Employee', href: '/hr/employees/create', icon: UserCircle },
        ],
      },
      {
        label: 'Compensation',
        perm: 'hr.view',
        href: '/hr/compensation',
        icon: DollarSign,
        color: 'from-green-600 to-green-700',
      },
      {
        label: 'Payroll',
        href: '/hr/payroll',
        perm: 'hr.view_payroll',
        icon: Calculator,
        color: 'from-emerald-600 to-emerald-700',
        children: [
          { label: 'All Payrolls', href: '/hr/payroll', icon: ClipboardList },
          { label: 'Create Payroll', href: '/hr/payroll/create', icon: Plus, perm: 'hr.run_payroll' },
        ],
      },
      {
        label: 'Assets',
        perm: 'hr.view',
        href: '/hr/assets',
        icon: Package,
        color: 'from-orange-600 to-orange-700',
      },
    ] as NavItem[],
    // accounts see Payroll only (read)
    perm: ['hr.view', 'hr.view_payroll'],
  },
  {
    // Every member of staff raises requests; HR and management review them
    title: 'REQUESTS',
    items: [
      {
        label: 'Requests',
        href: '/hr/requests',
        icon: FileText,
        color: 'from-purple-600 to-purple-700',
        children: [
          { label: 'Travel Requests', href: '/hr/requests/travel', icon: Route },
          { label: 'Fuel Requests', href: '/hr/requests/fuel', icon: Fuel },
          { label: 'Maintenance', href: '/hr/requests/maintenance', icon: Wrench },
          { label: 'Stores (consumables)', href: '/hr/requests/consumables', icon: Package },
        ],
      },
    ] as NavItem[],
  },
  {
    title: 'MEMOS',
    items: [
      {
        label: 'Memos',
        href: '/procurement/memos',
        icon: FileText,
        color: 'from-[#780E20] to-[#9a1a30]',
        children: [
          { label: 'Create Memo', href: '/procurement/memos/create', icon: Plus },
          { label: 'All Memos', href: '/procurement/memos', icon: ClipboardList },
          { label: 'Imprest', href: '/procurement/imprest', icon: Wallet },
        ],
      },
    ] as NavItem[],
  },
  {
    title: 'CUSTOMERS',
    items: [
      {
        label: 'Customers',
        href: '/customers',
        perm: 'customers.view',
        icon: UserCircle,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
      {
        label: 'Debtors',
        href: '/finance/receivables/debtors',
        perm: 'reports.view_finance',
        icon: Wallet,
        color: 'from-red-600 to-red-700',
      },
    ] as NavItem[],
  },
  {
    title: 'REPORTS',
    items: [
      {
        label: 'Reports',
        href: '/reports',
        icon: BarChart3,
        color: 'from-[#164E20] to-[#1d6629]',
        children: [
          { label: 'Inventory', href: '/reports/inventory', icon: Warehouse, perm: 'reports.view_operations' },
          { label: 'Sales', href: '/reports/sales', icon: TrendingUp, perm: 'reports.view_operations' },
          { label: 'P&L by Unit', href: '/reports/pnl', icon: PieChart, perm: 'reports.view_finance' },
          { label: 'LPG Business P&L', href: '/reports/lpg-business', icon: Flame, perm: 'reports.view_finance' },
          { label: 'Lodgement Reconciliation', href: '/reports/lodgements', icon: Landmark, perm: 'reports.view_finance' },
        ],
      },
    ] as NavItem[],
  },
  {
    title: 'SYSTEM',
    items: [
      {
        label: 'Notifications',
        href: '/notifications',
        icon: Bell,
        color: 'from-[#D6892E] to-[#c47a24]',
      },
      {
        label: 'Activity Log',
        href: '/activity-log',
        icon: Activity,
        color: 'from-slate-600 to-slate-700',
        perm: 'reports.view_activity_log',
      },
      {
        label: 'Users & Roles',
        href: '/users',
        icon: Users,
        color: 'from-slate-600 to-slate-700',
        perm: ['settings.manage_users', 'settings.manage_roles'],
        children: [
          { label: 'User Management', href: '/users', icon: Users, perm: 'settings.manage_users' },
          { label: 'Roles & Permissions', href: '/users/roles', icon: Shield, perm: 'settings.manage_roles' },
        ],
      },
      {
        label: 'Business Units',
        href: '/business-units',
        icon: Building2,
        color: 'from-slate-600 to-slate-700',
        perm: 'settings.manage_business_units',
      },
      {
        label: 'Departments',
        href: '/departments',
        icon: Briefcase,
        color: 'from-slate-600 to-slate-700',
        perm: 'settings.manage_departments',
      },
      {
        label: 'Internal Depots',
        href: '/internal-depots',
        icon: Warehouse,
        color: 'from-[#780E20] to-[#9a1a30]',
        perm: 'settings.manage_business_units',
        children: [
          { label: 'Depot Policy', href: '/internal-depots', icon: ShieldCheck },
          { label: 'Depot Insights', href: '/depot-supply/insights', icon: Lightbulb },
          ...fillingStations.filter((st) => st.internal_depot || st.products.includes('LPG')).map((st) => ({
            label: `${st.name}: supply history`,
            href: `/station/${st.code.toLowerCase()}/lpg/supply-book`,
            icon: ArrowLeftRight,
          })),
        ],
      },
      {
        label: 'Filling Stations',
        href: '/filling-stations',
        icon: Fuel,
        color: 'from-[#780E20] to-[#9a1a30]',
        perm: 'settings.manage_business_units',
      },
      {
        label: 'Items',
        href: '/items',
        icon: Package,
        color: 'from-[#780E20] to-[#9a1a30]',
        perm: 'settings.manage_catalogue',
        children: [
          { label: 'Item Catalog', href: '/items', icon: Package },
          { label: 'Item Categories', href: '/items/categories', icon: ClipboardList },
        ],
      },
      {
        label: 'Products',
        href: '/products',
        icon: ShoppingCart,
        color: 'from-[#D6892E] to-[#c47a24]',
        perm: 'settings.manage_catalogue',
      },
    ] as NavItem[],
  },
]

const hasAccess = (item: NavItem, perms: ReadonlySet<string>): boolean => allows(perms, item.perm)

const filterNavigation = (items: NavItem[], perms: ReadonlySet<string>): NavItem[] =>
  items
    .filter((item: NavItem) => hasAccess(item, perms))
    .map((item: NavItem) => ({
      ...item,
      children: item.children ? filterNavigation(item.children, perms) : undefined,
    }))


// Keep only the user's own units' menus; a parent left with no children goes too.
const filterByUnits = (items: NavItem[], activities: Set<string>, unitIds: Set<number>): NavItem[] =>
  items
    .filter((item) => (!item.activity || activities.has(item.activity)) && (item.unitId == null || unitIds.has(item.unitId)))
    .map((item) => (item.children ? { ...item, children: filterByUnits(item.children, activities, unitIds) } : item))
    .filter((item) => !item.children || item.children.length > 0 || !item.href)

const filterNavigationSections = (
  sections: ReturnType<typeof getNavigationSections>,
  perms: ReadonlySet<string>,
  userBusinessUnits: { id: number; name: string; code: string }[] | undefined,
  hasAllAccess: boolean | undefined
) => {
  // The role says what a user may do; their units say where. "Work across every unit" lifts the second.
  const allUnits = !!hasAllAccess || perms.has('operations.all_units')
  const activities = new Set((userBusinessUnits || []).map((bu: any) => bu.activity_type).filter(Boolean))
  const unitIds = new Set((userBusinessUnits || []).map((bu) => bu.id))
  return sections
    .filter((section: { perm?: Perm }) => allows(perms, section.perm))
    .map((section: { title: string; items: NavItem[] }) =>
      allUnits ? section : { ...section, items: filterByUnits(section.items, activities, unitIds) })
    .map((section: { title: string; items: NavItem[] }) => ({
      ...section,
      items: section.items
        .filter((item: NavItem) => hasAccess(item, perms))
        .map((item: NavItem) => ({
          ...item,
          children: item.children ? filterNavigation(item.children, perms) : undefined,
        }))
        // a menu whose every entry is hidden goes too (e.g. Reports for the fleet manager)
        .filter((item: NavItem) => !item.children || item.children.length > 0)
        // a menu left with one sub-menu opens straight onto its pages (Peddling → AGO Peddling's pages)
        .map((item: NavItem) => {
          const only = item.children?.length === 1 ? item.children[0] : null
          return only?.children?.length ? { ...item, label: only.label, href: only.href, children: only.children } : item
        }),
    }))
    .filter((section: { title: string; items: NavItem[] }) => section.items.length > 0)
}

// An officer whose own unit menu already has its Customers page (peddling, trading) is not
// shown the company-wide Customers list as well: the same word twice in one menu.
const withoutRepeatedCustomers = (sections: NavSection[]): NavSection[] => {
  const hrefs = (items: NavItem[]): string[] => items.flatMap(i => [i.href ?? '', ...hrefs(i.children ?? [])])
  const unitHasCustomers = sections.some(sec => hrefs(sec.items).some(h => h.endsWith('/customer-sales')))
  if (!unitHasCustomers) return sections
  return sections
    .map(sec => sec.title !== 'CUSTOMERS' ? sec : { ...sec, items: sec.items.filter(i => i.href !== '/customers') })
    .filter(sec => sec.items.length > 0)
}

interface SidebarProps {
  collapsed: boolean
}

type NavSection = { title: string; items: NavItem[] }

const MAIN_MENU: NavSection = {
  title: 'MAIN MENU',
  items: [{ label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
}

const CLICKED_KEY = 'sidebar-clicked'

const matchesPath = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(href + '/')

// The one link to highlight: the longest href that matches the current path,
// so /operations/peddling/ago/lodgements lights up Lodgements, not Daily Sales.
const findActiveHref = (sections: NavSection[], pathname: string) => {
  let best = ''
  const visit = (item: NavItem) => {
    if (matchesPath(pathname, item.href) && item.href.length > best.length) best = item.href
    item.children?.forEach(visit)
  }
  sections.forEach(section => section.items.forEach(visit))
  return best
}

const containsHref = (item: NavItem, href: string): boolean =>
  !!item.children?.some(child => child.href === href || containsHref(child, href))

// Ids of the menus that lead to the active link, so they open on navigation
const findOpenIds = (sections: NavSection[], href: string) => {
  const ids: string[] = []
  const visit = (item: NavItem, parentId: string) => {
    const id = `${parentId}/${item.label}`
    if (item.children?.length && containsHref(item, href)) {
      ids.push(id)
      item.children.forEach(child => visit(child, id))
    }
  }
  sections.forEach(section => section.items.forEach(item => visit(item, section.title)))
  return ids
}

const firstLink = (item: NavItem): string =>
  item.children?.length ? firstLink(item.children[0]) : item.href

function NavBadge({ value }: { value?: string }) {
  if (!value || value === '0') return null
  return (
    <span className="ml-auto rounded-full bg-[#780E20]/10 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#780E20]">
      {value}
    </span>
  )
}

export function Sidebar({ collapsed }: SidebarProps) {
  const pathname = usePathname()
  const { user } = useAuthStore()
  const { stations } = useStation()
  const [openIds, setOpenIds] = useState<string[]>([])
  const activeLinkRef = useRef<HTMLAnchorElement>(null)

  const sections = useMemo<NavSection[]>(() => {
    const perms = permissionSet(user)
    const userBusinessUnits = user?.accessible_business_units_details
    const hasAllAccess = user?.has_all_unit_access
    const visible = filterNavigationSections(getNavigationSections(stations), perms, userBusinessUnits, hasAllAccess)
    // Those working across every unit keep the company Customers list beside each unit's own page
    const ownUnitsOnly = !hasAllAccess && !perms.has('operations.all_units')
    return [MAIN_MENU, ...(ownUnitsOnly ? withoutRepeatedCustomers(visible) : visible)]
  }, [user, stations])

  const activeHref = useMemo(() => findActiveHref(sections, pathname), [sections, pathname])
  // Several menus can lead to one page (Kuchikau's "Dispatch to Units" and a unit's "Receive Stock"
  // are both Depot Supply): only one link lights up — the one clicked, else the first.
  const activeId = useMemo(() => {
    const ids: string[] = []
    const visit = (item: NavItem, parentId: string) => {
      const id = `${parentId}/${item.label}`
      if (item.children?.length) item.children.forEach(child => visit(child, id))
      else if (item.href === activeHref) ids.push(id)
    }
    sections.forEach(section => section.items.forEach(item => visit(item, section.title)))
    const clicked = typeof window !== 'undefined' ? window.sessionStorage.getItem(CLICKED_KEY) : null
    return (clicked && ids.includes(clicked) ? clicked : ids[0]) ?? ''
  }, [sections, activeHref])
  const remember = (id: string) => window.sessionStorage.setItem(CLICKED_KEY, id)

  // Open the menus leading to the current page, then bring its link into view
  useEffect(() => {
    setOpenIds(activeId.split('/').slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join('/')).slice(1))
    const timer = setTimeout(() => {
      activeLinkRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 60)
    return () => clearTimeout(timer)
  }, [sections, activeId])

  const toggle = (id: string) =>
    setOpenIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))

  // Links below the top level: plain text on a vertical guide line
  const renderSubItem = (item: NavItem, parentId: string) => {
    const id = `${parentId}/${item.label}`
    const hasChildren = !!item.children?.length

    if (hasChildren) {
      const isOpen = openIds.includes(id)
      const inPath = activeId.startsWith(id + '/')
      return (
        <div key={id}>
          <button
            type="button"
            onClick={() => toggle(id)}
            className={cn(
              'flex w-full items-center gap-2 py-1.5 pl-4 pr-2 text-left text-[13px] transition-colors',
              inPath ? 'font-medium text-slate-900' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <span className="flex-1 truncate">{item.label}</span>
            <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200', isOpen && 'rotate-180')} />
          </button>
          {isOpen && (
            <div className="mb-1 ml-4 border-l border-slate-200">
              {item.children!.map(child => renderSubItem(child, id))}
            </div>
          )}
        </div>
      )
    }

    const isActive = id === activeId
    return (
      <Link
        key={id}
        href={item.href}
        onClick={() => remember(id)}
        ref={isActive ? activeLinkRef : undefined}
        className={cn(
          'relative flex items-center gap-2 py-1.5 pl-4 pr-2 text-[13px] transition-colors',
          isActive ? 'font-medium text-[#780E20]' : 'text-slate-500 hover:text-slate-900'
        )}
      >
        {isActive && <span className="absolute -left-px top-1 bottom-1 w-0.5 rounded-full bg-[#780E20]" />}
        <span className="flex-1 truncate">{item.label}</span>
        <NavBadge value={item.badge} />
      </Link>
    )
  }

  // Top-level rows: icon + label, grey pill when the current page is inside
  const renderTopItem = (item: NavItem, sectionTitle: string) => {
    const id = `${sectionTitle}/${item.label}`
    const hasChildren = !!item.children?.length
    const isOpen = openIds.includes(id)
    const inPath = id === activeId || activeId.startsWith(id + '/')
    const Icon = item.icon

    const rowClass = cn(
      'group flex h-9 w-full items-center gap-2.5 rounded-md text-[13.5px] transition-colors',
      collapsed ? 'justify-center px-0' : 'px-3',
      inPath
        ? 'bg-slate-100 font-semibold text-slate-900'
        : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900'
    )
    const icon = (
      <Icon
        className={cn(
          'h-4 w-4 shrink-0',
          inPath ? 'text-[#780E20]' : 'text-slate-500 group-hover:text-slate-700'
        )}
      />
    )

    return (
      <div key={id}>
        {hasChildren && !collapsed ? (
          <button type="button" onClick={() => toggle(id)} className={rowClass}>
            {icon}
            <span className="flex-1 truncate text-left">{item.label}</span>
            <NavBadge value={item.badge} />
            <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200', isOpen && 'rotate-180')} />
          </button>
        ) : (
          <Link
            href={collapsed ? firstLink(item) : item.href}
            onClick={() => remember(id)}
            ref={!hasChildren && id === activeId ? activeLinkRef : undefined}
            title={collapsed ? item.label : undefined}
            className={rowClass}
          >
            {icon}
            {!collapsed && (
              <>
                <span className="flex-1 truncate">{item.label}</span>
                <NavBadge value={item.badge} />
              </>
            )}
          </Link>
        )}

        {hasChildren && isOpen && !collapsed && (
          <div className="mb-2 ml-5 mt-1 border-l border-slate-200">
            {item.children!.map(child => renderSubItem(child, id))}
          </div>
        )}
      </div>
    )
  }

  return (
    <aside
      className={cn(
        'relative flex h-full shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-300',
        collapsed ? 'w-[72px]' : 'w-[260px]'
      )}
    >
      {/* Logo */}
      <div className={cn('flex h-[72px] shrink-0 items-center border-b border-slate-100', collapsed ? 'justify-center' : 'px-5')}>
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <BrandLogo variant="mark" className="h-6" priority />
          {!collapsed && (
            <div className="leading-tight">
              <p className="text-[17px] font-bold tracking-tight text-slate-900">
                Bays<span className="text-[#780E20]">com</span>
              </p>
              <p className="text-[11px] font-medium text-slate-400">Energy ERP</p>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 pb-6 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
        {sections.map(section => (
          <div key={section.title}>
            {collapsed ? (
              <div className="mx-2 my-3 border-t border-slate-100" />
            ) : (
              <p className="px-3 pb-1.5 pt-5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {section.title}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map(item => renderTopItem(item, section.title))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="shrink-0 border-t border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            All services running
          </div>
        </div>
      )}
    </aside>
  )
}
