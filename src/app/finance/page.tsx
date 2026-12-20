'use client'

import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import Link from 'next/link'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'
import {
  Calculator,
  TrendingUp,
  TrendingDown,
  Users,
  Truck,
  Receipt,
  Building,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowRight,
  PieChart,
  BarChart3,
  ChevronLeft, ChevronRight,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface FinancialSummary {
  total_revenue: number
  total_expenses: number
  net_profit: number
  profit_margin: number
  total_assets: number
  total_liabilities: number
  total_equity: number
  accounts_receivable: number
  accounts_payable: number
  cash_balance: number
  pending_invoices_count: number
  overdue_invoices_count: number
  pending_payments_count: number
  ledger_in_use: boolean
  gross_profit: number
  cost_of_goods: number
  expenses_to_approve: number
  period?: { label?: string }
  latest_sales_month?: string | null
}

const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
const shiftMonth = (m: string, by: number) => { const d = new Date(`${m}-01T12:00:00`); d.setMonth(d.getMonth() + by); return ym(d) }
const monthLabel = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })

export default function FinanceDashboard() {
  const thisMonth = ym(new Date())
  const [month, setMonth] = useState(thisMonth)
  const [picked, setPicked] = useState(false)
  const { data: summary, isLoading } = useQuery<FinancialSummary>({
    queryKey: ['finance-summary', month],
    queryFn: () => api.get('finance/summary/', { month }),
  })
  // Open on the newest month with sales while this month is still empty (as the main dashboard does)
  const jumped = !picked && month !== thisMonth
  useEffect(() => {
    if (picked || month !== thisMonth || !summary?.latest_sales_month) return
    if (!summary.total_revenue && summary.latest_sales_month < thisMonth) setMonth(summary.latest_sales_month)
  }, [summary, picked, month, thisMonth])
  const go = (m: string) => { setPicked(true); setMonth(m) }

  const quickStats = useMemo(() => [
    {
      label: 'Total Revenue',
      value: summary?.total_revenue || 0,
      icon: TrendingUp,
      color: 'from-green-600 to-green-700',
      textColor: 'text-green-600',
      bgColor: 'bg-green-100',
      href: '/finance/receivables/sales',
    },
    {
      label: 'Total Expenses',
      value: summary?.total_expenses || 0,
      icon: TrendingDown,
      color: 'from-red-600 to-red-700',
      textColor: 'text-red-600',
      bgColor: 'bg-red-100',
      href: '/finance/expenses',
    },
    {
      label: 'Net Profit',
      value: summary?.net_profit || 0,
      icon: DollarSign,
      color: (summary?.net_profit || 0) >= 0 ? 'from-emerald-600 to-emerald-700' : 'from-red-600 to-red-700',
      textColor: (summary?.net_profit || 0) >= 0 ? 'text-emerald-600' : 'text-red-600',
      bgColor: (summary?.net_profit || 0) >= 0 ? 'bg-emerald-100' : 'bg-red-100',
      href: '/finance/reports/pnl',
    },
    {
      label: 'Customers Owe Us',
      value: summary?.accounts_receivable || 0,
      icon: Users,
      color: 'from-blue-600 to-blue-700',
      textColor: 'text-blue-600',
      bgColor: 'bg-blue-100',
      href: '/finance/receivables/debtors',
    },
  ], [summary])

  const balanceSheetData = useMemo(() => !summary?.ledger_in_use ? [
    { label: 'Customers owe us', value: summary?.accounts_receivable || 0, icon: Users, color: 'text-blue-700' },
    { label: 'We owe (vouchers not yet paid)', value: summary?.accounts_payable || 0, icon: Receipt, color: 'text-orange-700' },
    { label: 'Gross profit this month', value: summary?.gross_profit || 0, icon: PieChart, color: 'text-purple-700' },
  ] : [
    {
      label: 'Total Assets',
      value: summary?.total_assets || 0,
      icon: Building,
      color: 'text-blue-700',
    },
    {
      label: 'Total Liabilities',
      value: summary?.total_liabilities || 0,
      icon: Receipt,
      color: 'text-orange-700',
    },
    {
      label: 'Total Equity',
      value: summary?.total_equity || 0,
      icon: PieChart,
      color: 'text-purple-700',
    },
  ], [summary])

  const pendingItems = useMemo(() => [
    {
      label: 'Pending Invoices',
      count: summary?.pending_invoices_count || 0,
      icon: Clock,
      href: '/finance/receivables/invoices',
    },
    {
      label: 'Overdue Invoices',
      count: summary?.overdue_invoices_count || 0,
      icon: AlertTriangle,
      href: '/finance/receivables/aging',
    },
    {
      label: 'Pending Payments',
      count: summary?.pending_payments_count || 0,
      icon: CheckCircle,
      href: '/procurement/payment-vouchers',
    },
  ], [summary])

  const quickLinks = [
    {
      section: 'Accounting',
      links: [
        { label: 'Chart of Accounts', href: '/finance/accounting/chart-of-accounts', icon: BarChart3 },
        { label: 'General Ledger', href: '/finance/accounting/general-ledger', icon: Receipt },
        { label: 'Journal Entries', href: '/finance/accounting/journal-entries', icon: Receipt },
      ],
    },
    {
      section: 'Receivables',
      links: [
        { label: 'Customer Sales', href: '/finance/receivables/sales', icon: Users },
        { label: 'Invoices', href: '/finance/receivables/invoices', icon: Receipt },
        { label: 'Aging Analysis', href: '/finance/receivables/aging', icon: AlertTriangle },
      ],
    },
    {
      section: 'Payables',
      links: [
        { label: 'Supplier Invoices', href: '/finance/payables/invoices', icon: Truck },
        { label: 'Payment Vouchers', href: '/procurement/payment-vouchers', icon: Receipt },
        { label: 'Supplier Aging', href: '/finance/payables/aging', icon: AlertTriangle },
      ],
    },
    {
      section: 'Reports',
      links: [
        { label: 'Profit & Loss', href: '/finance/reports/pnl', icon: TrendingUp },
        { label: 'Balance Sheet', href: '/finance/reports/balance-sheet', icon: BarChart3 },
        { label: 'Cash Flow', href: '/finance/reports/cash-flow', icon: DollarSign },
      ],
    },
  ]

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 flex items-center justify-center shadow-lg">
            <Calculator className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Finance Dashboard</h1>
            <p className="text-gray-600 mt-1">The month&apos;s figures, on the same basis as the main dashboard</p>
          </div>
          <div className="ml-auto flex items-center rounded-lg bg-white ring-1 ring-gray-200">
            <button className="rounded-l-lg p-2 hover:bg-gray-50" onClick={() => go(shiftMonth(month, -1))} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
            <span className="w-36 text-center text-sm font-medium">{monthLabel(month)}</span>
            <button className="rounded-r-lg p-2 hover:bg-gray-50 disabled:opacity-30" disabled={month >= thisMonth} onClick={() => go(shiftMonth(month, 1))} aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
        {jumped && (
          <div className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">
            Nothing has been sold in {monthLabel(thisMonth)} yet, so this shows {monthLabel(month)}, the latest month with sales.{' '}
            <button className="font-semibold underline" onClick={() => go(thisMonth)}>Show {monthLabel(thisMonth)}</button>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickStats.map((stat) => {
            const Icon = stat.icon
            return (
              <Link key={stat.label} href={stat.href}>
                <Card className="border-0 shadow-sm ring-1 ring-gray-100 hover:ring-gray-200 transition-all cursor-pointer">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                        <p className={`text-2xl font-bold mt-1 ${stat.textColor}`}>
                          {formatCurrency(stat.value)}
                        </p>
                        {stat.label === 'Net Profit' && summary && (
                          <p className="text-xs text-gray-500 mt-1">
                            {summary.profit_margin.toFixed(1)}% margin
                          </p>
                        )}
                      </div>
                      <div className={`p-3 ${stat.bgColor} rounded-lg`}>
                        <Icon className={`w-6 h-6 ${stat.textColor}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>

        {/* Balance Sheet Overview + Pending Items */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Balance Sheet */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-600" />
                {summary && !summary.ledger_in_use ? 'Balances' : 'Balance Sheet Summary'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {summary && !summary.ledger_in_use && (
                  <p className="text-xs text-gray-500 bg-amber-50 border border-amber-100 rounded-lg p-3">
                    Nothing has been posted to the general ledger yet, so the balance sheet has no figures.
                    These balances come from customer accounts and payment vouchers.
                  </p>
                )}
                {balanceSheetData.map((item) => {
                  const Icon = item.icon
                  return (
                    <div key={item.label} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Icon className={`w-5 h-5 ${item.color}`} />
                        <span className="font-medium text-gray-700">{item.label}</span>
                      </div>
                      <span className={`font-bold ${item.color}`}>{formatCurrency(item.value)}</span>
                    </div>
                  )
                })}
                <Link href="/finance/reports/balance-sheet" className="block mt-4">
                  <button className="w-full py-2 px-4 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors">
                    View Full Balance Sheet
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Pending Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                Pending Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingItems.map((item) => {
                  const Icon = item.icon
                  const isWarning = item.label.includes('Overdue')
                  return (
                    <Link key={item.label} href={item.href}>
                      <div className={`flex items-center justify-between p-3 ${isWarning ? 'bg-red-50' : 'bg-gray-50'} rounded-lg hover:${isWarning ? 'bg-red-100' : 'bg-gray-100'} transition-colors cursor-pointer`}>
                        <div className="flex items-center gap-3">
                          <Icon className={`w-5 h-5 ${isWarning ? 'text-red-600' : 'text-amber-600'}`} />
                          <span className="font-medium text-gray-700">{item.label}</span>
                        </div>
                        <span className={`font-bold ${isWarning ? 'text-red-600' : 'text-amber-600'} text-xl`}>
                          {item.count}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Links */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Access</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {quickLinks.map((section) => (
                <div key={section.section}>
                  <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">
                    {section.section}
                  </h3>
                  <div className="space-y-2">
                    {section.links.map((link) => {
                      const Icon = link.icon
                      return (
                        <Link key={link.label} href={link.href}>
                          <div className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer group">
                            <Icon className="w-4 h-4 text-gray-400 group-hover:text-[#780E20]" />
                            <span className="text-sm text-gray-700 group-hover:text-[#780E20] font-medium">
                              {link.label}
                            </span>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
