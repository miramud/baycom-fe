'use client'

import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Tag } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import dealerPriceApi, { PRICED_ACTIVITIES } from '@/lib/dealer-price-api'

const n = (v: string | number | null | undefined) => Number(v ?? 0)
const money = (v: number) => `₦${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/**
 * Under a dealer sale entry in a priced unit (LPG Trading): fills in the
 * dealer's price in force on the sale date, warns when the price is below the
 * FIFO cost (and asks for the reason the backend requires), and warns when
 * the sale would take the dealer over their credit limit (D18: warn, not block).
 */
export function DealerPriceHint({
  activityType, customerId, date, price, quantity, amountPaid, onPrice, reason, onReason,
}: {
  activityType: string
  customerId: number | null
  date: string
  price: string
  quantity: string
  amountPaid: string
  onPrice: (price: string) => void
  reason: string
  onReason: (reason: string) => void
}) {
  const priced = PRICED_ACTIVITIES.includes(activityType)
  const { data } = useQuery({
    queryKey: ['dealer-price-resolve', activityType, customerId, date],
    queryFn: () => dealerPriceApi.resolve({ activity_type: activityType, customer: customerId, date }),
    enabled: priced,
  })

  // Fill the price once per dealer/date/price version, so typing over it sticks.
  const filled = useRef<string>('')
  useEffect(() => {
    if (!data?.price) return
    const key = `${customerId}-${date}-${data.price_id}`
    if (filled.current !== key) {
      filled.current = key
      onPrice(String(n(data.price)))
    }
  }, [data, customerId, date, onPrice])

  if (!priced || !data) return null
  const cost = data.cost !== null ? n(data.cost) : null
  const p = n(price)
  const below = cost !== null && p > 0 && p < cost
  const total = n(quantity) * p
  const credit = data.credit
  const owedAfter = credit ? n(credit.balance) + total - n(amountPaid) : 0
  const overLimit = !!credit?.has_limit && total > 0 && owedAfter > n(credit.credit_limit)

  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
        <span className="inline-flex items-center gap-1">
          <Tag className="w-3 h-3" />
          {data.price
            ? <>{data.source === 'dealer' ? "Dealer's own price" : data.source === 'wholesale' ? 'Wholesale price' : 'Default dealer price'} {money(n(data.price))} (from {data.effective_from})</>
            : 'No wholesale price set for the product; type the price.'}
        </span>
        {cost !== null && <span>FIFO cost {money(cost)}{p > 0 && ` · margin ${money(p - cost)}/unit`}</span>}
      </div>
      {below && (
        <div className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800 space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Below cost: {money(cost! - p)} loss per unit{n(quantity) > 0 && ` (${money((cost! - p) * n(quantity))} on this sale)`}. A reason is required.
          </div>
          <Input value={reason} onChange={(e) => onReason(e.target.value)} placeholder="Reason, e.g. clearing aged stock, volume deal" />
        </div>
      )}
      {overLimit && credit && (
        <div className="flex items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertTriangle className="w-4 h-4" />
          This takes the dealer to {money(owedAfter)} owed, over their {money(n(credit.credit_limit))} credit limit
          (now {money(n(credit.balance))}). The sale is allowed and listed for follow-up.
        </div>
      )}
    </div>
  )
}
