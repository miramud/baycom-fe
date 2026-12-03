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
import { useQuery } from '@tanstack/react-query'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Fuel,
  Plus,
  Search,
  Loader2,
  Gauge,
  Activity,
  BarChart3,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface Product {
  id: number
  name: string
  code: string
}

interface PumpReading {
  id: number
  pump_number: string
  product: number
  product_name?: string
  product_detail?: Product
  opening_meter: number
  closing_meter: number
  volume_sold: number
  unit_price: number
  total_amount: number
  date: string
  shift: string
  business_unit: number
}

const SHIFTS = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'night', label: 'Night' },
]

const PAGE_SIZE = 10

const emptyForm = {
  pump_number: '',
  product: '',
  opening_meter: '',
  closing_meter: '',
  unit_price: '',
  date: new Date().toISOString().split('T')[0],
  shift: 'morning',
}

export default function PumpSalesPage() {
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

  const { data, isLoading } = useApiList<PumpReading>('pump-readings', 'sales/pump-readings/', params)
  const { data: productsData } = useQuery({
    queryKey: ['products', 'all'],
    queryFn: () => fetchAllAsPage<Product>('products/'),
  })
  const createMutation = useApiCreate<PumpReading>('sales/pump-readings/', 'pump-readings')

  const readings = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const products = productsData?.results ?? []

  // Summary calculations from current page data
  const todayStr = new Date().toISOString().split('T')[0]
  const todayReadings = readings.filter((r) => r.date === todayStr)
  const todayVolume = todayReadings.reduce((sum, r) => sum + Number(r.volume_sold || 0), 0)
  const todayRevenue = todayReadings.reduce((sum, r) => sum + Number(r.total_amount || 0), 0)
  const activePumps = new Set(readings.map((r) => r.pump_number)).size

  const computedVolume = Number(form.closing_meter || 0) - Number(form.opening_meter || 0)
  const computedTotal = computedVolume * Number(form.unit_price || 0)

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.pump_number || !form.product || !form.opening_meter || !form.closing_meter || !form.unit_price) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please fill in all required fields.' })
      return
    }
    if (Number(form.closing_meter) <= Number(form.opening_meter)) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Closing meter must be greater than opening meter.' })
      return
    }

    createMutation.mutate(
      {
        pump_number: form.pump_number,
        product: Number(form.product),
        opening_meter: form.opening_meter,
        closing_meter: form.closing_meter,
        unit_price: form.unit_price,
        date: form.date,
        shift: form.shift,
      },
      {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Reading Recorded', message: `Pump ${form.pump_number} reading has been saved.` })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not save reading.') })
        },
      }
    )
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    setPage(1)
  }

  const getProductName = (reading: PumpReading) => {
    if (reading.product_name) return reading.product_name
    if (reading.product_detail?.name) return reading.product_detail.name
    const found = products.find((p) => p.id === reading.product)
    return found?.name || `Product #${reading.product}`
  }

  const shiftLabel = (shift: string) => {
    const s = SHIFTS.find((x) => x.value === shift)
    return s?.label || shift
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Pump Sales</h1>
            <p className="text-gray-600 mt-1">Record and view pump meter readings and retail fuel sales.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Record Reading
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-[#780E20]/10">
                <Gauge className="w-6 h-6 text-[#780E20]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Today&apos;s Volume</p>
                <p className="text-2xl font-bold text-gray-900">{formatNumber(todayVolume)} L</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-[#164E20]/10">
                <DollarSign className="w-6 h-6 text-[#164E20]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Today&apos;s Revenue</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(todayRevenue)}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-[#D6892E]/10">
                <Activity className="w-6 h-6 text-[#D6892E]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Pumps</p>
                <p className="text-2xl font-bold text-gray-900">{activePumps}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Pump Readings</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input placeholder="Search readings..." value={search} onChange={handleSearchChange} className="pl-10" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading readings...</span>
              </div>
            ) : readings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <BarChart3 className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No pump readings found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Start by recording a pump reading.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    Record Reading
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Pump #</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Opening Meter</TableHead>
                      <TableHead className="text-right">Closing Meter</TableHead>
                      <TableHead className="text-right">Volume Sold</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Shift</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {readings.map((reading) => (
                      <TableRow key={reading.id}>
                        <TableCell>{formatDate(reading.date)}</TableCell>
                        <TableCell className="font-medium">{reading.pump_number}</TableCell>
                        <TableCell>{getProductName(reading)}</TableCell>
                        <TableCell className="text-right">{formatNumber(reading.opening_meter)}</TableCell>
                        <TableCell className="text-right">{formatNumber(reading.closing_meter)}</TableCell>
                        <TableCell className="text-right font-medium">{formatNumber(reading.volume_sold)} L</TableCell>
                        <TableCell className="text-right">{formatCurrency(reading.unit_price)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(reading.total_amount)}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{shiftLabel(reading.shift)}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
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
              <DialogTitle>Record Pump Reading</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pump Number <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={form.pump_number}
                    onChange={(e) => setForm({ ...form, pump_number: e.target.value })}
                    placeholder="e.g. P01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.product} onValueChange={(val) => setForm({ ...form, product: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                      <SelectContent>
                        {products.map((p) => (
                          <SelectItem key={p.id} value={String(p.id)}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Opening Meter <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={form.opening_meter}
                    onChange={(e) => setForm({ ...form, opening_meter: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Closing Meter <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={form.closing_meter}
                    onChange={(e) => setForm({ ...form, closing_meter: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit Price <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  value={form.unit_price}
                  onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              {computedVolume > 0 && (
                <div className="rounded-lg bg-gray-50 p-3 text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Volume Sold:</span>
                    <span className="font-medium">{formatNumber(computedVolume)} L</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Estimated Total:</span>
                    <span className="font-semibold text-[#780E20]">{formatCurrency(computedTotal)}</span>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <Input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shift</label>
                  <Select value={form.shift} onValueChange={(val) => setForm({ ...form, shift: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select shift" />
                      <SelectContent>
                        {SHIFTS.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={createMutation.isPending}>
                Save Reading
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
