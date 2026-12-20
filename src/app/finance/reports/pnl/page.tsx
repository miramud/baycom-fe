'use client'

import { useEffect, useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  TrendingUp,
  TrendingDown,
  Loader2,
  Download,
  Calendar,
  FileText,
  PieChart,
  AlertCircle,
  CheckCircle,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface PnLLineItem {
  account_id: number
  account_code: string
  account_name: string
  account_type: 'revenue' | 'expense'
  amount: number
  percentage: number
}

interface PnLReport {
  date_from: string | null
  date_to: string | null
  business_unit: number | null
  business_unit_name?: string
  revenue_items: PnLLineItem[]
  expense_items: PnLLineItem[]
  total_revenue: number
  total_cost_of_sales: number
  gross_profit: number
  total_operating_expenses: number
  operating_profit: number
  total_other_income: number
  total_other_expenses: number
  net_profit: number
  gross_profit_margin: number
  operating_profit_margin: number
  net_profit_margin: number
}

interface BusinessUnit {
  id: number
  name: string
}

export default function ProfitAndLossPage() {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [businessUnit, setBusinessUnit] = useState('')
  const [queryParams, setQueryParams] = useState<Record<string, any> | null>(null)

  // Open on a month straight away: the latest month with sales (this month when it has some)
  const { data: latest } = useQuery<{ latest_sales_month?: string | null }>({
    queryKey: ['finance-summary-latest'],
    queryFn: () => api.get('finance/summary/'),
    staleTime: 5 * 60_000,
  })
  useEffect(() => {
    if (queryParams !== null || latest === undefined) return
    const now = new Date()
    const m = latest.latest_sales_month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const [y, mo] = m.split('-').map(Number)
    const from = `${m}-01`
    const to = `${m}-${String(new Date(y, mo, 0).getDate()).padStart(2, '0')}`
    setDateFrom(from); setDateTo(to)
    setQueryParams({ date_from: from, date_to: to })
  }, [latest, queryParams])

  const { data: report, isLoading, isFetching } = useQuery<PnLReport>({
    queryKey: ['pnl-report', queryParams],
    queryFn: () => api.get<PnLReport>('reports/profit-loss/', queryParams ?? undefined),
    enabled: queryParams !== null,
  })

  const { data: businessUnitsData } = useQuery<{ results: BusinessUnit[] }>({
    queryKey: ['business-units-list'],
    queryFn: () => api.get<{ results: BusinessUnit[] }>('business-units/', { page_size: 100 }),
  })

  const businessUnits = businessUnitsData?.results || []

  const handleGenerate = () => {
    const params: Record<string, any> = {}
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    if (businessUnit) params.business_unit = businessUnit
    setQueryParams(params)
  }

  const loading = isLoading || isFetching

  // Group revenue items by category
  const revenueByCategory = useMemo(() => {
    if (!report) return { sales: [], other: [] }

    const sales: PnLLineItem[] = []
    const other: PnLLineItem[] = []

    report.revenue_items.forEach(item => {
      if (item.account_name.toLowerCase().includes('sales') ||
          item.account_name.toLowerCase().includes('revenue')) {
        sales.push(item)
      } else {
        other.push(item)
      }
    })

    return { sales, other }
  }, [report])

  // Group expense items by category
  const expenseByCategory = useMemo(() => {
    if (!report) return { costOfSales: [], operating: [], other: [] }

    const costOfSales: PnLLineItem[] = []
    const operating: PnLLineItem[] = []
    const other: PnLLineItem[] = []

    report.expense_items.forEach(item => {
      const name = item.account_name.toLowerCase()
      if (name.includes('cost of') || name.includes('cogs')) {
        costOfSales.push(item)
      } else if (name.includes('operating') || name.includes('admin') ||
                 name.includes('salary') || name.includes('rent') ||
                 name.includes('utilities')) {
        operating.push(item)
      } else {
        other.push(item)
      }
    })

    return { costOfSales, operating, other }
  }, [report])

  const renderLineItems = (items: PnLLineItem[], color: string) => {
    if (items.length === 0) return null

    return items.map((item) => (
      <div key={item.account_id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-gray-500">{item.account_code}</span>
            <span className="text-sm text-gray-700">{item.account_name}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-500 w-12 text-right">{item.percentage.toFixed(1)}%</span>
          <span className={`font-mono font-semibold w-32 text-right ${color}`}>
            {formatCurrency(item.amount)}
          </span>
        </div>
      </div>
    ))
  }

  const renderSection = (title: string, items: PnLLineItem[], total: number, color: string, icon: any) => {
    if (items.length === 0) return null

    const Icon = icon

    return (
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Icon className={`w-4 h-4 ${color}`} />
          <h3 className="font-semibold text-gray-900">{title}</h3>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          {renderLineItems(items, color)}
          <div className="flex items-center justify-between pt-3 mt-3 border-t-2 border-gray-300">
            <span className="font-semibold text-gray-900">Total {title}</span>
            <span className={`font-mono text-lg font-bold ${color}`}>
              {formatCurrency(total)}
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Profit &amp; Loss Statement</h1>
              <p className="text-gray-600 text-sm mt-0.5">Income statement showing revenue and expenses</p>
            </div>
          </div>
          {report && !report.revenue_items?.length && !report.expense_items?.length && (
            <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
              This statement comes from the general ledger, and nothing has been posted to it for this period yet.
              The month&apos;s figures from operations are in the <a href="/reports/lpg-business" className="font-semibold underline">LPG business P&amp;L</a>,
              each unit&apos;s Month Report, and the Dashboard.
            </div>
          )}
          {report && (
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export to Excel
            </Button>
          )}
        </div>

        {/* Filter Bar */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row items-end gap-4">
              <div className="w-full sm:w-44">
                <label className="block text-sm font-medium text-gray-700 mb-1">Date From</label>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div className="w-full sm:w-44">
                <label className="block text-sm font-medium text-gray-700 mb-1">Date To</label>
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
              <div className="w-full sm:w-52">
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Unit</label>
                <Select value={businessUnit} onValueChange={setBusinessUnit}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Business Units" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Business Units</SelectItem>
                    {businessUnits.map((bu) => (
                      <SelectItem key={bu.id} value={String(bu.id)}>
                        {bu.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleGenerate} loading={loading}>
                <FileText className="w-4 h-4 mr-2" />
                Generate Report
              </Button>
              {(dateFrom || dateTo || businessUnit) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDateFrom('')
                    setDateTo('')
                    setBusinessUnit('')
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Generating P&amp;L report...</span>
          </div>
        )}

        {/* Report Content */}
        {report && !loading && (
          <>
            {/* Report Header */}
            <Card className="border-2 border-gray-200">
              <CardContent className="p-6">
                <div className="text-center">
                  <h2 className="text-xl font-bold text-gray-900 mb-2">
                    Profit &amp; Loss Statement · {report.business_unit_name || 'all units'}
                  </h2>
                  <p className="text-sm text-gray-600">
                    {report.date_from && report.date_to
                      ? `Period: ${formatDate(report.date_from)} to ${formatDate(report.date_to)}`
                      : 'All Time'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className={`border-2 ${report.gross_profit >= 0 ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">Gross Profit</p>
                    {report.gross_profit >= 0 ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600" />
                    )}
                  </div>
                  <p className={`text-3xl font-bold ${report.gross_profit >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                    {formatCurrency(report.gross_profit)}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    Margin: {report.gross_profit_margin.toFixed(1)}%
                  </p>
                </CardContent>
              </Card>

              <Card className={`border-2 ${report.operating_profit >= 0 ? 'border-blue-200 bg-blue-50' : 'border-orange-200 bg-orange-50'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">Operating Profit</p>
                    {report.operating_profit >= 0 ? (
                      <CheckCircle className="w-5 h-5 text-blue-600" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-orange-600" />
                    )}
                  </div>
                  <p className={`text-3xl font-bold ${report.operating_profit >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>
                    {formatCurrency(report.operating_profit)}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    Margin: {report.operating_profit_margin.toFixed(1)}%
                  </p>
                </CardContent>
              </Card>

              <Card className={`border-2 ${report.net_profit >= 0 ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">Net Profit</p>
                    {report.net_profit >= 0 ? (
                      <CheckCircle className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600" />
                    )}
                  </div>
                  <p className={`text-3xl font-bold ${report.net_profit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                    {formatCurrency(report.net_profit)}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    Margin: {report.net_profit_margin.toFixed(1)}%
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Detailed P&L */}
            <Card>
              <CardHeader>
                <CardTitle>Detailed Statement</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {/* Revenue Section */}
                <div className="mb-8">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                    <h2 className="text-lg font-bold text-gray-900">REVENUE</h2>
                  </div>

                  {renderSection('Sales Revenue', revenueByCategory.sales, report.total_revenue, 'text-green-600', DollarSign)}
                  {renderSection('Other Income', revenueByCategory.other, report.total_other_income, 'text-green-600', PieChart)}

                  <div className="flex items-center justify-between py-4 border-t-2 border-gray-400 mt-4">
                    <span className="text-lg font-bold text-gray-900">TOTAL REVENUE</span>
                    <span className="font-mono text-2xl font-bold text-green-600">
                      {formatCurrency(report.total_revenue)}
                    </span>
                  </div>
                </div>

                {/* Cost of Sales */}
                {expenseByCategory.costOfSales.length > 0 && (
                  <div className="mb-8">
                    {renderSection(
                      'Cost of Sales',
                      expenseByCategory.costOfSales,
                      report.total_cost_of_sales,
                      'text-red-600',
                      TrendingDown
                    )}

                    <div className="flex items-center justify-between py-4 border-t-2 border-gray-400 mt-4 bg-green-50 px-4 rounded-lg">
                      <span className="text-lg font-bold text-gray-900">GROSS PROFIT</span>
                      <div className="text-right">
                        <div className={`font-mono text-2xl font-bold ${report.gross_profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(report.gross_profit)}
                        </div>
                        <div className="text-xs text-gray-600">Margin: {report.gross_profit_margin.toFixed(1)}%</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Expenses Section */}
                <div className="mb-8">
                  <div className="flex items-center gap-2 mb-4 mt-8">
                    <TrendingDown className="w-5 h-5 text-red-600" />
                    <h2 className="text-lg font-bold text-gray-900">EXPENSES</h2>
                  </div>

                  {renderSection(
                    'Operating Expenses',
                    expenseByCategory.operating,
                    report.total_operating_expenses,
                    'text-red-600',
                    FileText
                  )}

                  <div className="flex items-center justify-between py-4 border-t-2 border-gray-400 mt-4 bg-blue-50 px-4 rounded-lg">
                    <span className="text-lg font-bold text-gray-900">OPERATING PROFIT</span>
                    <div className="text-right">
                      <div className={`font-mono text-2xl font-bold ${report.operating_profit >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                        {formatCurrency(report.operating_profit)}
                      </div>
                      <div className="text-xs text-gray-600">Margin: {report.operating_profit_margin.toFixed(1)}%</div>
                    </div>
                  </div>

                  {renderSection('Other Expenses', expenseByCategory.other, report.total_other_expenses, 'text-red-600', AlertCircle)}
                </div>

                {/* Net Profit */}
                <div className={`flex items-center justify-between py-6 border-t-4 ${report.net_profit >= 0 ? 'border-emerald-600 bg-emerald-50' : 'border-red-600 bg-red-50'} px-6 rounded-lg`}>
                  <span className="text-xl font-bold text-gray-900">NET PROFIT</span>
                  <div className="text-right">
                    <div className={`font-mono text-3xl font-bold ${report.net_profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {formatCurrency(report.net_profit)}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">Margin: {report.net_profit_margin.toFixed(1)}%</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* Empty state before generation */}
        {!report && !loading && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center text-gray-500">
                <TrendingUp className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No report generated</p>
                <p className="text-sm mt-1">Select a date range and click Generate Report to view P&amp;L statement.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
