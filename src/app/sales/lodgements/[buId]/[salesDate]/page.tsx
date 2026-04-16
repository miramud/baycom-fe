'use client'

import { useState } from 'react'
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
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import {
  ArrowLeft, Plus, Loader2, Landmark, Camera, Upload,
  CheckCircle, Clock, AlertTriangle, Eye, Users, DollarSign,
} from 'lucide-react'

const COLORS = ['#780E20', '#D6892E', '#164E20', '#3b82f6']

interface LodgementEntry {
  id: number; business_unit_name: string | null; sales_date: string
  sales_amount: number; bank_deposit: number; total_lodged: number
  remaining: number; variance: number; bank_name: string
  account_number: string; reference: string; deposit_slip: string | null
  notes: string; status: string; created_at: string; created_by_name: string | null
}

interface DayDetail {
  sales_date: string; business_unit_id: number; business_unit_name: string | null
  sales_amount: number; total_deposited: number; remaining: number
  variance: number; status: string; lodgement_count: number; lodgement_rate_pct: number
  daily_activity: { revenue: number; quantity_sold: number; customers_served: number } | null
  lodgements: LodgementEntry[]
}

const statusBadge = (s: string) => {
  switch (s) {
    case 'completed': return <Badge variant="outline" className="text-xs px-2.5 py-1 border-green-300 text-green-700 bg-green-50"><CheckCircle className="w-3.5 h-3.5 mr-1" />Completed</Badge>
    case 'partial': return <Badge variant="outline" className="text-xs px-2.5 py-1 border-amber-300 text-amber-700 bg-amber-50"><Clock className="w-3.5 h-3.5 mr-1" />Partial</Badge>
    default: return <Badge variant="outline" className="text-xs px-2.5 py-1 border-gray-300 text-gray-600"><Clock className="w-3.5 h-3.5 mr-1" />Pending</Badge>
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
  const [formDeposit, setFormDeposit] = useState('')
  const [formBank, setFormBank] = useState('')
  const [formAccount, setFormAccount] = useState('')
  const [formRef, setFormRef] = useState('')
  const [formNotes, setFormNotes] = useState('')
  const [formFile, setFormFile] = useState<File | null>(null)
  const [viewSlip, setViewSlip] = useState<string | null>(null)

  const { data, isLoading, refetch } = useQuery<DayDetail>({
    queryKey: ['lodgement-day', buId, salesDate],
    queryFn: () => api.get(`sales/lodgements/day-detail/${buId}/${salesDate}/`),
    enabled: !!buId && !!salesDate,
  })

  if (isLoading) {
    return <AppLayout><div className="flex items-center justify-center py-32"><Loader2 className="w-8 h-8 animate-spin text-[#780E20]" /></div></AppLayout>
  }
  if (!data) {
    return <AppLayout><div className="py-32 text-center text-gray-500">No data found.<br /><Button className="mt-4" variant="outline" onClick={() => router.back()}>Go Back</Button></div></AppLayout>
  }

  const d = data
  const pct = d.sales_amount > 0 ? Math.min((d.total_deposited / d.sales_amount) * 100, 100) : 0
  const pieData = [
    { name: 'Deposited', value: d.total_deposited },
    ...(d.remaining > 0 ? [{ name: 'Remaining', value: d.remaining }] : []),
  ]

  const handleSubmit = async () => {
    if (!formDeposit || !formBank) { addToast({ type: 'error', title: 'Required', message: 'Amount and bank are required.' }); return }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('business_unit', buId)
      fd.append('sales_date', salesDate)
      fd.append('bank_deposit', formDeposit)
      fd.append('bank_name', formBank)
      fd.append('account_number', formAccount)
      fd.append('reference', formRef)
      fd.append('notes', formNotes)
      if (formFile) fd.append('deposit_slip', formFile)

      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''
      const r = await fetch(`${baseUrl}/sales/lodgements/`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
      if (!r.ok) { const j = await r.json(); throw new Error(j.detail || JSON.stringify(j)) }

      addToast({ type: 'success', title: 'Lodgement Added' })
      setDialogOpen(false); setFormDeposit(''); setFormRef(''); setFormNotes(''); setFormFile(null)
      refetch()
    } catch (e: any) { addToast({ type: 'error', title: 'Failed', message: e?.message || 'Error' }) }
    finally { setSubmitting(false) }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => router.push('/sales/lodgements')}><ArrowLeft className="w-4 h-4" /></Button>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{d.business_unit_name} — {formatDate(d.sales_date)}</h1>
              <p className="text-gray-500 text-sm mt-0.5">Lodgement details for this day&apos;s sales</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {statusBadge(d.status)}
            {d.remaining > 0 && (
              <Button size="sm" onClick={() => {
                setFormBank(d.lodgements[0]?.bank_name || ''); setFormAccount(d.lodgements[0]?.account_number || '')
                setDialogOpen(true)
              }}>
                <Plus className="w-4 h-4 mr-1" /> Complete Lodgement
              </Button>
            )}
          </div>
        </div>

        {/* ── Analytics ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* KPI Cards */}
          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-2"><DollarSign className="w-4 h-4 text-gray-400" /><p className="text-xs font-medium text-gray-500 uppercase">Day&apos;s Sales</p></div>
                <p className="text-lg font-bold text-gray-900">{formatCurrency(d.sales_amount)}</p>
                {d.daily_activity && <p className="text-[10px] text-gray-400 mt-1">{d.daily_activity.quantity_sold.toLocaleString()} units &middot; {d.daily_activity.customers_served} customers</p>}
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm ring-1 ring-green-100">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-2"><CheckCircle className="w-4 h-4 text-green-400" /><p className="text-xs font-medium text-gray-500 uppercase">Total Deposited</p></div>
                <p className="text-lg font-bold text-[#164E20]">{formatCurrency(d.total_deposited)}</p>
                <p className="text-[10px] text-gray-400 mt-1">{d.lodgement_count} deposit{d.lodgement_count !== 1 ? 's' : ''}</p>
              </CardContent>
            </Card>
            <Card className={`border-0 shadow-sm ring-1 ${d.remaining > 0 ? 'ring-red-100' : 'ring-green-100'}`}>
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  {d.remaining > 0 ? <AlertTriangle className="w-4 h-4 text-red-400" /> : <CheckCircle className="w-4 h-4 text-green-400" />}
                  <p className="text-xs font-medium text-gray-500 uppercase">Remaining</p>
                </div>
                <p className={`text-lg font-bold ${d.remaining > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(d.remaining)}</p>
              </CardContent>
            </Card>
            {/* Progress bar card */}
            <Card className="sm:col-span-3 border-0 shadow-sm ring-1 ring-gray-100">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-gray-500 uppercase">Lodgement Progress</span>
                  <span className="text-sm font-bold text-gray-900">{d.lodgement_rate_pct}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3">
                  <div className="h-3 rounded-full transition-all" style={{
                    width: `${pct}%`,
                    backgroundColor: pct >= 100 ? '#164E20' : pct > 50 ? '#D6892E' : '#780E20',
                  }} />
                </div>
                <div className="flex justify-between mt-1.5 text-[10px] text-gray-400">
                  <span>{formatCurrency(d.total_deposited)} deposited</span>
                  <span>{formatCurrency(d.sales_amount)} total</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Pie */}
          <Card className="border-0 shadow-sm ring-1 ring-gray-100">
            <CardHeader className="pb-1"><CardTitle className="text-xs uppercase text-gray-500 font-medium tracking-wide">Breakdown</CardTitle></CardHeader>
            <CardContent>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={75}>
                      <Cell fill="#164E20" />
                      {d.remaining > 0 && <Cell fill="#fecaca" />}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-5 text-xs">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#164E20]" />Deposited</span>
                {d.remaining > 0 && <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-200" />Remaining</span>}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Lodgements Table ────────────────────────────────────────────── */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2"><Landmark className="w-4 h-4 text-gray-400" />Deposits ({d.lodgement_count})</CardTitle>
              {d.remaining > 0 && (
                <Button size="sm" variant="outline" onClick={() => {
                  setFormBank(d.lodgements[0]?.bank_name || ''); setFormAccount(d.lodgements[0]?.account_number || '')
                  setDialogOpen(true)
                }}>
                  <Plus className="w-3.5 h-3.5 mr-1" />Add Deposit
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Bank</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Slip</TableHead>
                    <TableHead>Recorded By</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {d.lodgements.map((l, i) => (
                    <TableRow key={l.id}>
                      <TableCell className="text-gray-400 text-xs">{i + 1}</TableCell>
                      <TableCell className="font-medium text-sm">{l.bank_name}</TableCell>
                      <TableCell className="text-sm text-gray-600">{l.account_number || '—'}</TableCell>
                      <TableCell className="text-right font-semibold text-sm text-[#164E20]">{formatCurrency(l.bank_deposit)}</TableCell>
                      <TableCell className="text-sm text-gray-600">{l.reference || '—'}</TableCell>
                      <TableCell>
                        {l.deposit_slip ? (
                          <button type="button" onClick={() => setViewSlip(l.deposit_slip)} className="text-blue-600 hover:underline text-xs flex items-center gap-1 cursor-pointer">
                            <Eye className="w-3 h-3" />View
                          </button>
                        ) : <span className="text-gray-300 text-xs">—</span>}
                      </TableCell>
                      <TableCell className="text-xs text-gray-500">{l.created_by_name || '—'}</TableCell>
                      <TableCell className="text-xs text-gray-400">{new Date(l.created_at).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}</TableCell>
                      <TableCell className="text-xs text-gray-500 max-w-[150px] truncate">{l.notes || '—'}</TableCell>
                    </TableRow>
                  ))}
                  {/* Totals */}
                  <TableRow className="border-t-2 border-gray-200 bg-gray-50/50 font-semibold">
                    <TableCell></TableCell>
                    <TableCell colSpan={2} className="text-gray-700">{d.lodgement_count} deposits</TableCell>
                    <TableCell className="text-right text-[#164E20]">{formatCurrency(d.total_deposited)}</TableCell>
                    <TableCell colSpan={5}></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Add Deposit Dialog ────────────────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <div className="px-7 pt-7 pb-5 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#780E20]/10 flex items-center justify-center"><Landmark className="w-5 h-5 text-[#780E20]" /></div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Add Deposit</h2>
                <p className="text-sm text-gray-400">{d.business_unit_name} — {formatDate(d.sales_date)}</p>
              </div>
            </div>
          </div>
          <div className="px-7 py-5 space-y-4">
            {d.remaining > 0 && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-sm">
                <span className="text-amber-700 font-medium">{formatCurrency(d.remaining)}</span> <span className="text-amber-600">still to be lodged</span>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deposit Amount <span className="text-red-400">*</span></label>
              <Input type="number" value={formDeposit} onChange={e => setFormDeposit(e.target.value)} placeholder="0.00" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bank <span className="text-red-400">*</span></label>
              <Input value={formBank} onChange={e => setFormBank(e.target.value)} placeholder="e.g. GTBank" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Account No.</label><Input value={formAccount} onChange={e => setFormAccount(e.target.value)} /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Reference</label><Input value={formRef} onChange={e => setFormRef(e.target.value)} placeholder="Teller no." /></div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deposit Slip</label>
              <div className="flex items-center gap-2">
                <label className="flex-1 flex items-center gap-2 p-3 border border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-[#780E20]/30 transition-colors">
                  {formFile ? <span className="text-sm text-gray-700 truncate">{formFile.name}</span> : <><Upload className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-400">Upload or snap</span></>}
                  <input type="file" accept="image/*,application/pdf" className="hidden" onChange={e => setFormFile(e.target.files?.[0] || null)} />
                </label>
                <label className="p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50">
                  <Camera className="w-5 h-5 text-gray-500" />
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => setFormFile(e.target.files?.[0] || null)} />
                </label>
              </div>
            </div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Notes</label><Textarea value={formNotes} onChange={e => setFormNotes(e.target.value)} rows={2} /></div>
          </div>
          <div className="px-7 py-4 bg-gray-50/80 rounded-b-2xl flex justify-end gap-3 border-t border-gray-100">
            <Button variant="outline" className="rounded-xl" onClick={() => setDialogOpen(false)} disabled={submitting}>Cancel</Button>
            <Button className="rounded-xl" onClick={handleSubmit} loading={submitting} disabled={!formDeposit || !formBank}>Save Deposit</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Slip Viewer ──────────────────────────────────────────────────── */}
      <Dialog open={!!viewSlip} onOpenChange={() => setViewSlip(null)}>
        <DialogContent className="max-w-2xl !p-0 overflow-hidden">
          <div className="px-6 pt-6 pb-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Deposit Slip</h2>
          </div>
          <div className="p-6">
            {viewSlip && (
              viewSlip.endsWith('.pdf') ? (
                <iframe src={viewSlip} className="w-full h-[70vh] rounded-lg" />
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
