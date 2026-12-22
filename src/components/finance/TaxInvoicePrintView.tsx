'use client'

/**
 * The tax invoice (or credit note) Bayscom hands a buyer, in the same layout as its invoices:
 * seller and buyer with their TINs, each line with its net, VAT and total, the VAT by rate, and the
 * NRS block — the QR code and IRN the buyer needs to claim its VAT — once NRS has cleared it.
 */
import { BrandLogo } from '@/components/brand/BrandLogo'
import { amountInWords } from '@/lib/amountInWords'

export interface TaxLine { item: string; name: string; description: string; classification_code: string; vat_category: string
  vat_rate: string; unit: string; quantity: string; unit_price: string; net: string; vat: string; gross: string }
export interface TaxDoc {
  id: number | null; number: string; kind: 'invoice' | 'credit_note'; channel: 'b2b' | 'b2c'; source_type: string; source_id: number
  issue_date: string; business_unit: string | null
  seller: { name: string; tin: string; rc_number: string; street: string; city: string; state: string; postal_code: string; phone: string; email: string }
  buyer: { name: string; tin: string; address: string; phone: string; email: string }
  lines: TaxLine[]; subtotal: number | string; vat: number | string; total: number | string
  vat_summary: { label: string; net: number | string; vat: number | string }[]
  registered: boolean; status: string; status_label: string; irn: string; csid: string; cleared_at: string | null; qr_svg: string
  corrects: { number: string; irn: string; issue_date: string } | null; reason: string
  emails?: { at: string; sent: number; automatic: boolean; error: string; by: string; recipients: { name: string; email: string; why: string }[] }[]
}

const longDate = (iso?: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''
export const naira = (v: number | string) => `₦${Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const qty = (v: string) => Number(v).toLocaleString('en-NG', { maximumFractionDigits: 3 })

/** The NRS block: QR, IRN and the clearance, or a plain note that the document is not registered yet. */
export function NrsBlock({ irn, qr, clearedAt, status, compact = false }: { irn: string; qr: string; clearedAt?: string | null; status: string; compact?: boolean }) {
  if (!irn) {
    return (
      <div className="rounded-md border border-dashed border-gray-300 px-3 py-2 text-[11px] text-gray-500 print:hidden">
        {status === 'not_registered' ? 'Not registered with NRS: no IRN or QR code yet.' : 'Waiting for NRS clearance: the IRN and QR code appear here once cleared.'}
      </div>
    )
  }
  return (
    <div className={`flex items-center gap-3 rounded-md border border-[#164E20]/30 bg-[#164E20]/[0.03] ${compact ? 'p-2' : 'p-3'}`}>
      {qr && <img src={qr} alt="NRS e-invoice QR code" className={compact ? 'h-20 w-20' : 'h-28 w-28'} />}
      <div className="text-[11px] leading-snug">
        <p className="font-bold text-[#164E20] tracking-wide">NRS E-INVOICE · CLEARED</p>
        <p className="mt-1 text-gray-500">IRN</p>
        <p className="font-mono text-[11px] text-gray-900 break-all">{irn}</p>
        {clearedAt && <p className="mt-1 text-gray-500">Cleared {longDate(clearedAt)}</p>}
        <p className="mt-1 text-gray-500">Scan to verify with the Nigeria Revenue Service.</p>
      </div>
    </div>
  )
}

