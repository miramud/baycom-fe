'use client'

import Link from 'next/link'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import {
  Package,
  ShoppingCart,
  TrendingUp,
  LayoutDashboard,
  Landmark,
  ArrowRight,
} from 'lucide-react'

const reportTypes = [
  {
    title: 'Inventory Reports',
    description: 'Stock variance analysis, batch summaries, and inventory movement tracking across all business units.',
    href: '/reports/inventory',
    icon: Package,
    color: '#780E20',
    bgColor: 'bg-[#780E20]/10',
  },
  {
    title: 'Sales Reports',
    description: 'Customer sales performance, pump sales readings, volume analysis, and revenue breakdowns.',
    href: '/reports/sales',
    icon: ShoppingCart,
    color: '#D6892E',
    bgColor: 'bg-[#D6892E]/10',
  },
  {
    title: 'P&L Reports',
    description: 'Profit and Loss statements by business unit with revenue, expense, and margin analysis.',
    href: '/reports/pnl',
    icon: TrendingUp,
    color: '#164E20',
    bgColor: 'bg-[#164E20]/10',
  },
  {
    title: 'Lodgement Reconciliation',
    description: 'Daily cash sales against bank lodgements per unit, with credit settled later, exceptions and what customers still owe.',
    href: '/reports/lodgements',
    icon: Landmark,
    color: '#D6892E',
    bgColor: 'bg-[#D6892E]/10',
  },
  {
    title: 'Executive Dashboard',
    description: 'Consolidated high-level view of total revenue, expenses, profit, and unit-by-unit performance.',
    href: '/reports/executive-dashboard',
    icon: LayoutDashboard,
    color: '#780E20',
    bgColor: 'bg-[#780E20]/10',
  },
]

export default function ReportsPage() {
  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-600 mt-1">Access inventory, sales, financial, and executive reports.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reportTypes.map((report) => {
            const Icon = report.icon
            return (
              <Link key={report.href} href={report.href} className="group block">
                <Card className="h-full transition-all duration-200 hover:shadow-lg hover:border-gray-300 group-hover:-translate-y-1">
                  <CardContent className="p-8">
                    <div className="flex items-start gap-5">
                      <div className={`p-4 rounded-xl ${report.bgColor} shrink-0`}>
                        <Icon className="w-8 h-8" style={{ color: report.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xl font-semibold text-gray-900 group-hover:text-[#780E20] transition-colors">
                          {report.title}
                        </h3>
                        <p className="text-gray-500 mt-2 text-sm leading-relaxed">
                          {report.description}
                        </p>
                        <div className="mt-4 flex items-center text-sm font-medium text-[#780E20] opacity-0 group-hover:opacity-100 transition-opacity">
                          View Report
                          <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>
    </AppLayout>
  )
}
