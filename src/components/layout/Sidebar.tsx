'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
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
  Settings,
  ChevronRight,
  Activity,
  ArrowUpRight,
  Shield,
  ClipboardList,
  FileText,
  BookOpen,
  Droplets,
  Flame,
  Bell,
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

const navigationSections = [
  {
    title: 'DASHBOARDS',
    items: [
      {
        label: 'Executive Dashboard',
        href: '/reports/executive-dashboard',
        icon: BarChart3,
        color: 'from-[#780E20] to-[#9a1a30]',
        roles: ['admin', 'coo', 'managing_director'] as UserRole[],
      },
    ] as NavItem[],
  },
  {
    title: 'PEDDLING OPERATIONS',
    items: [
      {
        label: 'AGO Peddling',
        href: '/operations/peddling/ago',
        icon: Fuel,
        color: 'from-[#D6892E] to-[#c47a24]',
        children: [
          { label: 'Daily Sales', href: '/operations/peddling/ago', icon: ShoppingCart },
          { label: 'Customer Sales', href: '/ago-peddling/customer-sales', icon: Users },
          { label: 'Lodgements', href: '/ago-peddling/lodgements', icon: CreditCard },
          { label: 'Stock Management', href: '/ago-peddling/stock-management', icon: Warehouse },
          { label: 'Stock Ledger', href: '/ago-peddling/stock-ledger', icon: BookOpen },
          { label: 'Batch Tracking', href: '/ago-peddling/batch-tracking', icon: Package },
          { label: 'Daily Stock Control', href: '/ago-peddling/daily-stock', icon: ClipboardList },
          { label: 'Expenses', href: '/finance/expenses', icon: DollarSign },
          { label: 'Payments', href: '/finance/payments', icon: Banknote },
        ],
      },
      {
        label: 'PMS Peddling',
        href: '/operations/peddling/pms',
        icon: Flame,
        color: 'from-[#164E20] to-[#1a5f28]',
        children: [
          { label: 'Daily Sales', href: '/operations/peddling/pms', icon: ShoppingCart },
          { label: 'Customer Sales', href: '/pms-peddling/customer-sales', icon: Users },
          { label: 'Lodgements', href: '/pms-peddling/lodgements', icon: CreditCard },
          { label: 'Stock Management', href: '/pms-peddling/stock-management', icon: Warehouse },
          { label: 'Stock Ledger', href: '/pms-peddling/stock-ledger', icon: BookOpen },
          { label: 'Batch Tracking', href: '/pms-peddling/batch-tracking', icon: Package },
          { label: 'Daily Stock Control', href: '/pms-peddling/daily-stock', icon: ClipboardList },
          { label: 'Expenses', href: '/finance/expenses', icon: DollarSign },
          { label: 'Payments', href: '/finance/payments', icon: Banknote },
        ],
      },
      {
        label: 'LPG Peddling',
        href: '/operations/peddling/lpg',
        icon: Flame,
        color: 'from-[#D6892E] to-[#c47a24]',
        children: [
          { label: 'Daily Sales', href: '/operations/peddling/lpg', icon: ShoppingCart },
          { label: 'Customer Sales', href: '/sales/customer-sales', icon: Users },
          { label: 'Lodgements', href: '/sales/lodgements', icon: CreditCard },
          { label: 'Stock Management', href: '/operations/peddling/stock-management', icon: Warehouse },
          { label: 'Stock Ledger', href: '/inventory/stock-ledger', icon: BookOpen },
          { label: 'Batch Tracking', href: '/inventory/batches', icon: Package },
          { label: 'Daily Stock Control', href: '/inventory/daily-stock', icon: ClipboardList },
          { label: 'Expenses', href: '/finance/expenses', icon: DollarSign },
          { label: 'Payments', href: '/finance/payments', icon: Banknote },
        ],
      },
    ] as NavItem[],
  },
  {
    title: 'TRADING OPERATIONS',
    items: [
      {
        label: 'AGO Trading',
        href: '/operations/trading/ago',
        icon: Fuel,
        color: 'from-[#780E20] to-[#9a1a30]',
        children: [
          { label: 'Daily Sales', href: '/operations/trading/ago', icon: ShoppingCart },
          { label: 'Customer Sales', href: '/ago-trading/customer-sales', icon: Users },
          { label: 'Lodgements', href: '/ago-trading/lodgements', icon: CreditCard },
          { label: 'Stock Management', href: '/ago-trading/stock-management', icon: Warehouse },
          { label: 'Stock Ledger', href: '/ago-trading/stock-ledger', icon: BookOpen },
          { label: 'Batch Tracking', href: '/ago-trading/batch-tracking', icon: Package },
          { label: 'Daily Stock Control', href: '/ago-trading/daily-stock', icon: ClipboardList },
          { label: 'Expenses', href: '/finance/expenses', icon: DollarSign },
          { label: 'Payments', href: '/finance/payments', icon: Banknote },
        ],
      },
      {
        label: 'PMS Trading',
        href: '/operations/trading/pms',
        icon: Flame,
        color: 'from-[#780E20] to-[#9a1a30]',
        children: [
          { label: 'Daily Sales', href: '/operations/trading/pms', icon: ShoppingCart },
          { label: 'Customer Sales', href: '/pms-trading/customer-sales', icon: Users },
          { label: 'Lodgements', href: '/pms-trading/lodgements', icon: CreditCard },
          { label: 'Stock Management', href: '/pms-trading/stock-management', icon: Warehouse },
          { label: 'Stock Ledger', href: '/pms-trading/stock-ledger', icon: BookOpen },
          { label: 'Batch Tracking', href: '/pms-trading/batch-tracking', icon: Package },
          { label: 'Daily Stock Control', href: '/pms-trading/daily-stock', icon: ClipboardList },
          { label: 'Expenses', href: '/finance/expenses', icon: DollarSign },
          { label: 'Payments', href: '/finance/payments', icon: Banknote },
        ],
      },
      {
        label: 'LPG Trading',
        href: '/operations/trading/lpg',
        icon: Flame,
        color: 'from-[#780E20] to-[#9a1a30]',
        children: [
          { label: 'Daily Sales', href: '/operations/trading/lpg', icon: ShoppingCart },
          { label: 'Customer Sales', href: '/sales/customer-sales', icon: Users },
          { label: 'Lodgements', href: '/sales/lodgements', icon: CreditCard },
          { label: 'Stock Management', href: '/operations/trading/stock-management', icon: Warehouse },
          { label: 'Stock Ledger', href: '/inventory/stock-ledger', icon: BookOpen },
          { label: 'Batch Tracking', href: '/inventory/batches', icon: Package },
          { label: 'Daily Stock Control', href: '/inventory/daily-stock', icon: ClipboardList },
          { label: 'Expenses', href: '/finance/expenses', icon: DollarSign },
          { label: 'Payments', href: '/finance/payments', icon: Banknote },
        ],
      },
    ] as NavItem[],
  },
  {
    title: 'STATION OPERATIONS',
    items: [
      {
        label: 'PMS Pump Sales',
        href: '/sales/pump-sales/pms',
        icon: Fuel,
        color: 'from-[#3b82f6] to-[#2563eb]',
        children: [
          { label: 'Daily Pump Readings', href: '/sales/pump-sales/pms', icon: Activity },
          { label: 'Customer Sales', href: '/sales/customer-sales', icon: Users },
          { label: 'Lodgements', href: '/sales/lodgements', icon: CreditCard },
          { label: 'Stock Ledger', href: '/inventory/stock-ledger', icon: BookOpen },
          { label: 'Daily Stock Control', href: '/inventory/daily-stock', icon: ClipboardList },
          { label: 'Expenses', href: '/finance/expenses', icon: DollarSign },
          { label: 'Payments', href: '/finance/payments', icon: Banknote },
        ],
      },
      {
        label: 'AGO Pump Sales',
        href: '/sales/pump-sales/ago',
        icon: Fuel,
        color: 'from-[#3b82f6] to-[#2563eb]',
        children: [
          { label: 'Daily Pump Readings', href: '/sales/pump-sales/ago', icon: Activity },
          { label: 'Customer Sales', href: '/sales/customer-sales', icon: Users },
          { label: 'Lodgements', href: '/sales/lodgements', icon: CreditCard },
          { label: 'Stock Ledger', href: '/inventory/stock-ledger', icon: BookOpen },
          { label: 'Daily Stock Control', href: '/inventory/daily-stock', icon: ClipboardList },
          { label: 'Expenses', href: '/finance/expenses', icon: DollarSign },
          { label: 'Payments', href: '/finance/payments', icon: Banknote },
        ],
      },
      {
        label: 'LPG Pump Sales',
        href: '/sales/pump-sales/lpg',
        icon: Flame,
        color: 'from-[#3b82f6] to-[#2563eb]',
        children: [
          { label: 'Daily Pump Readings', href: '/sales/pump-sales/lpg', icon: Activity },
          { label: 'Customer Sales', href: '/sales/customer-sales', icon: Users },
          { label: 'Lodgements', href: '/sales/lodgements', icon: CreditCard },
          { label: 'Stock Ledger', href: '/inventory/stock-ledger', icon: BookOpen },
          { label: 'Daily Stock Control', href: '/inventory/daily-stock', icon: ClipboardList },
          { label: 'Expenses', href: '/finance/expenses', icon: DollarSign },
          { label: 'Payments', href: '/finance/payments', icon: Banknote },
        ],
      },
    ] as NavItem[],
  },
  {
    title: 'LOGISTICS',
    items: [
      {
        label: 'Fleet Management',
        href: '/logistics/fleet',
        icon: Truck,
        color: 'from-[#164E20] to-[#1d6629]',
      },
      {
        label: 'Trip Management',
        href: '/logistics/trips',
        icon: Route,
        color: 'from-[#164E20] to-[#1d6629]',
      },
    ] as NavItem[],
  },
  {
    title: 'PROCUREMENT',
    items: [
      {
        label: 'Memo System',
        href: '/procurement/memos',
        icon: FileText,
        color: 'from-[#780E20] to-[#9a1a30]',
        children: [
          { label: 'Create Memo', href: '/procurement/memos/create', icon: FileText },
          { label: 'All Memos', href: '/procurement/memos', icon: ClipboardList },
        ],
      },
      {
        label: 'Purchase Orders',
        href: '/procurement/purchase-orders',
        icon: Receipt,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
      {
        label: 'Payment Vouchers',
        href: '/procurement/payment-vouchers',
        icon: CreditCard,
        color: 'from-[#164E20] to-[#1d6629]',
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
    title: 'GLOBAL VIEWS',
    items: [
      {
        label: 'All Expenses',
        href: '/finance/expenses',
        icon: DollarSign,
        color: 'from-amber-600 to-amber-700',
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
      },
      {
        label: 'All Payments',
        href: '/finance/payments',
        icon: Banknote,
        color: 'from-amber-600 to-amber-700',
        roles: ['admin', 'coo', 'accountant', 'managing_director'] as UserRole[],
      },
      {
        label: 'All Stock Ledger',
        href: '/inventory/stock-ledger',
        icon: BookOpen,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
      {
        label: 'All Batches',
        href: '/inventory/batches',
        icon: Warehouse,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
      {
        label: 'All Daily Stock',
        href: '/inventory/daily-stock',
        icon: ClipboardList,
        color: 'from-[#780E20] to-[#9a1a30]',
      },
      {
        label: 'All Customer Sales',
        href: '/sales/customer-sales',
        icon: ShoppingCart,
        color: 'from-[#D6892E] to-[#c47a24]',
      },
      {
        label: 'All Lodgements',
        href: '/sales/lodgements',
        icon: CreditCard,
        color: 'from-[#D6892E] to-[#c47a24]',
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
    ] as NavItem[],
  },
  {
    title: 'ITEMS & PRODUCTS',
    items: [
      {
        label: 'Items',
        href: '/items',
        icon: Package,
        color: 'from-[#780E20] to-[#9a1a30]',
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
    ] as NavItem[],
  },
]

const hasAccess = (item: NavItem, userRole: string | undefined): boolean => {
  if (!item.roles || item.roles.length === 0) return true
  return item.roles.includes(userRole as UserRole)
}

const filterNavigation = (items: NavItem[], userRole: string | undefined): NavItem[] => {
  return items
    .filter(item => hasAccess(item, userRole))
    .map(item => ({
      ...item,
      children: item.children ? filterNavigation(item.children, userRole) : undefined,
    }))
}

const filterNavigationSections = (sections: typeof navigationSections, userRole: string | undefined) => {
  return sections.map(section => ({
    ...section,
    items: section.items
      .filter(item => hasAccess(item, userRole))
      .map(item => ({
        ...item,
        children: item.children ? filterNavigation(item.children, userRole) : undefined,
      })),
  })).filter(section => section.items.length > 0)
}

interface SidebarProps {
  collapsed: boolean
}

export function Sidebar({ collapsed }: SidebarProps) {
  const pathname = usePathname()
  const { user } = useAuthStore()
  const [expandedItems, setExpandedItems] = useState<string[]>([])
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)

  const userRole = useMemo(() => {
    if (!user) return undefined
    if ((user as any).role) return (user as any).role
    if (user.roles && user.roles.length > 0) return user.roles[0].name
    return 'admin'
  }, [user])

  const filteredNavigationSections = useMemo(() => {
    return filterNavigationSections(navigationSections, userRole)
  }, [userRole])

  const toggleExpanded = (href: string) => {
    setExpandedItems(prev =>
      prev.includes(href) ? prev.filter(item => item !== href) : [...prev, href]
    )
  }

  useEffect(() => {
    const toExpand: string[] = []
    filteredNavigationSections.forEach(section => {
      section.items.forEach((item) => {
        if (item.children) {
          const hasActiveChild = item.children.some(child =>
            pathname === child.href || pathname.startsWith(child.href + '/')
          )
          if (hasActiveChild) {
            toExpand.push(item.href)
          }
        }
      })
    })
    if (toExpand.length > 0) {
      setExpandedItems(prev => {
        const newItems = toExpand.filter(href => !prev.includes(href))
        return newItems.length > 0 ? [...prev, ...newItems] : prev
      })
    }
  }, [pathname, userRole])

  const renderNavItem = (item: NavItem, depth = 0) => {
    const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expandedItems.includes(item.href)
    const Icon = item.icon
    const isHovered = hoveredItem === item.href

    return (
      <div key={item.href} className="relative group">
        <div
          className={cn(
            'relative flex items-center group cursor-pointer transition-all duration-300 ease-out',
            depth === 0 ? 'mx-2 mb-1.5' : 'ml-8 mr-2 mb-1',
            collapsed && depth === 0 ? 'justify-center' : 'justify-between'
          )}
          onMouseEnter={() => setHoveredItem(item.href)}
          onMouseLeave={() => setHoveredItem(null)}
          onClick={() => hasChildren ? toggleExpanded(item.href) : null}
        >
          <div className={cn(
            'absolute inset-0 rounded-2xl transition-all duration-500 ease-out',
            isActive
              ? `bg-gradient-to-r ${item.color || 'from-rose-800 to-rose-900'} shadow-lg shadow-rose-500/25 border border-rose-400/20`
              : isHovered
                ? 'bg-gradient-to-r from-white to-slate-50 shadow-md shadow-slate-200/50 border border-slate-200/40 backdrop-blur-sm'
                : 'hover:bg-gradient-to-r hover:from-slate-50/70 hover:to-white hover:shadow-sm hover:border hover:border-slate-200/30'
          )} />

          <Link
            href={hasChildren ? '#' : item.href}
            className={cn(
              'relative flex items-center w-full rounded-2xl transition-all duration-300',
              isActive ? 'text-white' : 'text-slate-700 hover:text-slate-900',
              depth === 0 ? 'px-4 py-3.5' : 'px-3 py-3',
              depth > 0 && 'text-sm font-normal'
            )}
            onClick={(e) => hasChildren && e.preventDefault()}
          >
            <div className={cn(
              'flex items-center justify-center rounded-xl transition-all duration-300 flex-shrink-0',
              isActive
                ? 'bg-white/25 text-white shadow-lg shadow-white/25 backdrop-blur-sm border border-white/20'
                : isHovered
                  ? 'bg-slate-100/80 text-slate-700 shadow-sm border border-slate-200/50'
                  : 'bg-slate-100/40 text-slate-600 border border-transparent',
              depth === 0 ? 'w-11 h-11' : 'w-8 h-8',
              collapsed && depth === 0 ? 'mr-0' : depth > 0 ? 'mr-3' : 'mr-4'
            )}>
              <Icon className={cn(
                'transition-all duration-300',
                depth === 0 ? 'w-5 h-5' : 'w-4 h-4',
                isActive && 'scale-110'
              )} />
            </div>

            {(!collapsed || depth > 0) && (
              <div className="flex items-center justify-between flex-1 min-w-0">
                <span className={cn(
                  'truncate font-medium tracking-wide',
                  depth === 0 ? 'text-sm' : 'text-xs',
                  isActive ? 'font-semibold' : 'font-medium'
                )}>{item.label}</span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {item.badge && (
                    <span className={cn(
                      'bg-gradient-to-r from-red-500 to-red-600 text-white font-bold rounded-full min-w-[20px] text-center shadow-sm border border-red-400/20',
                      depth > 0 ? 'text-[10px] px-1.5 py-0.5 min-w-[18px]' : 'text-xs px-2 py-1 animate-pulse'
                    )}>
                      {item.badge}
                    </span>
                  )}
                  {hasChildren && (
                    <ChevronRight className={cn(
                      'transition-all duration-300 flex-shrink-0',
                      depth === 0 ? 'w-4 h-4' : 'w-3.5 h-3.5',
                      isExpanded && 'rotate-90',
                      isActive ? 'text-white/80' : 'text-slate-400 group-hover:text-slate-600'
                    )} />
                  )}
                </div>
              </div>
            )}
          </Link>

          {collapsed && depth === 0 && (
            <div className="absolute left-full ml-3 px-3 py-2 bg-slate-900 text-white text-sm rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 whitespace-nowrap shadow-xl">
              {item.label}
              <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-slate-900 rotate-45" />
            </div>
          )}
        </div>

        {hasChildren && isExpanded && !collapsed && (
          <div className="overflow-hidden">
            <div className="animate-in slide-in-from-top-2 duration-500 ease-out">
              <div className="relative ml-8 mt-2 mb-3">
                <div className="absolute left-3 top-0 bottom-0 w-px bg-gradient-to-b from-slate-300 via-slate-200 to-transparent" />
                <div className="space-y-0.5 pl-6">
                  {item.children?.map((child) => (
                    <div key={child.href} className="relative">
                      <div className="absolute -left-6 top-1/2 w-6 h-px bg-gradient-to-r from-slate-300 to-transparent" />
                      <div className="absolute -left-7 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-slate-300 rounded-full border-2 border-white shadow-sm" />
                      {renderNavItem(child, depth + 1)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={cn(
      'relative h-full flex flex-col transition-all duration-300 ease-out',
      'bg-gradient-to-b from-slate-50 to-white border-r border-slate-200/60 shadow-sm',
      collapsed ? 'w-20' : 'w-80'
    )}>
      <div className="absolute inset-0 bg-gradient-to-b from-slate-50 via-white to-slate-50/30" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.8),transparent_50%)]" />

      <div className="relative h-full flex flex-col">
        {/* Logo Area */}
        <div className={cn(
          'flex items-center border-b border-slate-200/50 bg-gradient-to-r from-white to-slate-50/50',
          collapsed ? 'px-4 py-6 justify-center' : 'px-6 py-6'
        )}>
          <div className="flex items-center gap-3">
            {!collapsed && (
              <div className="flex items-center">
                <div className="relative">
                  <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-lg overflow-hidden">
                    <Image
                      src="/bayscom-logo.jpg"
                      alt="Bayscom Energy"
                      width={56}
                      height={56}
                      className="object-cover w-full h-full"
                    />
                  </div>
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white shadow-sm animate-pulse" />
                </div>
                <div className="ml-4">
                  <h1 className="text-xl font-bold text-slate-900 leading-tight">Bayscom</h1>
                  <p className="text-sm text-slate-600 font-medium">Energy ERP</p>
                </div>
              </div>
            )}
            {collapsed && (
              <div className="relative">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg overflow-hidden">
                  <Image
                    src="/bayscom-logo.jpg"
                    alt="Bayscom Energy"
                    width={40}
                    height={40}
                    className="object-cover w-full h-full"
                  />
                </div>
                <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border border-white shadow-sm animate-pulse" />
              </div>
            )}
          </div>
        </div>

        {/* Dashboard Link */}
        <div className={cn('pt-4', collapsed ? 'px-3' : 'px-5')}>
          {renderNavItem({
            label: 'Dashboard',
            href: '/dashboard',
            icon: LayoutDashboard,
            color: 'from-[#780E20] to-[#9a1a30]',
          })}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-2 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
          <div className={cn('space-y-1', collapsed ? 'px-3' : 'px-5')}>
            {!collapsed && filteredNavigationSections.map((section, sectionIndex) => (
              <div key={section.title} className={cn('mt-6', sectionIndex === 0 && 'mt-4')}>
                <div className="px-3 mb-4">
                  <h3 className="text-xs font-bold text-[#780E20] uppercase tracking-wider">
                    {section.title}
                  </h3>
                </div>
                <div className="space-y-1">
                  {section.items.map((item) => renderNavItem(item as NavItem))}
                </div>
              </div>
            ))}

            {collapsed && filteredNavigationSections.flatMap(s => s.items).map((item) => renderNavItem(item as NavItem))}
          </div>
        </nav>

        {/* Footer */}
        {!collapsed && (
          <div className="p-5 border-t border-slate-200/50">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#780E20]/10 via-[#D6892E]/10 to-[#164E20]/10 border border-[#780E20]/20 backdrop-blur-sm">
              <div className="relative flex items-center gap-4 p-4">
                <div className="flex-shrink-0">
                  <div className="relative">
                    <div className="w-10 h-10 bg-gradient-to-r from-[#780E20] to-[#D6892E] rounded-xl flex items-center justify-center shadow-lg">
                      <Activity className="w-5 h-5 text-white" />
                    </div>
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white shadow-sm animate-ping" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800">System Status</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <p className="text-sm text-green-700 font-medium">All Systems Online</p>
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-[#780E20]" />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
