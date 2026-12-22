'use client'

/** A customer receipt, laid out as Bayscom's own invoices are (the Wave layout), so the two read as a set. */
import { BrandLogo } from '@/components/brand/BrandLogo'
import { amountInWords } from '@/lib/amountInWords'
import { NrsBlock } from '@/components/finance/TaxInvoicePrintView'

export interface ReceiptData {
  id: number; receipt_number: string; customer_name: string; business_unit_name: string | null
  paid_on: string; amount: number | string; method: string; reference: string; being: string
  balance_after: number | string | null; is_void: boolean; void_reason: string
  issued_at: string; issued_by_name: string | null
  sale_entry?: number | null
  nrs?: { number: string; status: string; irn: string; qr_svg: string; vat: number | string | null } | null
}

const longDate = (iso?: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''
const naira = (v: number | string) => `₦${Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** "Customer settlement. Settles: sale of 21 Sep 2026 ₦400,000.00; …" → a heading and one row per item settled. */
function rows(being: string): { head: string; items: string[]; tail: string[] } {
  const [head, ...rest] = being.split('. ')
  const settles = rest.find(r => r.startsWith('Settles: '))
  const tail = rest.filter(r => !r.startsWith('Settles: '))
  return { head, items: settles ? settles.slice('Settles: '.length).split('; ') : [], tail }
}

export function ReceiptPrintView({ receipt }: { receipt: ReceiptData }) {
  const amount = Number(receipt.amount)
  const r = rows(receipt.being)
  return (
    <div className="bg-white max-w-[210mm] mx-auto text-gray-900 relative shadow-sm print:shadow-none">
      {receipt.is_void && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <span className="text-8xl font-black text-red-600/20 -rotate-12 tracking-widest">VOID</span>
        </div>
      )}
      <article className="pt-10 pb-12 print:pt-[12mm]">
        {/* Letterhead */}
        <header className="flex items-start justify-between px-10 pb-6 border-b border-gray-200">
          <div className="flex items-end gap-1">
            <BrandLogo className="h-16 shrink-0" />
            <span className="text-[8px] text-gray-600 mb-1">Ltd. RC:1053500</span>
          </div>
          <div className="text-right text-[13px] leading-snug">
            <p className="text-4xl font-light tracking-wide mb-4">RECEIPT</p>
            <p className="font-bold">BAYSCOM ENERGY LIMITED</p>
            <p>45 T.O.S. Benson Crescent</p>
            <p>Abuja, Federal Capital Territory 900108</p>
            <p>Nigeria</p>
            <p className="mt-3">Phone: +2348059966424</p>
            <p>Mobile: +2348033973966</p>
            <p>WWW.BAYSCOMENERGY.COM</p>
          </div>
        </header>

        {/* Received from / receipt facts */}
        <div className="flex justify-between gap-8 px-10 py-6 text-[13px]">
          <div>
            <p className="text-gray-500">RECEIVED FROM</p>
            <p className="font-bold uppercase">{receipt.customer_name}</p>
            {receipt.nrs?.irn && (
              <div className="mt-4 max-w-sm">
                <p className="text-[11px] text-gray-500 mb-1">For tax invoice {receipt.nrs.number}</p>
                <NrsBlock irn={receipt.nrs.irn} qr={receipt.nrs.qr_svg} status={receipt.nrs.status} compact />
              </div>
            )}
          </div>
          <table className="text-[13px] self-start">
            <tbody>
              <tr><td className="font-bold text-right pr-3 py-0.5">Receipt Number:</td><td>{receipt.receipt_number}</td></tr>
              <tr><td className="font-bold text-right pr-3 py-0.5">Payment Date:</td><td>{longDate(receipt.paid_on)}</td></tr>
              <tr><td className="font-bold text-right pr-3 py-0.5">Paid By:</td><td>{receipt.method}</td></tr>
              {receipt.reference && <tr><td className="font-bold text-right pr-3 py-0.5">Reference:</td><td>{receipt.reference}</td></tr>}
              <tr className="bg-gray-100"><td className="font-bold text-right pr-3 py-1 pl-3">Amount Received (NGN):</td>
                <td className="font-bold pr-3">{naira(amount)}</td></tr>
            </tbody>
          </table>
        </div>

        {/* What it was for */}
        <table className="w-full text-[13px]">
          <thead>
            <tr className="bg-[#DE8A3C] text-white">
              <th className="text-left font-bold pl-10 pr-3 py-2.5">Description</th>
              <th className="text-right font-bold pl-3 pr-10 py-2.5 w-40">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-200 align-top">
              <td className="pl-10 pr-3 py-3">
                <p className="font-bold uppercase">{r.head}</p>
                {r.items.length > 0 && <p className="uppercase">BEING PAYMENT FOR:</p>}
                {r.items.map(i => <p key={i} className="uppercase">{i}</p>)}
                {r.tail.map(t => <p key={t} className="text-[12px] text-gray-600 mt-1">{t}</p>)}
              </td>
              <td className="text-right pl-3 pr-10 py-3 tabular-nums">{naira(amount)}</td>
            </tr>
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end px-10 pt-5 text-[13px]">
          <table className="min-w-[320px]">
            <tbody>
              {receipt.nrs?.irn && Number(receipt.nrs.vat || 0) > 0 && (
                <tr><td className="text-right pr-8 pb-1 text-gray-600">VAT included in the sale:</td>
                  <td className="text-right pb-1 tabular-nums text-gray-600">{naira(receipt.nrs.vat as number)}</td></tr>
              )}
              <tr className="border-b-2 border-gray-200"><td className="font-bold text-right pr-8 pb-3">Amount Received (NGN):</td>
                <td className="font-bold text-right pb-3 tabular-nums">{naira(amount)}</td></tr>
              {receipt.balance_after !== null && (
                <tr><td className="text-right pr-8 pt-3">Balance on the account:</td>
                  <td className="text-right pt-3 tabular-nums">{naira(receipt.balance_after)}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="px-10 pt-4 text-[12px] text-gray-600"><span className="font-semibold">Amount in words:</span> {amountInWords(amount)}</p>

        {/* Notes */}
        <div className="px-10 pt-10 text-[13px] text-gray-700">
          <p className="font-bold">Notes / Terms</p>
          <p>Received with thanks.</p>
          {receipt.balance_after !== null && <p>The balance is as at {longDate(receipt.issued_at)}.</p>}
        </div>

        <div className="grid grid-cols-2 gap-12 px-10 pt-12 text-[13px]">
          <div>
            <div className="border-b border-gray-400 h-8 mb-1"></div>
            <p className="font-bold">Received by</p>
            <p className="text-gray-600">{receipt.issued_by_name || ''}{receipt.business_unit_name ? `, ${receipt.business_unit_name}` : ''}</p>
          </div>
          <div>
            <div className="border-b border-gray-400 h-8 mb-1"></div>
            <p className="font-bold">For: Bayscom Energy Limited</p>
            <p className="text-gray-600">Authorised signature</p>
          </div>
        </div>
        {receipt.is_void && <p className="px-10 mt-6 text-sm text-red-700 font-semibold">Void: {receipt.void_reason}</p>}
      </article>
    </div>
  )
}
