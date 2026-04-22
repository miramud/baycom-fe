'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { useApiDetail } from '@/hooks/useApiQuery'
import { PaymentVoucherDocumentView } from '@/components/memo/PaymentVoucherDocumentView'
import { PaymentVoucherPrintView } from '@/components/memo/PaymentVoucherPrintView'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { ArrowLeft, Loader2, CreditCard, Printer, Download } from 'lucide-react'

interface PaymentVoucherDetail {
  id: number
  voucher_number: string
  memo: number
  memo_number: string | null
  memo_title: string | null
  memo_reviewed_by_name: string | null
  memo_reviewed_at: string | null
  memo_approved_by_name: string | null
  memo_approved_at: string | null
  supplier: number | null
  supplier_name: string | null
  business_unit: number | null
  business_unit_name: string | null
  payee_name: string
  amount: string | number
  payment_method: string
  bank_name: string
  bank_account_number: string
  bank_account_name: string
  description: string
  notes: string
  payment_reference: string
  status: string
  paid_by: number | null
  paid_by_name: string | null
  paid_at: string | null
  created_at: string
  created_by_name: string | null
}

export default function PaymentVoucherDetailPage() {
  const params = useParams()
  const router = useRouter()
  const voucherId = params.id as string
  const [showPrintView, setShowPrintView] = useState(false)

  const { data: voucher, isLoading, refetch } = useApiDetail<PaymentVoucherDetail>(
    `voucher-${voucherId}`,
    `payment-vouchers/${voucherId}/`,
    !!voucherId,
  )

  const handlePrint = () => {
    setShowPrintView(true)
    setTimeout(() => {
      window.print()
    }, 100)
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading voucher…</span>
        </div>
      </AppLayout>
    )
  }

  if (!voucher) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-32 text-gray-500">
          <CreditCard className="w-12 h-12 mb-3 text-gray-300" />
          <p className="text-lg font-medium">Voucher not found</p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => router.push('/procurement/payment-vouchers')}
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Vouchers
          </Button>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button
          variant="outline"
          onClick={() => router.push('/procurement/payment-vouchers')}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Vouchers
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handlePrint}
            className="flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Print
          </Button>
        </div>
      </div>

      {/* PDF View */}
      <PaymentVoucherPrintView
        voucher={{
          id: voucher.id,
          voucher_number: voucher.voucher_number,
          date: voucher.created_at,
          payee_name: voucher.payee_name,
          amount: voucher.amount,
          description: voucher.description,
          payment_method: voucher.payment_method,
          created_at: voucher.created_at,
          created_by_name: voucher.created_by_name,
          prepared_by_name: voucher.created_by_name,
          checked_by_name: voucher.memo_reviewed_by_name,
          approved_by_name: voucher.memo_approved_by_name,
          prepared_at: voucher.created_at,
          checked_at: voucher.memo_reviewed_at,
          approved_at: voucher.memo_approved_at,
        }}
      />
    </AppLayout>
  )
}
