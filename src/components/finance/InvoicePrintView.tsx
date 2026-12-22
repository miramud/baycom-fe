'use client'

/** A client invoice laid out as Bayscom's own invoices are (the Wave layout accounts already send). */
import { BrandLogo } from '@/components/brand/BrandLogo'
import { amountInWords } from '@/lib/amountInWords'
import { NrsBlock, type TaxDoc } from '@/components/finance/TaxInvoicePrintView'

export interface InvoiceLineData {
  id: number; trip_number: string | null; date: string | null; description: string
  quantity: number | string; unit: string; rate: number | string; amount: number | string; paid: number | string
}
export interface InvoiceData {
  id: number; invoice_number: string; kind: string; kind_label: string; customer_name: string; bill_to_address?: string
  invoice_date: string; due_date: string; notes: string; pay_to?: string; is_void: boolean; void_reason: string
  total: number | string; paid: number | string; balance: number | string; status: string
  created_by_name: string | null; lines: InvoiceLineData[]
}

const longDate = (iso?: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''
const shortDate = (iso?: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
const naira = (v: number | string) => `₦${Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const price = (v: number | string) => `₦${Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`

/** "Haulage TRIP-x · AKD 981 YM · AGO, Lagos to Kano" → a bold item name and a BEING line, as on Bayscom's invoices. */
function itemText(l: InvoiceLineData, kind: string) {
  if (kind !== 'haulage') return { name: l.description.split(' · ')[0].toUpperCase(), being: l.description }
  const [, plate = '', what = '', ...rest] = l.description.split(' · ')
  const [product, route] = what.split(', ')
  const qty = `${Number(l.quantity).toLocaleString('en-NG')} ${l.unit === 't' ? 'TONNES' : 'LITRES'}`
  return {
    name: 'HAULAGE',
    being: `BEING HAULAGE OF ${qty} ${(product || '').toUpperCase()} FROM ${(route || '').toUpperCase().replace(' TO ', ' TO ')}`,
    detail: [l.trip_number, plate, shortDate(l.date), ...rest].filter(Boolean).join(' · '),
  }
}

/** ``tax``: the invoice's NRS e-invoice view (TINs, VAT, IRN and QR), when e-invoicing is set up. */
export function InvoicePrintView({ invoice, tax }: { invoice: InvoiceData; tax?: TaxDoc | null }) {
  const total = Number(invoice.total), paid = Number(invoice.paid), balance = Number(invoice.balance)
  return (
    <div className="bg-white max-w-[210mm] mx-auto text-gray-900 relative shadow-sm print:shadow-none">
      {invoice.is_void && (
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
            <p className="text-4xl font-light tracking-wide mb-4">{tax ? 'TAX INVOICE' : 'INVOICE'}</p>
            <p className="font-bold">BAYSCOM ENERGY LIMITED</p>
            <p>45 T.O.S. Benson Crescent</p>
            <p>Abuja, Federal Capital Territory 900108</p>
            <p>Nigeria</p>
            <p className="mt-3">Phone: +2348059966424</p>
            <p>Mobile: +2348033973966</p>
            <p>WWW.BAYSCOMENERGY.COM</p>
            {tax?.seller.tin && <p className="mt-1"><span className="font-semibold">TIN:</span> {tax.seller.tin}</p>}
          </div>
        </header>

        {/* Bill to / invoice facts */}
        <div className="flex justify-between gap-8 px-10 py-6 text-[13px]">
          <div>
            <p className="text-gray-500">BILL TO</p>
            <p className="font-bold uppercase">{invoice.customer_name}</p>
            {invoice.bill_to_address && <p className="whitespace-pre-line uppercase">{invoice.bill_to_address}</p>}
            {tax && <p className="mt-1"><span className="font-semibold">TIN:</span> {tax.buyer.tin || '—'}</p>}
            {tax && <div className="mt-4 max-w-sm"><NrsBlock irn={tax.irn} qr={tax.qr_svg} clearedAt={tax.cleared_at} status={tax.status} compact /></div>}
          </div>
          <table className="text-[13px] self-start">
            <tbody>
              <tr><td className="font-bold text-right pr-3 py-0.5">Invoice Number:</td><td>{invoice.invoice_number}</td></tr>
              <tr><td className="font-bold text-right pr-3 py-0.5">Invoice Date:</td><td>{longDate(invoice.invoice_date)}</td></tr>
              <tr><td className="font-bold text-right pr-3 py-0.5">Payment Due:</td><td>{longDate(invoice.due_date)}</td></tr>
              <tr className="bg-gray-100"><td className="font-bold text-right pr-3 py-1 pl-3">Amount Due (NGN):</td>
                <td className="font-bold pr-3">{naira(balance)}</td></tr>
            </tbody>
          </table>
        </div>

        {/* Items */}
        <table className="w-full text-[13px]">
          <thead>
            <tr className="bg-[#DE8A3C] text-white">
              <th className="text-left font-bold pl-10 pr-3 py-2.5">Items</th>
              <th className="text-center font-bold px-3 py-2.5 w-28">Quantity</th>
              <th className="text-right font-bold px-3 py-2.5 w-28">Price</th>
              <th className="text-right font-bold pl-3 pr-10 py-2.5 w-36">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map(l => {
              const t = itemText(l, invoice.kind)
              return (
                <tr key={l.id} className="border-b border-gray-200 align-top">
                  <td className="pl-10 pr-3 py-3">
                    <p className="font-bold">{t.name}</p>
                    <p className="uppercase">{t.being}</p>
                    {'detail' in t && t.detail && <p className="text-[11px] text-gray-500 mt-0.5">{t.detail}</p>}
                  </td>
                  <td className="text-center px-3 py-3 tabular-nums">{Number(l.quantity).toLocaleString('en-NG')}</td>
                  <td className="text-right px-3 py-3 tabular-nums">{price(l.rate)}</td>
                  <td className="text-right pl-3 pr-10 py-3 tabular-nums">{naira(l.amount)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end px-10 pt-5 text-[13px]">
          <table className="min-w-[300px]">
            <tbody>
              {tax && <>
                <tr><td className="text-right pr-8 py-1">Subtotal (excluding VAT):</td><td className="text-right tabular-nums">{naira(tax.subtotal)}</td></tr>
                {tax.vat_summary.map(v => (
                  <tr key={v.label}><td className="text-right pr-8 py-1">{v.label}:</td><td className="text-right tabular-nums">{naira(v.vat)}</td></tr>
                ))}
              </>}
              <tr><td className="font-bold text-right pr-8 py-1">Total{tax ? ' (including VAT)' : ''}:</td><td className="text-right tabular-nums">{naira(total)}</td></tr>
              {paid > 0 && <tr><td className="text-right pr-8 py-1">Paid:</td><td className="text-right tabular-nums">−{naira(paid)}</td></tr>}
              <tr className="border-t-2 border-gray-200"><td className="font-bold text-right pr-8 pt-3">Amount Due (NGN):</td>
                <td className="font-bold text-right pt-3 tabular-nums">{naira(balance)}</td></tr>
            </tbody>
          </table>
        </div>
        <p className="px-10 pt-4 text-[12px] text-gray-600"><span className="font-semibold">Amount in words:</span> {amountInWords(total)}</p>

        {/* Notes / Terms */}
        {(invoice.pay_to || invoice.notes) && (
          <div className="px-10 pt-10 text-[13px]">
            <p className="font-bold text-gray-700">Notes / Terms</p>
            {invoice.notes && <p className="text-gray-700 whitespace-pre-line">{invoice.notes}</p>}
            {invoice.pay_to && <>
              <p className="text-gray-700 mt-1">PAY TO</p>
              <p className="text-gray-700 whitespace-pre-line">{invoice.pay_to}</p>
            </>}
            <p className="text-gray-700 mt-2">Please quote invoice number {invoice.invoice_number} with your payment.</p>
          </div>
        )}
        {invoice.is_void && <p className="px-10 mt-6 text-sm text-red-700 font-semibold">Voided: {invoice.void_reason}</p>}
      </article>
    </div>
  )
}
