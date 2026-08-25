'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { FileText, Plus } from 'lucide-react'

export default function CreditNotesPage() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Credit Notes</h1>
            <p className="text-gray-600 mt-1">Manage customer credit notes and adjustments.</p>
          </div>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Credit Note
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Credit Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-16 text-gray-500">
              <FileText className="w-12 h-12 mb-3 text-gray-300" />
              <p className="text-lg font-medium">No credit notes found</p>
              <p className="text-sm mt-1">Create your first credit note to get started.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
