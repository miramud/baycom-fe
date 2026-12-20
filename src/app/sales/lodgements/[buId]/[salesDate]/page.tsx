'use client'

import { useState, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import {
  ArrowLeft,
  Plus,
  Loader2,
  Landmark,
  Camera,
  Upload,
  CheckCircle,
  Clock,
  AlertTriangle,
  Eye,
  Users,
  ChevronDown,
  ChevronRight,
  User,
  Scale,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface LodgementEntry {
  id: number
  business_unit_name: string | null
  customer: number | null
  customer_name: string | null
  customer_code: string | null
  sales_date: string
  sales_amount: number
  expected_amount: number
  bank_deposit: number
  total_lodged: number
  remaining: number
  variance: number
  bank_name: string
  account_number: string
  reference: string
  deposit_slip: string | null
  notes: string
  status: string
  created_at: string
  created_by_name: string | null
}

interface CustomerReconciliation {
  customer_id: number
  customer_name: string
  customer_code: string
  customer_phone: string
  expected_amount: number
  total_quantity: number
  amount_paid_at_sale: number
  entry_count: number
  total_lodged: number
  balance: number
  over_lodged: number
  status: string
  lodgements: LodgementEntry[]
}

interface DayDetail {
  sales_date: string
  business_unit_id: number
  business_unit_name: string | null
  sales_amount: number
  total_deposited: number
  remaining: number
  variance: number
  status: string
  lodgement_count: number
  lodgement_rate_pct: number
  total_expected: number
  total_outstanding: number
  fully_lodged_count: number
  partial_lodged_count: number
  not_lodged_count: number
  customer_reconciliations: CustomerReconciliation[]
  daily_activity: { revenue: number; quantity_sold: number; customers_served: number } | null
  lodgements: LodgementEntry[]
}

const statusBadge = (s: string) => {
  switch (s) {
    case 'completed':
      return (
        <Badge variant="outline" className="text-xs px-2.5 py-1 border-green-300 text-green-700 bg-green-50">
          <CheckCircle className="w-3.5 h-3.5 mr-1" />Completed
        </Badge>
      )
    case 'partial':
      return (
        <Badge variant="outline" className="text-xs px-2.5 py-1 border-amber-300 text-amber-700 bg-amber-50">
          <Clock className="w-3.5 h-3.5 mr-1" />Partial
        </Badge>
      )
    default:
      return (
        <Badge variant="outline" className="text-xs px-2.5 py-1 border-gray-300 text-gray-600">
          <Clock className="w-3.5 h-3.5 mr-1" />Pending
        </Badge>
      )
  }
}

export default function LodgementDayDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { addToast } = useToast()
  const buId = params.buId as string
  const salesDate = params.salesDate as string

  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formCustomer, setFormCustomer] = useState('')
  const [formDeposit, setFormDeposit] = useState('')
  const [formBank, setFormBank] = useState('')
  const [formAccount, setFormAccount] = useState('')
  const [formRef, setFormRef] = useState('')
  const [formNotes, setFormNotes] = useState('')
  const [formFile, setFormFile] = useState<File | null>(null)
  const [viewSlip, setViewSlip] = useState<string | null>(null)
  const [expandedCustomer, setExpandedCustomer] = useState<number | null>(null)

  const { data, isLoading, refetch } = useQuery<DayDetail>({
    queryKey: ['lodgement-day', buId, salesDate],
    queryFn: () => api.get(`sales/lodgements/day-detail/${buId}/${salesDate}/`),
    enabled: !!buId && !!salesDate,
  })

  const selectedCustomerRec = useMemo(
    () => data?.customer_reconciliations.find(c => String(c.customer_id) === formCustomer),
    [data, formCustomer],
  )

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
        </div>
      </AppLayout>
    )
  }
  if (!data) {
    return (
      <AppLayout>
        <div className="py-32 text-center text-gray-500">
          No data found.
          <br />
          <Button className="mt-4" variant="outline" onClick={() => router.back()}>Go Back</Button>
        </div>
      </AppLayout>
    )
  }

  const d = data
  const pct = d.total_expected > 0 ? Math.min((d.total_deposited / d.total_expected) * 100, 100) : 0
  const pieData = [
    { name: 'Lodged', value: d.total_deposited },
    ...(d.total_outstanding > 0 ? [{ name: 'Outstanding', value: d.total_outstanding }] : []),
  ]

  const openCustomerDialog = (customerId?: number) => {
    if (customerId) setFormCustomer(String(customerId))
    setFormBank(d.lodgements[0]?.bank_name || '')
    setFormAccount(d.lodgements[0]?.account_number || '')
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    if (!formCustomer || !formDeposit || !formBank) {
      addToast({ type: 'error', title: 'Required', message: 'Customer, amount and bank are required.' })
      return
    }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('business_unit', buId)
      fd.append('customer', formCustomer)
      fd.append('sales_date', salesDate)
      fd.append('bank_deposit', formDeposit)
      fd.append('bank_name', formBank)
      fd.append('account_number', formAccount)
      fd.append('reference', formRef)
      fd.append('notes', formNotes)
      if (formFile) fd.append('deposit_slip', formFile)

      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''
      const r = await fetch(`${baseUrl}/sales/lodgements/`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      })
      if (!r.ok) {
        const { extractFetchErrorMessage } = await import('@/lib/errorUtils')
        const message = await extractFetchErrorMessage(r, 'Could not record lodgement.')
        throw new Error(message)
      }

      addToast({ type: 'success', title: 'Lodgement Added' })
      setDialogOpen(false)
      setFormCustomer(''); setFormDeposit(''); setFormRef(''); setFormNotes(''); setFormFile(null)
      refetch()
    } catch (e: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => router.push('/sales/lodgements')}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {d.business_unit_name} — {formatDate(d.sales_date)}
              </h1>
              <p className="text-gray-500 text-sm mt-0.5">
                Per-customer reconciliation of bank lodgements for this sales day
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {statusBadge(d.status)}
            <Button size="sm" onClick={() => openCustomerDialog()}>
              <Plus className="w-4 h-4 mr-1" />
              Record Lodgement
            </Button>
          </div>
        </div>

        {/* ── Analytics ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Scale className="w-4 h-4 text-gray-400" />
                  <p className="text-xs font-medium text-gray-500 uppercase">Expected Lodgement</p>
                </div>
                <p className="text-lg font-bold text-gray-900">{formatCurrency(d.total_expected)}</p>
                <p className="text-[10px] text-gray-400 mt-1">
                  From {d.customer_reconciliations.length} customer{d.customer_reconciliations.length !== 1 ? 's' : ''} &middot; qty × unit price
                </p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-green-100">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <p className="text-xs font-medium text-gray-500 uppercase">Total Lodged</p>
                </div>
                <p className="text-lg font-bold text-[#164E20]">{formatCurrency(d.total_deposited)}</p>
                <p className="text-[10px] text-gray-400 mt-1">{d.lodgement_count} deposit{d.lodgement_count !== 1 ? 's' : ''}</p>
              </CardContent>
            </Card>
            <Card className={`border-0 shadow-sm ring-1 ${d.total_outstanding > 0 ? 'ring-red-100' : 'ring-green-100'}`}>
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  {d.total_outstanding > 0
                    ? <AlertTriangle className="w-4 h-4 text-red-400" />
                    : <CheckCircle className="w-4 h-4 text-green-400" />}
                  <p className="text-xs font-medium text-gray-500 uppercase">Outstanding</p>
                </div>
                <p className={`text-lg font-bold ${d.total_outstanding > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatCurrency(d.total_outstanding)}
                </p>
                <p className="text-[10px] text-gray-400 mt-1">{d.not_lodged_count + d.partial_lodged_count} customer(s) owe</p>
              </CardContent>
            </Card>

            {/* Customer counts */}
            <Card className="border-0 shadow-sm ring-1 ring-green-100">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                </div>
                <div>
                  <p className="text-base font-bold text-green-700">{d.fully_lodged_count}</p>
                  <p className="text-[10px] text-gray-500">Fully Lodged</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-amber-100">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-amber-500" />
                </div>
                <div>
                  <p className="text-base font-bold text-amber-700">{d.partial_lodged_count}</p>
                  <p className="text-[10px] text-gray-500">Partial</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-red-100">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                </div>
                <div>
                  <p className="text-base font-bold text-red-700">{d.not_lodged_count}</p>
                  <p className="text-[10px] text-gray-500">Not Lodged</p>
                </div>
              </CardContent>
            </Card>

            {/* Progress bar */}
            <Card className="sm:col-span-3 border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-gray-500 uppercase">Collection Progress</span>
                  <span className="text-sm font-bold text-gray-900">{Math.round(pct)}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3">
                  <div
                    className="h-3 rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: pct >= 100 ? '#164E20' : pct > 50 ? '#D6892E' : '#780E20',
                    }}
                  />
                </div>
                <div className="flex justify-between mt-1.5 text-[10px] text-gray-400">
                  <span>{formatCurrency(d.total_deposited)} lodged</span>
                  <span>{formatCurrency(d.total_expected)} expected</span>
                </div>
                {d.daily_activity && (
                  <p className="text-[10px] text-gray-400 mt-2 pt-2 border-t border-gray-100">
                    Day&apos;s sales: {formatCurrency(d.daily_activity.revenue)} &middot;{' '}
                    {d.daily_activity.quantity_sold.toLocaleString()} units &middot;{' '}
                    {d.daily_activity.customers_served} customers
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Pie */}
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardHeader className="pb-1">
              <CardTitle className="text-xs uppercase text-gray-500 font-medium tracking-wide">Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={75}>
                      <Cell fill="#164E20" />
                      {d.total_outstanding > 0 && <Cell fill="#fecaca" />}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-5 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#164E20]" />
                  Lodged
                </span>
                {d.total_outstanding > 0 && (
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-200" />
                    Outstanding
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Customer Reconciliation ───────────────────────────────────── */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4 text-gray-400" />
                Customer Reconciliation ({d.customer_reconciliations.length})
              </CardTitle>
              <p className="text-xs text-gray-400">Expected amount = quantity × unit price per customer</p>
            </div>
          </CardHeader>
          <CardContent>
            {d.customer_reconciliations.length === 0 ? (
              <div className="py-10 text-center text-gray-400">
                <Users className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                <p className="text-sm">No customer sales recorded for this day.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8"></TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Expected</TableHead>
                      <TableHead className="text-right">Paid @ Sale</TableHead>
                      <TableHead className="text-right">Lodged</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-28"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {d.customer_reconciliations.map((c) => {
                      const expanded = expandedCustomer === c.customer_id
                      return (
                        <>
                          <TableRow
                            key={`row-${c.customer_id}`}
                            className={`${expanded ? 'bg-[#780E20]/5' : 'hover:bg-gray-50'} cursor-pointer`}
                            onClick={() => setExpandedCustomer(expanded ? null : c.customer_id)}
                          >
                            <TableCell>
                              {c.lodgements.length > 0 ? (
                                expanded ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-400" />
                              ) : null}
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium text-sm text-gray-900">{c.customer_name}</p>
                                <p className="text-[10px] text-gray-400 font-mono">{c.customer_code}</p>
                              </div>
                            </TableCell>
                            <TableCell className="text-right text-sm font-mono">{c.total_quantity.toLocaleString()}</TableCell>
                            <TableCell className="text-right text-sm font-semibold">{formatCurrency(c.expected_amount)}</TableCell>
                            <TableCell className="text-right text-sm text-gray-600">
                              {c.amount_paid_at_sale > 0 ? formatCurrency(c.amount_paid_at_sale) : <span className="text-gray-300">—</span>}
                            </TableCell>
                            <TableCell className="text-right text-sm font-semibold text-[#164E20]">
                              {c.total_lodged > 0 ? formatCurrency(c.total_lodged) : <span className="text-gray-300">—</span>}
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {c.balance > 0 ? (
                                <span className="font-bold text-red-600">{formatCurrency(c.balance)}</span>
                              ) : c.over_lodged > 0 ? (
                                <span className="text-amber-600">+{formatCurrency(c.over_lodged)}</span>
                              ) : (
                                <span className="text-green-600">✓</span>
                              )}
                            </TableCell>
                            <TableCell>{statusBadge(c.status)}</TableCell>
                            <TableCell>
                              {c.balance > 0 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-xs h-7"
                                  onClick={(e) => { e.stopPropagation(); openCustomerDialog(c.customer_id) }}
                                >
                                  <Plus className="w-3 h-3 mr-1" />
                                  Lodge
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                          {expanded && c.lodgements.length > 0 && (
                            <TableRow key={`sub-${c.customer_id}`}>
                              <TableCell colSpan={9} className="bg-gray-50 p-0">
                                <div className="px-8 py-4">
                                  <p className="text-xs font-medium text-gray-500 uppercase mb-2">
                                    Individual lodgements ({c.lodgements.length})
                                  </p>
                                  <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
                                    <table className="w-full text-sm">
                                      <thead className="bg-gray-50 text-xs text-gray-500">
                                        <tr>
                                          <th className="text-left px-3 py-2 font-medium">Bank</th>
                                          <th className="text-left px-3 py-2 font-medium">Reference</th>
                                          <th className="text-right px-3 py-2 font-medium">Amount</th>
                                          <th className="text-left px-3 py-2 font-medium">Recorded By</th>
                                          <th className="text-left px-3 py-2 font-medium">Time</th>
                                          <th className="text-left px-3 py-2 font-medium">Slip</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {c.lodgements.map(l => (
                                          <tr key={l.id} className="border-t border-gray-100">
                                            <td className="px-3 py-2">
                                              <p className="font-medium text-gray-900">{l.bank_name}</p>
                                              {l.account_number && <p className="text-xs text-gray-400">{l.account_number}</p>}
                                            </td>
                                            <td className="px-3 py-2 text-gray-600">{l.reference || '—'}</td>
                                            <td className="px-3 py-2 text-right font-semibold text-[#164E20]">{formatCurrency(l.bank_deposit)}</td>
                                            <td className="px-3 py-2 text-xs text-gray-500">{l.created_by_name || '—'}</td>
                                            <td className="px-3 py-2 text-xs text-gray-400">
                                              {new Date(l.created_at).toLocaleString('en-NG', {
                                                day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                                              })}
                                            </td>
                                            <td className="px-3 py-2">
                                              {l.deposit_slip ? (
                                                <button
                                                  type="button"
                                                  onClick={() => setViewSlip(l.deposit_slip)}
                                                  className="text-blue-600 hover:underline text-xs flex items-center gap-1 cursor-pointer"
                                                >
                                                  <Eye className="w-3 h-3" />View
                                                </button>
                                              ) : (
                                                <span className="text-gray-300 text-xs">—</span>
                                              )}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </>
                      )
                    })}
                    {/* Totals row */}
                    <TableRow className="border-t-2 border-gray-200 bg-gray-50/50 font-semibold">
                      <TableCell></TableCell>
                      <TableCell>{d.customer_reconciliations.length} customers</TableCell>
                      <TableCell className="text-right text-sm">
                        {d.customer_reconciliations.reduce((s, c) => s + c.total_quantity, 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(d.total_expected)}</TableCell>
                      <TableCell></TableCell>
                      <TableCell className="text-right text-sm text-[#164E20]">{formatCurrency(d.total_deposited)}</TableCell>
                      <TableCell className="text-right text-sm text-red-600">
                        {d.total_outstanding > 0 ? formatCurrency(d.total_outstanding) : '—'}
                      </TableCell>
                      <TableCell></TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── All Deposits Table ────────────────────────────────────────── */}
        {d.lodgements.length > 0 && (
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Landmark className="w-4 h-4 text-gray-400" />
                All Deposits ({d.lodgement_count})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Bank</TableHead>
                      <TableHead>Account</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Slip</TableHead>
                      <TableHead>Recorded By</TableHead>
                      <TableHead>Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {d.lodgements.map((l, i) => (
                      <TableRow key={l.id}>
                        <TableCell className="text-gray-400 text-xs">{i + 1}</TableCell>
                        <TableCell className="text-sm">
                          {l.customer_name ? (
                            <span className="font-medium text-gray-900">{l.customer_name}</span>
                          ) : (
                            <span className="text-gray-400 italic text-xs">Day-level (legacy)</span>
                          )}
                        </TableCell>
                        <TableCell className="font-medium text-sm">{l.bank_name}</TableCell>
                        <TableCell className="text-sm text-gray-600">{l.account_number || '—'}</TableCell>
                        <TableCell className="text-right font-semibold text-sm text-[#164E20]">{formatCurrency(l.bank_deposit)}</TableCell>
                        <TableCell className="text-sm text-gray-600">{l.reference || '—'}</TableCell>
                        <TableCell>
                          {l.deposit_slip ? (
                            <button
                              type="button"
                              onClick={() => setViewSlip(l.deposit_slip)}
                              className="text-blue-600 hover:underline text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />View
                            </button>
                          ) : (
                            <span className="text-gray-300 text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-gray-500">{l.created_by_name || '—'}</TableCell>
                        <TableCell className="text-xs text-gray-400">
                          {new Date(l.created_at).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="border-t-2 border-gray-200 bg-gray-50/50 font-semibold">
                      <TableCell></TableCell>
                      <TableCell colSpan={3} className="text-gray-700">{d.lodgement_count} deposits</TableCell>
                      <TableCell className="text-right text-[#164E20]">{formatCurrency(d.total_deposited)}</TableCell>
                      <TableCell colSpan={4}></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Add Deposit Dialog ────────────────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-5 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#780E20]/10 flex items-center justify-center">
                <Landmark className="w-5 h-5 text-[#780E20]" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Record Lodgement</h2>
                <p className="text-sm text-gray-400">{d.business_unit_name} — {formatDate(d.sales_date)}</p>
              </div>
            </div>
          </div>
          <div className="px-7 py-5 space-y-4 max-h-[65vh] overflow-y-auto">
            {/* Customer dropdown */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Customer <span className="text-red-400">*</span>
              </label>
              {d.customer_reconciliations.length === 0 ? (
                <p className="text-sm text-gray-400 p-2.5 border border-gray-200 rounded-lg bg-gray-50">
                  No customers with sales on this date
                </p>
              ) : (
                <Select
                  value={formCustomer}
                  onValueChange={(v) => {
                    setFormCustomer(v)
                    const c = d.customer_reconciliations.find(x => String(x.customer_id) === v)
                    if (c && c.balance > 0 && !formDeposit) setFormDeposit(String(c.balance))
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                    <SelectContent>
                      {d.customer_reconciliations.map(c => (
                        <SelectItem key={c.customer_id} value={String(c.customer_id)}>
                          <div className="flex items-center justify-between w-full gap-3">
                            <span className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-gray-400" />
                              {c.customer_name}
                            </span>
                            <span
                              className={`text-xs ${
                                c.status === 'completed'
                                  ? 'text-green-600'
                                  : c.status === 'partial'
                                  ? 'text-amber-600'
                                  : 'text-[#780E20]'
                              }`}
                            >
                              {c.status === 'completed' ? '✓ Settled' : `${formatCurrency(c.balance)} left`}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              )}
            </div>

            {/* Reconciliation preview */}
            {selectedCustomerRec && (
              <div className="p-3 bg-[#780E20]/5 rounded-xl border border-[#780E20]/15 space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Expected (qty × price)</span>
                  <span className="font-bold text-gray-900">{formatCurrency(selectedCustomerRec.expected_amount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Already Lodged</span>
                  <span className="font-semibold text-[#164E20]">{formatCurrency(selectedCustomerRec.total_lodged)}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-[#780E20]/15 pt-1.5">
                  <span className="font-medium text-gray-700">Outstanding</span>
                  <span className={`font-bold ${selectedCustomerRec.balance > 0 ? 'text-[#780E20]' : 'text-green-600'}`}>
                    {formatCurrency(selectedCustomerRec.balance)}
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Deposit Amount <span className="text-red-400">*</span>
              </label>
              <Input type="number" value={formDeposit} onChange={e => setFormDeposit(e.target.value)} placeholder="0.00" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bank <span className="text-red-400">*</span>
              </label>
              <Input value={formBank} onChange={e => setFormBank(e.target.value)} placeholder="e.g. GTBank" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account No.</label>
                <Input value={formAccount} onChange={e => setFormAccount(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reference</label>
                <Input value={formRef} onChange={e => setFormRef(e.target.value)} placeholder="Teller no." />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deposit Slip</label>
              <div className="flex items-center gap-2">
                <label className="flex-1 flex items-center gap-2 p-3 border border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-[#780E20]/30 transition-colors">
                  {formFile ? (
                    <span className="text-sm text-gray-700 truncate">{formFile.name}</span>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-400">Upload or snap</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={e => setFormFile(e.target.files?.[0] || null)}
                  />
                </label>
                <label className="p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50">
                  <Camera className="w-5 h-5 text-gray-500" />
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={e => setFormFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <Textarea value={formNotes} onChange={e => setFormNotes(e.target.value)} rows={2} />
            </div>
          </div>
          <div className="px-7 py-4 bg-gray-50/80 rounded-b-2xl flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" className="rounded-xl" onClick={() => setDialogOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              className="rounded-xl"
              onClick={handleSubmit}
              loading={submitting}
              disabled={!formCustomer || !formDeposit || !formBank}
            >
              Save Lodgement
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Slip Viewer ──────────────────────────────────────────────────── */}
      <Dialog open={!!viewSlip} onOpenChange={() => setViewSlip(null)}>
        <DialogContent className="max-w-2xl !p-0 overflow-hidden">
          <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Deposit Slip</h2>
            {viewSlip && (
              <a
                href={viewSlip}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[#780E20] hover:underline flex items-center gap-1"
              >
                <Eye className="w-4 h-4" />
                Open in new tab
              </a>
            )}
          </div>
          <div className="p-6">
            {viewSlip && (
              viewSlip.toLowerCase().endsWith('.pdf') ? (
                <object data={viewSlip} type="application/pdf" className="w-full h-[70vh] rounded-lg">
                  <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                    <p className="text-sm mb-3">Your browser can&apos;t preview this PDF inline.</p>
                    <a
                      href={viewSlip}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#780E20] underline text-sm"
                    >
                      Open PDF in new tab
                    </a>
                  </div>
                </object>
              ) : (
                <img src={viewSlip} alt="Deposit slip" className="w-full max-h-[70vh] object-contain rounded-lg" />
              )
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
