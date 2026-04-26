'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Users } from 'lucide-react'

export default function LPGTradingStockManagementPage() {
  return (
    <AppLayout>
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Coming Soon</h1>
              <p className="text-gray-600">LPG Trading stock-management page is under construction.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
