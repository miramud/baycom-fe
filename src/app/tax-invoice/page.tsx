'use client'

/** Print a tax invoice or credit note: ?source_type=sale&source_id=…, ?source_type=haulage_invoice&source_id=…, or ?einvoice=… */
import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { ArrowLeft, Download, Loader2, Mail, Printer } from 'lucide-react'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { downloadAuthenticatedFile } from '@/lib/openAuthenticatedFile'
import { useToast } from '@/components/ui/Toast'
import { TaxInvoicePrintView, type TaxDoc } from '@/components/finance/TaxInvoicePrintView'

function TaxInvoice() {
  const router = useRouter()
  const p = useSearchParams()
  const params = p.get('einvoice') ? { einvoice: p.get('einvoice') } : { source_type: p.get('source_type'), source_id: p.get('source_id') }
  const { data, isLoading, error } = useQuery<TaxDoc>({ queryKey: ['tax-doc', params], queryFn: () => api.get('einvoicing/document/', params) })
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState<'pdf' | 'email' | null>(null)
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString()

  // Owner, 2026-12-22: download it, and email it to the officer, their manager and finance.
  const download = async () => {
    setBusy('pdf')
    try {
      await downloadAuthenticatedFile(`einvoicing/document/pdf/?${query}`, `Tax-invoice_${data?.number || ''}.pdf`)
    } catch (e) {
      addToast({ type: 'error', title: 'Could not download', message: extractErrorMessage(e) })
    } finally { setBusy(null) }
  }
  const email = async () => {
    setBusy('email')
    try {
      const r = await api.post<{ sent: number; recipients: { name: string; why: string }[] }>('einvoicing/document/email/', params)
      addToast({ type: 'success', title: `Emailed to ${r.sent} ${r.sent === 1 ? 'person' : 'people'}`,
        message: r.recipients.map(p => `${p.name} (${p.why})`).join(', ') })
      queryClient.invalidateQueries({ queryKey: ['tax-doc'] })
    } catch (e) {
      addToast({ type: 'error', title: 'Could not email the invoice', message: extractErrorMessage(e) })
    } finally { setBusy(null) }
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-4 h-4" /> Back</button>
        {data && (
          <div className="flex items-center gap-3">
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${data.irn ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>{data.status_label}</span>
            <Button variant="outline" onClick={email} disabled={busy !== null}>
              {busy === 'email' ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mail className="w-4 h-4 mr-2" />}Email invoice
            </Button>
            <Button variant="outline" onClick={download} disabled={busy !== null}>
              {busy === 'pdf' ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}Download PDF
            </Button>
            <Button onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" />Print</Button>
          </div>
        )}
      </div>
      {isLoading ? <div className="py-24 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
        : error ? <p className="py-24 text-center text-sm text-red-600">{extractErrorMessage(error)}</p>
        : data && <>
          {data.emails?.length ? (
            <p className="text-xs text-gray-500 print:hidden">
              {data.emails.map((e, i) => (
                <span key={i} className="block">
                  {e.sent ? `Emailed${e.automatic ? ' automatically' : e.by ? ` by ${e.by}` : ''} on ${new Date(e.at).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} to ${e.recipients.map(p => `${p.name} (${p.why})`).join(', ')}`
                    : `Not emailed: ${e.error}`}
                </span>
              ))}
            </p>
          ) : null}
          <TaxInvoicePrintView doc={data} />
        </>}
    </div>
  )
}

export default function TaxInvoicePage() {
  return <AppLayout><Suspense><TaxInvoice /></Suspense></AppLayout>
}
