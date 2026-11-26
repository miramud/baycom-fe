'use client'

import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { type CustomerOption } from '@/components/ui/CustomerSelect'
import { PriceListView } from '@/components/dealer-prices/PriceListView'
import { fetchAllAsPage } from '@/lib/fetchAllPages'

const ACTIVITY = 'lpg_trading'

export default function DealerPricesPage() {
  const customersParams = { customer_type: 'trading', is_active: true }
  const { data: customerData } = useQuery({
    queryKey: ['customers-trading', 'all', customersParams],
    queryFn: () => fetchAllAsPage<CustomerOption & { is_internal?: boolean }>('customers/', customersParams),
  })
  const customers = (customerData?.results ?? []).filter((c) => !c.is_internal)

  return (
    <AppLayout>
      <PriceListView
        activity={ACTIVITY}
        title="Dealer Prices"
        customers={customers}
        intro={<>
          LPG Trading&apos;s price per kg for each dealer, and the default for dealers without their own. A sale entry picks up the
          dealer&apos;s price for the sale date. Pricing or selling below cost needs a reason.
        </>}
      />
    </AppLayout>
  )
}
