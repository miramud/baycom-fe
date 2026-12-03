'use client'

import { useAuthStore } from '@/store/authStore'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter, useParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Textarea } from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/Toast'
import { useApiDetail } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import {
  ArrowLeft,
  Loader2,
  CheckCircle,
  XCircle,
  FileText,
  Calendar,
  Users,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface PayrollLine {
  id: number
  employee_number: string
  employee_name: string
  employee_position: string
  basic_salary: number
  housing_allowance: number
  transport_allowance: number
  medical_allowance: number
  lunch_allowance: number
  utility_allowance: number
  other_allowances: number
  bonus: number
  overtime: number
  gross_pay: number
  paye_tax: number
  pension: number
  nhis: number
  nhf: number
  loan_repayment: number
  other_deductions: number
  total_deductions: number
  net_pay: number
  days_worked: number
  days_absent: number
}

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
  notes: string
  created_at: string
  created_by_name: string
  created_by?: number | null
  payroll_lines: PayrollLine[]
}

const MONTHS = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export default function PayrollDetailPage() {
  const me = useAuthStore().user as any
  const readOnly = me?.role === 'accountant'   // accounts read payroll only
  const router = useRouter()
  const params = useParams()
  const { addToast } = useToast()

  const [approveDialogOpen, setApproveDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [approveNotes, setApproveNotes] = useState('')
  const [rejectNotes, setRejectNotes] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const payrollId = params?.id as string

  const { data: payroll, isLoading, refetch: refetchPayroll } = useApiDetail<Payroll>('payrolls', `hr/payrolls/${payrollId}/`)

  // Payslips once generated: one per line, printable as PDF
  const { data: payslipsData, refetch: refetchPayslips } = useQuery({
    queryKey: ['payslips', payrollId],
    queryFn: () => api.get<any>('hr/payslips/', { params: { payroll_line__payroll: payrollId, page_size: 500 } }),
    enabled: !!payrollId,
  })
  const payslipByLine = new Map<number, { id: number; payslip_number: string }>(
    ((payslipsData as any)?.results ?? []).map((p: any) => [p.payroll_line, p]))
  const refetch = () => { refetchPayroll(); refetchPayslips() }
  const openPayslip = async (payslipId: number) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    const base = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
    const r = await fetch(`${base}/hr/payslips/${payslipId}/download/`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    if (!r.ok) { addToast({ type: 'error', title: 'Payslip', message: 'Could not open the payslip.' }); return }
    window.open(URL.createObjectURL(await r.blob()), '_blank')
  }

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

  const handleApprove = async () => {
    setActionLoading(true)
    try {
      await api.post(`hr/payrolls/${payrollId}/approve/`, {
        action: 'approve',
        notes: approveNotes,
      })
      addToast({
        type: 'success',
        title: 'Payroll Approved',
        message: `Payroll ${payroll?.payroll_number} has been approved.`,
      })
      setApproveDialogOpen(false)
      setApproveNotes('')
      refetch()
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Approval Failed',
        message: extractErrorMessage(error, 'Could not approve payroll.'),
      })
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    setActionLoading(true)
    try {
      await api.post(`hr/payrolls/${payrollId}/approve/`, {
        action: 'reject',
        notes: rejectNotes,
      })
      addToast({
        type: 'success',
        title: 'Payroll Rejected',
        message: `Payroll ${payroll?.payroll_number} has been rejected.`,
      })
      setRejectDialogOpen(false)
      setRejectNotes('')
      refetch()
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Rejection Failed',
        message: extractErrorMessage(error, 'Could not reject payroll.'),
      })
    } finally {
      setActionLoading(false)
    }
  }

  const handleGeneratePayslips = async () => {
    setActionLoading(true)
    try {
      const response: any = await api.post(`hr/payrolls/${payrollId}/generate-payslips/`)
      addToast({
        type: 'success',
        title: 'Payslips Generated',
        message: (response?.message ?? response?.data?.message) || 'Payslips have been generated successfully.',
      })
      refetch()
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Generation Failed',
        message: extractErrorMessage(error, 'Could not generate payslips.'),
      })
    } finally {
      setActionLoading(false)
    }
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading payroll...</span>
        </div>
      </AppLayout>
    )
  }

  if (!payroll) {
    return (
      <AppLayout>
        <div className="text-center py-16">
          <p className="text-gray-500">Payroll not found.</p>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {MONTHS[payroll.month]} {payroll.year} Payroll
              </h1>
              <p className="text-gray-600 mt-1">
                Payroll #{payroll.payroll_number}
              </p>
            </div>
          </div>
          <div>
            {getStatusBadge(payroll.status)}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Employees
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-gray-400" />
                <span className="text-2xl font-bold">{payroll.employee_count}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Gross
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-600" />
                <span className="text-2xl font-bold text-[#164E20]">
                  {formatCurrency(payroll.total_gross)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Deductions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-orange-600" />
                <span className="text-2xl font-bold text-orange-600">
                  {formatCurrency(payroll.total_deductions)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Net Pay
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[#780E20]" />
                <span className="text-2xl font-bold text-[#780E20]">
                  {formatCurrency(payroll.total_net)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Payroll Details */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Payroll Details</CardTitle>
              <div className="flex gap-2">
                {!readOnly && (payroll.status === 'draft' || payroll.status === 'pending_approval') && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => setRejectDialogOpen(true)}
                      disabled={actionLoading}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject
                    </Button>
                    {/* a second person approves: not the one who prepared it */}
                    {payroll.created_by !== me?.id ? (
                      <Button
                        onClick={() => setApproveDialogOpen(true)}
                        disabled={actionLoading}
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                    ) : (
                      <span className="self-center text-xs text-slate-500">Waiting for another person to approve</span>
                    )}
                  </>
                )}
                {!readOnly && payroll.status === 'approved' && (
                  <Button
                    onClick={handleGeneratePayslips}
                    loading={actionLoading}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Generate Payslips
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Period</p>
                <p className="font-medium flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  {formatDate(payroll.period_start)} - {formatDate(payroll.period_end)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Created By</p>
                <p className="font-medium">{payroll.created_by_name}</p>
                <p className="text-xs text-gray-500">{formatDate(payroll.created_at)}</p>
              </div>
            </div>

            {payroll.approved_by_name && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Approved By</p>
                  <p className="font-medium">{payroll.approved_by_name}</p>
                  <p className="text-xs text-gray-500">{formatDate(payroll.approved_at || '')}</p>
                </div>
              </div>
            )}

            {payroll.notes && (
              <div>
                <p className="text-sm text-gray-600">Notes</p>
                <p className="text-gray-900">{payroll.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payroll Lines */}
        <Card>
          <CardHeader>
            <CardTitle>Employee Payroll Lines</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead className="text-right">Basic</TableHead>
                    <TableHead className="text-right">Allowances</TableHead>
                    <TableHead className="text-right">Gross</TableHead>
                    <TableHead className="text-right">PAYE</TableHead>
                    <TableHead className="text-right">Pension</TableHead>
                    <TableHead className="text-right">Deductions</TableHead>
                    <TableHead className="text-right">Net Pay</TableHead>
                    {payslipByLine.size > 0 && <TableHead className="text-right">Payslip</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payroll.payroll_lines.map((line) => {
                    // amounts come from the API as decimal strings
                    const totalAllowances = [
                      line.housing_allowance, line.transport_allowance, line.medical_allowance,
                      line.lunch_allowance, line.utility_allowance, line.other_allowances,
                    ].reduce((sum, v) => sum + (Number(v) || 0), 0)

                    return (
                      <TableRow key={line.id}>
                        <TableCell>
                          <div className="font-medium">{line.employee_name}</div>
                          <div className="text-xs text-gray-500">{line.employee_number}</div>
                        </TableCell>
                        <TableCell className="text-sm">{line.employee_position}</TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(line.basic_salary)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(totalAllowances)}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-[#164E20]">
                          {formatCurrency(line.gross_pay)}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {formatCurrency(line.paye_tax)}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {formatCurrency(line.pension)}
                        </TableCell>
                        <TableCell className="text-right font-medium text-orange-600">
                          {formatCurrency(line.total_deductions)}
                        </TableCell>
                        <TableCell className="text-right font-bold text-[#780E20]">
                          {formatCurrency(line.net_pay)}
                        </TableCell>
                        {payslipByLine.size > 0 && (
                          <TableCell className="text-right">
                            {payslipByLine.get(line.id) ? (
                              <Button size="sm" variant="outline" onClick={() => openPayslip(payslipByLine.get(line.id)!.id)}>
                                PDF
                              </Button>
                            ) : '—'}
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Approve Dialog */}
        <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Approve Payroll</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <p className="text-sm text-gray-600">
                Are you sure you want to approve this payroll batch for{' '}
                <span className="font-semibold">{MONTHS[payroll.month]} {payroll.year}</span>?
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Approval Notes (Optional)
                </label>
                <Textarea
                  value={approveNotes}
                  onChange={(e) => setApproveNotes(e.target.value)}
                  placeholder="Add any notes for this approval"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setApproveDialogOpen(false)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button onClick={handleApprove} loading={actionLoading}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve Payroll
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Payroll</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <p className="text-sm text-gray-600">
                Are you sure you want to reject this payroll batch for{' '}
                <span className="font-semibold">{MONTHS[payroll.month]} {payroll.year}</span>?
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rejection Reason
                </label>
                <Textarea
                  value={rejectNotes}
                  onChange={(e) => setRejectNotes(e.target.value)}
                  placeholder="Provide a reason for rejecting this payroll"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRejectDialogOpen(false)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleReject} loading={actionLoading}>
                <XCircle className="w-4 h-4 mr-2" />
                Reject Payroll
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
