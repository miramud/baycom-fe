'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { BarChart3 } from 'lucide-react'

export default function SupplierAgingPage() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Supplier Aging Report</h1>
          <p className="text-gray-600 mt-1">View accounts payable aging analysis.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Aging Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-16 text-gray-500">
              <BarChart3 className="w-12 h-12 mb-3 text-gray-300" />
              <p className="text-lg font-medium">No aging data available</p>
              <p className="text-sm mt-1">Supplier aging report will appear here.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
