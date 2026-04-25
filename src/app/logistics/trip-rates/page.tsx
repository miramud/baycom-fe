'use client'

import { useState } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import {
  Settings,
  Plus,
  Search,
  Edit2,
  Trash2,
  Upload,
  Download,
  MapPin,
  ArrowRight,
  DollarSign,
  Calendar,
  Package,
} from 'lucide-react'

interface TripRate {
  id: number
  origin_state: string
  destination_state: string
  product_type: string
  rate_per_liter: number
  effective_from: string
  effective_to: string | null
  is_active: boolean
  created_at: string
}

// Mock data
const mockRates: TripRate[] = [
  {
    id: 1,
    origin_state: 'Lagos',
    destination_state: 'Taraba',
    product_type: 'AGO',
    rate_per_liter: 19,
    effective_from: '2024-01-01',
    effective_to: null,
    is_active: true,
    created_at: '2024-01-01',
  },
  {
    id: 2,
    origin_state: 'Warri',
    destination_state: 'Niger',
    product_type: 'PMS',
    rate_per_liter: 21,
    effective_from: '2024-01-01',
    effective_to: null,
    is_active: true,
    created_at: '2024-01-01',
  },
  {
    id: 3,
    origin_state: 'Port Harcourt',
    destination_state: 'Kano',
    product_type: 'LPG',
    rate_per_liter: 18,
    effective_from: '2024-01-01',
    effective_to: null,
    is_active: true,
    created_at: '2024-01-01',
  },
  {
    id: 4,
    origin_state: 'Lagos',
    destination_state: 'Abuja',
    product_type: 'AGO',
    rate_per_liter: 16,
    effective_from: '2024-01-01',
    effective_to: null,
    is_active: true,
    created_at: '2024-01-01',
  },
]

const nigerianStates = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
  'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau',
  'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara', 'Port Harcourt', 'Warri', 'Abuja'
]

const emptyForm = {
  origin_state: '',
  destination_state: '',
  product_type: '',
  rate_per_liter: 0,
  effective_from: '',
}

