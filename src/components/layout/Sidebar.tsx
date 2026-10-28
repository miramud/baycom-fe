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
  ShoppingCart,
  Fuel,
  CreditCard,
  Receipt,
  Truck,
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
}

interface FillingStation {
  id: number
  name: string
  code: string
  products: string[] // ['PMS', 'AGO', 'LPG', 'DPK']
  is_active: boolean
  station_type: 'retail' | 'mega'
}

// Helper function to generate a single station menu with all its fuel types
const generateStationMenu = (station: FillingStation): NavItem => {
  const fuelMenus: NavItem[] = []

  // Helper to filter menu items based on station type
  const getMenuItems = (fuelCode: string): NavItem[] => {
    const baseItems = [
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
      { label: 'Expenses', href: `/station/${station.code.toLowerCase()}/${fuelCode}/expenses`, icon: DollarSign },
      { label: 'Reconciliation', href: `/station/${station.code.toLowerCase()}/${fuelCode}/reconciliation`, icon: FileText },
    )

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
            href: '/operations/peddling/lpg',
            icon: Flame,
            children: [
              { label: 'Daily Sales', href: '/operations/peddling/lpg', icon: ShoppingCart },
              { label: 'Customer Sales', href: '/operations/peddling/lpg/customer-sales', icon: Users },
              { label: 'Lodgements', href: '/operations/peddling/lpg/lodgements', icon: CreditCard },
              { label: 'Transfers & Receipts', href: '/operations/peddling/lpg/transfers', icon: Repeat },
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
            href: '/operations/trading/lpg',
            icon: Flame,
            children: [
              { label: 'Daily Sales', href: '/operations/trading/lpg', icon: ShoppingCart },
              { label: 'Customer Sales', href: '/operations/trading/lpg/customer-sales', icon: Users },
              { label: 'Lodgements', href: '/operations/trading/lpg/lodgements', icon: CreditCard },
              { label: 'Transfers & Receipts', href: '/operations/trading/lpg/transfers', icon: Repeat },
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
        label: 'Retail',
        href: '/operations/retail/lpg',
        icon: Building2,
        color: 'from-[#164E20] to-[#1d6629]',
        children: [
          {
            label: 'LPG Retail (Garki)',
            href: '/operations/retail/lpg',
            icon: Flame,
            children: [
              { label: 'Daily Sales', href: '/operations/retail/lpg', icon: ShoppingCart },
              { label: 'Lodgements', href: '/operations/retail/lpg/lodgements', icon: CreditCard },
              { label: 'Transfers & Receipts', href: '/operations/retail/lpg/transfers', icon: Repeat },
              { label: 'Stock Ledger', href: '/operations/retail/lpg/stock-ledger', icon: BookOpen },
              { label: 'Daily Stock Control', href: '/operations/retail/lpg/daily-stock', icon: ClipboardList },
              { label: 'Monthly Report', href: '/operations/retail/lpg/monthly', icon: CalendarRange },
              { label: 'Expenses', href: '/operations/retail/lpg/expenses', icon: DollarSign },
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

const filterNavigationSections = (
  sections: ReturnType<typeof getNavigationSections>,
  userRole: string | undefined,
  userBusinessUnits: { id: number; name: string; code: string }[] | undefined,
  hasAllAccess: boolean | undefined
) => {
  return sections
    .filter((section: { title: string; items: NavItem[] }) =>
      hasBusinessUnitAccess(section.title, userBusinessUnits, hasAllAccess, userRole)
    )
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

export function Sidebar({ collapsed }: SidebarProps) {
  const pathname = usePathname()
  const { user } = useAuthStore()
  const { stations } = useStation()
  const [expandedItems, setExpandedItems] = useState<string[]>([])
  const [expandedSections, setExpandedSections] = useState<string[]>([])
  const activeItemRef = useRef<HTMLDivElement>(null)

  const userRole = useMemo(() => {
    if (!user) return undefined
    if ((user as any).role) return (user as any).role
    if (user.roles && user.roles.length > 0) return user.roles[0].name
    return 'admin'
  }, [user])

  const filteredNavigationSections = useMemo(() => {
    const sections = getNavigationSections(stations)
    const userBusinessUnits = user?.accessible_business_units_details
    const hasAllAccess = user?.has_all_unit_access
    return filterNavigationSections(sections, userRole, userBusinessUnits, hasAllAccess)
  }, [userRole, stations.length, user?.accessible_business_units_details, user?.has_all_unit_access])

  const toggleExpanded = (href: string) => {
    setExpandedItems(prev =>
      prev.includes(href) ? prev.filter(item => item !== href) : [...prev, href]
    )
  }

  const toggleSection = (sectionTitle: string) => {
    setExpandedSections(prev =>
      prev.includes(sectionTitle) ? prev.filter(s => s !== sectionTitle) : [...prev, sectionTitle]
    )
  }

  // FIX: Recursively expand all parent menus and sections that contain the current active page
  useEffect(() => {
    const toExpand: string[] = []
    const sectionsToExpand: string[] = []

    // Recursive function to check if an item or its descendants are active
    const checkAndExpandActive = (item: NavItem): boolean => {
      // Check if this item's href matches the current path
      const isDirectMatch = pathname === item.href || pathname.startsWith(item.href + '/')

      if (item.children && item.children.length > 0) {
        // Check if any child (recursively) is active
        const hasActiveChild = item.children.some(child => checkAndExpandActive(child))

        // If this item has an active child, expand it
        if (hasActiveChild) {
          toExpand.push(item.href)
          return true
        }
      }

      return isDirectMatch
    }

    // Check all navigation items and auto-expand sections with active items
    filteredNavigationSections.forEach((section: { title: string; items: NavItem[] }) => {
      const hasActiveItem = section.items.some((item: NavItem) => checkAndExpandActive(item))
      if (hasActiveItem) {
        sectionsToExpand.push(section.title)
      }
    })

    // Update expanded items
    setExpandedItems(prev => {
      const sortedPrev = [...prev].sort()
      const sortedNew = [...toExpand].sort()
      if (sortedPrev.length !== sortedNew.length || !sortedPrev.every((item, i) => item === sortedNew[i])) {
        return toExpand
      }
      return prev
    })

    // Update expanded sections
    setExpandedSections(prev => {
      const sortedPrev = [...prev].sort()
      const sortedNew = [...sectionsToExpand].sort()
      if (sortedPrev.length !== sortedNew.length || !sortedPrev.every((item, i) => item === sortedNew[i])) {
        return sectionsToExpand
      }
      return prev
    })
  }, [pathname, filteredNavigationSections])

  // Auto-scroll active item into view
  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }
  }, [pathname])

  const renderNavItem = (item: NavItem, depth = 0, keyPrefix = '') => {
    const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expandedItems.includes(item.href)
    const Icon = item.icon
    const uniqueKey = keyPrefix ? `${keyPrefix}-${item.href}` : item.href

    return (
      <div key={uniqueKey}>
        <div
          ref={isActive ? activeItemRef : null}
          className={cn(
            'relative flex items-center group cursor-pointer transition-all duration-200',
            depth === 0 ? 'mx-2 mb-1' : 'ml-6 mr-2 mb-0.5',
            collapsed && depth === 0 ? 'justify-center' : 'justify-between'
          )}
          onClick={() => hasChildren ? toggleExpanded(item.href) : null}
        >
          <Link
            href={hasChildren ? '#' : item.href}
            className={cn(
              'relative flex items-center w-full rounded-lg transition-all duration-200',
              isActive
                ? `bg-gradient-to-r ${item.color || 'from-[#780E20] to-[#9a1a30]'} text-white shadow-md`
                : 'text-slate-700 hover:bg-slate-100',
              depth === 0 ? 'px-3 py-2.5' : 'px-3 py-2',
            )}
            onClick={(e) => hasChildren && e.preventDefault()}
          >
            <div className={cn(
              'flex items-center justify-center rounded-md transition-all flex-shrink-0',
              isActive
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 text-slate-600',
              depth === 0 ? 'w-9 h-9' : 'w-7 h-7',
              collapsed && depth === 0 ? 'mr-0' : depth > 0 ? 'mr-2.5' : 'mr-3'
            )}>
              <Icon className={cn(
                depth === 0 ? 'w-5 h-5' : 'w-4 h-4',
              )} />
            </div>

            {(!collapsed || depth > 0) && (
              <div className="flex items-center justify-between flex-1 min-w-0">
                <span className={cn(
                  'truncate font-medium',
                  depth === 0 ? 'text-sm' : 'text-xs',
                )}>{item.label}</span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {item.badge && (
                    <span className={cn(
                      'bg-red-500 text-white font-bold rounded-full text-center',
                      depth > 0 ? 'text-[10px] px-1.5 py-0.5 min-w-[18px]' : 'text-xs px-2 py-0.5'
                    )}>
                      {item.badge}
                    </span>
                  )}
                  {hasChildren && (
                    <ChevronDown className={cn(
                      'transition-transform duration-200',
                      depth === 0 ? 'w-4 h-4' : 'w-3.5 h-3.5',
                      isExpanded && 'rotate-180',
                      isActive ? 'text-white/80' : 'text-slate-400'
                    )} />
                  )}
                </div>
              </div>
            )}
          </Link>

          {collapsed && depth === 0 && (
            <div className="absolute left-full ml-2 px-2 py-1.5 bg-slate-900 text-white text-xs rounded opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 whitespace-nowrap shadow-lg">
              {item.label}
            </div>
          )}
        </div>

        {hasChildren && isExpanded && !collapsed && (
          <div className="pl-4 mt-1 mb-2 space-y-0.5">
            {item.children?.map((child, idx) => renderNavItem(child, depth + 1, `${uniqueKey}-${idx}`))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={cn(
      'relative h-full flex flex-col transition-all duration-300',
      'bg-white border-r border-slate-200',
      collapsed ? 'w-20' : 'w-72'
    )}>
      <div className="relative h-full flex flex-col">
        {/* Logo */}
        <div className={cn(
          'flex items-center border-b border-slate-200',
          collapsed ? 'px-3 py-5 justify-center' : 'px-5 py-5'
        )}>
          {!collapsed ? (
            <div className="flex items-center gap-3">
              <div className="relative w-20 h-20 rounded-lg overflow-hidden shadow-sm">
                <Image
                  src="/bayscom-logo.jpg"
                  alt="Bayscom Energy"
                  width={80}
                  height={80}
                  className="object-cover"
                />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Bayscom</h1>
                <p className="text-base text-slate-500 font-medium">Energy ERP</p>
              </div>
            </div>
          ) : (
            <div className="relative w-16 h-16 rounded-lg overflow-hidden shadow-sm">
              <Image
                src="/bayscom-logo.jpg"
                alt="Bayscom"
                width={64}
                height={64}
                className="object-cover"
              />
            </div>
          )}
        </div>

        {/* Dashboard */}
        <div className={cn('pt-3', collapsed ? 'px-2' : 'px-3')}>
          {renderNavItem({
            label: 'Dashboard',
            href: '/dashboard',
            icon: LayoutDashboard,
            color: 'from-[#780E20] to-[#9a1a30]',
          })}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-2 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
          <div className={cn('space-y-1', collapsed ? 'px-2' : 'px-3')}>
            {!collapsed && filteredNavigationSections.map((section: { title: string; items: NavItem[] }, idx: number) => {
              const isSectionExpanded = expandedSections.includes(section.title)

              return (
                <div key={section.title} className={cn('mt-5', idx === 0 && 'mt-3')}>
                  <div
                    className="px-2 mb-2 flex items-center justify-between cursor-pointer group hover:bg-slate-50 rounded py-1.5 transition-colors"
                    onClick={() => toggleSection(section.title)}
                  >
                    <h3 className="text-[10px] font-bold text-[#780E20] uppercase tracking-wider">
                      {section.title}
                    </h3>
                    <ChevronDown className={cn(
                      'w-3.5 h-3.5 text-[#780E20] transition-transform duration-200',
                      isSectionExpanded && 'rotate-180'
                    )} />
                  </div>
                  {isSectionExpanded && (
                    <div className="space-y-0.5">
                      {section.items.map((item: NavItem, idx: number) => renderNavItem(item as NavItem, 0, `${section.title}-${idx}`))}
                    </div>
                  )}
                </div>
              )
            })}

            {collapsed && filteredNavigationSections.flatMap((s: { title: string; items: NavItem[] }) => s.items).map((item: NavItem, idx: number) => renderNavItem(item as NavItem, 0, `collapsed-${idx}`))}
          </div>
        </nav>

        {/* Footer */}
        {!collapsed && (
          <div className="p-4 border-t border-slate-200">
            <div className="rounded-lg bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 p-3">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-800">System Online</p>
                  <p className="text-[10px] text-slate-600">All services running</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
