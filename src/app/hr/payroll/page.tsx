'use client'

import { useAuthStore } from '@/store/authStore'
import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  Plus,
  Loader2,
  FileText,
  Eye,
  Calendar,
} from 'lucide-react'

interface Payroll {
  id: number
  payroll_number: string
  month: number
  year: number
  period_start: string
  period_end: string
  status: string
  total_gross: number
  total_deductions: number
  total_net: number
  employee_count: number
  approved_by_name: string | null
  approved_at: string | null
  created_at: string
  created_by_name: string
}

const PAGE_SIZE = 10

const MONTHS = [
  'All Months', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export default function PayrollPage() {
  const readOnly = (useAuthStore().user as any)?.role === 'accountant'   // accounts read payroll only
  const router = useRouter()
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [monthFilter, setMonthFilter] = useState<string>('all')
  const [yearFilter, setYearFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (monthFilter !== 'all') p.month = monthFilter
    if (yearFilter !== 'all') p.year = yearFilter
    if (statusFilter !== 'all') p.status = statusFilter
    return p
  }, [page, monthFilter, yearFilter, statusFilter])

  const { data, isLoading } = useApiList<Payroll>('payrolls', 'hr/payrolls/', params)

  const payrolls = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // Get unique years from data for filter
  const availableYears = useMemo(() => {
    const years = payrolls.map(p => p.year)
    return ['all', ...Array.from(new Set(years)).sort((a, b) => b - a)]
  }, [payrolls])

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      draft: { color: 'bg-gray-500', label: 'Draft' },
      pending_approval: { color: 'bg-orange-600', label: 'Pending Approval' },
      approved: { color: 'bg-[#164E20]', label: 'Approved' },
      paid: { color: 'bg-blue-600', label: 'Paid' },
      cancelled: { color: 'bg-red-600', label: 'Cancelled' },
    }
    const config = variants[status] || { color: 'bg-gray-400', label: status }
    return (
      <Badge className={config.color}>
        {config.label}
      </Badge>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Payroll Management</h1>
            <p className="text-gray-600 mt-1">Process monthly payroll, approve, and generate payslips.</p>
          </div>
          {!readOnly && (
            <Button onClick={() => router.push('/hr/payroll/create')}>
              <Plus className="w-4 h-4 mr-2" />
              Create Payroll
            </Button>
          )}
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Payroll Batches</CardTitle>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <Select value={monthFilter} onValueChange={(val) => { setMonthFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Month" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((month, idx) => (
                      <SelectItem key={idx} value={idx === 0 ? 'all' : String(idx)}>
                        {month}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={yearFilter} onValueChange={(val) => { setYearFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-32">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Years</SelectItem>
                    {availableYears.filter(y => y !== 'all').map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="pending_approval">Pending Approval</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading payrolls...</span>
              </div>
            ) : payrolls.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <FileText className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No payroll batches found</p>
                <p className="text-sm mt-1">
                  {monthFilter !== 'all' || yearFilter !== 'all' || statusFilter !== 'all'
                    ? 'Try adjusting your filters.'
                    : 'Create your first payroll batch.'}
                </p>
                {!readOnly && monthFilter === 'all' && yearFilter === 'all' && statusFilter === 'all' && (
                  <Button className="mt-4" onClick={() => router.push('/hr/payroll/create')}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Payroll
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Payroll #</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Employees</TableHead>
                      <TableHead className="text-right">Gross</TableHead>
                      <TableHead className="text-right">Deductions</TableHead>
                      <TableHead className="text-right">Net Pay</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payrolls.map((payroll) => (
                      <TableRow key={payroll.id}>
                        <TableCell className="font-mono text-xs text-gray-500">
                          {payroll.payroll_number}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <div>
                              <div className="font-medium">
                                {MONTHS[payroll.month]} {payroll.year}
                              </div>
                              <div className="text-xs text-gray-500">
                                {formatDate(payroll.period_start)} - {formatDate(payroll.period_end)}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {payroll.employee_count} employees
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-[#164E20]">
                          {formatCurrency(payroll.total_gross)}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-orange-600">
                          {formatCurrency(payroll.total_deductions)}
                        </TableCell>
                        <TableCell className="text-right font-bold text-[#780E20]">
                          {formatCurrency(payroll.total_net)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(payroll.status)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/hr/payroll/${payroll.id}`)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  className="mt-4"
                />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
