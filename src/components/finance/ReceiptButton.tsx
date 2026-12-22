'use client'

/** Issue (or fetch the already issued) receipt for a sale or a customer payment, and open it. */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, ReceiptText } from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'

export function ReceiptButton({ saleEntry, payment, compact = false }: { saleEntry?: number; payment?: number; compact?: boolean }) {
  const router = useRouter()
  const { addToast } = useToast()
  const [busy, setBusy] = useState(false)
  const open = async () => {
    setBusy(true)
    try {
      const r = await api.post<{ id: number }>('receipts/issue/', saleEntry ? { sale_entry: saleEntry } : { payment })
      router.push(`/receipts/${(r as any).id}`)
    } catch (e) {
      addToast({ type: 'error', title: 'No receipt', message: extractErrorMessage(e) })
    } finally { setBusy(false) }
  }
  return compact ? (
    <button type="button" onClick={open} disabled={busy} title="Receipt for the customer"
            className="p-1.5 text-gray-400 hover:text-[#780E20] hover:bg-[#780E20]/5 rounded-lg transition-colors cursor-pointer disabled:opacity-50">
      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ReceiptText className="w-3.5 h-3.5" />}
    </button>
  ) : (
    <button type="button" onClick={open} disabled={busy}
            className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs font-medium text-gray-700 hover:border-[#780E20] hover:text-[#780E20] disabled:opacity-50">
      {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <ReceiptText className="w-3 h-3" />} Receipt
    </button>
  )
}
