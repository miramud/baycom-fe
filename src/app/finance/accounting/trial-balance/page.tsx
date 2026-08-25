'use client'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'
import {
  Scale,
  Loader2,
  Download,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Building,
  Receipt,
  PieChart,
  TrendingUp,
  TrendingDown,
} from 'lucide-react'

interface TrialBalanceAccount {
  account_id: number
  account_code: string
  account_name: string
  account_type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
  debit: number
  credit: number
  balance: number
}

interface TrialBalanceReport {
  date_from: string | null
  date_to: string | null
  accounts: TrialBalanceAccount[]
  total_debit: number
  total_credit: number
  is_balanced: boolean
}

export default function TrialBalancePage() {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [queryParams, setQueryParams] = useState<Record<string, any> | null>(null)

  const { data: report, isLoading, isFetching } = useQuery<TrialBalanceReport>({
    queryKey: ['trial-balance', queryParams],
    queryFn: () => api.get<TrialBalanceReport>('finance/reports/trial-balance/', queryParams ?? undefined),
    enabled: queryParams !== null,
  })

  const handleGenerate = () => {
    const params: Record<string, any> = {}
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    setQueryParams(params)
  }

  const loading = isLoading || isFetching
  const accounts = report?.accounts ?? []

  // Group accounts by type
  const accountsByType = useMemo(() => {
    const grouped: Record<string, TrialBalanceAccount[]> = {
      asset: [],
      liability: [],
      equity: [],
      revenue: [],
      expense: [],
    }

    accounts.forEach(acc => {
      grouped[acc.account_type].push(acc)
    })

    return grouped
  }, [accounts])

  // Calculate totals by type
  const totalsByType = useMemo(() => {
    const totals: Record<string, { debit: number; credit: number }> = {
      asset: { debit: 0, credit: 0 },
      liability: { debit: 0, credit: 0 },
      equity: { debit: 0, credit: 0 },
      revenue: { debit: 0, credit: 0 },
      expense: { debit: 0, credit: 0 },
    }

    accounts.forEach(acc => {
      totals[acc.account_type].debit += acc.debit
      totals[acc.account_type].credit += acc.credit
    })

    return totals
  }, [accounts])

  const getTypeIcon = (type: string) => {
    const icons: Record<string, any> = {
      asset: Building,
      liability: Receipt,
      equity: PieChart,
      revenue: TrendingUp,
      expense: TrendingDown,
    }
    return icons[type] || Receipt
  }

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      asset: 'text-blue-600',
      liability: 'text-orange-600',
      equity: 'text-purple-600',
      revenue: 'text-green-600',
      expense: 'text-red-600',
    }
    return colors[type] || 'text-gray-600'
  }

  const getTypeLabel = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1) + 's'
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
              <h1 className="text-2xl font-bold text-gray-900">Trial Balance</h1>
              <p className="text-gray-600 text-sm mt-0.5">Verify that debits equal credits</p>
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
              <Button onClick={handleGenerate} loading={loading}>
                <Scale className="w-4 h-4 mr-2" />
                Generate
              </Button>
              {(dateFrom || dateTo) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDateFrom('')
                    setDateTo('')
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
            <span className="ml-3 text-gray-500">Generating trial balance...</span>
          </div>
        )}

        {/* Balance Status */}
        {report && !loading && (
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
                      {report.is_balanced ? 'Books are Balanced ✓' : 'Books are NOT Balanced'}
                    </h3>
                    <p className={`text-sm ${report.is_balanced ? 'text-green-700' : 'text-red-700'}`}>
                      {report.is_balanced
                        ? 'All debits equal all credits'
                        : `Difference: ${formatCurrency(Math.abs(report.total_debit - report.total_credit))}`}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-600 mb-1">Total Debit vs Credit</div>
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="text-xs text-gray-500">Debit</div>
                      <div className="text-lg font-bold text-blue-600">{formatCurrency(report.total_debit)}</div>
                    </div>
                    <div className="text-2xl text-gray-400">=</div>
                    <div>
                      <div className="text-xs text-gray-500">Credit</div>
                      <div className="text-lg font-bold text-green-600">{formatCurrency(report.total_credit)}</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Trial Balance Table */}
        {report && !loading && accounts.length > 0 && (
          <>
            {/* By Account Type */}
            {Object.entries(accountsByType).map(([type, typeAccounts]) => {
              if (typeAccounts.length === 0) return null

              const Icon = getTypeIcon(type)
              const totals = totalsByType[type]

              return (
                <Card key={type}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <Icon className={`w-5 h-5 ${getTypeColor(type)}`} />
                        {getTypeLabel(type)}
                      </CardTitle>
                      <div className="flex items-center gap-6 text-sm">
                        <div>
                          <span className="text-gray-500">Total Debit: </span>
                          <span className="font-bold text-blue-600">{formatCurrency(totals.debit)}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Total Credit: </span>
                          <span className="font-bold text-green-600">{formatCurrency(totals.credit)}</span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Account Code</TableHead>
                            <TableHead>Account Name</TableHead>
                            <TableHead className="text-right">Debit</TableHead>
                            <TableHead className="text-right">Credit</TableHead>
                            <TableHead className="text-right">Balance</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {typeAccounts.map((account) => (
                            <TableRow key={account.account_id}>
                              <TableCell className="font-mono font-medium">{account.account_code}</TableCell>
                              <TableCell>{account.account_name}</TableCell>
                              <TableCell className="text-right font-mono">
                                {account.debit > 0 && (
                                  <span className="text-blue-600 font-semibold">{formatCurrency(account.debit)}</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-mono">
                                {account.credit > 0 && (
                                  <span className="text-green-600 font-semibold">{formatCurrency(account.credit)}</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-mono font-bold">
                                {formatCurrency(account.balance)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )
            })}

            {/* Grand Totals */}
            <Card className="border-2 border-gray-300">
              <CardContent className="p-6">
                <div className="grid grid-cols-3 gap-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-600 mb-2">Total Debits</p>
                    <p className="text-3xl font-bold text-blue-600">{formatCurrency(report.total_debit)}</p>
                  </div>
                  <div className="text-center border-l border-r border-gray-200">
                    <p className="text-sm font-medium text-gray-600 mb-2">Total Credits</p>
                    <p className="text-3xl font-bold text-green-600">{formatCurrency(report.total_credit)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-600 mb-2">Difference</p>
                    <p className={`text-3xl font-bold ${report.is_balanced ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(Math.abs(report.total_debit - report.total_credit))}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* No data after generation */}
        {report && !loading && accounts.length === 0 && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center text-gray-500">
                <Scale className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No accounts with balances</p>
                <p className="text-sm mt-1">No trial balance data found for the selected period.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty state before generation */}
        {!report && !loading && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center text-gray-500">
                <Scale className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No report generated</p>
                <p className="text-sm mt-1">Select a date range and click Generate to view trial balance.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
