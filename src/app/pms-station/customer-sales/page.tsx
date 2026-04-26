'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Fuel, Construction } from 'lucide-react'

export default function PMSStationCustomerSalesPage() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Fuel className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">PMS Station - Customer Sales</h1>
            <p className="text-gray-600 mt-1">View individual customer transactions</p>
          </div>
        </div>

        <Card>
          <CardContent className="pt-12 pb-12">
            <div className="text-center">
              <Construction className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Coming Soon</h3>
              <p className="text-gray-600 max-w-md mx-auto">
                Since PMS station uses pump-only sales (Option A), this page may not be needed.
                All sales are tracked via pump readings.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
