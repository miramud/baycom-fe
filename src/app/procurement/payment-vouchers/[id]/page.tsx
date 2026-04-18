'use client'

import { useParams, useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { useApiDetail } from '@/hooks/useApiQuery'
import { PaymentVoucherDocumentView } from '@/components/memo/PaymentVoucherDocumentView'
import { ArrowLeft, Loader2, CreditCard } from 'lucide-react'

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

  const { data: voucher, isLoading, refetch } = useApiDetail<PaymentVoucherDetail>(
    `voucher-${voucherId}`,
    `payment-vouchers/${voucherId}/`,
    !!voucherId,
  )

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
      <PaymentVoucherDocumentView
        voucher={voucher as any}
        memo={{
          memo_number: voucher.memo_number ?? `#${voucher.memo}`,
          title: voucher.memo_title ?? undefined,
          reviewed_by_name: voucher.memo_reviewed_by_name,
          reviewed_at: voucher.memo_reviewed_at ?? undefined,
          approved_by_name: voucher.memo_approved_by_name,
          approved_at: voucher.memo_approved_at ?? undefined,
          business_unit_name: voucher.business_unit_name,
        }}
        onPaid={() => refetch()}
        onBack={() => router.push('/procurement/payment-vouchers')}
      />
    </AppLayout>
  )
}
