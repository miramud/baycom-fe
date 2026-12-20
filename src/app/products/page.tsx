'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { Textarea } from '@/components/ui/Textarea'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate, useApiDelete } from '@/hooks/useApiQuery'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api-client'
import { formatCurrency } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { Plus, Search, Pencil, Trash2, ShoppingBag, Loader2, History } from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

interface Product {
  id: number
  name: string
  code: string
  description: string
  unit_of_measure: string
  cost_price: number
  selling_price: number
  is_active: boolean
  retail_price?: { price: string; since: string } | null
  wholesale_price?: { price: string; since: string } | null
  last_purchase?: { cost: string; date: string; supplier: string } | null
}

type PriceType = 'retail' | 'wholesale'
const PRICE_LABEL: Record<PriceType, string> = { retail: 'Retail (pump price)', wholesale: "Wholesale (peddler's price to dealers)" }

// ── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 20

const UNIT_OPTIONS = [
  { value: 'liters', label: 'Litres' },
  { value: 'gallons', label: 'Gallons' },
  { value: 'kilograms', label: 'Kilograms' },
  { value: 'pieces', label: 'Pieces' },
]

const emptyForm = {
  name: '',
  description: '',
  unit_of_measure: '',
  cost_price: '',
  selling_price: '',
  is_active: true,
}

// ── Page Component ───────────────────────────────────────────────────────────

