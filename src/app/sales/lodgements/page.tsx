'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  Plus,
  Search,
  Loader2,
  Landmark,
  ArrowUpDown,
  Banknote,
} from 'lucide-react'

interface BusinessUnit {
  id: number
  name: string
  code: string
}

interface Lodgement {
  id: number
  business_unit: number
  business_unit_name?: string
  business_unit_detail?: { id: number; name: string }
  sales_amount: number
  bank_deposit: number
  variance: number
  date: string
  bank_name: string
  account_number: string
  reference: string
  status: string
  created_at: string
}

const PAGE_SIZE = 10

const statusBadge = (status: string) => {
  switch (status) {
    case 'pending':
      return <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50">Pending</Badge>
    case 'verified':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Verified</Badge>
    case 'discrepancy':
      return <Badge variant="destructive">Discrepancy</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

const emptyForm = {
  business_unit: '',
  sales_amount: '',
  bank_deposit: '',
  date: new Date().toISOString().split('T')[0],
  bank_name: '',
  reference: '',
}

export default function LodgementsPage() {
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])

  const { data, isLoading } = useApiList<Lodgement>('lodgements', 'sales/lodgements/', params)
  const { data: buData } = useApiList<BusinessUnit>('bu-select', 'business-units/', { page_size: 100 })
  const createMutation = useApiCreate<Lodgement>('sales/lodgements/', 'lodgements')

  const lodgements = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const businessUnits = buData?.results ?? []

  const computedVariance = Number(form.bank_deposit || 0) - Number(form.sales_amount || 0)

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.business_unit || !form.sales_amount || !form.bank_deposit || !form.bank_name) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please fill in all required fields.' })
      return
    }

    createMutation.mutate(
      {
        business_unit: Number(form.business_unit),
        sales_amount: form.sales_amount,
        bank_deposit: form.bank_deposit,
        date: form.date,
        bank_name: form.bank_name,
        reference: form.reference,
      },
      {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Lodgement Recorded', message: 'Bank lodgement has been saved.' })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Failed', message: error?.message || 'Could not save lodgement.' })
        },
      }
    )
  }

  const getBuName = (lodgement: Lodgement) => {
    if (lodgement.business_unit_name) return lodgement.business_unit_name
    if (lodgement.business_unit_detail?.name) return lodgement.business_unit_detail.name
    const found = businessUnits.find((b) => b.id === lodgement.business_unit)
    return found?.name || `BU #${lodgement.business_unit}`
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Lodgements</h1>
            <p className="text-gray-600 mt-1">Track sales deposits and bank reconciliation.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Record Lodgement
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Lodgements</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search lodgements..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading lodgements...</span>
              </div>
            ) : lodgements.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Landmark className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No lodgements found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Record your first bank lodgement.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    Record Lodgement
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Business Unit</TableHead>
                      <TableHead className="text-right">Sales Amount</TableHead>
                      <TableHead className="text-right">Bank Deposit</TableHead>
                      <TableHead className="text-right">Variance</TableHead>
                      <TableHead>Bank</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lodgements.map((lodgement) => {
                      const variance = Number(lodgement.variance)
                      return (
                        <TableRow key={lodgement.id}>
                          <TableCell>{formatDate(lodgement.date)}</TableCell>
                          <TableCell className="font-medium">{getBuName(lodgement)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(lodgement.sales_amount)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(lodgement.bank_deposit)}</TableCell>
                          <TableCell className="text-right">
                            <span
                              className={
                                variance === 0
                                  ? 'text-gray-600'
                                  : variance > 0
                                  ? 'text-green-600 font-medium'
                                  : 'text-red-600 font-medium'
                              }
                            >
                              {variance > 0 ? '+' : ''}
                              {formatCurrency(variance)}
                            </span>
                          </TableCell>
                          <TableCell>{lodgement.bank_name}</TableCell>
                          <TableCell className="text-gray-500">{lodgement.reference || '-'}</TableCell>
                          <TableCell>{statusBadge(lodgement.status)}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  className="mt-4"
                />
              </>
            )}
          </CardContent>
        </Card>

        {/* Create Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Record Lodgement</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Business Unit <span className="text-red-500">*</span>
                </label>
                <Select value={form.business_unit} onValueChange={(val) => setForm({ ...form, business_unit: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select business unit" />
                    <SelectContent>
                      {businessUnits.map((bu) => (
                        <SelectItem key={bu.id} value={String(bu.id)}>
                          {bu.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sales Amount <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={form.sales_amount}
                    onChange={(e) => setForm({ ...form, sales_amount: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bank Deposit <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={form.bank_deposit}
                    onChange={(e) => setForm({ ...form, bank_deposit: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
              {(form.sales_amount || form.bank_deposit) && (
                <div className="rounded-lg bg-gray-50 p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Variance:</span>
                    <span
                      className={
                        computedVariance === 0
                          ? 'font-medium text-gray-700'
                          : computedVariance > 0
                          ? 'font-medium text-green-600'
                          : 'font-medium text-red-600'
                      }
                    >
                      {computedVariance > 0 ? '+' : ''}
                      {formatCurrency(computedVariance)}
                    </span>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bank Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={form.bank_name}
                    onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                    placeholder="e.g. First Bank"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reference</label>
                  <Input
                    value={form.reference}
                    onChange={(e) => setForm({ ...form, reference: e.target.value })}
                    placeholder="Deposit slip #"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={createMutation.isPending}>
                Save Lodgement
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
