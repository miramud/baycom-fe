'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useApiCreate } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  ArrowLeft,
  AlertCircle,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

const MONTHS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
]

const emptyForm = {
  month: '',
  year: new Date().getFullYear().toString(),
  period_start: '',
  period_end: '',
  notes: '',
}

export default function CreatePayrollPage() {
  const router = useRouter()
  const { addToast } = useToast()

  const [form, setForm] = useState(emptyForm)

  const createMutation = useApiCreate<any>('hr/payrolls/', 'payrolls')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!form.month || !form.year || !form.period_start || !form.period_end) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fill in all required fields.',
      })
      return
    }

    const payload = {
      month: parseInt(form.month),
      year: parseInt(form.year),
      period_start: form.period_start,
      period_end: form.period_end,
      notes: form.notes,
    }

    createMutation.mutate(payload, {
      onSuccess: (data) => {
        addToast({
          type: 'success',
          title: 'Payroll Created',
          message: `Payroll for ${MONTHS[parseInt(form.month) - 1].label} ${form.year} has been created.`,
        })
        router.push(`/hr/payroll/${data.id}`)
      },
      onError: (error: any) => {
        addToast({
          type: 'error',
          title: 'Creation Failed',
          message: extractErrorMessage(error, 'Could not create payroll.'),
        })
      },
    })
  }

  const saving = createMutation.isPending

  // Generate year options (current year and 2 years back/forward)
  const currentYear = new Date().getFullYear()
  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.back()}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Create Payroll Batch</h1>
            <p className="text-gray-600 mt-1">Generate payroll for all active employees.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* Payroll Period */}
            <Card>
              <CardHeader>
                <CardTitle>Payroll Period</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Month <span className="text-red-500">*</span>
                    </label>
                    <Select value={form.month} onValueChange={(val) => setForm({ ...form, month: val })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select month" />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTHS.map((month) => (
                          <SelectItem key={month.value} value={month.value}>
                            {month.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Year <span className="text-red-500">*</span>
                    </label>
                    <Select value={form.year} onValueChange={(val) => setForm({ ...form, year: val })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {yearOptions.map((year) => (
                          <SelectItem key={year} value={year.toString()}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Period Start Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={form.period_start}
                      onChange={(e) => setForm({ ...form, period_start: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Period End Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={form.period_end}
                      onChange={(e) => setForm({ ...form, period_end: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes (Optional)
                  </label>
                  <Textarea
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Additional notes for this payroll batch"
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="py-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div className="text-sm text-blue-900">
                    <p className="font-medium mb-2">What happens when you create a payroll?</p>
                    <ul className="list-disc list-inside space-y-1 text-blue-800">
                      <li>Payroll lines will be created for all active employees</li>
                      <li>PAYE tax will be calculated automatically using Nigerian tax bands</li>
                      <li>Pension (8%), NHIS, and NHF (2.5%) will be calculated</li>
                      <li>Gross pay, deductions, and net pay will be computed</li>
                      <li>The payroll batch will be created in "draft" status</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                <DollarSign className="w-4 h-4 mr-2" />
                Create Payroll
              </Button>
            </div>
          </div>
        </form>
      </div>
    </AppLayout>
  )
}
