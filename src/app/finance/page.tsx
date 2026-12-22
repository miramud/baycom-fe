'use client'

import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import Link from 'next/link'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'
import { useCan } from '@/lib/permissions'
import {
  Calculator,
  TrendingUp,
  TrendingDown,
  Users,
  Receipt,
  AlertTriangle,
  CheckCircle,
  Clock,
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
  overdue_invoices_count: number
  receivables?: { customers: number; haulage: number; between_units: number; debtors: number }
  to_do?: Record<string, number>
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
      href: '/dashboard',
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

  const can = useCan()
  const r = summary?.receivables
  const balances = [
    { label: 'Customers owe us', value: summary?.accounts_receivable || 0, icon: Users, color: 'text-blue-700', href: '/finance/receivables/debtors',
      sub: r ? [
        ['Outside customers (unpaid sales)', r.customers],
        ['Haulage clients (unpaid trips)', r.haulage],
      ] as [string, number][] : [] },
    { label: 'We owe (vouchers not yet paid)', value: summary?.accounts_payable || 0, icon: Receipt, color: 'text-orange-700', href: '/procurement/payment-vouchers', sub: [] },
    { label: 'Gross profit this month', value: summary?.gross_profit || 0, icon: PieChart, color: 'text-purple-700', href: '/dashboard', sub: [] },
  ]

  // The work waiting, for the people whose role can do it
  const t = summary?.to_do || {}
  const toDo = [
    { label: 'Lodgements to verify', count: t.lodgements_to_verify, href: '/finance/cash-bank/receipt-verification', perm: 'finance.verify_lodgements' },
    { label: 'Customer payments to confirm', count: t.customer_payments_to_confirm, href: '/finance/cash-bank/customer-payments', perm: 'finance.confirm_customer_payments' },
    { label: 'Approved memos needing a voucher', count: t.memos_without_voucher, href: '/finance/payables/approved-memos', perm: 'finance.create_payment_vouchers' },
    { label: 'Vouchers to approve', count: t.vouchers_to_approve, href: '/finance/payables/pv-approval', perm: 'finance.approve_payment_vouchers' },
    { label: 'Vouchers to pay', count: t.vouchers_to_pay, href: '/finance/payables/confirm-payments', perm: 'finance.pay_vouchers' },
    { label: 'Expenses to approve', count: t.expenses_to_approve, href: '/finance/expenses', perm: 'finance.approve_expenses' },
    { label: 'Invoices overdue', count: t.invoices_overdue, href: '/finance/receivables/invoices', perm: 'finance.manage_invoices', warn: true },
  ].filter(x => can(x.perm as any))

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
          {/* Balances */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-600" />
                Balances
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {balances.map((item) => {
                  const Icon = item.icon
                  return (
                    <Link key={item.label} href={item.href} className="block rounded-lg bg-gray-50 p-3 hover:bg-gray-100 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Icon className={`w-5 h-5 ${item.color}`} />
                          <span className="font-medium text-gray-700">{item.label}</span>
                        </div>
                        <span className={`font-bold ${item.color}`}>{formatCurrency(item.value)}</span>
                      </div>
                      {item.sub.length > 0 && (
                        <div className="mt-2 ml-8 space-y-1 text-xs text-gray-500">
                          {item.sub.map(([k, v]) => (
                            <div key={k} className="flex justify-between"><span>{k}</span><span className="tabular-nums">{formatCurrency(v)}</span></div>
                          ))}
                        </div>
                      )}
                    </Link>
                  )
                })}
                {r && r.between_units > 0 && (
                  <p className="text-xs text-gray-500 px-1">
                    Not counted: {formatCurrency(r.between_units)} one of our units owes another (e.g. the LPG truck&apos;s diesel).
                    It cancels out for the company as a whole.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Waiting for you */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                Waiting for you
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {toDo.map((item) => {
                  const n = item.count || 0
                  const urgent = n > 0 && item.warn
                  return (
                    <Link key={item.label} href={item.href}
                      className={`flex items-center justify-between rounded-lg p-3 transition-colors ${urgent ? 'bg-red-50 hover:bg-red-100' : 'bg-gray-50 hover:bg-gray-100'}`}>
                      <div className="flex items-center gap-3">
                        {n > 0 ? <AlertTriangle className={`w-5 h-5 ${urgent ? 'text-red-600' : 'text-amber-600'}`} />
                          : <CheckCircle className="w-5 h-5 text-green-600" />}
                        <span className="font-medium text-gray-700">{item.label}</span>
                      </div>
                      <span className={`text-xl font-bold ${n === 0 ? 'text-gray-300' : urgent ? 'text-red-600' : 'text-amber-600'}`}>{n.toLocaleString()}</span>
                    </Link>
                  )
                })}
                {toDo.length === 0 && <p className="text-sm text-gray-500">Nothing here for your role.</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
