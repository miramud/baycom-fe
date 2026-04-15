'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { formatCurrency } from '@/lib/utils'
import api from '@/lib/api-client'
import {
  TrendingUp,
  BarChart3,
  Loader2,
  ArrowLeft,
  FileSpreadsheet,
} from 'lucide-react'
import Link from 'next/link'

interface PnlUnit {
  business_unit: string
  business_unit_code: string
  revenue: number
  expenses: number
  profit: number
}

interface PnlReport {
  units: PnlUnit[]
}

export default function PnlReportsPage() {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [queryParams, setQueryParams] = useState<Record<string, any> | null>(null)

  const { data: report, isLoading, isFetching } = useQuery<PnlReport>({
    queryKey: ['report-pnl', queryParams],
    queryFn: () => api.get<PnlReport>('reports/pnl/', queryParams ?? undefined),
    enabled: queryParams !== null,
  })

  const handleGenerate = () => {
    const params: Record<string, any> = {}
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    setQueryParams(params)
  }

  const loading = isLoading || isFetching
  const units = report?.units ?? []

  const totals = units.reduce(
    (acc, u) => ({
      revenue: acc.revenue + Number(u.revenue),
      expenses: acc.expenses + Number(u.expenses),
      profit: acc.profit + Number(u.profit),
    }),
    { revenue: 0, expenses: 0, profit: 0 }
  )

  const profitMargin = (profit: number, revenue: number) => {
    if (revenue === 0) return 0
    return (profit / revenue) * 100
  }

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
            <h1 className="text-3xl font-bold text-gray-900">P&L Reports</h1>
            <p className="text-gray-600 mt-1">Profit & Loss statements by business unit.</p>
          </div>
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
              <Button onClick={handleGenerate} loading={loading}>
                <BarChart3 className="w-4 h-4 mr-2" />
                Generate
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Generating P&L report...</span>
          </div>
        )}

        {/* Results */}
        {report && !loading && units.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#780E20]" />
                Profit & Loss by Business Unit
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business Unit</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="text-right">Expenses</TableHead>
                      <TableHead className="text-right">Profit</TableHead>
                      <TableHead className="text-right">Margin</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {units.map((unit, idx) => {
                      const margin = profitMargin(Number(unit.profit), Number(unit.revenue))
                      const isPositive = Number(unit.profit) >= 0
                      return (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{unit.business_unit}</TableCell>
                          <TableCell className="font-mono text-sm text-gray-500">{unit.business_unit_code}</TableCell>
                          <TableCell className="text-right">{formatCurrency(Number(unit.revenue))}</TableCell>
                          <TableCell className="text-right text-[#D6892E]">{formatCurrency(Number(unit.expenses))}</TableCell>
                          <TableCell className={`text-right font-semibold ${isPositive ? 'text-[#164E20]' : 'text-red-600'}`}>
                            {formatCurrency(Number(unit.profit))}
                          </TableCell>
                          <TableCell className={`text-right font-medium ${isPositive ? 'text-[#164E20]' : 'text-red-600'}`}>
                            {margin.toFixed(1)}%
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {/* Totals Row */}
                    <TableRow className="border-t-2 border-gray-300 bg-gray-50 font-bold">
                      <TableCell className="font-bold">Total</TableCell>
                      <TableCell></TableCell>
                      <TableCell className="text-right font-bold">{formatCurrency(totals.revenue)}</TableCell>
                      <TableCell className="text-right font-bold text-[#D6892E]">{formatCurrency(totals.expenses)}</TableCell>
                      <TableCell className={`text-right font-bold ${totals.profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                        {formatCurrency(totals.profit)}
                      </TableCell>
                      <TableCell className={`text-right font-bold ${totals.profit >= 0 ? 'text-[#164E20]' : 'text-red-600'}`}>
                        {profitMargin(totals.profit, totals.revenue).toFixed(1)}%
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* No data after generation */}
        {report && !loading && units.length === 0 && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center text-gray-500">
                <FileSpreadsheet className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No data available</p>
                <p className="text-sm mt-1">No P&L records found for the selected date range.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty state before generation */}
        {!report && !loading && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center text-gray-500">
                <TrendingUp className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No report generated</p>
                <p className="text-sm mt-1">Select a date range and click Generate to view P&L reports.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
