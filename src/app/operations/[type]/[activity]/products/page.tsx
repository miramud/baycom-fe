'use client'

import { useState, useMemo, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import * as XLSX from 'xlsx'
import {
  Package,
  Plus,
  Upload,
  Download,
  ArrowLeft,
  Loader2,
  Search,
  FileSpreadsheet,
  Link2,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
const PAGE_SIZE = 20

const PRODUCT_LABELS: Record<string, string> = {
  ago: 'AGO', pms: 'PMS', dpk: 'DPK', lpg: 'LPG', lubricant: 'Lubricant',
}
const TYPE_LABELS: Record<string, string> = { peddling: 'Peddling', trading: 'Trading', retail: 'Retail' }

const UOM_CHOICES = [
  { value: 'liters', label: 'Liters' },
  { value: 'gallons', label: 'Gallons' },
  { value: 'kilograms', label: 'Kilograms' },
  { value: 'pieces', label: 'Pieces' },
]

interface BusinessUnit {
  id: number
  name: string
  code: string
  activity_type: string | null
}

interface ProductStockRow {
  id: number
  product: number
  product_name: string
  product_code: string
  product_description: string
  unit_of_measure: string
  unit_of_measure_display: string
  cost_price: string | number | null
  selling_price: string | number | null
  product_is_active: boolean
  business_unit: number
  business_unit_name: string
  activity_type: string
  available_quantity: string | number
  reserved_quantity: string | number
  updated_at: string
}

interface GlobalProduct {
  id: number
  name: string
  code: string
  unit_of_measure: string
  unit_of_measure_display: string
  cost_price: string | number | null
  selling_price: string | number | null
  is_active: boolean
}

export default function BuProductsPage() {
  const params = useParams()
  const router = useRouter()
  const { addToast } = useToast()
  const type = params.type as string
  const activity = params.activity as string
  const activityType = `${activity}_${type}`
  const accent = type === 'peddling' ? '#D6892E' : '#780E20'

  const productShort = PRODUCT_LABELS[activity] || activity
  const typeLabel = TYPE_LABELS[type] || type
  const pageTitle = `${productShort} ${typeLabel} — Products`

  // Resolve BU by activity_type
  const { data: buData, isLoading: buLoading } = useApiList<BusinessUnit>(
    `bu-${activityType}`,
    'business-units/',
    { activity_type: activityType, page_size: 1 },
  )
  const bu = buData?.results?.[0]

  // Page state
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showImportDialog, setShowImportDialog] = useState(false)
  const [dialogMode, setDialogMode] = useState<'link' | 'create'>('link')

  // Fetch ProductStock rows for this BU
  const listParams = useMemo(() => {
    const p: Record<string, any> = {
      activity_type: activityType,
      page,
      page_size: PAGE_SIZE,
    }
    if (search) p.search = search
    return p
  }, [activityType, page, search])

  const { data, isLoading, refetch } = useApiList<ProductStockRow>(
    `product-stocks-${activityType}`,
    'inventory/product-stocks/',
    listParams,
  )
  const rows = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // Stats
  const totalProducts = totalCount
  const totalStock = rows.reduce((s, r) => s + Number(r.available_quantity || 0), 0)
  const outOfStockCount = rows.filter((r) => Number(r.available_quantity || 0) === 0).length

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/operations/${type}/${activity}`)}
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{pageTitle}</h1>
              <p className="text-gray-500 mt-0.5">
                {bu ? bu.name : buLoading ? 'Resolving business unit…' : `Activity: ${activityType}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setShowImportDialog(true)}
              disabled={!bu}
            >
              <Upload className="w-4 h-4 mr-2" />
              Import
            </Button>
            <Button
              onClick={() => { setDialogMode('link'); setShowAddDialog(true) }}
              disabled={!bu}
              style={{ backgroundColor: accent }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Button>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-l-4" style={{ borderLeftColor: accent }}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Products in this BU</p>
                  <p className="text-2xl font-bold mt-1" style={{ color: accent }}>{totalProducts}</p>
                </div>
                <Package className="w-8 h-8 opacity-30" style={{ color: accent }} />
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-[#164E20]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Available Stock</p>
                  <p className="text-2xl font-bold text-[#164E20] mt-1">
                    {new Intl.NumberFormat('en-NG').format(totalStock)}
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-[#164E20] opacity-30" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-red-400">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Out of Stock</p>
                  <p className="text-2xl font-bold text-red-500 mt-1">{outOfStockCount}</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-red-400 opacity-30" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <CardTitle>Products Available in {typeLabel}</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search products..."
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
                <Loader2 className="w-8 h-8 animate-spin" style={{ color: accent }} />
                <span className="ml-3 text-gray-500">Loading products...</span>
              </div>
            ) : rows.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Package className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No products yet</p>
                <p className="text-sm mt-1">
                  Add an existing product from the catalog or import a spreadsheet to get started.
                </p>
                {bu && (
                  <div className="flex gap-2 mt-4">
                    <Button variant="outline" onClick={() => setShowImportDialog(true)}>
                      <Upload className="w-4 h-4 mr-1" />
                      Import
                    </Button>
                    <Button
                      onClick={() => { setDialogMode('link'); setShowAddDialog(true) }}
                      style={{ backgroundColor: accent }}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Product
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>UOM</TableHead>
                        <TableHead className="text-right">Available Stock</TableHead>
                        <TableHead className="text-right">Cost Price</TableHead>
                        <TableHead className="text-right">Selling Price</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Updated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((row) => {
                        const qty = Number(row.available_quantity || 0)
                        const outOfStock = qty === 0
                        return (
                          <TableRow
                            key={row.id}
                            onClick={() => router.push(`/operations/${type}/${activity}/products/${row.id}`)}
                            className="cursor-pointer hover:bg-gray-50 transition-colors"
                          >
                            <TableCell className="font-mono text-xs text-gray-500">{row.product_code}</TableCell>
                            <TableCell className="font-medium">{row.product_name}</TableCell>
                            <TableCell>
                              <span className="text-sm text-gray-600">{row.unit_of_measure_display}</span>
                            </TableCell>
                            <TableCell className="text-right">
                              <span className={`font-semibold ${outOfStock ? 'text-red-500' : 'text-[#164E20]'}`}>
                                {new Intl.NumberFormat('en-NG').format(qty)}
                              </span>
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {row.cost_price ? formatCurrency(Number(row.cost_price)) : <span className="text-gray-300">—</span>}
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {row.selling_price ? formatCurrency(Number(row.selling_price)) : <span className="text-gray-300">—</span>}
                            </TableCell>
                            <TableCell>
                              {outOfStock ? (
                                <Badge variant="outline" className="border-red-300 text-red-600 bg-red-50 text-xs">Out of Stock</Badge>
                              ) : (
                                <Badge variant="outline" className="border-green-400 text-green-700 bg-green-50 text-xs">In Stock</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-sm text-gray-500">{formatDate(row.updated_at)}</TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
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
      </div>

      {/* Add-Product Dialog */}
      {bu && (
        <AddProductDialog
          open={showAddDialog}
          onOpenChange={setShowAddDialog}
          businessUnit={bu}
          mode={dialogMode}
          onMode={setDialogMode}
          accent={accent}
          onSuccess={() => { setShowAddDialog(false); refetch() }}
        />
      )}

      {/* Import Dialog */}
      {bu && (
        <ImportDialog
          open={showImportDialog}
          onOpenChange={setShowImportDialog}
          businessUnit={bu}
          accent={accent}
          onSuccess={() => { setShowImportDialog(false); refetch() }}
        />
      )}
    </AppLayout>
  )
}

// ── Add Product Dialog ───────────────────────────────────────────────────────

function AddProductDialog({
  open, onOpenChange, businessUnit, mode, onMode, accent, onSuccess,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  businessUnit: BusinessUnit
  mode: 'link' | 'create'
  onMode: (m: 'link' | 'create') => void
  accent: string
  onSuccess: () => void
}) {
  const { addToast } = useToast()

  // Link mode: select an existing product
  const [productSearch, setProductSearch] = useState('')
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  const [linkOpening, setLinkOpening] = useState('')

  // Create mode: new product fields
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [uom, setUom] = useState<string>('liters')
  const [costPrice, setCostPrice] = useState('')
  const [sellingPrice, setSellingPrice] = useState('')
  const [createOpening, setCreateOpening] = useState('')

  const [submitting, setSubmitting] = useState(false)

  const { data: productsData, isLoading: productsLoading } = useApiList<GlobalProduct>(
    'all-products-for-link',
    'products/',
    { page_size: 200, is_active: true, search: productSearch },
  )
  const products = productsData?.results ?? []

  const reset = () => {
    setProductSearch('')
    setSelectedProductId(null)
    setLinkOpening('')
    setName('')
    setDescription('')
    setUom('liters')
    setCostPrice('')
    setSellingPrice('')
    setCreateOpening('')
  }

  const handleClose = () => {
    onOpenChange(false)
    reset()
  }

  const handleLink = async () => {
    if (!selectedProductId) {
      addToast({ type: 'error', title: 'Required', message: 'Select a product to link.' })
      return
    }
    setSubmitting(true)
    try {
      await api.post('inventory/product-stocks/link/', {
        product: selectedProductId,
        business_unit: businessUnit.id,
        opening_quantity: linkOpening || 0,
      })
      addToast({ type: 'success', title: 'Product Linked', message: `Added to ${businessUnit.name}.` })
      reset()
      onSuccess()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not link product.') })
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreate = async () => {
    if (!name.trim() || !uom) {
      addToast({ type: 'error', title: 'Required', message: 'Name and unit of measure are required.' })
      return
    }
    setSubmitting(true)
    try {
      await api.post('products/create-in-bu/', {
        name: name.trim(),
        description: description.trim(),
        unit_of_measure: uom,
        cost_price: costPrice || null,
        selling_price: sellingPrice || null,
        business_unit: businessUnit.id,
        opening_quantity: createOpening || 0,
      })
      addToast({ type: 'success', title: 'Product Created', message: `${name.trim()} added to ${businessUnit.name} and the global catalog.` })
      reset()
      onSuccess()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create product.') })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Product to {businessUnit.name}</DialogTitle>
        </DialogHeader>

        <div className="px-6 pb-2 space-y-4">
          {/* Mode tabs */}
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => onMode('link')}
              className={`flex-1 px-3 py-2 text-sm rounded-md transition-all font-medium ${
                mode === 'link' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
              }`}
            >
              <Link2 className="w-4 h-4 inline mr-1.5" />
              Link existing product
            </button>
            <button
              type="button"
              onClick={() => onMode('create')}
              className={`flex-1 px-3 py-2 text-sm rounded-md transition-all font-medium ${
                mode === 'create' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
              }`}
            >
              <Plus className="w-4 h-4 inline mr-1.5" />
              Create new product
            </button>
          </div>

          {mode === 'link' ? (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Search products</label>
                <Input
                  placeholder="Type to filter by name or code..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                />
              </div>
              <div className="max-h-56 overflow-y-auto border rounded-lg">
                {productsLoading ? (
                  <div className="p-6 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                  </div>
                ) : products.length === 0 ? (
                  <p className="p-6 text-center text-sm text-gray-500">No products found.</p>
                ) : (
                  products.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProductId(p.id)}
                      className={`w-full px-4 py-3 text-left hover:bg-gray-50 border-b last:border-b-0 transition-colors ${
                        selectedProductId === p.id ? 'bg-[#780E20]/5 border-l-4 border-l-[#780E20]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{p.name}</p>
                          <p className="text-xs text-gray-500 font-mono">{p.code} — {p.unit_of_measure_display}</p>
                        </div>
                        {selectedProductId === p.id && (
                          <CheckCircle className="w-5 h-5 text-[#780E20]" />
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Opening Stock <span className="text-gray-400 text-xs">(optional)</span></label>
                <Input
                  type="number"
                  placeholder="0"
                  value={linkOpening}
                  onChange={(e) => setLinkOpening(e.target.value)}
                />
                <p className="text-xs text-gray-400 mt-1">Seeds initial stock for this BU via a stock adjustment.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-400">*</span></label>
                  <Input placeholder="e.g. AGO" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit of Measure <span className="text-red-400">*</span></label>
                  <Select value={uom} onValueChange={setUom}>
                    <SelectTrigger>
                      <SelectValue />
                      <SelectContent>
                        {UOM_CHOICES.map((u) => (
                          <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Input placeholder="Optional" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cost Price</label>
                  <Input type="number" placeholder="0.00" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price</label>
                  <Input type="number" placeholder="0.00" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Opening Stock <span className="text-gray-400 text-xs">(optional)</span></label>
                <Input type="number" placeholder="0" value={createOpening} onChange={(e) => setCreateOpening(e.target.value)} />
                <p className="text-xs text-gray-400 mt-1">This product is added to the global catalog and linked to {businessUnit.name}.</p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={mode === 'link' ? handleLink : handleCreate}
            loading={submitting}
            style={{ backgroundColor: accent }}
          >
            {mode === 'link' ? 'Link Product' : 'Create Product'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Import Dialog ────────────────────────────────────────────────────────────

function ImportDialog({
  open, onOpenChange, businessUnit, accent, onSuccess,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  businessUnit: BusinessUnit
  accent: string
  onSuccess: () => void
}) {
  const { addToast } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<null | {
    created_products: number
    linked: number
    seeded: number
    errors: string[]
  }>(null)

  const handleDownloadTemplate = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    const url = `${API_BASE_URL}/inventory/product-stocks/import-template/?business_unit=${businessUnit.id}`
    if (!token) {
      window.open(url, '_blank')
      return
    }
    // Fetch with auth header then trigger download
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (!r.ok) {
          const { extractFetchErrorMessage } = await import('@/lib/errorUtils')
          const message = await extractFetchErrorMessage(r, 'Could not generate the template.')
          throw new Error(message)
        }
        return r.blob()
      })
      .then((blob) => {
        const href = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = href
        a.download = `products_template_${businessUnit.code || businessUnit.id}.csv`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(href)
      })
      .catch((err) => {
        addToast({ type: 'error', title: 'Download Failed', message: extractErrorMessage(err, 'Unable to download template.') })
      })
  }

  const convertExcelToCSV = async (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = e.target?.result
          const workbook = XLSX.read(data, { type: 'binary', cellDates: true })
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
          const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '', raw: false })

          if (jsonData.length === 0) {
            reject(new Error('Excel file is empty'))
            return
          }

          // Find header row
          let headerRowIndex = 0
          for (let i = 0; i < Math.min(5, jsonData.length); i++) {
            const row = jsonData[i] as any[]
            const firstCell = String(row[0] || '').toLowerCase().trim()
            if (firstCell.includes('product') || firstCell === 'date') {
              headerRowIndex = i
              break
            }
          }

          // Normalize headers
          const headers = (jsonData[headerRowIndex] as any[]).map((h: any) =>
            String(h).trim().toLowerCase().replace(/\s+/g, '_')
          )

          // Build CSV
          const rows = jsonData.slice(headerRowIndex + 1)
            .filter((row: any) => (row as any[]).some((cell: any) => cell !== '' && cell != null))
            .map((row: any) =>
              (row as any[]).map((cell: any) => {
                const value = String(cell ?? '')
                if (value.includes(',') || value.includes('"') || value.includes('\n')) {
                  return `"${value.replace(/"/g, '""')}"`
                }
                return value
              }).join(',')
            )

          const csv = [headers.join(','), ...rows].join('\n')
          const csvBlob = new Blob([csv], { type: 'text/csv' })
          const csvFile = new File([csvBlob], file.name.replace(/\.(xlsx?|xls)$/i, '.csv'), { type: 'text/csv' })
          resolve(csvFile)
        } catch (error) {
          reject(error)
        }
      }
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsBinaryString(file)
    })
  }

  const handleUpload = async () => {
    if (!file) {
      addToast({ type: 'error', title: 'Required', message: 'Choose a CSV or Excel file to upload.' })
      return
    }
    setUploading(true)
    setResult(null)
    try {
      let fileToUpload = file

      // Convert Excel to CSV if needed
      if (file.name.match(/\.(xlsx?|xls)$/i)) {
        try {
          fileToUpload = await convertExcelToCSV(file)
        } catch (conversionError) {
          addToast({
            type: 'error',
            title: 'Conversion Failed',
            message: 'Could not convert Excel file to CSV. Please check the file format.',
          })
          setUploading(false)
          return
        }
      }

      const fd = new FormData()
      fd.append('business_unit', String(businessUnit.id))
      fd.append('file', fileToUpload)
      const res = await api.post<any>('inventory/product-stocks/bulk-import/', fd)
      setResult(res)
      addToast({
        type: res.errors?.length ? 'warning' : 'success',
        title: 'Import Complete',
        message: `Created ${res.created_products}, linked ${res.linked}, seeded ${res.seeded}. ${res.errors?.length || 0} errors.`,
      })
      if (!res.errors?.length) {
        // Close after brief delay when fully clean
        setTimeout(() => {
          handleClose()
          onSuccess()
        }, 1500)
      }
    } catch (error: any) {
      addToast({ type: 'error', title: 'Upload Failed', message: extractErrorMessage(error, 'Could not import file.') })
    } finally {
      setUploading(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setFile(null)
    setResult(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Bulk Import Products</DialogTitle>
        </DialogHeader>

        <div className="px-6 pb-2 space-y-4">
          <p className="text-sm text-gray-600">
            Import products into <strong>{businessUnit.name}</strong>. Download the template first — it&apos;s pre-filled with every product in the global catalog so you can tick which ones apply to this BU.
          </p>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-gray-500" />
              <span className="text-sm font-medium text-gray-900">CSV Template</span>
            </div>
            <p className="text-xs text-gray-500">
              Columns: <code className="bg-white px-1 rounded">product_code</code>,{' '}
              <code className="bg-white px-1 rounded">product_name</code>,{' '}
              <code className="bg-white px-1 rounded">unit_of_measure</code>,{' '}
              <code className="bg-white px-1 rounded">opening_quantity</code>,{' '}
              <code className="bg-white px-1 rounded">cost_per_unit</code>. You can also open the CSV in Excel, edit it, and upload the Excel file directly.
            </p>
            <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
              <Download className="w-4 h-4 mr-1" />
              Download Template
            </Button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Upload filled CSV or Excel file</label>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv,.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm border border-gray-200 rounded-lg p-2 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-sm file:font-medium file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
            />
            {file && (
              <p className="text-xs text-gray-500 mt-1">
                Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                {file.name.match(/\.(xlsx?|xls)$/i) && (
                  <span className="ml-2 text-blue-600">(will be converted to CSV)</span>
                )}
              </p>
            )}
          </div>

          {result && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2">
              <p className="text-sm font-semibold text-blue-800">Import Summary</p>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-gray-500">Created</p>
                  <p className="text-lg font-bold text-blue-700">{result.created_products}</p>
                </div>
                <div>
                  <p className="text-gray-500">Linked</p>
                  <p className="text-lg font-bold text-blue-700">{result.linked}</p>
                </div>
                <div>
                  <p className="text-gray-500">Stock seeded</p>
                  <p className="text-lg font-bold text-blue-700">{result.seeded}</p>
                </div>
              </div>
              {result.errors.length > 0 && (
                <div className="mt-2 pt-2 border-t border-blue-200">
                  <p className="text-xs font-semibold text-red-600 mb-1">{result.errors.length} error(s)</p>
                  <ul className="max-h-32 overflow-y-auto text-xs text-red-700 space-y-0.5 list-disc pl-4">
                    {result.errors.slice(0, 10).map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                    {result.errors.length > 10 && <li>… and {result.errors.length - 10} more</li>}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={uploading}>
            {result ? 'Close' : 'Cancel'}
          </Button>
          <Button
            onClick={handleUpload}
            loading={uploading}
            disabled={!file}
            style={{ backgroundColor: accent }}
          >
            <Upload className="w-4 h-4 mr-1" />
            Upload & Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
