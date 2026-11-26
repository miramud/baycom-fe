'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { type CustomerOption } from '@/components/ui/CustomerSelect'
import { PriceListView } from '@/components/dealer-prices/PriceListView'
import internalDepotApi from '@/lib/internal-depot-api'

/** Kuchikau's price list: what each unit it supplies pays per kg. */
const ACTIVITY = 'lpg_mega'

export default function DepotPricesPage() {
  const { data: depotData, isLoading } = useQuery({ queryKey: ['internal-depots'], queryFn: () => internalDepotApi.list() })
  const depots = (depotData?.results ?? []).filter((d) => d.is_active)
  const depot = depots.find((d) => d.activity_type === ACTIVITY) ?? depots[0]

  const accountsQ = useQuery({
    queryKey: ['depot-customer-accounts', depot?.id],
    queryFn: () => internalDepotApi.customerAccounts(depot!.id),
    enabled: !!depot,
  })
  const customers = useMemo<CustomerOption[]>(
    () => (accountsQ.data ?? []).map((a) => ({ id: a.customer, name: a.customer_name, code: a.customer_code })),
    [accountsQ.data],
  )

  return (
    <AppLayout>
      <div className="space-y-2">
        <Link href="/depot-supply" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="w-4 h-4 mr-1" /> Depot Supply
        </Link>
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-[#780E20]" /></div>
        ) : !depot ? (
          <Card><CardContent className="py-10 text-center text-gray-500">
            No internal depot is registered yet. HQ registers Kuchikau on the Internal Depots page.
          </CardContent></Card>
        ) : (
          <PriceListView
            activity={ACTIVITY}
            title="Depot Prices"
            customers={customers}
            showUnpriced
            words={{ party: 'unit', heading: 'Unit', search: 'Search unit...' }}
            intro={<>
              What each unit pays {depot.business_unit_name} per kg. A dispatch is sold to the unit at its price on the dispatch
              date, or the default when it has none. A unit with no price and no default cannot be dispatched to. Pricing below
              cost needs a reason.
            </>}
          />
        )}
      </div>
    </AppLayout>
  )
}
