'use client'

import Image from 'next/image'
import { formatCurrency } from '@/lib/utils'

// ── Types ────────────────────────────────────────────────────────────────────

interface MemoItem {
  id: number
  item: number | null
  item_name: string | null
  item_code?: string | null
  product: number | null
  product_name: string | null
  product_code?: string | null
  unit_of_measure?: string | null
  unit_of_measure_display?: string | null
  quantity: number | string
  unit_price: number | string
  total: number | string
}

interface PaymentVoucherRef {
  id: number
  voucher_number: string
  status: string
  payment_method?: string
  paid_at?: string | null
  bank_name?: string
  bank_account_number?: string
  bank_account_name?: string
  description?: string
  amount?: number | string
  created_by_name?: string | null
}

interface MemoDocumentData {
  id: number
  memo_number: string
  title: string
  description: string
  supplier_name?: string | null
  supplier_bank_name?: string | null
  supplier_bank_account_number?: string | null
  supplier_bank_account_name?: string | null
  business_unit_name?: string | null
  target_activity?: string | null
  total_amount: number | string
  status: string
  created_at: string
  submitted_at: string | null
  reviewed_at: string | null
  approved_at: string | null
  created_by_name?: string | null
  submitted_by_name?: string | null
  reviewed_by_name?: string | null
  approved_by_name?: string | null
  items: MemoItem[]
  payment_vouchers?: PaymentVoucherRef[]
  memo_type?: 'procurement' | 'expense' | 'activity'
  justification?: string
  related_trip?: string
  expense_lines?: { id: number; expense_type_name?: string; amount: string | number; description?: string }[]
  activity_title?: string
  activity_description?: string
  expected_start_date?: string | null
}

