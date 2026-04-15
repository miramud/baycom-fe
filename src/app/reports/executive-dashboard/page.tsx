'use client'

import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { formatCurrency } from '@/lib/utils'
import api from '@/lib/api-client'
import {
  DollarSign,
  TrendingDown,
  TrendingUp,
  Loader2,
  LayoutDashboard,
  ArrowLeft,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'

interface UnitPerformance {
  unit: string
  code: string
  revenue: number
  expenses: number
  profit: number
}

interface ExecutiveDashboard {
  total_revenue: number
  total_expenses: number
  total_profit: number
  unit_performance: UnitPerformance[]
}

export default function ExecutiveDashboardPage() {
  const { data, isLoading } = useQuery<ExecutiveDashboard>({
    queryKey: ['report-executive-dashboard'],
    queryFn: () => api.get<ExecutiveDashboard>('reports/executive-dashboard/'),
  })

  const maxRevenue = data?.unit_performance
    ? Math.max(...data.unit_performance.map((u) => Number(u.revenue)), 1)
    : 1

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link href="/reports">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Executive Dashboard</h1>
            <p className="text-gray-600 mt-1">Consolidated view of total revenue, expenses, profit, and unit performance.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Loading executive dashboard...</span>
          </div>
        ) : data ? (
          <>
            {/* Top-level Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <Card className="border-l-4" style={{ borderLeftColor: '#780E20' }}>
                <CardContent className="p-6 flex items-center gap-5">
                  <div className="p-4 rounded-xl bg-[#780E20]/10">
                    <DollarSign className="w-8 h-8 text-[#780E20]" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Total Revenue</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      {formatCurrency(Number(data.total_revenue))}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4" style={{ borderLeftColor: '#D6892E' }}>
                <CardContent className="p-6 flex items-center gap-5">
                  <div className="p-4 rounded-xl bg-[#D6892E]/10">
                    <TrendingDown className="w-8 h-8 text-[#D6892E]" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Total Expenses</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      {formatCurrency(Number(data.total_expenses))}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4" style={{ borderLeftColor: '#164E20' }}>
                <CardContent className="p-6 flex items-center gap-5">
                  <div className="p-4 rounded-xl bg-[#164E20]/10">
                    <TrendingUp className="w-8 h-8 text-[#164E20]" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Total Profit</p>
                    <p className="text-3xl font-bold mt-1" style={{ color: Number(data.total_profit) >= 0 ? '#164E20' : '#dc2626' }}>
                      {formatCurrency(Number(data.total_profit))}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Unit Performance Table */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LayoutDashboard className="w-5 h-5 text-[#780E20]" />
                  Business Unit Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                {data.unit_performance && data.unit_performance.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-48">Business Unit</TableHead>
                          <TableHead>Code</TableHead>
                          <TableHead>Revenue</TableHead>
                          <TableHead>Expenses</TableHead>
                          <TableHead>Profit</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.unit_performance.map((unit, idx) => {
                          const revenue = Number(unit.revenue)
                          const expenses = Number(unit.expenses)
                          const profit = Number(unit.profit)
                          const revenuePercent = (revenue / maxRevenue) * 100
                          const expensePercent = (expenses / maxRevenue) * 100
                          const profitPercent = Math.abs(profit) / maxRevenue * 100

                          return (
                            <TableRow key={idx}>
                              <TableCell className="font-medium">{unit.unit}</TableCell>
                              <TableCell className="font-mono text-sm text-gray-500">{unit.code}</TableCell>
                              <TableCell>
                                <div className="space-y-1">
                                  <span className="text-sm font-semibold">{formatCurrency(revenue)}</span>
                                  <div className="w-full bg-gray-100 rounded-full h-2">
                                    <div
                                      className="h-2 rounded-full transition-all duration-500"
                                      style={{ width: `${revenuePercent}%`, backgroundColor: '#780E20' }}
                                    />
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="space-y-1">
                                  <span className="text-sm font-semibold">{formatCurrency(expenses)}</span>
                                  <div className="w-full bg-gray-100 rounded-full h-2">
                                    <div
                                      className="h-2 rounded-full transition-all duration-500"
                                      style={{ width: `${expensePercent}%`, backgroundColor: '#D6892E' }}
                                    />
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="space-y-1">
                                  <span className={`text-sm font-bold ${profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                                    {formatCurrency(profit)}
                                  </span>
                                  <div className="w-full bg-gray-100 rounded-full h-2">
                                    <div
                                      className="h-2 rounded-full transition-all duration-500"
                                      style={{
                                        width: `${profitPercent}%`,
                                        backgroundColor: profit >= 0 ? '#164E20' : '#dc2626',
                                      }}
                                    />
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                    <LayoutDashboard className="w-12 h-12 mb-3 text-gray-300" />
                    <p className="text-lg font-medium">No unit performance data</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center text-gray-500">
                <LayoutDashboard className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">Unable to load dashboard</p>
                <p className="text-sm mt-1">Please try again later.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