export function TaxInvoicePrintView({ doc }: { doc: TaxDoc }) {
  const credit = doc.kind === 'credit_note'
  const total = Number(doc.total)
  const s = doc.seller
  return (
    <div className="bg-white max-w-[210mm] mx-auto text-gray-900 shadow-sm print:shadow-none">
      <article className="pt-10 pb-12 print:pt-[12mm]">
        {/* Letterhead */}
        <header className="flex items-start justify-between px-10 pb-6 border-b border-gray-200">
          <div>
            <div className="flex items-end gap-1">
              <BrandLogo className="h-16 shrink-0" />
              <span className="text-[8px] text-gray-600 mb-1">Ltd. RC:{s.rc_number || '1053500'}</span>
            </div>
            {doc.business_unit && <p className="mt-3 text-[11px] uppercase tracking-wider text-gray-500">{doc.business_unit}</p>}
          </div>
          <div className="text-right text-[13px] leading-snug">
            <p className="text-4xl font-light tracking-wide mb-4">{credit ? 'CREDIT NOTE' : 'TAX INVOICE'}</p>
            <p className="font-bold">{s.name}</p>
            <p>{s.street}</p>
            <p>{s.city}, {s.state} {s.postal_code}</p>
            <p>Nigeria</p>
            <p className="mt-2"><span className="font-semibold">TIN:</span> {s.tin || '—'}</p>
            {s.phone && <p>Phone: {s.phone}</p>}
            <p>WWW.BAYSCOMENERGY.COM</p>
          </div>
        </header>

        {/* Buyer · document facts · NRS */}
        <div className="grid grid-cols-[1fr_auto] gap-8 px-10 py-6 text-[13px]">
          <div className="space-y-4">
            <div>
              <p className="text-gray-500">{credit ? 'CREDITED TO' : 'BILL TO'}</p>
              <p className="font-bold uppercase">{doc.buyer.name}</p>
              {doc.buyer.address && <p className="whitespace-pre-line uppercase">{doc.buyer.address}</p>}
              {doc.buyer.phone && <p>{doc.buyer.phone}</p>}
              <p className="mt-1"><span className="font-semibold">TIN:</span> {doc.buyer.tin || (doc.channel === 'b2c' ? 'Not applicable (sale to the public)' : '—')}</p>
            </div>
            <NrsBlock irn={doc.irn} qr={doc.qr_svg} clearedAt={doc.cleared_at} status={doc.status} />
          </div>
          <table className="text-[13px] self-start">
            <tbody>
              <tr><td className="font-bold text-right pr-3 py-0.5">{credit ? 'Credit Note' : 'Invoice'} Number:</td><td>{doc.number}</td></tr>
              <tr><td className="font-bold text-right pr-3 py-0.5">Date:</td><td>{longDate(doc.issue_date)}</td></tr>
              {credit && doc.corrects && <>
                <tr><td className="font-bold text-right pr-3 py-0.5">Corrects Invoice:</td><td>{doc.corrects.number}</td></tr>
                <tr><td className="font-bold text-right pr-3 py-0.5">Original IRN:</td><td className="font-mono text-[11px]">{doc.corrects.irn}</td></tr>
              </>}
              <tr className="bg-gray-100"><td className="font-bold text-right pr-3 py-1 pl-3">{credit ? 'Amount Credited' : 'Total'} (NGN):</td>
                <td className="font-bold pr-3">{naira(total)}</td></tr>
            </tbody>
          </table>
        </div>

        {/* Lines with their VAT */}
        <table className="w-full text-[13px]">
          <thead>
            <tr className="bg-[#DE8A3C] text-white">
              <th className="text-left font-bold pl-10 pr-3 py-2.5">Item</th>
              <th className="text-right font-bold px-2 py-2.5 w-24">Quantity</th>
              <th className="text-right font-bold px-2 py-2.5 w-28">Price (net)</th>
              <th className="text-right font-bold px-2 py-2.5 w-28">Net</th>
              <th className="text-right font-bold px-2 py-2.5 w-24">VAT</th>
              <th className="text-right font-bold pl-2 pr-10 py-2.5 w-32">Total</th>
            </tr>
          </thead>
          <tbody>
            {doc.lines.map((l, i) => (
              <tr key={i} className="border-b border-gray-200 align-top">
                <td className="pl-10 pr-3 py-3">
                  <p className="font-bold uppercase">{l.name}</p>
                  {!l.description.toLowerCase().startsWith(l.name.toLowerCase()) && <p className="uppercase text-[12px]">{l.description}</p>}
                  <p className="text-[11px] text-gray-500">
                    {l.classification_code && <>Code {l.classification_code} · </>}
                    {l.vat_category === 'standard' ? `VAT ${Number(l.vat_rate)}%` : l.vat_category === 'zero' ? 'Zero-rated' : l.vat_category === 'exempt' ? 'VAT exempt' : ''}
                  </p>
                </td>
                <td className="text-right px-2 py-3 tabular-nums">{qty(l.quantity)} {l.unit}</td>
                <td className="text-right px-2 py-3 tabular-nums">{naira(l.unit_price)}</td>
                <td className="text-right px-2 py-3 tabular-nums">{naira(l.net)}</td>
                <td className="text-right px-2 py-3 tabular-nums">{naira(l.vat)}</td>
                <td className="text-right pl-2 pr-10 py-3 tabular-nums font-medium">{naira(l.gross)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals and VAT by rate */}
        <div className="flex justify-end px-10 pt-5 text-[13px]">
          <table className="min-w-[340px]">
            <tbody>
              <tr><td className="text-right pr-8 py-1">Subtotal (excluding VAT):</td><td className="text-right py-1 tabular-nums">{naira(doc.subtotal)}</td></tr>
              {doc.vat_summary.map(v => (
                <tr key={v.label}><td className="text-right pr-8 py-1">{v.label} on {naira(v.net)}:</td><td className="text-right py-1 tabular-nums">{naira(v.vat)}</td></tr>
              ))}
              <tr className="border-t-2 border-gray-300"><td className="font-bold text-right pr-8 pt-3">{credit ? 'Total credited' : 'Total'} (NGN):</td>
                <td className="font-bold text-right pt-3 tabular-nums">{naira(total)}</td></tr>
            </tbody>
          </table>
        </div>
        <p className="px-10 pt-4 text-[12px] text-gray-600"><span className="font-semibold">Amount in words:</span> {amountInWords(total)}</p>

        <div className="px-10 pt-8 text-[12px] text-gray-600 space-y-1">
          {credit && doc.reason && <p><span className="font-semibold text-gray-700">Reason for credit:</span> {doc.reason}</p>}
          <p>This {credit ? 'credit note' : 'invoice'} is issued under the Nigeria Revenue Service e-invoicing scheme (MBS).
            {doc.irn ? ' Its IRN and QR code identify it with NRS.' : ''}</p>
          {!credit && <p>Please quote {doc.number} with your payment.</p>}
        </div>
      </article>
    </div>
  )
}
