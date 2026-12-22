'use client'

/** Open the printable tax invoice of a sale (registered with NRS or not yet). */
import Link from 'next/link'
import { FileText } from 'lucide-react'

export function InvoiceButton({ saleEntry, compact = false }: { saleEntry: number; compact?: boolean }) {
  const href = `/tax-invoice?source_type=sale&source_id=${saleEntry}`
  return compact ? (
    <Link href={href} title="Tax invoice for the customer"
          className="p-1.5 text-gray-400 hover:text-[#780E20] hover:bg-[#780E20]/5 rounded-lg transition-colors">
      <FileText className="w-3.5 h-3.5" />
    </Link>
  ) : (
    <Link href={href} className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs font-medium text-gray-700 hover:border-[#780E20] hover:text-[#780E20]">
      <FileText className="w-3 h-3" /> Invoice
    </Link>
  )
}
