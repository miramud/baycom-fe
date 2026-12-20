'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatNumber } from '@/lib/utils'
import api from '@/lib/api-client'
import {
  Package,
  TrendingDown,
  TrendingUp,
  Layers,
  Loader2,
  BarChart3,
  ArrowLeft,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'
import Link from 'next/link'

interface BusinessUnit {
  id: number
  name: string
  code: string
}

interface InventoryReport {
  variance_summary: {
    total_shortage: number
    total_overage: number
    records: any[]
  }
  batch_summary: {
    total_batches: number
    total_value: number
  }
}

export default function InventoryReportsPage() {
  const [businessUnit, setBusinessUnit] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [queryParams, setQueryParams] = useState<Record<string, any> | null>(null)

  const { data: buData } = useApiList<BusinessUnit>('business-units-list', 'business-units/', { page_size: 50 })
  const businessUnits = buData?.results ?? []

  const { data: report, isLoading, isFetching } = useQuery<InventoryReport>({
    queryKey: ['report-inventory', queryParams],
    queryFn: () => api.get<InventoryReport>('reports/inventory/', queryParams ?? undefined),
    enabled: queryParams !== null,
  })

  const handleGenerate = () => {
    const params: Record<string, any> = {}
    if (businessUnit) params.business_unit = businessUnit
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    setQueryParams(params)
  }

  const loading = isLoading || isFetching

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
            <h1 className="text-3xl font-bold text-gray-900">Inventory Reports</h1>
            <p className="text-gray-600 mt-1">Stock variance analysis and batch summaries.</p>
          </div>
        </div>

        {/* Filter Bar */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row items-end gap-4">
              <div className="w-full sm:w-56">
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Unit</label>
                <Select value={businessUnit} onValueChange={setBusinessUnit}>
                  <SelectTrigger>
                    <SelectValue placeholder="All units" />
                    <SelectContent>
                      <SelectItem value="">All Units</SelectItem>
                      {businessUnits.map((bu) => (
                        <SelectItem key={bu.id} value={String(bu.id)}>
                          {bu.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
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

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Generating report...</span>
          </div>
        )}

        {/* Results */}
        {report && !loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 rounded-lg bg-red-50">
                  <TrendingDown className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Shortage</p>
                  <p className="text-2xl font-bold text-red-700">
                    {formatNumber(report.variance_summary.total_shortage)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 rounded-lg bg-amber-50">
                  <TrendingUp className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Overage</p>
                  <p className="text-2xl font-bold text-amber-700">
                    {formatNumber(report.variance_summary.total_overage)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 rounded-lg bg-[#780E20]/10">
                  <Layers className="w-6 h-6 text-[#780E20]" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Active Batches</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatNumber(report.batch_summary.total_batches)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 rounded-lg bg-[#164E20]/10">
                  <DollarSign className="w-6 h-6 text-[#164E20]" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Batch Value</p>
                  <p className="text-2xl font-bold text-[#164E20]">
                    {formatCurrency(report.batch_summary.total_value)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Empty state before generation */}
        {!report && !loading && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center text-gray-500">
                <Package className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No report generated</p>
                <p className="text-sm mt-1">Select filters and click Generate to view inventory reports.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
