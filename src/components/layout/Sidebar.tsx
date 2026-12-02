'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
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
  DollarSign,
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

type UserRole = 'admin' | 'coo' | 'warehouse_officer' | 'sales_officer' | 'fleet_manager' | 'accountant' | 'managing_director'

const ADMIN_ROLES: UserRole[] = ['admin', 'coo', 'managing_director']

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  children?: NavItem[]
  badge?: string
  isNew?: boolean
  color?: string
  roles?: UserRole[]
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
// stock, loads the units' trucks and keeps their accounts. No customers, pumps or accessories.
const generateDepotMenu = (station: FillingStation): NavItem => {
  const product = (station.products[0] || 'lpg').toLowerCase()
  const base = `/station/${station.code.toLowerCase()}/${product}`
  return {
    label: station.name,
    href: base,
    icon: Warehouse,
    color: 'from-[#780E20] to-[#9a1a30]',
    unitId: station.business_unit,
    children: [
      { label: 'Supplier Trucks', href: '/procurement/purchase-orders', icon: Package },
      { label: 'Dispatch to Units', href: '/depot-supply', icon: Truck },
      { label: 'Stock Management', href: `${base}/stock-management`, icon: Warehouse },
      { label: 'Stock Ledger', href: `${base}/stock-ledger`, icon: BookOpen },
      { label: 'Daily Stock Control', href: `${base}/daily-stock`, icon: ClipboardList },
      { label: 'Tank Management', href: `${base}/tanks`, icon: Droplets },
      { label: 'Unit Accounts', href: '/depot-supply/statements', icon: FileText },
      { label: 'Prices to Units', href: '/depot-supply/prices', icon: Tag },
      { label: 'Expenses', href: `${base}/expenses`, icon: DollarSign },
      { label: 'Monthly Report', href: `${base}/monthly`, icon: CalendarRange },
    ],
  }
}

