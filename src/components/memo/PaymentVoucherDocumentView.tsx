'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { formatCurrency, todayISO } from '@/lib/utils'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  ArrowLeft,
  FileText,
  User,
  Calendar,
  CreditCard,
  CheckCircle,
  Circle,
  Banknote,
  Loader2,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

// ── Types ────────────────────────────────────────────────────────────────────

interface VoucherData {
  id: number
  voucher_number: string
  memo?: number | null
  payee_name: string
  amount: number | string
  payment_method: string
  bank_name: string
  bank_account_number: string
  bank_account_name: string
  description: string
  notes?: string
  payment_reference?: string
  status: string
  paid_at: string | null
  paid_by?: number | null
  paid_by_name?: string | null
  created_at: string
  created_by_name?: string | null
}

interface MemoRef {
  memo_number: string
  title?: string
  reviewed_by_name?: string | null
  reviewed_at?: string | null
  approved_by_name?: string | null
  approved_at?: string | null
  business_unit_name?: string | null
}

interface Props {
  voucher: VoucherData
  memo?: MemoRef
  /** Called after a successful mark-paid so the parent can refetch. */
  onPaid?: () => void
  /**
   * When set, renders a Back button inline next to the voucher number.
   * Used by the dedicated voucher page; omitted in the memo tab.
   */
  onBack?: () => void
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const fmtDateTime = (iso?: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleString('en-NG', {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).replace(',', ' at')
}

const fmtDate = (iso?: string | null) => {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

const fmtMethod = (m: string) => {
  if (!m) return '—'
  return m.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

// ── Component ────────────────────────────────────────────────────────────────

interface PoItemLine {
  id: number
  product_name?: string | null
  item_name?: string | null
  quantity: number | string
  quantity_delivered: number | string
  unit_price: number | string
}

interface PoForVoucher {
  id: number
  po_number: string
  status: string
  items: PoItemLine[]
}

export function PaymentVoucherDocumentView({ voucher, memo, onPaid, onBack }: Props) {
  const { addToast } = useToast()
  const [payDialogOpen, setPayDialogOpen] = useState(false)
  const [payReference, setPayReference] = useState('')
  const [payNotes, setPayNotes] = useState('')
  const [grnNotes, setGrnNotes] = useState('')
  const [receivedDate, setReceivedDate] = useState(todayISO())
  const [paying, setPaying] = useState(false)

  // Related PO + its items — fetched when dialog opens
  const [po, setPo] = useState<PoForVoucher | null>(null)
  const [poLoading, setPoLoading] = useState(false)
  const [poError, setPoError] = useState<string | null>(null)

  // Per-line delivery inputs, keyed by purchase_item_id
  const [deliveryLines, setDeliveryLines] = useState<
    Record<number, { waybill: string; received: string }>
  >({})

  const isPaid = voucher.status === 'paid'

  // Workflow steps — completed = true means green check + green approver label
  const steps = [
    {
      label: 'Memo Review',
      completed: !!memo?.reviewed_at,
      name: memo?.reviewed_by_name,
      at: memo?.reviewed_at,
      verb: 'Reviewed by',
    },
    {
      label: 'Memo Approval',
      completed: !!memo?.approved_at,
      name: memo?.approved_by_name,
      at: memo?.approved_at,
      verb: 'Approved by',
    },
    {
      label: 'Voucher Issued',
      completed: true,
      name: voucher.created_by_name,
      at: voucher.created_at,
      verb: 'Issued by',
    },
    {
      label: 'Payment',
      completed: isPaid,
      name: voucher.paid_by_name,
      at: voucher.paid_at,
      verb: 'Paid by',
      isPayment: true as const,
    },
  ]

  const completedCount = steps.filter(s => s.completed).length
  const progressPct = Math.round((completedCount / steps.length) * 100)

  const openPayDialog = async () => {
    setPayDialogOpen(true)
    setReceivedDate(todayISO())
    setPoError(null)
    setPo(null)
    setDeliveryLines({})
    if (!voucher.memo) {
      setPoError('This voucher has no linked memo. Cannot record goods.')
      return
    }
    setPoLoading(true)
    try {
      const res = await api.get<{ results: PoForVoucher[] }>('purchase-orders/', {
        memo: voucher.memo,
        page_size: 1,
      })
      const list = (res as any)?.results ?? []
      if (!list.length) {
        setPoError(
          'No purchase order exists for this memo yet. Approve the memo again or contact support.',
        )
        return
      }
      // Fetch full PO (the list serializer omits items on some endpoints)
      const full = await api.get<PoForVoucher>(`purchase-orders/${list[0].id}/`)
      setPo(full as any)
      // Pre-fill waybill + received = expected quantity per line
      const prefill: Record<number, { waybill: string; received: string }> = {}
      for (const item of (full as any).items || []) {
        prefill[item.id] = {
          waybill: String(item.quantity),
          received: String(item.quantity),
        }
      }
      setDeliveryLines(prefill)
    } catch (e) {
      setPoError(extractErrorMessage(e, 'Could not load the purchase order.'))
    } finally {
      setPoLoading(false)
    }
  }

  const handlePay = async () => {
    if (!po) {
      addToast({
        type: 'error',
        title: 'Not ready',
        message: 'The purchase order has not loaded yet.',
      })
      return
    }
    const deliveries = (po.items || []).map(item => ({
      purchase_item_id: item.id,
      waybill_quantity: deliveryLines[item.id]?.waybill || '0',
      quantity_received: deliveryLines[item.id]?.received || '0',
    }))
    if (deliveries.some(d => Number(d.waybill_quantity) < 0 || Number(d.quantity_received) < 0)) {
      addToast({
        type: 'error',
        title: 'Invalid quantity',
        message: 'Waybill and received quantities cannot be negative.',
      })
      return
    }
    if (!receivedDate || receivedDate > todayISO()) {
      addToast({
        type: 'error',
        title: 'Invalid date',
        message: 'Date received cannot be empty or in the future.',
      })
      return
    }

    setPaying(true)
    try {
      await api.post(`payment-vouchers/${voucher.id}/pay-and-receive/`, {
        payment_reference: payReference.trim(),
        payment_notes: payNotes.trim(),
        grn_notes: grnNotes.trim(),
        received_date: receivedDate,
        deliveries,
      })
      addToast({
        type: 'success',
        title: 'Payment Recorded',
        message: `Voucher ${voucher.voucher_number} paid and Goods Received Note created.`,
      })
      setPayDialogOpen(false)
      setPayReference('')
      setPayNotes('')
      setGrnNotes('')
      setDeliveryLines({})
      setPo(null)
      onPaid?.()
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Payment Failed',
        message: extractErrorMessage(e, 'Could not complete payment and receipt.'),
      })
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="bg-transparent p-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-start gap-4 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 pt-2.5 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-gray-900 leading-tight">
              {voucher.voucher_number}
            </h1>
            <p className="text-sm text-gray-500 mt-1">Payment Voucher Details</p>
          </div>
        </div>
        {isPaid ? (
          <span className="inline-flex items-center gap-1 px-5 py-1.5 rounded-full bg-green-50 text-green-700 text-sm font-semibold border border-green-200 shrink-0 mt-1">
            Paid
          </span>
        ) : (
          <Button
            onClick={openPayDialog}
            className="bg-[#164E20] hover:bg-[#164E20]/90 text-white rounded-full px-5 shrink-0 mt-1"
          >
            <Banknote className="w-4 h-4 mr-2" />
            Pay Now
          </Button>
        )}
      </div>

      {/* Approval progress */}
      <div className="bg-white rounded-2xl shadow-sm ring-1 ring-gray-100 p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700">Approval Progress</span>
          <span className="text-sm font-bold text-[#D6892E]">{progressPct}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2.5">
          <div
            className="h-2.5 rounded-full transition-all"
            style={{
              width: `${progressPct}%`,
              background: 'linear-gradient(to right, #D6892E, #c47a24)',
            }}
          />
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">
        {/* Left: Voucher Information */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader>
            <CardTitle>Voucher Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Row icon={<FileText className="w-4 h-4 text-gray-400" />} label="Voucher Number">
              <span className="font-semibold text-gray-900">{voucher.voucher_number}</span>
            </Row>

            <Row icon={<FileText className="w-4 h-4 text-gray-400" />} label="Related Memo">
              <span className="font-semibold text-gray-900">{memo?.memo_number || '—'}</span>
              {memo?.title && (
                <p className="text-xs text-gray-500 mt-0.5">{memo.title}</p>
              )}
            </Row>

            <Row icon={<User className="w-4 h-4 text-gray-400" />} label="Payee Name">
              <span className="font-semibold text-gray-900">{voucher.payee_name || '—'}</span>
            </Row>

            <Row icon={<DollarSign className="w-4 h-4 text-gray-400" />} label="Amount">
              <span className="font-bold text-[#164E20] text-lg">{formatCurrency(Number(voucher.amount))}</span>
            </Row>

            <Row icon={<CreditCard className="w-4 h-4 text-gray-400" />} label="Payment Method">
              <span className="font-semibold text-gray-900">{fmtMethod(voucher.payment_method)}</span>
            </Row>

            {(voucher.bank_name || voucher.bank_account_number) && (
              <Row icon={<FileText className="w-4 h-4 text-gray-400" />} label="Bank Account">
                <span className="font-semibold text-gray-900">
                  {voucher.bank_account_number || '—'}
                  {voucher.bank_name && ` · ${voucher.bank_name}`}
                </span>
                {voucher.bank_account_name && (
                  <p className="text-xs text-gray-500 mt-0.5">{voucher.bank_account_name}</p>
                )}
              </Row>
            )}

            {voucher.description && (
              <Row icon={<FileText className="w-4 h-4 text-gray-400" />} label="Description">
                <span className="text-gray-900">{voucher.description}</span>
              </Row>
            )}

            {voucher.notes && (
              <Row icon={<FileText className="w-4 h-4 text-gray-400" />} label="Notes">
                <span className="text-gray-900 whitespace-pre-wrap">{voucher.notes}</span>
              </Row>
            )}

            <Row icon={<Calendar className="w-4 h-4 text-gray-400" />} label="Created">
              <span className="font-semibold text-gray-900">{fmtDateTime(voucher.created_at)}</span>
              {voucher.created_by_name && (
                <p className="text-xs text-gray-500 mt-0.5">by {voucher.created_by_name}</p>
              )}
            </Row>
          </CardContent>
        </Card>

        {/* Right: Approval Workflow */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-100">
          <CardHeader>
            <CardTitle>Approval Workflow</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-3">
                {step.completed ? (
                  <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-gray-300 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-gray-900">{step.label}</p>
                  {step.completed ? (
                    <>
                      <p className="text-sm text-green-600 mt-0.5">
                        {step.verb} {step.name || '—'}
                      </p>
                      {step.at && (
                        <p className="text-xs text-gray-500 mt-0.5">{fmtDateTime(step.at)}</p>
                      )}
                      {step.isPayment && voucher.payment_reference && (
                        <p className="text-xs text-gray-500 mt-1">
                          Ref: <span className="font-mono text-gray-700">{voucher.payment_reference}</span>
                        </p>
                      )}
                      {step.isPayment && voucher.paid_at && (
                        <p className="text-xs text-gray-500">
                          Payment Date: {fmtDateTime(voucher.paid_at)}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-gray-400 mt-0.5 italic">Pending</p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Pay + Receive Goods dialog */}
      <Dialog
        open={payDialogOpen}
        onOpenChange={(o) => {
          if (!o) {
            setPayDialogOpen(false)
            setPayReference('')
            setPayNotes('')
            setGrnNotes('')
            setPo(null)
            setDeliveryLines({})
            setPoError(null)
          }
        }}
      >
        <DialogContent className="max-w-2xl !p-0 overflow-hidden">
          <DialogHeader>
            <DialogTitle>Confirm Payment & Record Goods Received</DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-2 space-y-4 max-h-[70vh] overflow-y-auto">
            {/* Voucher summary */}
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Voucher</span>
                <span className="font-semibold text-gray-900">{voucher.voucher_number}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Payee</span>
                <span className="font-semibold text-gray-900">{voucher.payee_name}</span>
              </div>
              <div className="flex items-center justify-between text-sm border-t border-gray-200 pt-1 mt-1">
                <span className="text-gray-500">Amount</span>
                <span className="font-bold text-[#164E20] text-base">
                  {formatCurrency(Number(voucher.amount))}
                </span>
              </div>
            </div>

            {/* Goods Received section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-gray-900">Goods Received</h4>
                {po && (
                  <span className="text-xs text-gray-500 font-mono">{po.po_number}</span>
                )}
              </div>

              {poLoading ? (
                <div className="py-6 flex items-center justify-center text-gray-400 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Loading purchase order…
                </div>
              ) : poError ? (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                  {poError}
                </div>
              ) : po && po.items && po.items.length > 0 ? (
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-500">
                      <tr>
                        <th className="text-left px-3 py-2 font-medium">Item</th>
                        <th className="text-right px-3 py-2 font-medium w-24">Ordered</th>
                        <th className="text-right px-3 py-2 font-medium w-28">Waybill qty</th>
                        <th className="text-right px-3 py-2 font-medium w-28">Received qty</th>
                        <th className="text-right px-3 py-2 font-medium w-20">Loss</th>
                      </tr>
                    </thead>
                    <tbody>
                      {po.items.map((item) => {
                        const line = deliveryLines[item.id] || { waybill: '', received: '' }
                        const loss = Number(line.waybill || 0) - Number(line.received || 0)
                        return (
                          <tr key={item.id} className="border-t border-gray-100">
                            <td className="px-3 py-2">
                              <p className="font-medium text-gray-900">
                                {item.product_name || item.item_name || '—'}
                              </p>
                            </td>
                            <td className="px-3 py-2 text-right text-gray-600">
                              {Number(item.quantity).toLocaleString('en-NG')}
                            </td>
                            <td className="px-3 py-2">
                              <Input
                                type="number"
                                value={line.waybill}
                                onChange={(e) =>
                                  setDeliveryLines((prev) => ({
                                    ...prev,
                                    [item.id]: {
                                      waybill: e.target.value,
                                      received: prev[item.id]?.received ?? '',
                                    },
                                  }))
                                }
                                className="h-8 text-right text-sm"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <Input
                                type="number"
                                value={line.received}
                                onChange={(e) =>
                                  setDeliveryLines((prev) => ({
                                    ...prev,
                                    [item.id]: {
                                      waybill: prev[item.id]?.waybill ?? '',
                                      received: e.target.value,
                                    },
                                  }))
                                }
                                className="h-8 text-right text-sm"
                              />
                            </td>
                            <td
                              className={`px-3 py-2 text-right text-sm font-semibold ${
                                loss > 0 ? 'text-red-600' : 'text-gray-400'
                              }`}
                            >
                              {loss > 0 ? loss.toLocaleString('en-NG') : '—'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-6 text-center text-gray-400 text-sm">
                  No items on the linked purchase order.
                </div>
              )}
            </div>

            {/* Payment meta */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Reference <span className="text-gray-400 text-xs">(optional)</span>
                </label>
                <Input
                  value={payReference}
                  onChange={(e) => setPayReference(e.target.value)}
                  placeholder="Transfer ref, cheque no., etc."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Notes <span className="text-gray-400 text-xs">(optional)</span>
                </label>
                <Input
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="Internal note for finance"
                />
              </div>
            </div>

            <div>
              <label htmlFor="voucher-received-date" className="block text-sm font-medium text-gray-700 mb-1">
                Date Received <span className="text-red-500">*</span>
              </label>
              <Input
                id="voucher-received-date"
                type="date"
                value={receivedDate}
                max={todayISO()}
                onChange={(e) => setReceivedDate(e.target.value)}
                className="max-w-[12rem]"
              />
              <p className="text-xs text-gray-400 mt-1">The day the goods arrived. Stock is added on this date.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                GRN Notes <span className="text-gray-400 text-xs">(optional)</span>
              </label>
              <Textarea
                value={grnNotes}
                onChange={(e) => setGrnNotes(e.target.value)}
                placeholder="Notes about delivery, transit loss, damage, etc."
                rows={2}
              />
            </div>

            <p className="text-xs text-gray-500">
              Confirming will mark this voucher as paid <em>and</em> create a Goods Received Note
              against the linked purchase order. Stock for the receiving business unit will be
              updated automatically. This cannot be undone from here.
            </p>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPayDialogOpen(false)
                setPayReference('')
                setPayNotes('')
                setGrnNotes('')
                setPo(null)
                setDeliveryLines({})
                setPoError(null)
              }}
              disabled={paying}
            >
              Cancel
            </Button>
            <Button
              onClick={handlePay}
              loading={paying}
              disabled={paying || !po || !!poError}
              className="bg-[#164E20] hover:bg-[#164E20]/90 text-white"
            >
              {paying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Banknote className="w-4 h-4 mr-2" />
                  Confirm Payment & Record Goods
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Row helper ───────────────────────────────────────────────────────────────

function Row({
  icon, label, children,
}: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gray-500 mb-0.5">{label}</p>
        <div className="text-sm">{children}</div>
      </div>
    </div>
  )
}
