'use client'

import { Suspense, useState, useMemo, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { formatCurrency } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import {
  ArrowLeft,
  Plus,
  Trash2,
  Loader2,
  Search,
  UserPlus,
  Building2,
  TrendingUp,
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

type LineRefType = 'item' | 'product'

interface MemoItemForm {
  ref_type: LineRefType
  item: number
  product: number
  quantity: string
  unit_price: string
}

const emptyItem = (): MemoItemForm => ({ ref_type: 'item', item: 0, product: 0, quantity: '', unit_price: '' })

const emptySupplierForm = {
  name: '',
  phone: '',
  email: '',
  address: '',
  contact_person: '',
  bank_name: '',
  bank_account_number: '',
  bank_account_name: '',
}

const TRADING_ACTIVITIES = [
  { value: 'ago_trading', label: 'AGO Trading' },
  { value: 'pms_trading', label: 'PMS Trading' },
  { value: 'dpk_trading', label: 'DPK Trading' },
  { value: 'lpg_trading', label: 'LPG Trading' },
]

const TARGET_OPERATIONS = [
  { value: 'ago_peddling', label: 'AGO Peddling' },
  { value: 'ago_trading', label: 'AGO Trading' },
  { value: 'pms_peddling', label: 'PMS Peddling' },
  { value: 'pms_trading', label: 'PMS Trading' },
  { value: 'dpk_peddling', label: 'DPK Peddling' },
  { value: 'dpk_trading', label: 'DPK Trading' },
  { value: 'lpg_peddling', label: 'LPG Peddling' },
  { value: 'lpg_trading', label: 'LPG Trading' },
  { value: 'lubricant_peddling', label: 'Lubricant Peddling' },
  { value: 'lubricant_trading', label: 'Lubricant Trading' },
]

export default function CreateMemoPage() {
  return (
    <Suspense
      fallback={
        <AppLayout>
          <div className="flex items-center justify-center py-32">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Loading...</span>
          </div>
        </AppLayout>
      }
    >
      <CreateMemoForm />
    </Suspense>
  )
}

function CreateMemoForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const editingId = searchParams.get('id')
  const isEditing = !!editingId
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [supplierType, setSupplierType] = useState<'external' | 'trading_unit'>('external')
  const [tradingActivity, setTradingActivity] = useState('')
  const [targetActivity, setTargetActivity] = useState('')
  const [selectedSupplier, setSelectedSupplier] = useState('')
  const [supplierSearch, setSupplierSearch] = useState('')
  const [supplierDropdownOpen, setSupplierDropdownOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [items, setItems] = useState<MemoItemForm[]>([emptyItem()])
  const [loadingExisting, setLoadingExisting] = useState(isEditing)
  const [saving, setSaving] = useState(false)

  // Add new supplier dialog
  const [newSupplierOpen, setNewSupplierOpen] = useState(false)
  const [supplierForm, setSupplierForm] = useState(emptySupplierForm)

  const { data: suppliersData } = useApiList<Supplier>('suppliers-select', 'suppliers/', { page_size: 200 })
  const { data: itemsData } = useApiList<ItemOrProduct>('items-select-memo', 'items/', { page_size: 200 })
  const { data: productsData } = useApiList<ItemOrProduct>('products-select-memo', 'products/', { page_size: 200 })
  const createMutation = useApiCreate('memos/', 'memos')
  const createSupplierMutation = useApiCreate<any>('suppliers/', 'suppliers')

  useEffect(() => {
    if (!editingId) return
    let alive = true
    ;(async () => {
      try {
        const memo: any = await api.get(`memos/${editingId}/`)
        if (!alive) return
        if (memo?.status === 'approved') {
          addToast({ type: 'error', title: 'Locked', message: 'Approved memos cannot be edited.' })
          router.replace(`/procurement/memos/${editingId}`)
          return
        }
        setSupplierType(memo?.supplier_type === 'trading_unit' ? 'trading_unit' : 'external')
        setTradingActivity(memo?.trading_activity || '')
        setTargetActivity(memo?.target_activity || '')
        setSelectedSupplier(memo?.supplier ? String(memo.supplier) : '')
        setTitle(memo?.title || '')
        setDescription(memo?.description || '')
        if (Array.isArray(memo?.items) && memo.items.length > 0) {
          setItems(
            memo.items.map((i: any) => ({
              ref_type: i.product ? 'product' : 'item',
              item: i.item ? Number(i.item) : 0,
              product: i.product ? Number(i.product) : 0,
              quantity: String(i.quantity ?? ''),
              unit_price: String(i.unit_price ?? ''),
            })),
          )
        }
      } catch (err: any) {
        addToast({ type: 'error', title: 'Load failed', message: extractErrorMessage(err, 'Could not load memo for editing.') })
      } finally {
        if (alive) setLoadingExisting(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [editingId, addToast, router])

  const suppliers = suppliersData?.results ?? []
  const itemsList = itemsData?.results ?? []
  const productsList = productsData?.results ?? []

  // Filtered suppliers for search
  const filteredSuppliers = useMemo(() => {
    if (!supplierSearch) return suppliers
    const q = supplierSearch.toLowerCase()
    return suppliers.filter(s =>
      s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    )
  }, [suppliers, supplierSearch])

  const selectedSupplierObj = suppliers.find(s => String(s.id) === selectedSupplier)
  const supplierDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (supplierDropdownRef.current && !supplierDropdownRef.current.contains(e.target as Node)) {
        setSupplierDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleCreateSupplier = () => {
    if (!supplierForm.name || !supplierForm.phone) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Supplier name and phone are required.' })
      return
    }
    createSupplierMutation.mutate(supplierForm, {
      onSuccess: (data: any) => {
        addToast({ type: 'success', title: 'Supplier Created', message: `${supplierForm.name} has been added.` })
        setNewSupplierOpen(false)
        setSupplierForm(emptySupplierForm)
        // Refresh suppliers list and auto-select the new one
        queryClient.invalidateQueries({ queryKey: ['suppliers-select'] })
        if (data?.id) {
          setSelectedSupplier(String(data.id))
        }
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create supplier.') })
      },
    })
  }

  const updateItem = (index: number, field: keyof MemoItemForm, value: any) => {
    const updated = [...items]
    updated[index] = { ...updated[index], [field]: value }
    setItems(updated)
  }

  const addItem = () => setItems([...items, emptyItem()])

  const removeItem = (index: number) => {
    if (items.length === 1) return
    setItems(items.filter((_, i) => i !== index))
  }

  const grandTotal = items.reduce((sum, item) => {
    return sum + Number(item.quantity || 0) * Number(item.unit_price || 0)
  }, 0)

  const handleSubmit = () => {
    if (supplierType === 'external' && !selectedSupplier) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a supplier.' })
      return
    }
    if (supplierType === 'trading_unit' && !tradingActivity) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a trading activity.' })
      return
    }
    if (!targetActivity) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a target operation.' })
      return
    }
    if (!title.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please enter a memo title.' })
      return
    }
    const validItems = items.filter((i) => (i.ref_type === 'item' ? i.item : i.product) && i.quantity && i.unit_price)
    if (validItems.length === 0) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Add at least one valid line item.' })
      return
    }

    const payload = {
      supplier_type: supplierType,
      trading_activity: supplierType === 'trading_unit' ? tradingActivity : null,
      target_activity: targetActivity || null,
      supplier: supplierType === 'external' ? Number(selectedSupplier) : null,
      title: title.trim(),
      description: description.trim(),
      items: validItems.map((i) => ({
        item: i.ref_type === 'item' && i.item ? Number(i.item) : null,
        product: i.ref_type === 'product' && i.product ? Number(i.product) : null,
        quantity: i.quantity,
        unit_price: i.unit_price,
      })),
    }

    if (isEditing && editingId) {
      setSaving(true)
      api
        .patch(`memos/${editingId}/`, payload)
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ['memos'] })
          queryClient.invalidateQueries({ queryKey: [`memo-${editingId}`] })
          addToast({ type: 'success', title: 'Memo Updated', message: 'Changes have been saved.' })
          router.push(`/procurement/memos/${editingId}`)
        })
        .catch((error: any) => {
          addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not update memo.') })
        })
        .finally(() => setSaving(false))
      return
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Memo Created', message: 'Procurement memo has been created successfully.' })
        router.push('/procurement/memos')
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create memo.') })
      },
    })
  }

  if (loadingExisting) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading memo...</span>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(isEditing ? `/procurement/memos/${editingId}` : '/procurement/memos')
            }
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {isEditing ? 'Edit Procurement Memo' : 'Create Procurement Memo'}
            </h1>
            <p className="text-gray-600 mt-1">
              {isEditing
                ? 'Update memo details. Changes are saved against the existing memo number.'
                : 'Fill out the form to create a new procurement memo.'}
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Memo Details */}
            <Card>
              <CardHeader>
                <CardTitle>Memo Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Supplier Type Toggle */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Supplier Type <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => { setSupplierType('external'); setTradingActivity('') }}
                      className={`rounded-xl border-2 p-4 text-left transition-all ${
                        supplierType === 'external'
                          ? 'border-[#780E20] bg-[#780E20]/5'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`rounded-lg p-2 ${
                          supplierType === 'external' ? 'bg-[#780E20]/10' : 'bg-gray-100'
                        }`}>
                          <Building2 className={`w-5 h-5 ${
                            supplierType === 'external' ? 'text-[#780E20]' : 'text-gray-400'
                          }`} />
                        </div>
                        <div>
                          <span className={`text-sm font-semibold ${
                            supplierType === 'external' ? 'text-[#780E20]' : 'text-gray-700'
                          }`}>
                            External Supplier
                          </span>
                          <p className="text-xs text-gray-500 mt-0.5">Purchase from registered suppliers</p>
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setSupplierType('trading_unit'); setSelectedSupplier('') }}
                      className={`rounded-xl border-2 p-4 text-left transition-all ${
                        supplierType === 'trading_unit'
                          ? 'border-[#D6892E] bg-[#D6892E]/5'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`rounded-lg p-2 ${
                          supplierType === 'trading_unit' ? 'bg-[#D6892E]/10' : 'bg-gray-100'
                        }`}>
                          <TrendingUp className={`w-5 h-5 ${
                            supplierType === 'trading_unit' ? 'text-[#D6892E]' : 'text-gray-400'
                          }`} />
                        </div>
                        <div>
                          <span className={`text-sm font-semibold ${
                            supplierType === 'trading_unit' ? 'text-[#D6892E]' : 'text-gray-700'
                          }`}>
                            Trading Business Unit
                          </span>
                          <p className="text-xs text-gray-500 mt-0.5">Internal trading unit supply</p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* External Supplier Search */}
                {supplierType === 'external' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Supplier <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-2">
                      <div className="flex-1 relative" ref={supplierDropdownRef}>
                        <div
                          className="flex items-center border border-gray-300 rounded-lg px-3 py-2 cursor-pointer hover:border-gray-400 transition-colors"
                          onClick={() => setSupplierDropdownOpen(!supplierDropdownOpen)}
                        >
                          <Search className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                          {selectedSupplierObj ? (
                            <span className="text-sm text-gray-900 truncate">{selectedSupplierObj.name} <span className="text-gray-400 font-mono text-xs">({selectedSupplierObj.code})</span></span>
                          ) : (
                            <span className="text-sm text-gray-400">Search or select supplier...</span>
                          )}
                        </div>
                        {supplierDropdownOpen && (
                          <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-hidden">
                            <div className="p-2 border-b border-gray-100">
                              <Input
                                value={supplierSearch}
                                onChange={(e) => setSupplierSearch(e.target.value)}
                                placeholder="Type to search suppliers..."
                                className="text-sm"
                                autoFocus
                              />
                            </div>
                            <div className="max-h-48 overflow-y-auto">
                              {filteredSuppliers.length === 0 ? (
                                <div className="px-3 py-4 text-center text-sm text-gray-400">
                                  No suppliers found
                                </div>
                              ) : (
                                filteredSuppliers.map((s) => (
                                  <button
                                    key={s.id}
                                    type="button"
                                    className={`w-full text-left px-3 py-2.5 text-sm hover:bg-gray-50 transition-colors flex items-center justify-between ${
                                      selectedSupplier === String(s.id) ? 'bg-[#780E20]/5 text-[#780E20]' : 'text-gray-700'
                                    }`}
                                    onClick={() => {
                                      setSelectedSupplier(String(s.id))
                                      setSupplierDropdownOpen(false)
                                      setSupplierSearch('')
                                    }}
                                  >
                                    <span className="font-medium">{s.name}</span>
                                    <span className="text-xs text-gray-400 font-mono">{s.code}</span>
                                  </button>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => { setNewSupplierOpen(true); setSupplierDropdownOpen(false) }}
                        className="flex-shrink-0 border-dashed border-[#780E20] text-[#780E20] hover:bg-[#780E20]/5"
                      >
                        <UserPlus className="w-4 h-4 mr-1" />
                        Add New
                      </Button>
                    </div>
                  </div>
                )}

                {/* Trading Activity Dropdown */}
                {supplierType === 'trading_unit' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Trading Activity <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={tradingActivity}
                      onValueChange={(val) => setTradingActivity(val)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select trading activity" />
                        <SelectContent>
                          {TRADING_ACTIVITIES.map((ta) => (
                            <SelectItem key={ta.value} value={ta.value}>
                              {ta.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </SelectTrigger>
                    </Select>
                  </div>
                )}

                {/* Target Operation */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Target Operation <span className="text-red-500">*</span>
                  </label>
                  <Select value={targetActivity} onValueChange={setTargetActivity}>
                    <SelectTrigger>
                      <SelectValue placeholder="Which operation is this memo for?" />
                      <SelectContent>
                        {TARGET_OPERATIONS.map((op) => (
                          <SelectItem key={op.value} value={op.value}>{op.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                  <p className="text-xs text-gray-400 mt-1">Determines which business unit receives stock when goods arrive.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter memo title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the purpose of this procurement memo..."
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Line Items */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Line Items</CardTitle>
                  <Button variant="outline" size="sm" onClick={addItem}>
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Add Line
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {items.map((item, index) => {
                    const options = item.ref_type === 'item' ? itemsList : productsList
                    const selectedId = item.ref_type === 'item' ? item.item : item.product
                    const fieldKey = item.ref_type === 'item' ? 'item' : 'product'
                    const lineTotal = Number(item.quantity || 0) * Number(item.unit_price || 0)

                    return (
                      <div key={index} className="rounded-lg border border-gray-200 p-4 space-y-3">
                        {/* Line header with toggle */}
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 font-medium">Line {index + 1}</span>
                          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => {
                                const updated = [...items]
                                updated[index] = { ...updated[index], ref_type: 'item', item: 0, product: 0 }
                                setItems(updated)
                              }}
                              className={`px-3 py-1 text-xs font-medium transition-colors ${
                                item.ref_type === 'item'
                                  ? 'bg-[#780E20] text-white'
                                  : 'bg-white text-gray-600 hover:bg-gray-50'
                              }`}
                            >
                              Item
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = [...items]
                                updated[index] = { ...updated[index], ref_type: 'product', item: 0, product: 0 }
                                setItems(updated)
                              }}
                              className={`px-3 py-1 text-xs font-medium transition-colors ${
                                item.ref_type === 'product'
                                  ? 'bg-[#D6892E] text-white'
                                  : 'bg-white text-gray-600 hover:bg-gray-50'
                              }`}
                            >
                              Product
                            </button>
                          </div>
                          <div className="flex-1" />
                          {items.length > 1 && (
                            <Button variant="ghost" size="sm" onClick={() => removeItem(index)} className="h-7 w-7 p-0">
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </Button>
                          )}
                        </div>

                        {/* Line fields */}
                        <div className="grid grid-cols-12 gap-2 items-end">
                          <div className="col-span-5">
                            <label className="block text-xs text-gray-500 mb-1">
                              {item.ref_type === 'item' ? 'Item' : 'Product'}
                            </label>
                            <Select
                              value={selectedId ? String(selectedId) : ''}
                              onValueChange={(val) => updateItem(index, fieldKey, Number(val))}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder={item.ref_type === 'item' ? 'Select item' : 'Select product'} />
                                <SelectContent>
                                  {options.map((opt) => (
                                    <SelectItem key={opt.id} value={String(opt.id)}>
                                      {opt.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </SelectTrigger>
                            </Select>
                          </div>
                          <div className="col-span-2">
                            <label className="block text-xs text-gray-500 mb-1">Quantity</label>
                            <Input
                              type="number"
                              placeholder="Qty"
                              value={item.quantity}
                              onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                            />
                          </div>
                          <div className="col-span-3">
                            <label className="block text-xs text-gray-500 mb-1">Unit Price</label>
                            <Input
                              type="number"
                              placeholder="0.00"
                              value={item.unit_price}
                              onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                            />
                          </div>
                          <div className="col-span-2 text-right pb-2">
                            <span className="text-sm font-semibold text-gray-700">
                              {formatCurrency(lineTotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Summary */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Line Items</span>
                    <span className="font-medium">{items.filter((i) => (i.ref_type === 'item' ? i.item : i.product)).length} of {items.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Supplier Type</span>
                    <span className="font-medium">
                      {supplierType === 'external' ? 'External' : 'Trading Unit'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">
                      {supplierType === 'external' ? 'Supplier' : 'Trading Activity'}
                    </span>
                    <span className="font-medium">
                      {supplierType === 'external'
                        ? (selectedSupplier ? suppliers.find((s) => s.id === Number(selectedSupplier))?.name || '-' : '-')
                        : (tradingActivity ? TRADING_ACTIVITIES.find(ta => ta.value === tradingActivity)?.label || '-' : '-')
                      }
                    </span>
                  </div>
                </div>
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-gray-700">Grand Total</span>
                    <span className="text-2xl font-bold text-[#780E20]">{formatCurrency(grandTotal)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              <Button
                className="w-full"
                onClick={handleSubmit}
                loading={createMutation.isPending || saving}
              >
                {isEditing ? 'Save Changes' : 'Create Memo'}
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() =>
                  router.push(isEditing ? `/procurement/memos/${editingId}` : '/procurement/memos')
                }
                disabled={createMutation.isPending || saving}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
        {/* Add New Supplier Dialog */}
        <Dialog open={newSupplierOpen} onOpenChange={setNewSupplierOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Supplier</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Supplier Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  placeholder="Supplier name"
                />
                <p className="text-xs text-gray-400 mt-1">Supplier code will be auto-generated.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={supplierForm.phone}
                    onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                    placeholder="+234 800 000 0000"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <Input
                    type="email"
                    value={supplierForm.email}
                    onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                    placeholder="supplier@email.com"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Person</label>
                <Input
                  value={supplierForm.contact_person}
                  onChange={(e) => setSupplierForm({ ...supplierForm, contact_person: e.target.value })}
                  placeholder="Contact person name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <Textarea
                  value={supplierForm.address}
                  onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                  placeholder="Supplier address"
                  rows={2}
                />
              </div>

              {/* Bank Details */}
              <div className="border-t border-gray-200 pt-4">
                <p className="text-sm font-semibold text-gray-800 mb-3">Bank Account Details</p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
                    <Input
                      value={supplierForm.bank_name}
                      onChange={(e) => setSupplierForm({ ...supplierForm, bank_name: e.target.value })}
                      placeholder="e.g. First Bank, GTBank"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
                      <Input
                        value={supplierForm.bank_account_number}
                        onChange={(e) => setSupplierForm({ ...supplierForm, bank_account_number: e.target.value })}
                        placeholder="0123456789"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Account Name</label>
                      <Input
                        value={supplierForm.bank_account_name}
                        onChange={(e) => setSupplierForm({ ...supplierForm, bank_account_name: e.target.value })}
                        placeholder="Account holder name"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNewSupplierOpen(false)} disabled={createSupplierMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleCreateSupplier} loading={createSupplierMutation.isPending}>
                Add Supplier
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
