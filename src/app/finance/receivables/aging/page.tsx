'use client'

import { useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency } from '@/lib/utils'
import { BarChart3, Loader2, AlertTriangle } from 'lucide-react'

interface AgingBucket {
  customer: string
  current: number  // 0-30 days
  days30: number   // 31-60 days
  days60: number   // 61-90 days
  days90: number   // 90+ days
  total: number
}

export default function CustomerAgingPage() {
  // Fetch sales from different sources
  const { data: tradingSales, isLoading: loadingTrading } = useApiList('trading-sales', 'operations/trading/sales/', { page_size: 1000 })
  const { data: peddlingSales, isLoading: loadingPeddling } = useApiList('peddling-sales', 'operations/peddling/sales/', { page_size: 1000 })
  const { data: stationSales, isLoading: loadingStation } = useApiList('station-sales', 'operations/station/sales/', { page_size: 1000 })

  const isLoading = loadingTrading || loadingPeddling || loadingStation

  // Calculate aging
  const agingData: AgingBucket[] = useMemo(() => {
    const customerMap = new Map<string, AgingBucket>()
    const today = new Date()

    const processSales = (sales: any[], source: string) => {
      sales?.forEach((sale: any) => {
        const outstanding = (sale.total_amount || 0) - (sale.lodgement_amount || 0)
        if (outstanding <= 0) return // Skip fully paid sales

        const customer = sale.customer_name || sale.customer || 'Walk-in Customer'
        const saleDate = new Date(sale.sale_date || sale.created_at)
        const daysDiff = Math.floor((today.getTime() - saleDate.getTime()) / (1000 * 60 * 60 * 24))

        if (!customerMap.has(customer)) {
          customerMap.set(customer, {
            customer,
            current: 0,
            days30: 0,
            days60: 0,
            days90: 0,
            total: 0,
          })
        }

        const bucket = customerMap.get(customer)!

        // Categorize by aging bucket
        if (daysDiff <= 30) {
          bucket.current += outstanding
        } else if (daysDiff <= 60) {
          bucket.days30 += outstanding
        } else if (daysDiff <= 90) {
          bucket.days60 += outstanding
        } else {
          bucket.days90 += outstanding
        }

        bucket.total += outstanding
      })
    }

    processSales(tradingSales?.results || [], 'trading')
    processSales(peddlingSales?.results || [], 'peddling')
    processSales(stationSales?.results || [], 'station')

    return Array.from(customerMap.values()).sort((a, b) => b.total - a.total)
  }, [tradingSales, peddlingSales, stationSales])

  // Calculate totals
  const totals = useMemo(() => {
    return agingData.reduce(
      (acc, row) => ({
        current: acc.current + row.current,
        days30: acc.days30 + row.days30,
        days60: acc.days60 + row.days60,
        days90: acc.days90 + row.days90,
        total: acc.total + row.total,
      }),
      { current: 0, days30: 0, days60: 0, days90: 0, total: 0 }
    )
  }, [agingData])

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Customer Aging Report</h1>
          <p className="text-gray-600 mt-1">View accounts receivable aging analysis - Outstanding customer balances by age.</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">Current (0-30)</div>
              <div className="text-xl font-bold text-[#164E20] mt-2">{formatCurrency(totals.current)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">31-60 Days</div>
              <div className="text-xl font-bold text-blue-600 mt-2">{formatCurrency(totals.days30)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">61-90 Days</div>
              <div className="text-xl font-bold text-orange-600 mt-2">{formatCurrency(totals.days60)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">90+ Days</div>
              <div className="text-xl font-bold text-red-600 mt-2">{formatCurrency(totals.days90)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-xs font-medium text-gray-500">Total Outstanding</div>
              <div className="text-xl font-bold text-gray-900 mt-2">{formatCurrency(totals.total)}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Aging Breakdown by Customer</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading aging data...</span>
              </div>
            ) : agingData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <BarChart3 className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No outstanding balances</p>
                <p className="text-sm mt-1">All customer sales are fully paid.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Current (0-30)</TableHead>
                    <TableHead className="text-right">31-60 Days</TableHead>
                    <TableHead className="text-right">61-90 Days</TableHead>
                    <TableHead className="text-right">90+ Days</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agingData.map((row, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{row.customer}</TableCell>
                      <TableCell className="text-right text-[#164E20]">{formatCurrency(row.current)}</TableCell>
                      <TableCell className="text-right text-blue-600">{formatCurrency(row.days30)}</TableCell>
                      <TableCell className="text-right text-orange-600">{formatCurrency(row.days60)}</TableCell>
                      <TableCell className="text-right text-red-600 font-semibold">
                        {row.days90 > 0 && <AlertTriangle className="w-4 h-4 inline mr-1" />}
                        {formatCurrency(row.days90)}
                      </TableCell>
                      <TableCell className="text-right font-bold">{formatCurrency(row.total)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-gray-50 font-bold">
                    <TableCell>TOTAL</TableCell>
                    <TableCell className="text-right text-[#164E20]">{formatCurrency(totals.current)}</TableCell>
                    <TableCell className="text-right text-blue-600">{formatCurrency(totals.days30)}</TableCell>
                    <TableCell className="text-right text-orange-600">{formatCurrency(totals.days60)}</TableCell>
                    <TableCell className="text-right text-red-600">{formatCurrency(totals.days90)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.total)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