interface Props {
  memo: MemoDocumentData
  // Optional overrides for the document header
  company?: {
    name?: string
    tagline?: string
    address?: string
    email?: string
    phone?: string
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const fmtDateLong = (iso?: string | null) => {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

const fmtDateTimeLong = (iso?: string | null) => {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

const getItemName = (item: MemoItem) => item.item_name || item.product_name || '—'
const getItemCode = (item: MemoItem) => item.item_code || item.product_code || '—'

const formatActivityName = (s?: string | null) => {
  if (!s) return null
  return s
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

// ── Component ────────────────────────────────────────────────────────────────

export function MemoDocumentView({ memo, company }: Props) {
  const hasBody = !!memo.description?.trim()
  const c = {
    name: company?.name || 'BAYSCOM LIMITED',
    tagline: company?.tagline || 'Oil & Gas | Logistics | Marine Services',
    address: company?.address || 'Lagos, Nigeria',
    email: company?.email || 'info@bayscom.com',
    phone: company?.phone || '+234 800 000 0000',
  }

  const paidVoucher = (memo.payment_vouchers || []).find(v => v.status === 'paid')
  const reviewerDate = memo.reviewed_at || memo.approved_at
  const isApproved = memo.status === 'approved'
  const memoDate = memo.approved_at || memo.submitted_at || memo.created_at
  const deliveryLocation = memo.business_unit_name
    || formatActivityName(memo.target_activity)
    || 'To be assigned'

  return (
    <div className="bg-white max-w-[210mm] mx-auto text-gray-900 font-serif leading-relaxed">
      {/* ─────────────── PAGE 1 ─────────────── */}
      <article className="p-10 border border-gray-200 shadow-sm rounded-lg print:shadow-none print:border-0 print:p-[20mm]">
        {/* Header */}
        <header className="flex items-start justify-between gap-6 pb-4 border-b-2 border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-full flex items-center justify-center shrink-0 overflow-hidden bg-white">
              <Image
                src="/bayscom-logo.jpg"
                alt="Bayscom Energy"
                width={64}
                height={64}
                className="object-cover w-full h-full"
              />
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-2xl font-bold uppercase text-gray-900 tracking-wide">{c.name}</h2>
            <p className="text-xs text-gray-500 mt-0.5">{c.tagline}</p>
            <p className="text-xs text-gray-500">{c.address}</p>
          </div>
        </header>

        {/* Title */}
        <h1 className="text-center font-bold text-3xl tracking-widest mt-10 mb-8 uppercase">
          Internal Memo
        </h1>

        {/* TO / FROM / REF / DATE box */}
        <div className="border-2 border-gray-800">
          <div className="grid grid-cols-2 border-b-2 border-gray-800">
            <div className="p-3 border-r-2 border-gray-800">
              <strong className="uppercase tracking-wide">TO:</strong> MANAGING DIRECTOR
            </div>
            <div className="p-3 text-right">
              <strong className="uppercase tracking-wide">REF:</strong> {memo.memo_number}
            </div>
          </div>
          <div className="grid grid-cols-2">
            <div className="p-3 border-r-2 border-gray-800">
              <strong className="uppercase tracking-wide">FROM:</strong>{' '}
              {(memo.created_by_name || memo.submitted_by_name || 'Administrator').toUpperCase()}
            </div>
            <div className="p-3 text-right font-semibold">
              {fmtDateLong(memoDate)}
            </div>
          </div>
        </div>

        {/* Memo Title (subject) */}
        <h2 className="text-center font-bold text-lg tracking-wider mt-10 mb-6 underline underline-offset-4 uppercase">
          {memo.title || 'Procurement Request'}
        </h2>

        {/* The memo body: the writer's own words (what is needed, why, and the request) */}
        {hasBody && (
          <div className="mb-6 whitespace-pre-wrap text-[15px] leading-relaxed">{memo.description}</div>
        )}

        {(memo.memo_type ?? 'procurement') === 'procurement' ? (
          <>
        {/* Amount request paragraph */}
        {hasBody ? (
          <p className="mb-2 text-[15px] font-semibold">Payable to:</p>
        ) : (
          <p className="mb-4 text-[15px]">
            Kindly approve the release of the sum of{' '}
            <strong>₦{Number(memo.total_amount).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>{' '}
            only payable to:
          </p>
        )}

        {/* Supplier block */}
        <div className="ml-8 mb-6 space-y-1 text-[15px]">
          <p>
            <strong className="uppercase tracking-wide">Supplier:</strong>{' '}
            {(memo.supplier_name || 'N/A').toUpperCase()}
          </p>
          {(memo.supplier_bank_account_number || memo.supplier_bank_name) && (
            <p>
              <strong className="uppercase tracking-wide">Account Number:</strong>{' '}
              {memo.supplier_bank_account_number || 'N/A'}
              {memo.supplier_bank_name && ` - ${memo.supplier_bank_name}`}
            </p>
          )}
          <p>
            <strong className="uppercase tracking-wide">Delivery Location:</strong>{' '}
            {deliveryLocation.toUpperCase()}
          </p>
        </div>
          </>
        ) : memo.memo_type === 'expense' ? (
          <>
            {/* Expense approval: what the money is for, line by line */}
            {hasBody ? (
              <p className="mb-2 text-[15px] font-semibold">Breakdown:</p>
            ) : (
              <p className="mb-4 text-[15px]">
                Kindly approve the sum of <strong>₦{Number(memo.total_amount).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> only
                for {(memo.business_unit_name || 'the unit').toUpperCase()} as follows:
              </p>
            )}
            <table className="ml-8 mb-4 text-[15px]">
              <tbody>
                {(memo.expense_lines || []).map((l, i) => (
                  <tr key={l.id || i}>
                    <td className="pr-6">{i + 1}. {l.expense_type_name || 'Expense'}{l.description ? ` — ${l.description}` : ''}</td>
                    <td className="text-right font-semibold">₦{Number(l.amount).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {memo.related_trip && (
              <p className="ml-8 mb-2 text-[15px]"><strong className="uppercase tracking-wide">Related Trip:</strong> {memo.related_trip}</p>
            )}
            {memo.justification && (
              <p className="ml-8 mb-6 text-[15px] whitespace-pre-wrap"><strong className="uppercase tracking-wide">Justification:</strong> {memo.justification}</p>
            )}
          </>
        ) : (
          <>
            {/* Activity approval */}
            {!hasBody && (
              <p className="mb-4 text-[15px]">
                Kindly approve <strong>{memo.activity_title || memo.title}</strong> at an estimated cost
                of <strong>₦{Number(memo.total_amount).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>.
              </p>
            )}
            {memo.activity_description && (
              <p className="ml-8 mb-2 text-[15px] whitespace-pre-wrap">{memo.activity_description}</p>
            )}
            {memo.justification && (
              <p className="ml-8 mb-6 text-[15px] whitespace-pre-wrap"><strong className="uppercase tracking-wide">Justification:</strong> {memo.justification}</p>
            )}
          </>
        )}

        {/* Requested By */}
        <p className="mb-10 text-[15px]">
          <strong className="uppercase tracking-wide">Requested By:</strong>{' '}
          {(memo.created_by_name || memo.submitted_by_name || 'Administrator').toUpperCase()}
        </p>

        {/* Approval table — bayscom workflow: Review → Approval */}
        <div className="border-2 border-gray-800 mt-6">
          <div className="bg-green-50 text-center font-bold p-3 uppercase tracking-wide border-b-2 border-gray-800">
            Approval
          </div>
          <ApprovalRow
            label="Reviewed By:"
            completed={!!memo.reviewed_at}
            name={memo.reviewed_by_name}
            date={memo.reviewed_at}
            completedLabel="✓ REVIEWED"
          />
          <div className="border-t-2 border-gray-800" />
          <ApprovalRow
            label="Approved By:"
            completed={isApproved && !!memo.approved_at}
            name={memo.approved_by_name}
            date={memo.approved_at}
            completedLabel="✓ APPROVED"
          />
        </div>
      </article>

      {/* ─────────────── PAGE 2: ITEMS BREAKDOWN ─────────────── */}
      {memo.items && memo.items.length > 0 && (
        <article className="p-10 border border-gray-200 shadow-sm rounded-lg mt-6 print:shadow-none print:border-0 print:p-[20mm] print:break-before-page">
          {/* Page 2 header */}
          <header className="flex items-start justify-between gap-6 pb-3 border-b-2 border-gray-800">
            <div className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 overflow-hidden bg-white">
              <Image
                src="/bayscom-logo.jpg"
                alt="Bayscom Energy"
                width={56}
                height={56}
                className="object-cover w-full h-full"
              />
            </div>
            <div className="text-right text-sm">
              <p className="font-bold">REF: {memo.memo_number}</p>
              <p className="text-xs text-gray-500">Page 2 of 2 — Items Breakdown</p>
            </div>
          </header>

          <h2 className="text-center font-bold text-2xl tracking-widest mt-10 mb-6 uppercase">
            Procurement Items List
          </h2>

          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-800 px-3 py-2 text-center uppercase text-xs tracking-wide w-12">S/N</th>
                <th className="border border-gray-800 px-3 py-2 text-left uppercase text-xs tracking-wide">Product Description</th>
                <th className="border border-gray-800 px-3 py-2 text-left uppercase text-xs tracking-wide">Code</th>
                <th className="border border-gray-800 px-3 py-2 text-left uppercase text-xs tracking-wide">Unit</th>
                <th className="border border-gray-800 px-3 py-2 text-right uppercase text-xs tracking-wide">Qty</th>
                <th className="border border-gray-800 px-3 py-2 text-right uppercase text-xs tracking-wide">Unit Price</th>
                <th className="border border-gray-800 px-3 py-2 text-right uppercase text-xs tracking-wide">Total</th>
              </tr>
            </thead>
            <tbody>
              {memo.items.map((it, i) => (
                <tr key={it.id}>
                  <td className="border border-gray-800 px-3 py-2 text-center font-semibold">{i + 1}</td>
                  <td className="border border-gray-800 px-3 py-2">{getItemName(it)}</td>
                  <td className="border border-gray-800 px-3 py-2 text-sm">{getItemCode(it)}</td>
                  <td className="border border-gray-800 px-3 py-2 text-sm text-gray-600">
                    {it.unit_of_measure_display || '—'}
                  </td>
                  <td className="border border-gray-800 px-3 py-2 text-right font-semibold">
                    {Number(it.quantity).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="border border-gray-800 px-3 py-2 text-right">{formatCurrency(Number(it.unit_price))}</td>
                  <td className="border border-gray-800 px-3 py-2 text-right font-semibold">{formatCurrency(Number(it.total))}</td>
                </tr>
              ))}
              {/* Total row (dark) */}
              <tr className="bg-gray-900 text-white font-bold">
                <td colSpan={5} className="border border-gray-900 px-3 py-3 text-right uppercase tracking-wider text-sm">
                  Total Estimated Cost:
                </td>
                <td colSpan={2} className="border border-gray-900 px-3 py-3 text-right text-base">
                  {formatCurrency(Number(memo.total_amount))}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Payment confirmed strip */}
          {paidVoucher && (
            <div className="mt-8 border-2 border-green-500 bg-green-50 p-4 rounded">
              <p className="font-bold text-green-700 text-lg uppercase tracking-wide">
                ✓ Payment Confirmed
              </p>
              <p className="text-sm mt-1">
                <strong>Date:</strong> {fmtDateTimeLong(paidVoucher.paid_at)}
              </p>
              <p className="text-sm">
                <strong>By:</strong> {paidVoucher.created_by_name || '—'}
              </p>
            </div>
          )}

          {/* Footer */}
          <p className="mt-10 text-center text-xs text-gray-500">
            This is a computer-generated document. For inquiries, contact:{' '}
            <span className="text-gray-700">{c.email}</span> | {c.phone}
          </p>
        </article>
      )}
    </div>
  )
}

// ── ApprovalRow helper ───────────────────────────────────────────────────────

function ApprovalRow({
  label, completed, name, date, completedLabel,
}: {
  label: string
  completed: boolean
  name?: string | null
  date?: string | null
  completedLabel: string
}) {
  return (
    <div className="grid grid-cols-2 min-h-[80px]">
      <div className="p-3 border-r-2 border-gray-800 font-bold">{label}</div>
      <div className="p-3">
        {completed ? (
          <>
            <p className="text-green-700 font-bold text-sm">{completedLabel}</p>
            {date && <p className="text-xs mt-1">{fmtDateLong(date)}</p>}
            {name && <p className="text-xs text-gray-700">{name}</p>}
          </>
        ) : (
          <p className="text-gray-400 italic text-sm">Pending</p>
        )}
      </div>
    </div>
  )
}