export default function ProductsPage() {
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)
  const [pricing, setPricing] = useState<{ product: Product; type: PriceType } | null>(null)
  const [historyFor, setHistoryFor] = useState<Product | null>(null)

  const { data, isLoading } = useApiList<Product>('products', 'products/', { page, search, page_size: PAGE_SIZE })
  const createMutation = useApiCreate<Product>('products/', 'products')
  const updateMutation = useApiUpdate<Product>('products/', 'products')
  const deleteMutation = useApiDelete('products/', 'products')

  const products = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (product: Product) => {
    setEditing(product)
    setForm({
      name: product.name,
      description: product.description || '',
      unit_of_measure: product.unit_of_measure,
      cost_price: String(product.cost_price),
      selling_price: String(product.selling_price),
      is_active: product.is_active,
    })
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.name || !form.unit_of_measure) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Name and unit of measure are required.' })
      return
    }

    const payload = {
      name: form.name,
      description: form.description,
      unit_of_measure: form.unit_of_measure,
      cost_price: parseFloat(form.cost_price) || 0,
      selling_price: parseFloat(form.selling_price) || 0,
      is_active: form.is_active,
    }

    if (editing) {
      updateMutation.mutate(
        { id: editing.id, data: payload },
        {
          onSuccess: () => {
            addToast({ type: 'success', title: 'Product Updated', message: `${form.name} has been updated.` })
            setDialogOpen(false)
          },
          onError: (error: any) => {
            addToast({ type: 'error', title: 'Update Failed', message: extractErrorMessage(error, 'Could not update product.') })
          },
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Product Created', message: `${form.name} has been added.` })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Creation Failed', message: extractErrorMessage(error, 'Could not create product.') })
        },
      })
    }
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Product Deleted', message: `${deleteTarget.name} has been removed.` })
        setDeleteTarget(null)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Delete Failed', message: extractErrorMessage(error, 'Could not delete product.') })
        setDeleteTarget(null)
      },
    })
  }

  const saving = createMutation.isPending || updateMutation.isPending

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Products</h1>
            <p className="text-gray-600 mt-1">Manage your product catalog.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Products ({totalCount})</CardTitle>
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
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading products...</span>
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <ShoppingBag className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No products found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search.' : 'Add your first product.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Product
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Cost (last purchase)</TableHead>
                      <TableHead>Retail (pump)</TableHead>
                      <TableHead>Wholesale (to dealers)</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell>
                          <Link href={`/products/${product.id}`} className="font-medium text-[#780E20] hover:text-[#9a1a30] hover:underline transition-colors">
                            {product.name}
                          </Link>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-gray-500">{product.code}</TableCell>
                        <TableCell>{({ liters: "Litres", gallons: "Gallons", kilograms: "Kilograms", pieces: "Pieces" } as Record<string, string>)[product.unit_of_measure] ?? product.unit_of_measure}</TableCell>
                        <TableCell>
                          {product.last_purchase ? <>
                            <div className="font-medium">{formatCurrency(Number(product.last_purchase.cost))}</div>
                            <div className="text-xs text-gray-500">{product.last_purchase.supplier} · {product.last_purchase.date}</div>
                          </> : <span className="text-xs text-gray-400">no purchase yet</span>}
                        </TableCell>
                        {(['retail', 'wholesale'] as PriceType[]).map(t => {
                          const p = t === 'retail' ? product.retail_price : product.wholesale_price
                          return (
                            <TableCell key={t}>
                              <div className="flex items-center gap-2">
                                <div>
                                  {p ? <><div className="font-medium">{formatCurrency(Number(p.price))}</div>
                                    <div className="text-xs text-gray-500">since {p.since}</div></>
                                    : <span className="text-xs text-amber-600">not set</span>}
                                </div>
                                <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setPricing({ product, type: t })}>Set</Button>
                              </div>
                            </TableCell>
                          )
                        })}
                        <TableCell>
                          <Badge variant={product.is_active ? 'default' : 'secondary'}>
                            {product.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" title="Price history" onClick={() => setHistoryFor(product)}>
                              <History className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => openEdit(product)}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(product)}>
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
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

        <SetPriceDialog target={pricing} onClose={() => setPricing(null)} />
        <PriceHistoryDialog product={historyFor} onClose={() => setHistoryFor(null)} />

        {/* Create / Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit Product' : 'Add New Product'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Lubricant Oil 5W-30"
                />
                {!editing && (
                  <p className="text-xs text-gray-400 mt-1">Code will be auto-generated</p>
                )}
                {editing && (
                  <p className="text-xs text-gray-400 mt-1">Code: <span className="font-mono font-medium text-[#780E20]">{editing.code}</span></p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit of Measure <span className="text-red-500">*</span>
                </label>
                <Select value={form.unit_of_measure} onValueChange={(v) => setForm({ ...form, unit_of_measure: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select unit" />
                    <SelectContent>
                      {UNIT_OPTIONS.map((u) => (
                        <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>

              <p className="text-xs text-gray-500">Prices are set from the table: retail (pump) and wholesale (to dealers), each from a date.
                The cost is what the latest purchase order paid.</p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Product description..."
                  rows={3}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="rounded border-gray-300 text-[#780E20] focus:ring-[#780E20]"
                />
                <label htmlFor="is_active" className="text-sm text-gray-700">Active</label>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={saving}>
                {editing ? 'Save Changes' : 'Create Product'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          title="Delete Product"
          description={`Are you sure you want to delete ${deleteTarget?.name}? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="destructive"
          onConfirm={handleDelete}
          loading={deleteMutation.isPending}
        />
      </div>
    </AppLayout>
  )
}


/** A new retail or wholesale price from a date; the old one stays as history. */
function SetPriceDialog({ target, onClose }: { target: { product: Product; type: PriceType } | null; onClose: () => void }) {
  const qc = useQueryClient()
  const { addToast } = useToast()
  const [price, setPrice] = useState('')
  const [from, setFrom] = useState(new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!target) return
    setSaving(true)
    try {
      await api.post(`products/${target.product.id}/set-price/`, { price_type: target.type, price, effective_from: from, note })
      addToast({ type: 'success', title: 'Price set', message: `${target.product.name}: ${PRICE_LABEL[target.type]} ${formatCurrency(Number(price))} from ${from}` })
      qc.invalidateQueries()
      setPrice(''); setNote(''); onClose()
    } catch (e) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(e, 'Could not set the price.') })
    } finally {
      setSaving(false)
    }
  }
  const current = target && (target.type === 'retail' ? target.product.retail_price : target.product.wholesale_price)
  return (
    <Dialog open={!!target} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>{target?.product.name} — {target && PRICE_LABEL[target.type]}</DialogTitle></DialogHeader>
        {current && <p className="text-sm text-gray-500">Now {formatCurrency(Number(current.price))} since {current.since}</p>}
        <div className="space-y-3">
          <div><label className="block text-sm font-medium text-gray-700 mb-1">New price (₦ per unit)</label>
            <Input type="number" step="0.01" min="0" value={price} onChange={e => setPrice(e.target.value)} /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">From</label>
            <Input type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
            <Input value={note} onChange={e => setNote(e.target.value)} placeholder="Optional, e.g. NMDPRA review" /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={!price || Number(price) <= 0} loading={saving} onClick={save}>Set price</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PriceHistoryDialog({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { data } = useQuery<{ id: number; price_type: PriceType; price: string; effective_from: string; note: string; set_by: string | null }[]>({
    queryKey: ['product-prices', product?.id],
    queryFn: () => api.get(`products/${product!.id}/prices/`),
    enabled: !!product,
  })
  return (
    <Dialog open={!!product} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{product?.name} — price history</DialogTitle></DialogHeader>
        {!data?.length ? <p className="text-sm text-gray-500">No price set yet.</p> : (
          <Table>
            <TableHeader><TableRow><TableHead>From</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Price</TableHead><TableHead>Set by</TableHead></TableRow></TableHeader>
            <TableBody>{data.map(r => (
              <TableRow key={r.id}><TableCell>{r.effective_from}</TableCell><TableCell className="text-sm">{r.price_type === 'retail' ? 'Retail' : 'Wholesale'}</TableCell>
                <TableCell className="text-right font-mono">{formatCurrency(Number(r.price))}</TableCell>
                <TableCell className="text-xs text-gray-500">{r.set_by ?? '—'}{r.note ? ` · ${r.note}` : ''}</TableCell></TableRow>))}
            </TableBody>
          </Table>
        )}
        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
