'use client'

import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { ReceiptPrintView, type ReceiptData } from '@/components/finance/ReceiptPrintView'
import api from '@/lib/api-client'
import { ArrowLeft, Loader2, Printer } from 'lucide-react'

export default function ReceiptPage() {
  const { id } = useParams()
  const router = useRouter()
  const { data, isLoading } = useQuery<ReceiptData>({ queryKey: ['receipt', id], queryFn: () => api.get(`receipts/${id}/`) })
  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between print:hidden">
          <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-4 h-4" /> Back</button>
          {data && !data.is_void && <Button onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" />Print or save as PDF</Button>}
        </div>
        {isLoading || !data ? <div className="py-24 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
          : <ReceiptPrintView receipt={data} />}
      </div>
    </AppLayout>
  )
}
