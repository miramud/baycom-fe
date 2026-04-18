'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { formatCurrency } from '@/lib/utils'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  ArrowLeft,
  FileText,
  User,
  DollarSign,
  Calendar,
  CreditCard,
  CheckCircle,
  Circle,
  Banknote,
  Loader2,
} from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

interface VoucherData {
  id: number
  voucher_number: string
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

export function PaymentVoucherDocumentView({ voucher, memo, onPaid, onBack }: Props) {
  const { addToast } = useToast()
  const [payDialogOpen, setPayDialogOpen] = useState(false)
  const [payReference, setPayReference] = useState('')
  const [payNotes, setPayNotes] = useState('')
  const [paying, setPaying] = useState(false)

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

  const handlePay = async () => {
    setPaying(true)
    try {
      await api.post(`payment-vouchers/${voucher.id}/mark-paid/`, {
        payment_reference: payReference.trim(),
        description: payNotes.trim(),
      })
      addToast({
        type: 'success',
        title: 'Payment Recorded',
        message: `Voucher ${voucher.voucher_number} marked as paid.`,
      })
      setPayDialogOpen(false)
      setPayReference('')
      setPayNotes('')
      onPaid?.()
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Payment Failed',
        message: extractErrorMessage(e, 'Could not mark as paid.'),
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
            onClick={() => setPayDialogOpen(true)}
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

      {/* Pay Now confirmation dialog */}
      <Dialog
        open={payDialogOpen}
        onOpenChange={(o) => {
          if (!o) {
            setPayDialogOpen(false)
            setPayReference('')
            setPayNotes('')
          }
        }}
      >
        <DialogContent className="max-w-md !p-0 overflow-hidden">
          <DialogHeader>
            <DialogTitle>Confirm Payment</DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-2 space-y-4">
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
                Notes <span className="text-gray-400 text-xs">(optional)</span>
              </label>
              <Textarea
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="Anything to log about this payment..."
                rows={3}
              />
            </div>

            <p className="text-xs text-gray-500">
              This marks the voucher as paid. It cannot be undone from this screen.
            </p>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPayDialogOpen(false)
                setPayReference('')
                setPayNotes('')
              }}
              disabled={paying}
            >
              Cancel
            </Button>
            <Button
              onClick={handlePay}
              loading={paying}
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
                  Confirm Payment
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
