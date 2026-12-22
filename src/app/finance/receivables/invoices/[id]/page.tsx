'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { InvoicePrintView, type InvoiceData, type EInvoiceMark } from '@/components/finance/InvoicePrintView'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { ArrowLeft, Ban, Loader2, Printer } from 'lucide-react'

export default function InvoicePage() {
  const { id } = useParams()
  const qc = useQueryClient()
  const { addToast } = useToast()
  const { data, isLoading } = useQuery<InvoiceData>({ queryKey: ['invoice', id], queryFn: () => api.get(`invoices/${id}/`) })
  const { data: einv } = useQuery<{ einvoice: EInvoiceMark | null }>({
    queryKey: ['invoice-einvoice', id],
    queryFn: () => api.get('einvoicing/for-source/', { source_type: 'haulage_invoice', source_id: id }),
  })
  const [voiding, setVoiding] = useState(false)
  const [reason, setReason] = useState('')

  const voidIt = async () => {
    try {
      await api.post(`invoices/${id}/void/`, { reason })
      addToast({ type: 'success', title: 'Invoice voided', message: 'Its trips can go on a new invoice.' })
      setVoiding(false); setReason('')
      qc.invalidateQueries({ queryKey: ['invoice', id] }); qc.invalidateQueries({ queryKey: ['invoices'] })
    } catch (e) { addToast({ type: 'error', title: 'Not voided', message: extractErrorMessage(e) }) }
  }

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/finance/receivables/invoices" className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-4 h-4" /> Invoices</Link>
          {data && (
            <div className="flex gap-2">
              {!data.is_void && Number(data.paid) === 0 && (
                <Button variant="outline" onClick={() => setVoiding(true)}><Ban className="w-4 h-4 mr-2" />Void</Button>
              )}
              <Button onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" />Print or save as PDF</Button>
            </div>
          )}
        </div>
        {isLoading || !data ? <div className="py-24 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
          : <>
            {einv?.einvoice && einv.einvoice.status !== 'cleared' && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 print:hidden">
                NRS e-invoice: {einv.einvoice.status_label}. The IRN and QR code print here once NRS clears it (Finance → E-invoicing).
              </p>
            )}
            <InvoicePrintView invoice={data} einvoice={einv?.einvoice} />
          </>}
      </div>
      <Dialog open={voiding} onOpenChange={o => !o && setVoiding(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Void {data?.invoice_number}</DialogTitle>
            <DialogDescription>The invoice stays on record marked VOID and its trips can be billed again on a new invoice.</DialogDescription>
          </DialogHeader>
          <div className="px-7 pb-6">
            <Input value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason, e.g. wrong rate on one trip" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVoiding(false)}>Cancel</Button>
            <Button disabled={!reason.trim()} onClick={voidIt}>Void invoice</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