export default function TripRatesPage() {
  const { addToast } = useToast()
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [editingRate, setEditingRate] = useState<TripRate | null>(null)
  const [deletingRate, setDeletingRate] = useState<TripRate | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [ratesList, setRatesList] = useState<TripRate[]>(mockRates)
  const [importPreview, setImportPreview] = useState<any[]>([])
  const [importFile, setImportFile] = useState<File | null>(null)

  // Filtered data
  const rates = ratesList.filter(r =>
    r.origin_state.toLowerCase().includes(search.toLowerCase()) ||
    r.destination_state.toLowerCase().includes(search.toLowerCase()) ||
    r.product_type.toLowerCase().includes(search.toLowerCase())
  )

  const activeRates = rates.filter(r => r.is_active).length
  const avgRate = rates.length > 0
    ? rates.reduce((sum, r) => sum + r.rate_per_liter, 0) / rates.length
    : 0

  const handleCreate = () => {
    setEditingRate(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleEdit = (rate: TripRate) => {
    setEditingRate(rate)
    setForm({
      origin_state: rate.origin_state,
      destination_state: rate.destination_state,
      product_type: rate.product_type,
      rate_per_liter: rate.rate_per_liter,
      effective_from: rate.effective_from,
    })
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (editingRate) {
      // Update existing rate
      setRatesList(prev => prev.map(r =>
        r.id === editingRate.id
          ? {
              ...r,
              origin_state: form.origin_state,
              destination_state: form.destination_state,
              product_type: form.product_type,
              rate_per_liter: form.rate_per_liter,
              effective_from: form.effective_from,
            }
          : r
      ))
      addToast({ type: 'success', title: 'Success', message: 'Rate updated successfully!' })
    } else {
      // Create new rate
      const newRate: TripRate = {
        id: Math.max(...ratesList.map(r => r.id)) + 1,
        origin_state: form.origin_state,
        destination_state: form.destination_state,
        product_type: form.product_type,
        rate_per_liter: form.rate_per_liter,
        effective_from: form.effective_from,
        effective_to: null,
        is_active: true,
        created_at: new Date().toISOString(),
      }
      setRatesList(prev => [...prev, newRate])
      addToast({ type: 'success', title: 'Success', message: 'Rate created successfully!' })
    }
    setDialogOpen(false)
    setForm(emptyForm)
    setEditingRate(null)
  }

  const handleDeleteClick = (rate: TripRate) => {
    setDeletingRate(rate)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = () => {
    if (deletingRate) {
      setRatesList(prev => prev.filter(r => r.id !== deletingRate.id))
      addToast({ type: 'success', title: 'Success', message: 'Rate deleted successfully!' })
      setDeleteDialogOpen(false)
      setDeletingRate(null)
    }
  }

  const handleImport = () => {
    setImportPreview([])
    setImportFile(null)
    setImportDialogOpen(true)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImportFile(file)

    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target?.result as string
      const lines = text.split('\n').filter(line => line.trim())

      if (lines.length < 2) {
        addToast({ type: 'error', title: 'Error', message: 'File is empty or invalid' })
        return
      }

      // Parse CSV
      const data = lines.slice(1).map((line, index) => {
        const values = line.split(',').map(v => v.trim())
        const effectiveTo = values[5] && values[5].toLowerCase() !== 'null' && values[5] !== ''
          ? values[5]
          : null
        const isActive = !effectiveTo || new Date(effectiveTo) >= new Date()

        return {
          row: index + 2,
          origin_state: values[0] || '',
          destination_state: values[1] || '',
          product_type: values[2] || '',
          rate_per_liter: parseFloat(values[3]) || 0,
          effective_from: values[4] || new Date().toISOString().split('T')[0],
          effective_to: effectiveTo,
          is_active: isActive,
        }
      })

      setImportPreview(data)
    }

    reader.readAsText(file)
  }

  const handleConfirmImport = () => {
    const maxId = ratesList.length > 0 ? Math.max(...ratesList.map(r => r.id)) : 0

    const newRates: TripRate[] = importPreview.map((row, index) => ({
      id: maxId + index + 1,
      origin_state: row.origin_state,
      destination_state: row.destination_state,
      product_type: row.product_type,
      rate_per_liter: row.rate_per_liter,
      effective_from: row.effective_from,
      effective_to: row.effective_to,
      is_active: row.is_active,
      created_at: new Date().toISOString(),
    }))

    setRatesList(prev => [...prev, ...newRates])
    addToast({
      type: 'success',
      title: 'Success',
      message: `Successfully imported ${newRates.length} rate(s)!`
    })
    setImportDialogOpen(false)
    setImportPreview([])
    setImportFile(null)
  }

  const handleDownloadTemplate = () => {
    const csvContent = `Origin State,Destination State,Product Type,Rate per Liter,Effective From,Effective To
Lagos,Taraba,AGO,19,2023-01-01,2023-12-31
Lagos,Taraba,AGO,21,2024-01-01,
Warri,Niger,PMS,21,2023-01-01,2023-06-30
Warri,Niger,PMS,23,2023-07-01,
Port Harcourt,Kano,LPG,18,2023-01-01,2024-03-31
Port Harcourt,Kano,LPG,20,2024-04-01,
Lagos,Abuja,AGO,16,2023-01-01,`

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'trip_rates_import_template.csv'
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
    }).format(amount)
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Trip Rates Configuration</h1>
            <p className="text-sm text-slate-600 mt-1">Manage pricing per route and product type</p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleImport} variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Import Rates
            </Button>
            <Button onClick={handleCreate} className="bg-[#780E20] hover:bg-[#9a1a30]">
              <Plus className="w-4 h-4 mr-2" />
              Add Rate
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Total Routes</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{rates.length}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Active Rates</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">{activeRates}</p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Settings className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600">Average Rate</p>
                  <p className="text-2xl font-bold text-[#780E20] mt-1">{formatCurrency(avgRate)}/L</p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-[#780E20]" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Rates Table */}
        <Card>
          <CardHeader className="border-b border-slate-200">
            <div className="flex items-center justify-between">
              <CardTitle>All Rates</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search routes..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Route</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Rate per Liter</TableHead>
                  <TableHead>Effective From</TableHead>
                  <TableHead>Effective To</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rates.map((rate) => (
                  <TableRow key={rate.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{rate.origin_state}</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <span className="font-medium">{rate.destination_state}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                        {rate.product_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-bold text-[#780E20]">
                      {formatCurrency(rate.rate_per_liter)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-xs text-slate-600">
                        <Calendar className="w-3 h-3" />
                        {new Date(rate.effective_from).toLocaleDateString('en-GB')}
                      </div>
                    </TableCell>
                    <TableCell>
                      {rate.effective_to ? (
                        <div className="flex items-center gap-1 text-xs text-slate-600">
                          <Calendar className="w-3 h-3" />
                          {new Date(rate.effective_to).toLocaleDateString('en-GB')}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">No end date</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={rate.is_active ? 'default' : 'secondary'} className="bg-[#164E20]">
                        {rate.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(rate)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteClick(rate)}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Add/Edit Rate Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingRate ? 'Edit Rate' : 'Add New Rate'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Origin State <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.origin_state} onValueChange={(v) => setForm({ ...form, origin_state: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select origin" />
                    </SelectTrigger>
                    <SelectContent>
                      {nigerianStates.map(state => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Destination State <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.destination_state} onValueChange={(v) => setForm({ ...form, destination_state: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select destination" />
                    </SelectTrigger>
                    <SelectContent>
                      {nigerianStates.map(state => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Type <span className="text-red-500">*</span>
                </label>
                <Select value={form.product_type} onValueChange={(v) => setForm({ ...form, product_type: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AGO">AGO (Automotive Gas Oil)</SelectItem>
                    <SelectItem value="PMS">PMS (Premium Motor Spirit)</SelectItem>
                    <SelectItem value="LPG">LPG (Liquefied Petroleum Gas)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rate per Liter (₦) <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="19.00"
                  value={form.rate_per_liter || ''}
                  onChange={(e) => setForm({ ...form, rate_per_liter: parseFloat(e.target.value) })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Effective From <span className="text-red-500">*</span>
                </label>
                <Input
                  type="date"
                  value={form.effective_from}
                  onChange={(e) => setForm({ ...form, effective_from: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} className="bg-[#780E20] hover:bg-[#9a1a30]">
                {editingRate ? 'Update Rate' : 'Add Rate'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Delete Rate</DialogTitle>
            </DialogHeader>
            <div className="px-6 py-4">
              <p className="text-sm text-slate-600">
                Are you sure you want to delete the rate for{' '}
                <span className="font-semibold">
                  {deletingRate?.origin_state} → {deletingRate?.destination_state}
                </span>{' '}
                ({deletingRate?.product_type})?
                This action cannot be undone.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleDeleteConfirm} className="bg-red-600 hover:bg-red-700">
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Import Rates Dialog */}
        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
          <DialogContent className="max-w-6xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Import Trip Rates</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800 font-medium mb-2">How to import rates with historical date ranges:</p>
                <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                  <li>Download the CSV template below</li>
                  <li>Fill in your rates with their effective date ranges</li>
                  <li>For current/active rates, leave "Effective To" empty or blank</li>
                  <li>For historical rates, provide both "Effective From" and "Effective To" dates</li>
                  <li>Upload the completed CSV file</li>
                </ol>
                <Button
                  onClick={handleDownloadTemplate}
                  variant="outline"
                  size="sm"
                  className="mt-3"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Rates Template
                </Button>
                <div className="mt-3 p-3 bg-white rounded border border-blue-200">
                  <p className="text-xs font-medium text-slate-700 mb-1">CSV Columns Required:</p>
                  <p className="text-xs text-slate-600 mb-2">
                    Origin State, Destination State, Product Type, Rate per Liter, Effective From (YYYY-MM-DD), Effective To (YYYY-MM-DD or blank)
                  </p>
                  <div className="space-y-1 text-xs">
                    <p className="text-amber-700">
                      <strong>Example 1 (Historical):</strong> Lagos,Taraba,AGO,19,2023-01-01,2023-12-31
                    </p>
                    <p className="text-green-700">
                      <strong>Example 2 (Current):</strong> Lagos,Taraba,AGO,21,2024-01-01, (leave Effective To empty)
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload CSV File <span className="text-red-500">*</span>
                </label>
                <Input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="cursor-pointer"
                />
              </div>

              {importPreview.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">
                    Preview ({importPreview.length} rate{importPreview.length !== 1 ? 's' : ''})
                  </h3>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto max-h-96">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 sticky top-0">
                          <tr>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Row</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Route</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Product</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Rate/Liter</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Effective From</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Effective To</th>
                            <th className="px-2 py-2 text-left font-medium text-slate-600">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {importPreview.map((row, index) => (
                            <tr key={index} className="hover:bg-slate-50">
                              <td className="px-2 py-2 text-slate-500">{row.row}</td>
                              <td className="px-2 py-2">
                                <div className="flex items-center gap-1 text-xs">
                                  <span className="font-medium">{row.origin_state}</span>
                                  <ArrowRight className="w-3 h-3 text-slate-400" />
                                  <span className="font-medium">{row.destination_state}</span>
                                </div>
                              </td>
                              <td className="px-2 py-2">
                                <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs">
                                  {row.product_type}
                                </Badge>
                              </td>
                              <td className="px-2 py-2 font-bold text-[#780E20]">
                                {formatCurrency(row.rate_per_liter)}
                              </td>
                              <td className="px-2 py-2">{row.effective_from}</td>
                              <td className="px-2 py-2">
                                {row.effective_to ? (
                                  <span className="text-slate-600">{row.effective_to}</span>
                                ) : (
                                  <span className="text-green-600 font-medium">Ongoing</span>
                                )}
                              </td>
                              <td className="px-2 py-2">
                                <Badge
                                  variant={row.is_active ? 'default' : 'secondary'}
                                  className={row.is_active ? 'bg-green-600' : 'bg-gray-500'}
                                >
                                  {row.is_active ? 'Active' : 'Expired'}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <p className="text-xs text-slate-600">Total Rates</p>
                        <p className="text-lg font-bold text-slate-900">{importPreview.length}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Active Rates</p>
                        <p className="text-lg font-bold text-green-600">
                          {importPreview.filter(r => r.is_active).length}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Historical Rates</p>
                        <p className="text-lg font-bold text-gray-600">
                          {importPreview.filter(r => !r.is_active).length}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Average Rate</p>
                        <p className="text-lg font-bold text-[#780E20]">
                          {formatCurrency(
                            importPreview.reduce((sum, r) => sum + r.rate_per_liter, 0) / importPreview.length
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setImportDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmImport}
                disabled={importPreview.length === 0}
                className="bg-[#780E20] hover:bg-[#9a1a30]"
              >
                <Upload className="w-4 h-4 mr-2" />
                Import {importPreview.length} Rate{importPreview.length !== 1 ? 's' : ''}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