const generateStationMenu = (station: FillingStation): NavItem => {
  if (station.internal_depot) return generateDepotMenu(station)
  const fuelMenus: NavItem[] = []

  // Helper to filter menu items based on station type
  const getMenuItems = (fuelCode: string): NavItem[] => {
    const baseItems = [
      { label: 'Daily Sales', href: `/station/${station.code.toLowerCase()}/${fuelCode}`, icon: ShoppingCart },
      { label: 'Daily Pump Readings', href: `/station/${station.code.toLowerCase()}/${fuelCode}/pump-readings`, icon: Activity },
      { label: 'Pump Management', href: `/station/${station.code.toLowerCase()}/${fuelCode}/pumps`, icon: Settings },
      { label: 'Tank Management', href: `/station/${station.code.toLowerCase()}/${fuelCode}/tanks`, icon: Droplets },
      { label: 'Stock Management', href: `/station/${station.code.toLowerCase()}/${fuelCode}/stock-management`, icon: Warehouse },
    ]

    // Add Accessories Inventory for LPG
    if (fuelCode === 'lpg') {
      baseItems.push({ label: 'Accessories Inventory', href: `/station/${station.code.toLowerCase()}/${fuelCode}/accessories`, icon: Package })
    }

    // Only add Customer Sales for mega stations (not retail)
    if (station.station_type === 'mega') {
      baseItems.push({ label: 'Customer Sales', href: `/station/${station.code.toLowerCase()}/${fuelCode}/customer-sales`, icon: Users })
    }

    // Add remaining items
    baseItems.push(
      { label: 'Lodgements', href: `/station/${station.code.toLowerCase()}/${fuelCode}/lodgements`, icon: CreditCard },
      { label: 'Stock Ledger', href: `/station/${station.code.toLowerCase()}/${fuelCode}/stock-ledger`, icon: BookOpen },
      { label: 'Daily Stock Control', href: `/station/${station.code.toLowerCase()}/${fuelCode}/daily-stock`, icon: ClipboardList },
      { label: 'Monthly Report', href: `/station/${station.code.toLowerCase()}/${fuelCode}/monthly`, icon: CalendarRange },
      { label: 'Expenses', href: `/station/${station.code.toLowerCase()}/${fuelCode}/expenses`, icon: DollarSign },
      { label: 'Reconciliation', href: `/station/${station.code.toLowerCase()}/${fuelCode}/reconciliation`, icon: FileText },
    )

    // The LPG plants supply each other: Kuchikau's truck stocks Garki (and dealers) at Kuchikau's cost
    if (fuelCode === 'lpg') {
      baseItems.push({ label: 'Kuchikau vs Garki (history)', href: `/station/${station.code.toLowerCase()}/${fuelCode}/supply-book`, icon: ArrowLeftRight })
    }

    if (fuelCode === 'lpg') {
      // LPG units buy from the internal depot: order, track trucks, record receipts (GRN), see the account
      baseItems.push(
        { label: 'Order from Depot', href: '/depot-supply', icon: Truck },
        { label: 'Account with Depot', href: '/depot-supply/statements', icon: FileText },
      )
    }

    return baseItems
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
          {
            label: 'AGO Peddling',
            activity: 'ago_peddling',
            href: '/operations/peddling/ago',
            icon: Fuel,
            children: [
              { label: 'Daily Sales', href: '/operations/peddling/ago', icon: ShoppingCart },
              { label: 'Customer Sales', href: '/operations/peddling/ago/customer-sales', icon: Users },
              { label: 'Lodgements', href: '/operations/peddling/ago/lodgements', icon: CreditCard },
              { label: 'Transfers & Receipts', href: '/operations/peddling/ago/transfers', icon: Repeat },
              { label: 'Stock Management', href: '/ago-peddling/stock-management', icon: Warehouse },
              { label: 'Stock Ledger', href: '/operations/peddling/ago/stock-ledger', icon: BookOpen },
              { label: 'Batch Tracking', href: '/ago-peddling/batch-tracking', icon: Package },
              { label: 'Daily Stock Control', href: '/operations/peddling/ago/daily-stock', icon: ClipboardList },
              { label: 'Monthly Report', href: '/operations/peddling/ago/monthly', icon: CalendarRange },
              { label: 'Expenses', href: '/operations/peddling/ago/expenses', icon: DollarSign },
              { label: 'Payments', href: '/operations/peddling/ago/payments', icon: Banknote },
            ],
          },
          {
            label: 'PMS Peddling',
            activity: 'pms_peddling',
            href: '/operations/peddling/pms',
            icon: Flame,
            children: [
              { label: 'Daily Sales', href: '/operations/peddling/pms', icon: ShoppingCart },
              { label: 'Customer Sales', href: '/operations/peddling/pms/customer-sales', icon: Users },
              { label: 'Lodgements', href: '/operations/peddling/pms/lodgements', icon: CreditCard },
              { label: 'Transfers & Receipts', href: '/operations/peddling/pms/transfers', icon: Repeat },
              { label: 'Stock Management', href: '/pms-peddling/stock-management', icon: Warehouse },
              { label: 'Stock Ledger', href: '/operations/peddling/pms/stock-ledger', icon: BookOpen },
              { label: 'Batch Tracking', href: '/pms-peddling/batch-tracking', icon: Package },
              { label: 'Daily Stock Control', href: '/operations/peddling/pms/daily-stock', icon: ClipboardList },
              { label: 'Monthly Report', href: '/operations/peddling/pms/monthly', icon: CalendarRange },
              { label: 'Expenses', href: '/operations/peddling/pms/expenses', icon: DollarSign },
              { label: 'Payments', href: '/operations/peddling/pms/payments', icon: Banknote },
            ],
          },
          {
            label: 'LPG Peddling',
            activity: 'lpg_peddling',
            href: '/operations/peddling/lpg',
            icon: Flame,
            children: [
              { label: 'Daily Sales', href: '/operations/peddling/lpg', icon: ShoppingCart },
              { label: 'Customer Sales', href: '/operations/peddling/lpg/customer-sales', icon: Users },
              { label: 'Lodgements', href: '/operations/peddling/lpg/lodgements', icon: CreditCard },
              { label: 'Transfers & Receipts', href: '/operations/peddling/lpg/transfers', icon: Repeat },
              { label: 'Order from Depot', href: '/depot-supply', icon: Truck },
              { label: 'Account with Depot', href: '/depot-supply/statements', icon: FileText },
              { label: 'Stock Management', href: '/lpg-peddling/stock-management', icon: Warehouse },
              { label: 'Stock Ledger', href: '/operations/peddling/lpg/stock-ledger', icon: BookOpen },
              { label: 'Batch Tracking', href: '/lpg-peddling/batch-tracking', icon: Package },
              { label: 'Daily Stock Control', href: '/operations/peddling/lpg/daily-stock', icon: ClipboardList },
              { label: 'Monthly Report', href: '/operations/peddling/lpg/monthly', icon: CalendarRange },
              { label: 'Expenses', href: '/operations/peddling/lpg/expenses', icon: DollarSign },
              { label: 'Payments', href: '/operations/peddling/lpg/payments', icon: Banknote },
            ],
          },
        ],
      },
      {
        label: 'Trading',
        href: '/operations/trading',
        icon: ShoppingCart,
        color: 'from-[#780E20] to-[#9a1a30]',
        children: [
          {
            label: 'AGO Trading',
            activity: 'ago_trading',
            href: '/operations/trading/ago',
            icon: Fuel,
            children: [
              { label: 'Daily Sales', href: '/operations/trading/ago', icon: ShoppingCart },
              { label: 'Customer Sales', href: '/operations/trading/ago/customer-sales', icon: Users },
              { label: 'Lodgements', href: '/operations/trading/ago/lodgements', icon: CreditCard },
              { label: 'Transfers & Receipts', href: '/operations/trading/ago/transfers', icon: Repeat },
              { label: 'Stock Management', href: '/ago-trading/stock-management', icon: Warehouse },
              { label: 'Stock Ledger', href: '/operations/trading/ago/stock-ledger', icon: BookOpen },
              { label: 'Batch Tracking', href: '/ago-trading/batch-tracking', icon: Package },
              { label: 'Daily Stock Control', href: '/operations/trading/ago/daily-stock', icon: ClipboardList },
              { label: 'Monthly Report', href: '/operations/trading/ago/monthly', icon: CalendarRange },
              { label: 'Batch Report', href: '/operations/trading/ago/batch-report', icon: Layers },
              { label: 'Expenses', href: '/operations/trading/ago/expenses', icon: DollarSign },
              { label: 'Payments', href: '/operations/trading/ago/payments', icon: Banknote },
            ],
          },
          {
            label: 'PMS Trading',
            activity: 'pms_trading',
            href: '/operations/trading/pms',
            icon: Flame,
            children: [
              { label: 'Daily Sales', href: '/operations/trading/pms', icon: ShoppingCart },
              { label: 'Customer Sales', href: '/operations/trading/pms/customer-sales', icon: Users },
              { label: 'Lodgements', href: '/operations/trading/pms/lodgements', icon: CreditCard },
              { label: 'Transfers & Receipts', href: '/operations/trading/pms/transfers', icon: Repeat },
              { label: 'Stock Management', href: '/pms-trading/stock-management', icon: Warehouse },
              { label: 'Stock Ledger', href: '/operations/trading/pms/stock-ledger', icon: BookOpen },
              { label: 'Batch Tracking', href: '/pms-trading/batch-tracking', icon: Package },
              { label: 'Daily Stock Control', href: '/operations/trading/pms/daily-stock', icon: ClipboardList },
              { label: 'Monthly Report', href: '/operations/trading/pms/monthly', icon: CalendarRange },
              { label: 'Batch Report', href: '/operations/trading/pms/batch-report', icon: Layers },
              { label: 'Expenses', href: '/operations/trading/pms/expenses', icon: DollarSign },
              { label: 'Payments', href: '/operations/trading/pms/payments', icon: Banknote },
            ],
          },
          {
            label: 'LPG Trading',
            activity: 'lpg_trading',
            href: '/operations/trading/lpg',
            icon: Flame,
            children: [
              { label: 'Daily Sales', href: '/operations/trading/lpg', icon: ShoppingCart },
              { label: 'Customer Sales', href: '/operations/trading/lpg/customer-sales', icon: Users },
              { label: 'Lodgements', href: '/operations/trading/lpg/lodgements', icon: CreditCard },
              { label: 'Transfers & Receipts', href: '/operations/trading/lpg/transfers', icon: Repeat },
              { label: 'Order from Depot', href: '/depot-supply', icon: Truck },
              { label: 'Account with Depot', href: '/depot-supply/statements', icon: FileText },
              { label: 'Dealer Prices', href: '/lpg-trading/dealer-prices', icon: Tag },
              { label: 'Stock Management', href: '/lpg-trading/stock-management', icon: Warehouse },
              { label: 'Stock Ledger', href: '/operations/trading/lpg/stock-ledger', icon: BookOpen },
              { label: 'Batch Tracking', href: '/lpg-trading/batch-tracking', icon: Package },
              { label: 'Daily Stock Control', href: '/operations/trading/lpg/daily-stock', icon: ClipboardList },
              { label: 'Monthly Report', href: '/operations/trading/lpg/monthly', icon: CalendarRange },
              { label: 'Batch Report', href: '/operations/trading/lpg/batch-report', icon: Layers },
              { label: 'Expenses', href: '/operations/trading/lpg/expenses', icon: DollarSign },
              { label: 'Payments', href: '/operations/trading/lpg/payments', icon: Banknote },
            ],
          },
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
        roles: ['admin', 'coo', 'managing_director', 'accountant', 'fleet_manager'] as UserRole[],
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
            label: 'Vehicle Maintenance',
            href: '/logistics/maintenance',
            icon: Wrench,
          },
          {
            label: 'Trip Rates',
            href: '/logistics/trip-rates',
            icon: Settings,
          },
          {
            label: 'Logistics P&L Reports',
            href: '/logistics/reports',
            icon: BarChart3,
          },
        ],
      },
    ] as NavItem[],
  },
  {
    title: 'FINANCE',
    items: [
      {
        label: 'Finance Dashboard',
        href: '/finance',
        icon: Calculator,
        color: 'from-emerald-600 to-emerald-700',
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
      },
      {
        label: 'Accounting',
        href: '/finance/accounting',
        icon: Layers,
        color: 'from-blue-600 to-blue-700',
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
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
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
      },
      {
        label: 'Receivables',
        href: '/finance/receivables',
        icon: TrendingUp,
        color: 'from-green-600 to-green-700',
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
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
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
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
        label: 'Cash & Bank',
        href: '/finance/cash-bank',
        icon: WalletCards,
        color: 'from-teal-600 to-teal-700',
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
        children: [
          { label: 'Receipt Verification', href: '/finance/cash-bank/receipt-verification', icon: CheckCircle, badge: '0' },
          { label: 'Bank Accounts', href: '/finance/cash-bank/accounts', icon: Building },
          { label: 'Cash Transactions', href: '/finance/cash-bank/transactions', icon: DollarSign },
          { label: 'Bank Reconciliation', href: '/finance/cash-bank/reconciliation', icon: ArrowDownUp },
          { label: 'Cash Flow Statement', href: '/finance/cash-bank/cash-flow', icon: TrendingUp },
        ],
      },
      {
        label: 'Expenses',
        href: '/finance/expenses',
        icon: DollarSign,
        color: 'from-red-600 to-red-700',
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
        children: [
          { label: 'All Expenses', href: '/finance/expenses', icon: Receipt },
          { label: 'Expense Claims', href: '/finance/expenses/claims', icon: FileText },
          { label: 'Expense Categories', href: '/finance/expenses/categories', icon: Layers },
        ],
      },
      {
        label: 'Financial Reports',
        href: '/finance/reports',
        icon: PieChart,
        color: 'from-purple-600 to-purple-700',
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
        children: [
          { label: 'Profit & Loss', href: '/finance/reports/pnl', icon: TrendingUp },
          { label: 'Balance Sheet', href: '/finance/reports/balance-sheet', icon: Scale },
          { label: 'Cash Flow Statement', href: '/finance/reports/cash-flow', icon: BarChart3 },
          { label: 'Trial Balance', href: '/finance/reports/trial-balance', icon: FileSpreadsheet },
          { label: 'Management Reports', href: '/finance/reports/management', icon: BarChart3 },
        ],
      },
      {
        label: 'Sage Integration',
        href: '/finance/sage',
        icon: Upload,
        color: 'from-indigo-600 to-indigo-700',
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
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
        href: '/hr',
        icon: Briefcase,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
      {
        label: 'Employees',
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
        href: '/hr/compensation',
        icon: DollarSign,
        color: 'from-green-600 to-green-700',
      },
      {
        label: 'Payroll',
        href: '/hr/payroll',
        icon: Calculator,
        color: 'from-emerald-600 to-emerald-700',
        children: [
          { label: 'All Payrolls', href: '/hr/payroll', icon: ClipboardList },
          { label: 'Create Payroll', href: '/hr/payroll/create', icon: Plus },
        ],
      },
      {
        label: 'Assets',
        href: '/hr/assets',
        icon: Package,
        color: 'from-orange-600 to-orange-700',
      },
      {
        label: 'Requests',
        href: '/hr/requests',
        icon: FileText,
        color: 'from-purple-600 to-purple-700',
        children: [
          { label: 'Travel Requests', href: '/hr/requests/travel', icon: Route },
          { label: 'Fuel Requests', href: '/hr/requests/fuel', icon: Fuel },
          { label: 'Maintenance', href: '/hr/requests/maintenance', icon: Wrench },
          { label: 'Consumables', href: '/hr/requests/consumables', icon: Package },
        ],
      },
    ] as NavItem[],
    roles: ['admin', 'coo', 'managing_director'] as UserRole[],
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
        icon: UserCircle,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
      {
        label: 'Debtors',
        href: '/finance/receivables/debtors',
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
          { label: 'Inventory Reports', href: '/reports/inventory', icon: Warehouse },
          { label: 'Sales Reports', href: '/reports/sales', icon: TrendingUp },
          { label: 'P&L Reports', href: '/reports/pnl', icon: PieChart },
          { label: 'Lodgement Reconciliation', href: '/reports/lodgements', icon: Landmark },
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
        roles: ADMIN_ROLES,
      },
      {
        label: 'Users & Roles',
        href: '/users',
        icon: Users,
        color: 'from-slate-600 to-slate-700',
        roles: ADMIN_ROLES,
        children: [
          { label: 'User Management', href: '/users', icon: Users },
          { label: 'Roles & Permissions', href: '/users/roles', icon: Shield },
        ],
      },
      {
        label: 'Business Units',
        href: '/business-units',
        icon: Building2,
        color: 'from-slate-600 to-slate-700',
        roles: ADMIN_ROLES,
      },
      {
        label: 'Departments',
        href: '/departments',
        icon: Briefcase,
        color: 'from-slate-600 to-slate-700',
        roles: ADMIN_ROLES,
      },
      {
        label: 'Internal Depots',
        href: '/internal-depots',
        icon: Warehouse,
        color: 'from-[#780E20] to-[#9a1a30]',
        roles: ADMIN_ROLES,
        children: [
          { label: 'Depot Policy', href: '/internal-depots', icon: ShieldCheck },
          { label: 'Depot Insights', href: '/depot-supply/insights', icon: Lightbulb },
          ...fillingStations.filter((st) => st.internal_depot).map((st) => ({
            label: `${st.name} vs Garki (history)`,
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
        roles: ADMIN_ROLES,
      },
      {
        label: 'Items',
        href: '/items',
        icon: Package,
        color: 'from-[#780E20] to-[#9a1a30]',
        roles: ADMIN_ROLES,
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
        roles: ADMIN_ROLES,
      },
    ] as NavItem[],
  },
]

const hasAccess = (item: NavItem, userRole: string | undefined): boolean => {
  if (!item.roles || item.roles.length === 0) return true
  return item.roles.includes(userRole as UserRole)
}

const filterNavigation = (items: NavItem[], userRole: string | undefined): NavItem[] => {
  return items
    .filter((item: NavItem) => hasAccess(item, userRole))
    .map((item: NavItem) => ({
      ...item,
      children: item.children ? filterNavigation(item.children, userRole) : undefined,
    }))
}

// Check if user has access to a business unit section based on their assigned units
const hasBusinessUnitAccess = (
  sectionTitle: string,
  userBusinessUnits: { id: number; name: string; code: string }[] | undefined,
  hasAllAccess: boolean | undefined,
  userRole: string | undefined
): boolean => {
  // If user has all unit access, allow everything
  if (hasAllAccess) return true

  // Admin roles bypass business unit restrictions entirely
  if (ADMIN_ROLES.includes(userRole as UserRole)) return true

  // If no business units assigned, deny access to business unit sections and procurement
  if (!userBusinessUnits || userBusinessUnits.length === 0) {
    // Only allow non-business-unit sections
    return !['PEDDLING OPERATIONS', 'TRADING OPERATIONS', 'STATION OPERATIONS', 'LOGISTICS', 'PROCUREMENT', 'FINANCE'].includes(sectionTitle)
  }

  // Get business unit codes (convert to lowercase for comparison)
  const unitCodes = userBusinessUnits.map(bu => bu.code.toLowerCase())
  const unitNames = userBusinessUnits.map(bu => bu.name.toLowerCase())

  // Map sections to business unit patterns
  switch (sectionTitle) {
    case 'PEDDLING OPERATIONS':
      return unitCodes.some(code => code.includes('peddling') || code.includes('pedd')) ||
             unitNames.some(name => name.includes('peddling'))

    case 'TRADING OPERATIONS':
      return unitCodes.some(code => code.includes('trading') || code.includes('trade')) ||
             unitNames.some(name => name.includes('trading'))

    case 'STATION OPERATIONS':
      return unitCodes.some(code => code.includes('station') || code.includes('retail') || code.includes('mega')) ||
             unitNames.some(name => name.includes('station') || name.includes('retail') || name.includes('mega'))

    case 'LOGISTICS':
      return unitCodes.some(code => code.includes('logistics') || code.includes('fleet') || code.includes('transport')) ||
             unitNames.some(name => name.includes('logistics') || name.includes('fleet') || name.includes('transport'))

    // FINANCE, GLOBAL VIEWS and PROCUREMENT - only for management, admins and accountants
    case 'FINANCE':
    case 'GLOBAL VIEWS':
    case 'PROCUREMENT':
      return ADMIN_ROLES.includes(userRole as UserRole) || userRole === 'accountant'

    // These sections are global or role-based, not business-unit restricted
    case 'DASHBOARDS':
    case 'CUSTOMERS':
    case 'ITEMS & PRODUCTS':
    case 'REPORTS':
    case 'SYSTEM':
      return true

    default:
      return true
  }
}

// Company-wide roles work across every unit (mirrors commons/unit_access.py on the backend)
const COMPANY_WIDE_ROLES = ['admin', 'coo', 'managing_director', 'accountant']

// Keep only the user's own units' menus; a parent left with no children goes too.
const filterByUnits = (items: NavItem[], activities: Set<string>, unitIds: Set<number>): NavItem[] =>
  items
    .filter((item) => (!item.activity || activities.has(item.activity)) && (item.unitId == null || unitIds.has(item.unitId)))
    .map((item) => (item.children ? { ...item, children: filterByUnits(item.children, activities, unitIds) } : item))
    .filter((item) => !item.children || item.children.length > 0 || !item.href)

const filterNavigationSections = (
  sections: ReturnType<typeof getNavigationSections>,
  userRole: string | undefined,
  userBusinessUnits: { id: number; name: string; code: string }[] | undefined,
  hasAllAccess: boolean | undefined
) => {
  const allUnits = !!hasAllAccess || COMPANY_WIDE_ROLES.includes(userRole as string)
  const activities = new Set((userBusinessUnits || []).map((bu: any) => bu.activity_type).filter(Boolean))
  const unitIds = new Set((userBusinessUnits || []).map((bu) => bu.id))
  return sections
    .filter((section: { title: string; items: NavItem[] }) =>
      hasBusinessUnitAccess(section.title, userBusinessUnits, hasAllAccess, userRole)
    )
    .map((section: { title: string; items: NavItem[] }) =>
      allUnits ? section : { ...section, items: filterByUnits(section.items, activities, unitIds) })
    .map((section: { title: string; items: NavItem[] }) => ({
      ...section,
      items: section.items
        .filter((item: NavItem) => hasAccess(item, userRole))
        .map((item: NavItem) => ({
          ...item,
          children: item.children ? filterNavigation(item.children, userRole) : undefined,
        })),
    }))
    .filter((section: { title: string; items: NavItem[] }) => section.items.length > 0)
}

interface SidebarProps {
  collapsed: boolean
}

type NavSection = { title: string; items: NavItem[] }

const MAIN_MENU: NavSection = {
  title: 'MAIN MENU',
  items: [{ label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
}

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

  const userRole = useMemo(() => {
    if (!user) return undefined
    if ((user as any).role) return (user as any).role
    if (user.roles && user.roles.length > 0) return user.roles[0].name
    return 'admin'
  }, [user])

  const sections = useMemo<NavSection[]>(() => {
    const userBusinessUnits = user?.accessible_business_units_details
    const hasAllAccess = user?.has_all_unit_access
    return [
      MAIN_MENU,
      ...filterNavigationSections(getNavigationSections(stations), userRole, userBusinessUnits, hasAllAccess),
    ]
  }, [userRole, stations, user?.accessible_business_units_details, user?.has_all_unit_access])

  const activeHref = useMemo(() => findActiveHref(sections, pathname), [sections, pathname])

  // Open the menus leading to the current page, then bring its link into view
  useEffect(() => {
    setOpenIds(findOpenIds(sections, activeHref))
    const timer = setTimeout(() => {
      activeLinkRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 60)
    return () => clearTimeout(timer)
  }, [sections, activeHref])

  const toggle = (id: string) =>
    setOpenIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))

  // Links below the top level: plain text on a vertical guide line
  const renderSubItem = (item: NavItem, parentId: string) => {
    const id = `${parentId}/${item.label}`
    const hasChildren = !!item.children?.length

    if (hasChildren) {
      const isOpen = openIds.includes(id)
      const inPath = containsHref(item, activeHref)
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

    const isActive = item.href === activeHref
    return (
      <Link
        key={id}
        href={item.href}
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
    const inPath = item.href === activeHref || containsHref(item, activeHref)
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
            ref={!hasChildren && item.href === activeHref ? activeLinkRef : undefined}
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
          <Image
            src="/bayscom-logo.jpg"
            alt="Bayscom Energy"
            width={36}
            height={36}
            className="h-9 w-9 rounded-md object-cover"
          />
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
