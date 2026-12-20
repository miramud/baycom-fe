'use client'

import { useState, useMemo } from 'react'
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
  ArrowDownUp,
  TrendingUp,
  TrendingDown,
  Loader2,
  Download,
  Building2,
  CreditCard,
  Wallet,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ShoppingCart,
  Banknote,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface CashFlowLineItem {
  account_id: number
  account_code: string
  account_name: string
  amount: number
}

interface CashFlowSection {
  title: string
  items: CashFlowLineItem[]
  total: number
}

interface CashFlowReport {
  date_from: string | null
  date_to: string | null
  business_unit: number | null
  business_unit_name?: string

  // Operating Activities
  operating_activities: CashFlowSection
  net_cash_from_operating: number

  // Investing Activities
  investing_activities: CashFlowSection
  net_cash_from_investing: number

  // Financing Activities
  financing_activities: CashFlowSection
  net_cash_from_financing: number

  // Summary
  net_increase_in_cash: number
  cash_at_beginning: number
  cash_at_end: number
}

interface BusinessUnit {
  id: number
  name: string
}

export default function CashFlowStatementPage() {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [businessUnit, setBusinessUnit] = useState('')
  const [queryParams, setQueryParams] = useState<Record<string, any> | null>(null)

  const { data: report, isLoading, isFetching } = useQuery<CashFlowReport>({
    queryKey: ['cash-flow-report', queryParams],
    queryFn: () => api.get<CashFlowReport>('reports/cash-flow/', queryParams ?? undefined),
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

  const renderLineItems = (items: CashFlowLineItem[], isInflow: boolean) => {
    if (items.length === 0) {
      return (
        <div className="py-4 text-center text-sm text-gray-400">
          No transactions in this category
        </div>
      )
    }

    return items.map((item) => (
      <div key={item.account_id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-gray-500">{item.account_code}</span>
            <span className="text-sm text-gray-700">{item.account_name}</span>
          </div>
        </div>
        <span className={`font-mono font-semibold w-32 text-right ${isInflow ? 'text-green-600' : 'text-red-600'}`}>
          {item.amount >= 0 ? '' : '('}
          {formatCurrency(Math.abs(item.amount))}
          {item.amount >= 0 ? '' : ')'}
        </span>
      </div>
    ))
  }

  const renderSection = (section: CashFlowSection, icon: any, color: string, bgColor: string) => {
    const Icon = icon
    const isPositive = section.total >= 0

    return (
      <Card className="mb-6">
        <CardHeader className={bgColor}>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Icon className={`w-5 h-5 ${color}`} />
              {section.title}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {renderLineItems(section.items, isPositive)}

          <div className={`flex items-center justify-between py-4 mt-4 border-t-2 ${isPositive ? 'border-green-500' : 'border-red-500'} bg-gray-50 px-4 rounded-lg`}>
            <span className="font-bold text-gray-900">Net Cash from {section.title}</span>
            <div className="flex items-center gap-2">
              {isPositive ? (
                <TrendingUp className="w-5 h-5 text-green-600" />
              ) : (
                <TrendingDown className="w-5 h-5 text-red-600" />
              )}
              <span className={`font-mono text-xl font-bold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                {isPositive ? '' : '('}
                {formatCurrency(Math.abs(section.total))}
                {isPositive ? '' : ')'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <ArrowDownUp className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Cash Flow Statement</h1>
              <p className="text-gray-600 text-sm mt-0.5">Track cash inflows and outflows</p>
            </div>
          </div>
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
                <ArrowDownUp className="w-4 h-4 mr-2" />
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
            <span className="ml-3 text-gray-500">Generating cash flow statement...</span>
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
                    {report.business_unit_name || 'Consolidated'} - Cash Flow Statement
                  </h2>
                  <p className="text-sm text-gray-600">
                    {report.date_from && report.date_to
                      ? `Period: ${formatDate(report.date_from)} to ${formatDate(report.date_to)}`
                      : 'All Time'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Cash Flow Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className={`border-2 ${report.net_cash_from_operating >= 0 ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">Operating Activities</p>
                    {report.net_cash_from_operating >= 0 ? (
                      <TrendingUp className="w-5 h-5 text-green-600" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-red-600" />
                    )}
                  </div>
                  <p className={`text-2xl font-bold ${report.net_cash_from_operating >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                    {formatCurrency(Math.abs(report.net_cash_from_operating))}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">Core business operations</p>
                </CardContent>
              </Card>

              <Card className={`border-2 ${report.net_cash_from_investing >= 0 ? 'border-blue-200 bg-blue-50' : 'border-orange-200 bg-orange-50'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">Investing Activities</p>
                    {report.net_cash_from_investing >= 0 ? (
                      <TrendingUp className="w-5 h-5 text-blue-600" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-orange-600" />
                    )}
                  </div>
                  <p className={`text-2xl font-bold ${report.net_cash_from_investing >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>
                    {formatCurrency(Math.abs(report.net_cash_from_investing))}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">Asset purchases/sales</p>
                </CardContent>
              </Card>

              <Card className={`border-2 ${report.net_cash_from_financing >= 0 ? 'border-purple-200 bg-purple-50' : 'border-pink-200 bg-pink-50'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">Financing Activities</p>
                    {report.net_cash_from_financing >= 0 ? (
                      <TrendingUp className="w-5 h-5 text-purple-600" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-pink-600" />
                    )}
                  </div>
                  <p className={`text-2xl font-bold ${report.net_cash_from_financing >= 0 ? 'text-purple-700' : 'text-pink-700'}`}>
                    {formatCurrency(Math.abs(report.net_cash_from_financing))}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">Loans, equity, dividends</p>
                </CardContent>
              </Card>

              <Card className={`border-2 ${report.net_increase_in_cash >= 0 ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">Net Change in Cash</p>
                    {report.net_increase_in_cash >= 0 ? (
                      <CheckCircle className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600" />
                    )}
                  </div>
                  <p className={`text-2xl font-bold ${report.net_increase_in_cash >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                    {report.net_increase_in_cash >= 0 ? '+' : '-'}
                    {formatCurrency(Math.abs(report.net_increase_in_cash))}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">Total cash movement</p>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Cash Flow Sections */}
            <div className="space-y-6">
              {/* Operating Activities */}
              {renderSection(
                report.operating_activities,
                RefreshCw,
                'text-green-600',
                'bg-green-50'
              )}

              {/* Investing Activities */}
              {renderSection(
                report.investing_activities,
                Building2,
                'text-blue-600',
                'bg-blue-50'
              )}

              {/* Financing Activities */}
              {renderSection(
                report.financing_activities,
                CreditCard,
                'text-purple-600',
                'bg-purple-50'
              )}

              {/* Cash Summary */}
              <Card className="border-2 border-gray-300">
                <CardHeader className="bg-gray-50">
                  <CardTitle className="flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-gray-700" />
                    Cash Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between py-3 border-b border-gray-200">
                      <div className="flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-700">Cash at Beginning of Period</span>
                      </div>
                      <span className="font-mono text-lg font-semibold text-gray-900">
                        {formatCurrency(report.cash_at_beginning)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-3 border-b border-gray-200">
                      <div className="flex items-center gap-2">
                        <ArrowDownUp className={`w-4 h-4 ${report.net_increase_in_cash >= 0 ? 'text-green-500' : 'text-red-500'}`} />
                        <span className="text-sm font-medium text-gray-700">Net Increase (Decrease) in Cash</span>
                      </div>
                      <span className={`font-mono text-lg font-semibold ${report.net_increase_in_cash >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {report.net_increase_in_cash >= 0 ? '+' : '-'}
                        {formatCurrency(Math.abs(report.net_increase_in_cash))}
                      </span>
                    </div>

                    <div className={`flex items-center justify-between py-4 border-t-4 ${report.cash_at_end >= 0 ? 'border-emerald-600' : 'border-red-600'} bg-gray-50 px-4 rounded-lg`}>
                      <div className="flex items-center gap-2">
                        <Wallet className={`w-5 h-5 ${report.cash_at_end >= 0 ? 'text-emerald-600' : 'text-red-600'}`} />
                        <span className="text-lg font-bold text-gray-900">Cash at End of Period</span>
                      </div>
                      <span className={`font-mono text-2xl font-bold ${report.cash_at_end >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {formatCurrency(Math.abs(report.cash_at_end))}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {/* Empty state before generation */}
        {!report && !loading && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center text-gray-500">
                <ArrowDownUp className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No report generated</p>
                <p className="text-sm mt-1">Select a date range and click Generate Report to view cash flow statement.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
