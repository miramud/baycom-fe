'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { useToast } from '@/components/ui/Toast'
import { useQuery } from '@tanstack/react-query'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import api from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  ArrowLeft,
  Plus,
  Trash2,
  FileText,
  ClipboardList,
  Loader2,
} from 'lucide-react'

interface Supplier {
  id: number
  name: string
  code: string
}

interface ItemOrProduct {
  id: number
  name: string
  code: string
}

interface BusinessUnitOption {
  id: number
  name: string
  code: string
  activity_type: string | null
}

interface ApprovedMemo {
  id: number
  memo_number: string
  title: string
  supplier_name?: string
  supplier_detail?: { id: number; name: string }
  total_amount: number
  date?: string
  created_at?: string
}

type LineRefType = 'item' | 'product'

interface POItemForm {
  ref_type: LineRefType
  item: number
  product: number
  quantity: string
  unit_price: string
}

const emptyLine = (): POItemForm => ({ ref_type: 'item', item: 0, product: 0, quantity: '', unit_price: '' })

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'internal_settlement', label: 'Internal settlement' },
]

function CreatePurchaseOrderContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const fromMemo = searchParams.get('from_memo') === 'true'
  const { addToast } = useToast()

  // Mode toggle state
  const [mode, setMode] = useState<'standalone' | 'from_memo'>(fromMemo ? 'from_memo' : 'standalone')
  const [selectedMemoId, setSelectedMemoId] = useState<number | null>(null)
  const [showMemoSelector, setShowMemoSelector] = useState(fromMemo)
  const [memoLoading, setMemoLoading] = useState(false)

  // Standalone form state
  const [selectedSupplier, setSelectedSupplier] = useState('')
  const [selectedBU, setSelectedBU] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [paymentTerms, setPaymentTerms] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [expectedDelivery, setExpectedDelivery] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<POItemForm[]>([emptyLine()])

  const { data: suppliersData } = useQuery({
    queryKey: ['suppliers-po-create', 'all'],
    queryFn: () => fetchAllAsPage<Supplier>('suppliers/'),
  })
  const { data: itemsData } = useQuery({
    queryKey: ['items-po-create', 'all'],
    queryFn: () => fetchAllAsPage<ItemOrProduct>('items/'),
  })
  const { data: productsData } = useQuery({
    queryKey: ['products-po-create', 'all'],
    queryFn: () => fetchAllAsPage<ItemOrProduct>('products/'),
  })
  const { data: busData } = useApiList<BusinessUnitOption>('bus-po-create', 'business-units/', { page_size: 50 })
  const createMutation = useApiCreate<any>('purchase-orders/', 'purchase-orders')

  // Fetch approved memos
  const { data: memosData, isLoading: memosLoading } = useQuery({
    queryKey: ['approved-memos', 'all'],
    queryFn: () => fetchAllAsPage<ApprovedMemo>('memos/approved/'),
  })

  const suppliers = suppliersData?.results ?? []
  const itemsList = itemsData?.results ?? []
  const productsList = productsData?.results ?? []
  const businessUnits = (busData?.results ?? []).filter(bu => bu.activity_type)
  const approvedMemos = memosData?.results ?? []

  const lineTotal = (l: POItemForm) => Number(l.quantity || 0) * Number(l.unit_price || 0)
  const grandTotal = lines.reduce((sum, l) => sum + lineTotal(l), 0)

  const updateLine = (idx: number, field: keyof POItemForm, value: any) => {
    setLines(prev => {
      const copy = [...prev]
      copy[idx] = { ...copy[idx], [field]: value }
      return copy
    })
  }

  const addLine = () => setLines(prev => [...prev, emptyLine()])

  const removeLine = (idx: number) => {
    if (lines.length === 1) return
    setLines(prev => prev.filter((_, i) => i !== idx))
  }

  const handleSubmit = () => {
    if (!selectedSupplier) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a supplier.' })
      return
    }
    const validLines = lines.filter(l => (l.item || l.product) && l.quantity && l.unit_price)
    if (validLines.length === 0) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Add at least one valid line item.' })
      return
    }

    createMutation.mutate(
      {
        supplier: Number(selectedSupplier),
        business_unit: selectedBU ? Number(selectedBU) : null,
        title,
        description,
        payment_terms: paymentTerms,
        payment_method: paymentMethod,
        expected_delivery: expectedDelivery || null,
        notes,
        items: validLines.map(l => ({
          item: l.ref_type === 'item' && l.item ? Number(l.item) : null,
          product: l.ref_type === 'product' && l.product ? Number(l.product) : null,
          quantity: l.quantity,
          unit_price: l.unit_price,
        })),
      },
      {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Purchase Order Created', message: 'PO has been created successfully.' })
          router.push('/procurement/purchase-orders')
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create purchase order.') })
        },
      }
    )
  }

  const handleCreateFromMemo = async (memoId: number) => {
    setSelectedMemoId(memoId)
    setMemoLoading(true)
    try {
      const newPo = await api.post<{ id: number; po_number: string }>('purchase-orders/create-from-memo/', { memo_id: memoId })
      addToast({ type: 'success', title: 'Purchase Order Created', message: `PO ${newPo.po_number} has been created from the selected memo.` })
      router.push(`/procurement/purchase-orders/${newPo.id}`)
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Failed',
        message: extractErrorMessage(error, 'Could not create PO from memo.'),
      })
      setSelectedMemoId(null)
    } finally {
      setMemoLoading(false)
    }
  }

  const getMemoSupplierName = (memo: ApprovedMemo) => {
    if (memo.supplier_name) return memo.supplier_name
    if (memo.supplier_detail?.name) return memo.supplier_detail.name
    return '-'
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.push('/procurement/purchase-orders')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Create Purchase Order</h1>
            <p className="text-gray-500 text-sm mt-0.5">Create a new purchase order for a supplier.</p>
          </div>
        </div>

        {/* Mode Toggle Tabs */}
        <div className="flex rounded-lg border border-gray-200 overflow-hidden w-fit">
          <button
            type="button"
            onClick={() => {
              setMode('standalone')
              setShowMemoSelector(false)
            }}
            className={`px-5 py-2 text-sm font-medium transition-colors ${
              mode === 'standalone'
                ? 'bg-[#780E20] text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            Standalone
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('from_memo')
              setShowMemoSelector(true)
              setSelectedMemoId(null)
            }}
            className={`px-5 py-2 text-sm font-medium transition-colors flex items-center gap-2 ${
              mode === 'from_memo'
                ? 'bg-[#D6892E] text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            From Memo
          </button>
        </div>

        {/* From Memo Mode */}
        {mode === 'from_memo' && showMemoSelector && !selectedMemoId && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <FileText className="w-5 h-5 text-[#D6892E]" />
                Select Approved Memo
              </CardTitle>
            </CardHeader>
            <CardContent>
              {memosLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-[#D6892E]" />
                  <span className="ml-3 text-gray-500">Loading approved memos...</span>
                </div>
              ) : approvedMemos.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                  <ClipboardList className="w-12 h-12 mb-3 text-gray-300" />
                  <p className="text-lg font-medium">No approved memos available</p>
                  <p className="text-sm mt-1">All approved memos already have purchase orders, or none have been approved yet.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Memo #</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead className="text-right">Total Amount</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approvedMemos.map((memo) => (
                      <TableRow
                        key={memo.id}
                        className="cursor-pointer hover:bg-[#D6892E]/5 transition-colors"
                        onClick={() => handleCreateFromMemo(memo.id)}
                      >
                        <TableCell className="font-medium font-mono text-[#780E20]">
                          {memo.memo_number}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {memo.title || '-'}
                        </TableCell>
                        <TableCell>{getMemoSupplierName(memo)}</TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(memo.total_amount)}
                        </TableCell>
                        <TableCell>
                          {formatDate(memo.date || memo.created_at || '')}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-[#D6892E] text-[#D6892E] hover:bg-[#D6892E]/10"
                            disabled={memoLoading}
                            onClick={(e) => {
                              e.stopPropagation()
                              handleCreateFromMemo(memo.id)
                            }}
                          >
                            {memoLoading && selectedMemoId === memo.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                            ) : (
                              <Plus className="w-3.5 h-3.5 mr-1" />
                            )}
                            Create PO
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {/* From Memo - Loading state after selection */}
        {mode === 'from_memo' && memoLoading && selectedMemoId && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Creating purchase order from memo...</span>
          </div>
        )}

        {/* Standalone Form Mode */}
        {mode === 'standalone' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Supplier & Title */}
              <Card>
                <CardHeader>
                  <CardTitle>Order Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Supplier <span className="text-red-500">*</span>
                    </label>
                    <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select supplier" />
                        <SelectContent>
                          {suppliers.map(s => (
                            <SelectItem key={s.id} value={String(s.id)}>{s.name} ({s.code})</SelectItem>
                          ))}
                        </SelectContent>
                      </SelectTrigger>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Target Operation <span className="text-red-500">*</span>
                    </label>
                    <Select value={selectedBU} onValueChange={setSelectedBU}>
                      <SelectTrigger>
                        <SelectValue placeholder="Which operation is this PO for?" />
                        <SelectContent>
                          {businessUnits.map(bu => (
                            <SelectItem key={bu.id} value={String(bu.id)}>{bu.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </SelectTrigger>
                    </Select>
                    <p className="text-xs text-gray-400 mt-1">Stock will be added to this operation when goods are received.</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                    <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="PO title or reference" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Additional details..." rows={2} />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
                      <Input value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} placeholder="e.g. Net 30" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                      <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select method" />
                          <SelectContent>
                            {PAYMENT_METHODS.map(m => (
                              <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </SelectTrigger>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Expected Delivery</label>
                      <Input type="date" value={expectedDelivery} onChange={e => setExpectedDelivery(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                    <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Internal notes..." rows={2} />
                  </div>
                </CardContent>
              </Card>

              {/* Line Items */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Line Items <span className="text-red-500">*</span></CardTitle>
                    <Button variant="outline" size="sm" onClick={addLine}>
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Add Line
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {lines.map((line, idx) => {
                      const options = line.ref_type === 'item' ? itemsList : productsList
                      const selectedId = line.ref_type === 'item' ? line.item : line.product
                      const fieldKey = line.ref_type === 'item' ? 'item' : 'product'

                      return (
                        <div key={idx} className="rounded-lg border border-gray-200 p-3 space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500 font-medium">Line {idx + 1}</span>
                            <div className="flex rounded-lg border border-gray-200 overflow-hidden">
                              <button
                                type="button"
                                onClick={() => {
                                  const copy = [...lines]
                                  copy[idx] = { ...copy[idx], ref_type: 'item', item: 0, product: 0 }
                                  setLines(copy)
                                }}
                                className={`px-3 py-1 text-xs font-medium transition-colors ${
                                  line.ref_type === 'item' ? 'bg-[#780E20] text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                                }`}
                              >
                                Item
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const copy = [...lines]
                                  copy[idx] = { ...copy[idx], ref_type: 'product', item: 0, product: 0 }
                                  setLines(copy)
                                }}
                                className={`px-3 py-1 text-xs font-medium transition-colors ${
                                  line.ref_type === 'product' ? 'bg-[#D6892E] text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                                }`}
                              >
                                Product
                              </button>
                            </div>
                            <div className="flex-1" />
                            <span className="text-sm font-semibold text-gray-700">{formatCurrency(lineTotal(line))}</span>
                            {lines.length > 1 && (
                              <button type="button" onClick={() => removeLine(idx)} className="p-1 rounded text-red-400 hover:text-red-600">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-12 gap-2">
                            <div className="col-span-6">
                              <Select
                                value={selectedId ? String(selectedId) : ''}
                                onValueChange={val => updateLine(idx, fieldKey, Number(val))}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder={line.ref_type === 'item' ? 'Select item' : 'Select product'} />
                                  <SelectContent>
                                    {options.map(o => (
                                      <SelectItem key={o.id} value={String(o.id)}>{o.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </SelectTrigger>
                              </Select>
                            </div>
                            <div className="col-span-3">
                              <Input
                                type="number"
                                placeholder="Qty"
                                value={line.quantity}
                                onChange={e => updateLine(idx, 'quantity', e.target.value)}
                              />
                            </div>
                            <div className="col-span-3">
                              <Input
                                type="number"
                                placeholder="Unit Price"
                                value={line.unit_price}
                                onChange={e => updateLine(idx, 'unit_price', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar Summary */}
            <div className="space-y-6">
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Supplier</span>
                    <span className="font-medium">{suppliers.find(s => String(s.id) === selectedSupplier)?.name || '-'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Line Items</span>
                    <span className="font-medium">{lines.filter(l => l.item || l.product).length}</span>
                  </div>
                  {paymentTerms && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Payment Terms</span>
                      <span className="font-medium">{paymentTerms}</span>
                    </div>
                  )}
                  <div className="border-t pt-3">
                    <div className="flex justify-between">
                      <span className="font-semibold text-gray-700">Grand Total</span>
                      <span className="text-xl font-bold text-[#780E20]">{formatCurrency(grandTotal)}</span>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button variant="outline" className="flex-1" onClick={() => router.push('/procurement/purchase-orders')}>
                      Cancel
                    </Button>
                    <Button className="flex-1" onClick={handleSubmit} loading={createMutation.isPending}>
                      Create PO
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}

export default function CreatePurchaseOrderPage() {
  return (
    <Suspense fallback={
      <AppLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading...</span>
        </div>
      </AppLayout>
    }>
      <CreatePurchaseOrderContent />
    </Suspense>
  )
}
