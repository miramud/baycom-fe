'use client'

/** Print a tax invoice or credit note: ?source_type=sale&source_id=…, ?source_type=haulage_invoice&source_id=…, or ?einvoice=… */
import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { ArrowLeft, Loader2, Printer } from 'lucide-react'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { TaxInvoicePrintView, type TaxDoc } from '@/components/finance/TaxInvoicePrintView'

function TaxInvoice() {
  const router = useRouter()
  const p = useSearchParams()
  const params = p.get('einvoice') ? { einvoice: p.get('einvoice') } : { source_type: p.get('source_type'), source_id: p.get('source_id') }
  const { data, isLoading, error } = useQuery<TaxDoc>({ queryKey: ['tax-doc', params], queryFn: () => api.get('einvoicing/document/', params) })
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-4 h-4" /> Back</button>
        {data && (
          <div className="flex items-center gap-3">
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${data.irn ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>{data.status_label}</span>
            <Button onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" />Print or save as PDF</Button>
          </div>
        )}
      </div>
      {isLoading ? <div className="py-24 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
        : error ? <p className="py-24 text-center text-sm text-red-600">{extractErrorMessage(error)}</p>
        : data && <TaxInvoicePrintView doc={data} />}
    </div>
  )
}

export default function TaxInvoicePage() {
  return <AppLayout><Suspense><TaxInvoice /></Suspense></AppLayout>
}
