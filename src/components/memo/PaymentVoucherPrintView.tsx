'use client'

import Image from 'next/image'
import { formatCurrency } from '@/lib/utils'

// ── Types ────────────────────────────────────────────────────────────────────

interface VoucherItem {
  invoice_number?: string
  description: string
  unit_price: number | string
  amount_naira: number | string
  amount_kobo: number | string
}

interface PaymentVoucherPrintData {
  id: number
  voucher_number: string
  date: string
  payee_name: string
  amount: number | string
  description: string
  payment_method: string
  items?: VoucherItem[]
  prepared_by_name?: string | null
  checked_by_name?: string | null
  approved_by_name?: string | null
  prepared_at?: string | null
  checked_at?: string | null
  approved_at?: string | null
  created_at: string
  created_by_name?: string | null
}

interface Props {
  voucher: PaymentVoucherPrintData
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const fmtDate = (iso?: string | null) => {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const convertToWords = (amount: number): string => {
  // Simple implementation - you might want to use a library for this
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']

  if (amount === 0) return 'Zero Naira Only'

  const num = Math.floor(amount)
  let words = ''

  if (num >= 1000000) {
    const millions = Math.floor(num / 1000000)
    words += convertToWords(millions) + ' Million '
    return words + convertToWords(num % 1000000)
  }

  if (num >= 1000) {
    const thousands = Math.floor(num / 1000)
    words += convertToWords(thousands) + ' Thousand '
    return words + convertToWords(num % 1000)
  }

  if (num >= 100) {
    words += ones[Math.floor(num / 100)] + ' Hundred '
    return words + convertToWords(num % 100)
  }

  if (num >= 20) {
    words += tens[Math.floor(num / 10)] + ' '
    return words + ones[num % 10] + ' Naira Only'
  }

  if (num >= 10) {
    return teens[num - 10] + ' Naira Only'
  }

  return ones[num] + ' Naira Only'
}

// ── Component ────────────────────────────────────────────────────────────────

export function PaymentVoucherPrintView({ voucher }: Props) {
  const totalAmount = Number(voucher.amount || 0)
  const amountInWords = convertToWords(totalAmount)
  const items = voucher.items || []

  return (
    <div className="bg-white max-w-[210mm] mx-auto text-gray-900 font-sans leading-relaxed">
      <article className="p-10 border-2 border-gray-900 print:border print:p-[15mm]">
        {/* Header */}
        <header className="flex items-start justify-between mb-6 pb-4 border-b-2 border-gray-900">
          <div className="flex items-start gap-3">
            <div className="w-20 h-20 flex items-center justify-center overflow-hidden">
              <Image
                src="/bayscom-logo.jpg"
                alt="Bayscom Energy"
                width={80}
                height={80}
                className="object-contain w-full h-full"
              />
            </div>
          </div>

          <div className="text-center flex-1">
            <div className="inline-block border-4 border-amber-600 rounded-2xl px-8 py-2 bg-amber-50">
              <span className="text-4xl font-bold text-amber-600 tracking-wider">CASH</span>
            </div>
          </div>

          <div className="text-right text-sm leading-tight">
            <p className="font-semibold">T.O.S. Benson Crescent,</p>
            <p>Utako District Abuja FCT, Nigeria.</p>
            <p className="mt-1">Tel: 0813 790 0018, 0816 941 0758,</p>
            <p>0908 125 7948</p>
          </div>
        </header>

        {/* Date and Number */}
        <div className="flex justify-between mb-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-bold">DATED:</span>
            <span className="border-b border-gray-400 inline-block min-w-[200px]">
              {fmtDate(voucher.created_at)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold">No</span>
            <span className="border-b border-gray-400 inline-block min-w-[200px] text-right">
              {voucher.voucher_number}
            </span>
          </div>
        </div>

        {/* Director heading */}
        <h2 className="font-bold italic mb-4 text-base">
          THE DIRECTOR OF FINANCE AND ACCOUNTS
        </h2>

        {/* Payment request */}
        <div className="mb-4 text-sm">
          <div className="flex items-start gap-2 mb-2">
            <span className="font-bold italic whitespace-nowrap">Please pay the sum of N</span>
            <span className="border-b border-gray-400 flex-1 min-h-[24px] font-semibold">
              {amountInWords}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="border-b border-gray-400 flex-1 min-h-[24px]"></span>
            <span className="font-bold italic whitespace-nowrap">to Messrs/Mr/ Mrs/Miss</span>
            <span className="border-b border-gray-400 flex-1 min-h-[24px] font-semibold">
              {voucher.payee_name}
            </span>
          </div>
        </div>

        <div className="border-b border-gray-400 mb-6"></div>

        {/* Items Table */}
        <table className="w-full border-collapse border-2 border-gray-900 mb-8 text-sm">
          <thead>
            <tr className="border-b-2 border-gray-900">
              <th className="border-r-2 border-gray-900 px-2 py-2 text-center font-bold w-24">
                INVOICE NO.
              </th>
              <th className="border-r-2 border-gray-900 px-2 py-2 text-center font-bold">
                DESCRIPTION OF ITEMS
              </th>
              <th className="border-r-2 border-gray-900 px-2 py-2 text-center font-bold w-28">
                UNIT PRICE
              </th>
              <th className="px-2 py-2 text-center font-bold w-32">
                <div>AMOUNT</div>
                <div className="grid grid-cols-2 gap-1 mt-1">
                  <span className="border-r border-gray-900">N</span>
                  <span>K</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.length > 0 ? (
              items.map((item, idx) => {
                const naira = Math.floor(Number(item.amount_naira || 0))
                const kobo = Math.round((Number(item.amount_naira || 0) - naira) * 100)
                return (
                  <tr key={idx} className="border-t-2 border-gray-900">
                    <td className="border-r-2 border-gray-900 px-2 py-2 text-center">
                      {item.invoice_number || ''}
                    </td>
                    <td className="border-r-2 border-gray-900 px-2 py-2">
                      {item.description}
                    </td>
                    <td className="border-r-2 border-gray-900 px-2 py-2 text-right">
                      {formatCurrency(Number(item.unit_price || 0))}
                    </td>
                    <td className="px-2 py-2">
                      <div className="grid grid-cols-2 gap-1">
                        <span className="text-right border-r border-gray-900 pr-1">
                          {naira.toLocaleString('en-NG')}
                        </span>
                        <span className="text-right">{kobo.toString().padStart(2, '0')}</span>
                      </div>
                    </td>
                  </tr>
                )
              })
            ) : (
              // Empty rows when no items
              [...Array(7)].map((_, idx) => (
                <tr key={idx} className="border-t-2 border-gray-900">
                  <td className="border-r-2 border-gray-900 px-2 py-8"></td>
                  <td className="border-r-2 border-gray-900 px-2 py-8">
                    {idx === 0 && voucher.description}
                  </td>
                  <td className="border-r-2 border-gray-900 px-2 py-8"></td>
                  <td className="px-2 py-8"></td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Approval Section */}
        <div className="grid grid-cols-3 gap-8 mb-8 text-sm">
          <div>
            <p className="font-bold mb-2">PREPARED BY</p>
            <div className="border-b border-gray-400 h-8 mb-1"></div>
            <p className="text-xs text-gray-600">
              {voucher.prepared_by_name || voucher.created_by_name || ''}
            </p>
            <div className="flex items-center gap-2 mt-3">
              <span className="font-bold">Date:</span>
              <span className="border-b border-gray-400 flex-1">
                {fmtDate(voucher.prepared_at || voucher.created_at)}
              </span>
            </div>
          </div>

          <div>
            <p className="font-bold mb-2">CHECKED BY</p>
            <div className="border-b border-gray-400 h-8 mb-1"></div>
            <p className="text-xs text-gray-600">{voucher.checked_by_name || ''}</p>
            <div className="flex items-center gap-2 mt-3">
              <span className="font-bold">Date:</span>
              <span className="border-b border-gray-400 flex-1">
                {fmtDate(voucher.checked_at)}
              </span>
            </div>
          </div>

          <div>
            <p className="font-bold mb-2">APPROVED BY</p>
            <div className="border-b border-gray-400 h-8 mb-1"></div>
            <p className="text-xs text-gray-600">{voucher.approved_by_name || ''}</p>
            <div className="flex items-center gap-2 mt-3">
              <span className="font-bold">Date:</span>
              <span className="border-b border-gray-400 flex-1">
                {fmtDate(voucher.approved_at)}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="grid grid-cols-2 gap-8">
          {/* Accounting Table */}
          <div>
            <table className="w-full border-2 border-gray-900 text-sm">
              <thead>
                <tr className="border-b-2 border-gray-900">
                  <th className="border-r-2 border-gray-900 px-2 py-2 font-bold">CODE</th>
                  <th className="border-r-2 border-gray-900 px-2 py-2 font-bold">DEBIT</th>
                  <th className="px-2 py-2 font-bold">CREDIT</th>
                </tr>
              </thead>
              <tbody>
                {[...Array(5)].map((_, idx) => (
                  <tr key={idx} className="border-t-2 border-gray-900">
                    <td className="border-r-2 border-gray-900 px-2 py-3"></td>
                    <td className="border-r-2 border-gray-900 px-2 py-3"></td>
                    <td className="px-2 py-3"></td>
                  </tr>
                ))}
                <tr className="border-t-2 border-gray-900 font-bold">
                  <td className="border-r-2 border-gray-900 px-2 py-2">TOTAL</td>
                  <td className="border-r-2 border-gray-900 px-2 py-2"></td>
                  <td className="px-2 py-2"></td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Received By Section */}
          <div className="text-sm">
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold">RECEIVED BY:</span>
                <span className="border-b border-gray-400 flex-1"></span>
              </div>
              <p className="text-right text-xs text-gray-500 mr-2">Name</p>
            </div>

            <div className="mb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold">SIGNATURE:</span>
                <span className="border-b border-gray-400 flex-1"></span>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold">DATE:</span>
                <span className="border-b border-gray-400 flex-1"></span>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}
