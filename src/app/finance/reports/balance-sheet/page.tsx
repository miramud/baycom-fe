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
  Building,
  Receipt,
  PieChart,
  Loader2,
  Download,
  Scale,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Wallet,
  CreditCard,
} from 'lucide-react'

interface BalanceSheetLineItem {
  account_id: number
  account_code: string
  account_name: string
  balance: number
  percentage: number
}

interface BalanceSheetSection {
  title: string
  items: BalanceSheetLineItem[]
  total: number
}

interface BalanceSheetReport {
  as_of_date: string
  business_unit: number | null
  business_unit_name?: string

  // Assets
  current_assets: BalanceSheetSection
  non_current_assets: BalanceSheetSection
  total_assets: number

  // Liabilities
  current_liabilities: BalanceSheetSection
  non_current_liabilities: BalanceSheetSection
  total_liabilities: number

  // Equity
  equity: BalanceSheetSection
  total_equity: number

  // Validation
  total_liabilities_and_equity: number
  is_balanced: boolean
  difference: number

  // Ratios
  current_ratio: number
  debt_to_equity_ratio: number
  working_capital: number
}

interface BusinessUnit {
  id: number
  name: string
}

export default function BalanceSheetPage() {
  const [asOfDate, setAsOfDate] = useState('')
  const [businessUnit, setBusinessUnit] = useState('')
  const [queryParams, setQueryParams] = useState<Record<string, any> | null>(null)

  const { data: report, isLoading, isFetching } = useQuery<BalanceSheetReport>({
    queryKey: ['balance-sheet-report', queryParams],
    queryFn: () => api.get<BalanceSheetReport>('finance/reports/balance-sheet/', queryParams ?? undefined),
    enabled: queryParams !== null,
  })

  const { data: businessUnitsData } = useQuery<{ results: BusinessUnit[] }>({
    queryKey: ['business-units-list'],
    queryFn: () => api.get<{ results: BusinessUnit[] }>('business-units/', { page_size: 100 }),
  })

  const businessUnits = businessUnitsData?.results || []

  const handleGenerate = () => {
    const params: Record<string, any> = {}
    if (asOfDate) params.as_of_date = asOfDate
    if (businessUnit) params.business_unit = businessUnit
    setQueryParams(params)
  }

  const loading = isLoading || isFetching

  const renderLineItems = (items: BalanceSheetLineItem[], color: string) => {
    if (items.length === 0) {
      return (
        <div className="py-4 text-center text-sm text-gray-400">
          No items in this category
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
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-500 w-12 text-right">{item.percentage.toFixed(1)}%</span>
          <span className={`font-mono font-semibold w-32 text-right ${color}`}>
            {formatCurrency(item.balance)}
          </span>
        </div>
      </div>
    ))
  }

  const renderSection = (section: BalanceSheetSection, color: string, icon: any, bgColor: string) => {
    const Icon = icon

    return (
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Icon className={`w-4 h-4 ${color}`} />
          <h3 className="font-semibold text-gray-900">{section.title}</h3>
        </div>
        <div className={`${bgColor} rounded-lg p-4`}>
          {renderLineItems(section.items, color)}
          <div className="flex items-center justify-between pt-3 mt-3 border-t-2 border-gray-300">
            <span className="font-semibold text-gray-900">Total {section.title}</span>
            <span className={`font-mono text-lg font-bold ${color}`}>
              {formatCurrency(section.total)}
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
            <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
              <Scale className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Balance Sheet</h1>
              <p className="text-gray-600 text-sm mt-0.5">Statement of financial position</p>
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
              <div className="w-full sm:w-52">
                <label className="block text-sm font-medium text-gray-700 mb-1">As of Date</label>
                <Input type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} />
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
                <Scale className="w-4 h-4 mr-2" />
                Generate Report
              </Button>
              {(asOfDate || businessUnit) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setAsOfDate('')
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
            <span className="ml-3 text-gray-500">Generating balance sheet...</span>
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
                    {report.business_unit_name || 'Consolidated'} - Balance Sheet
                  </h2>
                  <p className="text-sm text-gray-600">
                    As of {formatDate(report.as_of_date)}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Balance Status */}
            <Card className={`border-2 ${report.is_balanced ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {report.is_balanced ? (
                      <CheckCircle className="w-8 h-8 text-green-600" />
                    ) : (
                      <AlertTriangle className="w-8 h-8 text-red-600" />
                    )}
                    <div>
                      <h3 className={`text-xl font-bold ${report.is_balanced ? 'text-green-900' : 'text-red-900'}`}>
                        {report.is_balanced ? 'Balance Sheet is Balanced ✓' : 'Balance Sheet is NOT Balanced'}
                      </h3>
                      <p className={`text-sm ${report.is_balanced ? 'text-green-700' : 'text-red-700'}`}>
                        {report.is_balanced
                          ? 'Assets = Liabilities + Equity'
                          : `Difference: ${formatCurrency(Math.abs(report.difference))}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-600 mb-1">Accounting Equation</div>
                    <div className="flex items-center gap-2 text-sm font-mono">
                      <span className="font-bold text-blue-600">{formatCurrency(report.total_assets)}</span>
                      <span className="text-gray-400">=</span>
                      <span className="font-bold text-orange-600">{formatCurrency(report.total_liabilities)}</span>
                      <span className="text-gray-400">+</span>
                      <span className="font-bold text-purple-600">{formatCurrency(report.total_equity)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Key Ratios */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    <p className="text-sm font-medium text-gray-600">Current Ratio</p>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{report.current_ratio.toFixed(2)}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {report.current_ratio >= 1.5 ? 'Good liquidity' : report.current_ratio >= 1.0 ? 'Adequate' : 'Low liquidity'}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Wallet className="w-4 h-4 text-blue-600" />
                    <p className="text-sm font-medium text-gray-600">Working Capital</p>
                  </div>
                  <p className={`text-2xl font-bold ${report.working_capital >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(report.working_capital)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Current Assets - Current Liabilities
                  </p>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <CreditCard className="w-4 h-4 text-orange-600" />
                    <p className="text-sm font-medium text-gray-600">Debt to Equity</p>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{report.debt_to_equity_ratio.toFixed(2)}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {report.debt_to_equity_ratio <= 1.0 ? 'Conservative' : report.debt_to_equity_ratio <= 2.0 ? 'Moderate' : 'High leverage'}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Balance Sheet */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Assets Side */}
              <Card>
                <CardHeader className="bg-blue-50">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Building className="w-5 h-5 text-blue-600" />
                      ASSETS
                    </CardTitle>
                    <span className="text-2xl font-bold text-blue-600">{formatCurrency(report.total_assets)}</span>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  {renderSection(report.current_assets, 'text-blue-600', Wallet, 'bg-blue-50')}
                  {renderSection(report.non_current_assets, 'text-blue-700', Building, 'bg-blue-50')}

                  <div className="flex items-center justify-between py-4 border-t-4 border-blue-600 bg-blue-100 px-6 rounded-lg mt-4">
                    <span className="text-lg font-bold text-gray-900">TOTAL ASSETS</span>
                    <span className="font-mono text-2xl font-bold text-blue-600">
                      {formatCurrency(report.total_assets)}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Liabilities & Equity Side */}
              <Card>
                <CardHeader className="bg-orange-50">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Receipt className="w-5 h-5 text-orange-600" />
                      LIABILITIES &amp; EQUITY
                    </CardTitle>
                    <span className="text-2xl font-bold text-orange-600">
                      {formatCurrency(report.total_liabilities_and_equity)}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  {/* Liabilities */}
                  <div className="mb-8">
                    <div className="flex items-center gap-2 mb-4">
                      <Receipt className="w-5 h-5 text-orange-600" />
                      <h2 className="text-lg font-bold text-gray-900">LIABILITIES</h2>
                    </div>

                    {renderSection(report.current_liabilities, 'text-orange-600', CreditCard, 'bg-orange-50')}
                    {renderSection(report.non_current_liabilities, 'text-orange-700', Receipt, 'bg-orange-50')}

                    <div className="flex items-center justify-between py-3 border-t-2 border-gray-400 mt-4">
                      <span className="font-bold text-gray-900">TOTAL LIABILITIES</span>
                      <span className="font-mono text-xl font-bold text-orange-600">
                        {formatCurrency(report.total_liabilities)}
                      </span>
                    </div>
                  </div>

                  {/* Equity */}
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-4">
                      <PieChart className="w-5 h-5 text-purple-600" />
                      <h2 className="text-lg font-bold text-gray-900">EQUITY</h2>
                    </div>

                    {renderSection(report.equity, 'text-purple-600', PieChart, 'bg-purple-50')}
                  </div>

                  <div className="flex items-center justify-between py-4 border-t-4 border-orange-600 bg-orange-100 px-6 rounded-lg mt-4">
                    <span className="text-lg font-bold text-gray-900">TOTAL LIABILITIES &amp; EQUITY</span>
                    <span className="font-mono text-2xl font-bold text-orange-600">
                      {formatCurrency(report.total_liabilities_and_equity)}
                    </span>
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
                <Scale className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No report generated</p>
                <p className="text-sm mt-1">Select a date and click Generate Report to view balance sheet.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
