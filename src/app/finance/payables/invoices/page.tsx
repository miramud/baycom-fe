'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { FileText, Plus } from 'lucide-react'

export default function SupplierInvoicesPage() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Supplier Invoices</h1>
            <p className="text-gray-600 mt-1">Manage supplier invoices and billing.</p>
          </div>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Invoice
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Supplier Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-16 text-gray-500">
              <FileText className="w-12 h-12 mb-3 text-gray-300" />
              <p className="text-lg font-medium">No supplier invoices found</p>
              <p className="text-sm mt-1">Create your first supplier invoice to get started.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
