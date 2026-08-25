'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { Badge } from '@/components/ui/Badge'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  BookOpen,
  Search,
  Loader2,
  Filter,
  Download,
  Calendar,
  Building2,
  Receipt,
  FileText,
  ChevronRight,
} from 'lucide-react'
import Link from 'next/link'

interface LedgerEntry {
  id: number
  date: string
  account: number
  account_code: string
  account_name: string
  debit: number
  credit: number
  description: string
  reference: string
  source_type: 'sale' | 'purchase' | 'payment' | 'journal' | 'expense' | 'lodgement' | 'transfer'
  source_id: number | null
  business_unit: number | null
  business_unit_name?: string
  created_by: number | null
  created_by_name?: string
  created_at: string
}

interface Account {
  id: number
  code: string
  name: string
  account_type: string
}

const SOURCE_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  sale: { label: 'Customer Sale', color: 'bg-green-100 text-green-800 border-green-200' },
  purchase: { label: 'Purchase', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  payment: { label: 'Payment', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  journal: { label: 'Journal Entry', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  expense: { label: 'Expense', color: 'bg-red-100 text-red-800 border-red-200' },
  lodgement: { label: 'Lodgement', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  transfer: { label: 'Transfer', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
}

export default function GeneralLedgerPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedAccount, setSelectedAccount] = useState('')
  const [selectedSourceType, setSelectedSourceType] = useState('')
  const pageSize = 50

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: pageSize, ordering: '-date,-id' }
    if (search) p.search = search
    if (dateFrom) p.date_from = dateFrom
    if (dateTo) p.date_to = dateTo
    if (selectedAccount) p.account = selectedAccount
    if (selectedSourceType) p.source_type = selectedSourceType
    return p
  }, [page, search, dateFrom, dateTo, selectedAccount, selectedSourceType])

  const { data, isLoading } = useApiList<LedgerEntry>('general-ledger', 'finance/general-ledger/', params)
  const { data: accountsData } = useApiList<Account>('gl-accounts', 'finance/chart-of-accounts/', {
    page_size: 500,
    is_header: false,
  })

  const entries = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)
  const accounts = accountsData?.results || []

  // Calculate running balance for displayed entries
  const entriesWithBalance = useMemo(() => {
    let balance = 0
    return entries.map(entry => {
      balance += entry.debit - entry.credit
      return { ...entry, runningBalance: balance }
    })
  }, [entries])

  // Summary calculations
  const summary = useMemo(() => {
    return entries.reduce(
      (acc, entry) => ({
        totalDebit: acc.totalDebit + entry.debit,
        totalCredit: acc.totalCredit + entry.credit,
      }),
      { totalDebit: 0, totalCredit: 0 }
    )
  }, [entries])

  const handleReset = () => {
    setSearch('')
    setDateFrom('')
    setDateTo('')
    setSelectedAccount('')
    setSelectedSourceType('')
    setPage(1)
  }

  const getSourceBadge = (sourceType: string) => {
    const source = SOURCE_TYPE_LABELS[sourceType] || { label: sourceType, color: 'bg-gray-100 text-gray-800' }
    return <Badge className={source.color}>{source.label}</Badge>
  }

  const getSourceLink = (entry: LedgerEntry) => {
    if (!entry.source_id) return null

    const links: Record<string, string> = {
      sale: `/sales/customer-sales/${entry.source_id}`,
      payment: `/finance/payments/${entry.source_id}`,
      journal: `/finance/accounting/journal-entries/${entry.source_id}`,
      expense: `/finance/expenses/${entry.source_id}`,
      lodgement: `/sales/lodgements/${entry.source_id}`,
    }

    const href = links[entry.source_type]
    if (!href) return <span className="text-sm text-gray-500">{entry.reference || '-'}</span>

    return (
      <Link href={href} className="text-sm text-[#780E20] hover:underline flex items-center gap-1">
        {entry.reference || `${entry.source_type}-${entry.source_id}`}
        <ChevronRight className="w-3 h-3" />
      </Link>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">General Ledger</h1>
              <p className="text-gray-600 text-sm mt-0.5">All financial transactions across all accounts</p>
            </div>
          </div>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export to Excel
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="pt-6">
              <p className="text-sm font-medium text-gray-600 mb-1">Total Debit</p>
              <p className="text-2xl font-bold text-blue-600">{formatCurrency(summary.totalDebit)}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardContent className="pt-6">
              <p className="text-sm font-medium text-gray-600 mb-1">Total Credit</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.totalCredit)}</p>
            </CardContent>
          </Card>
          <Card className={`border-0 shadow-sm ring-1 ${Math.abs(summary.totalDebit - summary.totalCredit) < 0.01 ? 'ring-green-100 bg-green-50' : 'ring-red-100 bg-red-50'}`}>
            <CardContent className="pt-6">
              <p className="text-sm font-medium text-gray-600 mb-1">Difference</p>
              <p className={`text-2xl font-bold ${Math.abs(summary.totalDebit - summary.totalCredit) < 0.01 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(Math.abs(summary.totalDebit - summary.totalCredit))}
              </p>
              {Math.abs(summary.totalDebit - summary.totalCredit) < 0.01 && (
                <p className="text-xs text-green-600 mt-1">✓ Balanced</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-600" />
              <CardTitle className="text-base">Filters</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Reference, description..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                    className="pl-9"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Date From</label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Date To</label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Account</label>
                <Select value={selectedAccount} onValueChange={(val) => { setSelectedAccount(val); setPage(1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Accounts" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Accounts</SelectItem>
                    {accounts.map(acc => (
                      <SelectItem key={acc.id} value={String(acc.id)}>
                        {acc.code} - {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Source Type</label>
                <Select value={selectedSourceType} onValueChange={(val) => { setSelectedSourceType(val); setPage(1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Types</SelectItem>
                    {Object.entries(SOURCE_TYPE_LABELS).map(([key, val]) => (
                      <SelectItem key={key} value={key}>{val.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {(search || dateFrom || dateTo || selectedAccount || selectedSourceType) && (
              <div className="mt-4">
                <Button variant="outline" size="sm" onClick={handleReset}>
                  Reset Filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Ledger Table */}
        <Card>
          <CardHeader>
            <CardTitle>Ledger Entries ({totalCount.toLocaleString()})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : entries.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No ledger entries found.</p>
                <p className="text-sm text-gray-400 mt-1">Try adjusting your filters</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-24">Date</TableHead>
                        <TableHead>Account</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead className="text-right">Debit</TableHead>
                        <TableHead className="text-right">Credit</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entriesWithBalance.map((entry) => (
                        <TableRow key={entry.id} className="hover:bg-gray-50">
                          <TableCell className="font-medium text-sm">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              {formatDate(entry.date)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-mono text-sm font-medium text-gray-900">{entry.account_code}</div>
                            <div className="text-xs text-gray-500">{entry.account_name}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-gray-700 max-w-xs truncate">{entry.description}</div>
                            {entry.business_unit_name && (
                              <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                                <Building2 className="w-3 h-3" />
                                {entry.business_unit_name}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>{getSourceBadge(entry.source_type)}</TableCell>
                          <TableCell>{getSourceLink(entry)}</TableCell>
                          <TableCell className="text-right font-mono text-sm">
                            {entry.debit > 0 && (
                              <span className="font-semibold text-blue-600">{formatCurrency(entry.debit)}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm">
                            {entry.credit > 0 && (
                              <span className="font-semibold text-green-600">{formatCurrency(entry.credit)}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm font-bold text-gray-900">
                            {formatCurrency(entry.runningBalance)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {totalPages > 1 && (
                  <div className="mt-4">
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      totalCount={totalCount}
                      pageSize={pageSize}
                      onPageChange={setPage}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
