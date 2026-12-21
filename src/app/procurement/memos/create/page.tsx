'use client'

import { Suspense, useState, useMemo, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQueryClient, useQuery } from '@tanstack/react-query'
import { SuggestInput } from '@/components/memo/SuggestInput'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { formatCurrency } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import { useAuthStore } from '@/store/authStore'
import { InvoiceAttachmentsField, syncMemoInvoices, type MemoAttachment } from '@/components/memo/MemoInvoices'
import {
  ArrowLeft,
  Plus,
  Trash2,
  Loader2,
  Search,
  UserPlus,
  Building2,
  TrendingUp,
  ShoppingCart,
  Receipt,
  ClipboardCheck,
  Wallet,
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

interface ExpenseType {
  id: number
  name: string
  description: string
}

type LineRefType = 'text' | 'item' | 'product'

interface MemoItemForm {
  ref_type: LineRefType
  item: number
  product: number
  description: string
  quantity: string
  unit_price: string
}

interface ExpenseLineForm {
  expense_type: string
  amount: string
  description: string
  receipt_number: string
}

type MemoType = 'procurement' | 'expense' | 'activity' | 'imprest'

// A line just says what is bought; picking a catalogue item or product is optional
const emptyItem = (): MemoItemForm => ({ ref_type: 'text', item: 0, product: 0, description: '', quantity: '', unit_price: '' })
const emptyExpenseLine = (): ExpenseLineForm => ({ expense_type: '', amount: '', description: '', receipt_number: '' })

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

const emptyItemForm = {
  name: '',
  description: '',
  category: '',
  unit_of_measure: '',
  cost_price: '',
  selling_price: '',
  minimum_stock_level: '0',
  reorder_point: '0',
}

const emptyProductForm = {
  name: '',
  description: '',
  unit_of_measure: '',
  cost_price: '',
  selling_price: '',
}

const emptyExpenseTypeForm = {
  name: '',
  description: '',
}

const emptyCategoryForm = {
  name: '',
  category_type: '',
  description: '',
}

const UNIT_OF_MEASURE_OPTIONS = [
  { value: 'liters', label: 'Litres' },
  { value: 'gallons', label: 'Gallons' },
  { value: 'kilograms', label: 'Kilograms' },
  { value: 'pieces', label: 'Pieces' },
]

const CATEGORY_TYPE_OPTIONS = [
  { value: 'fuel', label: 'Fuel' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'consumables', label: 'Consumables' },
]

const TRADING_ACTIVITIES = [
  { value: 'ago_trading', label: 'AGO Trading' },
  { value: 'pms_trading', label: 'PMS Trading' },
  { value: 'dpk_trading', label: 'DPK Trading' },
  { value: 'lpg_trading', label: 'LPG Trading' },
]

const TARGET_OPERATIONS = [
  { value: 'logistics', label: 'Logistics' },
  { value: 'ago_peddling', label: 'AGO Peddling' },
  { value: 'ago_trading', label: 'AGO Trading' },
  { value: 'ago_station', label: 'AGO Station' },
  { value: 'pms_peddling', label: 'PMS Peddling' },
  { value: 'pms_trading', label: 'PMS Trading' },
  { value: 'pms_station', label: 'PMS Station' },
  { value: 'dpk_peddling', label: 'DPK Peddling' },
  { value: 'dpk_trading', label: 'DPK Trading' },
  { value: 'dpk_station', label: 'DPK Station' },
  { value: 'lpg_peddling', label: 'LPG Peddling' },
  { value: 'lpg_trading', label: 'LPG Trading' },
  { value: 'lpg_station', label: 'LPG Station' },
  { value: 'lubricant_peddling', label: 'Lubricant Peddling' },
  { value: 'lubricant_trading', label: 'Lubricant Trading' },
  { value: 'lubricant_station', label: 'Lubricant Station' },
  { value: 'administration', label: 'Administration' },
]


const PRODUCT_TYPES = [
  { value: 'ago', label: 'AGO (Diesel)' },
  { value: 'pms', label: 'PMS (Petrol)' },
  { value: 'dpk', label: 'DPK (Kerosene)' },
  { value: 'lpg', label: 'LPG (Cooking Gas)' },
]

const MEMO_TYPES = [
  {
    value: 'procurement',
    label: 'Procurement',
    description: 'Purchase items or products from suppliers',
    icon: 'ShoppingCart',
  },
  {
    value: 'expense',
    label: 'Expense Approval',
    description: 'Approve business expenses and costs',
    icon: 'Receipt',
  },
  {
    value: 'activity',
    label: 'Activity Approval',
    description: 'Seek approval for business activities',
    icon: 'ClipboardCheck',
  },
  {
    value: 'imprest',
    label: 'Imprest Request',
    description: 'Ask for an imprest float, retired later with what was spent',
    icon: 'Wallet',
  },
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

  const [memoType, setMemoType] = useState<MemoType>(() => {
    const t = searchParams.get('type')
    return t === 'imprest' || t === 'expense' || t === 'activity' ? t : 'procurement'
  })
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

  // Invoices: what the memo already has (when editing), and changes saved with it
  const [existingInvoices, setExistingInvoices] = useState<MemoAttachment[]>([])
  const [removedInvoiceIds, setRemovedInvoiceIds] = useState<number[]>([])
  const [newInvoiceFiles, setNewInvoiceFiles] = useState<File[]>([])

  // Expense Approval fields
  const [businessUnit, setBusinessUnit] = useState('')
  const [relatedTrip, setRelatedTrip] = useState('')
  const [expenseLines, setExpenseLines] = useState<ExpenseLineForm[]>([emptyExpenseLine()])
  const [expenseJustification, setExpenseJustification] = useState('')

  // Activity Approval fields
  const [activityTitle, setActivityTitle] = useState('')
  const [activityDescription, setActivityDescription] = useState('')
  const [estimatedCost, setEstimatedCost] = useState('')
  const [activityJustification, setActivityJustification] = useState('')
  const [activityBusinessUnit, setActivityBusinessUnit] = useState('')
  const [expectedStartDate, setExpectedStartDate] = useState('')

  // Procurement delivery fields (optional)
  const [deliveryLocation, setDeliveryLocation] = useState('')
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('')

  // Add new supplier dialog
  const [newSupplierOpen, setNewSupplierOpen] = useState(false)
  const [supplierForm, setSupplierForm] = useState(emptySupplierForm)

  // Add new item dialog
  const [newItemOpen, setNewItemOpen] = useState(false)
  const [itemForm, setItemForm] = useState(emptyItemForm)
  const [currentLineIndex, setCurrentLineIndex] = useState<number | null>(null)

  // Add new product dialog
  const [newProductOpen, setNewProductOpen] = useState(false)
  const [productForm, setProductForm] = useState(emptyProductForm)

  // Add new expense type dialog
  const [newExpenseTypeOpen, setNewExpenseTypeOpen] = useState(false)
  const [expenseTypeForm, setExpenseTypeForm] = useState(emptyExpenseTypeForm)
  const [currentExpenseLineIndex, setCurrentExpenseLineIndex] = useState<number | null>(null)

  // Add new category dialog
  const [newCategoryOpen, setNewCategoryOpen] = useState(false)
  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm)

  const { user } = useAuthStore()

  const { data: suppliersData, isLoading: suppliersLoading } = useQuery({
    queryKey: ['suppliers-select', 'all'],
    queryFn: () => fetchAllAsPage<Supplier>('suppliers/'),
  })
  const { data: itemsData, isLoading: itemsLoading } = useQuery({
    queryKey: ['items-select-memo', 'all'],
    queryFn: () => fetchAllAsPage<ItemOrProduct>('items/'),
  })
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['products-select-memo', 'all'],
    queryFn: () => fetchAllAsPage<ItemOrProduct>('products/'),
  })
  const { data: categoriesData, isLoading: categoriesLoading } = useApiList<any>('item-categories-select', 'items/categories/', { page_size: 200 })
  const { data: expenseTypesData, isLoading: expenseTypesLoading } = useApiList<ExpenseType>('expense-types-select', 'expense-types/', { page_size: 200 })
  const createMutation = useApiCreate('memos/', 'memos')

  // Filter business units based on user's accessible business units
  // Expense and activity memos belong to a real unit (sent by id): the user's own units, or every
  // unit for company-wide users (admin, MD, COO, accounts)
  const wholeCompany = !!user?.has_all_unit_access || ['admin', 'managing_director', 'coo', 'accountant'].includes((user as any)?.role)
  const { data: allUnitsData } = useApiList<{ id: number; name: string }>('business-units-select', 'business-units/', { page_size: 200 })
  const availableBusinessUnits = useMemo(() => {
    const units = wholeCompany ? (allUnitsData?.results ?? []) : (user?.accessible_business_units_details ?? [])
    return units.map(u => ({ value: String(u.id), label: u.name }))
  }, [wholeCompany, allUnitsData, user?.accessible_business_units_details])
  const createSupplierMutation = useApiCreate<any>('suppliers/', 'suppliers')
  const createItemMutation = useApiCreate<any>('items/', 'items')
  const createProductMutation = useApiCreate<any>('products/', 'products')
  const createExpenseTypeMutation = useApiCreate<any>('expense-types/', 'expense-types')
  const createCategoryMutation = useApiCreate<any>('items/categories/', 'item-categories')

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
        setMemoType(memo?.memo_type || 'procurement')
        setExistingInvoices(memo?.attachments || [])
        setSupplierType(memo?.supplier_type === 'trading_unit' ? 'trading_unit' : 'external')
        setTradingActivity(memo?.trading_activity || '')
        setTargetActivity(memo?.target_activity || '')
        setSelectedSupplier(memo?.supplier ? String(memo.supplier) : '')
        setTitle(memo?.title || '')
        setDescription(memo?.description || '')

        // Load type-specific fields
        if (memo?.memo_type === 'expense') {
          setBusinessUnit(memo?.business_unit ? String(memo.business_unit) : '')
          setRelatedTrip(memo?.related_trip || '')
          setExpenseJustification(memo?.justification || '')
          if (Array.isArray(memo?.expense_lines) && memo.expense_lines.length > 0) {
            setExpenseLines(memo.expense_lines.map((e: any) => ({
              expense_type: e.expense_type || '',
              amount: String(e.amount || ''),
              description: e.description || '',
              receipt_number: e.receipt_number || '',
            })))
          }
        } else if (memo?.memo_type === 'imprest') {
          setEstimatedCost(String(memo?.estimated_cost || ''))
          setActivityJustification(memo?.justification || '')
          setActivityBusinessUnit(memo?.business_unit ? String(memo.business_unit) : '')
        } else if (memo?.memo_type === 'activity') {
          setActivityTitle(memo?.activity_title || '')
          setActivityDescription(memo?.activity_description || '')
          setEstimatedCost(String(memo?.estimated_cost || ''))
          setActivityJustification(memo?.justification || '')
          setActivityBusinessUnit(memo?.business_unit ? String(memo.business_unit) : '')
          setExpectedStartDate(memo?.expected_start_date || '')
        }

        // Load delivery fields for procurement memos
        if (memo?.memo_type === 'procurement') {
          setDeliveryLocation(memo?.delivery_location || '')
          setExpectedDeliveryDate(memo?.expected_delivery_date || '')
        }
        if (Array.isArray(memo?.items) && memo.items.length > 0) {
          setItems(
            memo.items.map((i: any) => ({
              ref_type: i.product ? 'product' : i.item ? 'item' : 'text',
              item: i.item ? Number(i.item) : 0,
              product: i.product ? Number(i.product) : 0,
              description: i.description || '',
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
  const categories = categoriesData?.results ?? []
  const expenseTypes = expenseTypesData?.results ?? []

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

  const handleCreateItem = () => {
    if (!itemForm.name || !itemForm.category || !itemForm.unit_of_measure) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Item name, category, and unit of measure are required.' })
      return
    }
    createItemMutation.mutate(itemForm, {
      onSuccess: (data: any) => {
        addToast({ type: 'success', title: 'Item Created', message: `${itemForm.name} has been added.` })
        setNewItemOpen(false)
        setItemForm(emptyItemForm)
        // Refresh items list and auto-select the new one
        queryClient.invalidateQueries({ queryKey: ['items-select-memo'] })
        if (data?.id && currentLineIndex !== null) {
          updateItem(currentLineIndex, 'item', Number(data.id))
        }
        setCurrentLineIndex(null)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create item.') })
      },
    })
  }

  const handleCreateProduct = () => {
    if (!productForm.name || !productForm.unit_of_measure) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Product name and unit of measure are required.' })
      return
    }
    createProductMutation.mutate(productForm, {
      onSuccess: (data: any) => {
        addToast({ type: 'success', title: 'Product Created', message: `${productForm.name} has been added.` })
        setNewProductOpen(false)
        setProductForm(emptyProductForm)
        // Refresh products list and auto-select the new one
        queryClient.invalidateQueries({ queryKey: ['products-select-memo'] })
        if (data?.id && currentLineIndex !== null) {
          updateItem(currentLineIndex, 'product', Number(data.id))
        }
        setCurrentLineIndex(null)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create product.') })
      },
    })
  }

  const handleCreateExpenseType = () => {
    if (!expenseTypeForm.name) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Expense type name is required.' })
      return
    }
    createExpenseTypeMutation.mutate(expenseTypeForm, {
      onSuccess: (data: any) => {
        addToast({ type: 'success', title: 'Expense Type Created', message: `${expenseTypeForm.name} has been added.` })
        setNewExpenseTypeOpen(false)
        setExpenseTypeForm(emptyExpenseTypeForm)
        // Refresh expense types list and auto-select the new one
        queryClient.invalidateQueries({ queryKey: ['expense-types-select'] })
        if (data?.id && currentExpenseLineIndex !== null) {
          updateExpenseLine(currentExpenseLineIndex, 'expense_type', String(data.id))
        }
        setCurrentExpenseLineIndex(null)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create expense type.') })
      },
    })
  }

  const handleCreateCategory = () => {
    if (!categoryForm.name || !categoryForm.category_type) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Category name and type are required.' })
      return
    }
    createCategoryMutation.mutate(categoryForm, {
      onSuccess: (data: any) => {
        addToast({ type: 'success', title: 'Category Created', message: `${categoryForm.name} has been added.` })
        setNewCategoryOpen(false)
        setCategoryForm(emptyCategoryForm)
        // Refresh categories list and auto-select the new one
        queryClient.invalidateQueries({ queryKey: ['item-categories-select'] })
        if (data?.id) {
          setItemForm({ ...itemForm, category: String(data.id) })
        }
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create category.') })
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

  const updateExpenseLine = (index: number, field: keyof ExpenseLineForm, value: string) => {
    const updated = [...expenseLines]
    updated[index] = { ...updated[index], [field]: value }
    setExpenseLines(updated)
  }

  const addExpenseLine = () => setExpenseLines([...expenseLines, emptyExpenseLine()])

  const removeExpenseLine = (index: number) => {
    if (expenseLines.length === 1) return
    setExpenseLines(expenseLines.filter((_, i) => i !== index))
  }

  const grandTotal = useMemo(() => {
    if (memoType === 'procurement') {
      return items.reduce((sum, item) => {
        return sum + Number(item.quantity || 0) * Number(item.unit_price || 0)
      }, 0)
    } else if (memoType === 'expense') {
      return expenseLines.reduce((sum, line) => sum + Number(line.amount || 0), 0)
    } else if (memoType === 'activity' || memoType === 'imprest') {
      return Number(estimatedCost || 0)
    }
    return 0
  }, [memoType, items, expenseLines, estimatedCost])

  const handleSubmit = () => {
    // Common validation
    if (!title.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please enter a memo title.' })
      return
    }

    let payload: any = {
      memo_type: memoType,
      title: title.trim(),
      description: description.trim(),
    }

    // Procurement Memo validation & payload
    if (memoType === 'procurement') {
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
      const named = (i: MemoItemForm) => (i.ref_type === 'item' ? i.item : i.ref_type === 'product' ? i.product : i.description.trim())
      const validItems = items.filter((i) => named(i) && i.quantity && i.unit_price)
      if (validItems.length === 0) {
        addToast({ type: 'error', title: 'Validation Error', message: 'Add at least one line: what is bought, the quantity and the price.' })
        return
      }

      payload = {
        ...payload,
        supplier_type: supplierType,
        trading_activity: supplierType === 'trading_unit' ? tradingActivity : null,
        target_activity: targetActivity || null,
        supplier: supplierType === 'external' ? Number(selectedSupplier) : null,
        delivery_location: deliveryLocation.trim() || null,
        expected_delivery_date: expectedDeliveryDate || null,
        items: validItems.map((i) => ({
          item: i.ref_type === 'item' && i.item ? Number(i.item) : null,
          product: i.ref_type === 'product' && i.product ? Number(i.product) : null,
          description: i.ref_type === 'text' ? i.description.trim() : '',
          quantity: i.quantity,
          unit_price: i.unit_price,
        })),
      }
    }
    // Expense Approval Memo validation & payload
    else if (memoType === 'expense') {
      if (!businessUnit) {
        addToast({ type: 'error', title: 'Validation Error', message: 'Please select a business unit.' })
        return
      }
      const validExpenses = expenseLines.filter((e) => e.expense_type && e.amount)
      if (validExpenses.length === 0) {
        addToast({ type: 'error', title: 'Validation Error', message: 'Add at least one valid expense line.' })
        return
      }

      payload = {
        ...payload,
        business_unit: businessUnit,
        related_trip: relatedTrip || null,
        justification: expenseJustification.trim(),
        expense_lines: validExpenses.map((e) => ({
          expense_type: e.expense_type,
          amount: e.amount,
          description: e.description,
          receipt_number: e.receipt_number,
        })),
      }
    }
    // Activity Approval Memo validation & payload
    else if (memoType === 'activity') {
      if (!activityTitle.trim()) {
        addToast({ type: 'error', title: 'Validation Error', message: 'Please enter activity title.' })
        return
      }
      if (!activityBusinessUnit) {
        addToast({ type: 'error', title: 'Validation Error', message: 'Please select a business unit.' })
        return
      }

      payload = {
        ...payload,
        activity_title: activityTitle.trim(),
        activity_description: activityDescription.trim(),
        estimated_cost: estimatedCost || '0',
        justification: activityJustification.trim(),
        business_unit: activityBusinessUnit,
        expected_start_date: expectedStartDate || null,
      }
    }

    // Imprest request: the amount, for which unit, and why
    else if (memoType === 'imprest') {
      if (!activityBusinessUnit) {
        addToast({ type: 'error', title: 'Validation Error', message: 'Please select the business unit the imprest is for.' })
        return
      }
      if (!(Number(estimatedCost) > 0)) {
        addToast({ type: 'error', title: 'Validation Error', message: 'Enter the amount of imprest requested.' })
        return
      }
      payload = {
        ...payload,
        estimated_cost: estimatedCost,
        justification: activityJustification.trim(),
        business_unit: activityBusinessUnit,
      }
    }

    // The memo is saved first; a failed invoice upload doesn't lose it
    const saveInvoices = async (memoId: number | string) => {
      if (!newInvoiceFiles.length && !removedInvoiceIds.length) return true
      try {
        await syncMemoInvoices(memoId, newInvoiceFiles, removedInvoiceIds)
        return true
      } catch (error: any) {
        addToast({
          type: 'error',
          title: 'Invoice not saved',
          message: `The memo was saved, but the invoice changes failed: ${extractErrorMessage(error, 'upload failed')}. Edit the memo to try again.`,
        })
        return false
      }
    }

    if (isEditing && editingId) {
      setSaving(true)
      api
        .patch(`memos/${editingId}/`, payload)
        .then(async () => {
          const invoicesSaved = await saveInvoices(editingId)
          queryClient.invalidateQueries({ queryKey: ['memos'] })
          queryClient.invalidateQueries({ queryKey: [`memo-${editingId}`] })
          if (invoicesSaved) addToast({ type: 'success', title: 'Memo Updated', message: 'Changes have been saved.' })
          router.push(`/procurement/memos/${editingId}`)
        })
        .catch((error: any) => {
          addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not update memo.') })
        })
        .finally(() => setSaving(false))
      return
    }

    createMutation.mutate(payload, {
      onSuccess: async (created: any) => {
        setSaving(true)
        const invoicesSaved = created?.id ? await saveInvoices(created.id) : true
        setSaving(false)
        queryClient.invalidateQueries({ queryKey: ['memos'] })
        if (!invoicesSaved) {
          router.push(`/procurement/memos/${created.id}`)
          return
        }
        addToast({ type: 'success', title: 'Memo Created', message: `${memoTypeLabel} has been created successfully.` })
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

  const memoTypeLabel = MEMO_TYPES.find(t => t.value === memoType)?.label || 'Memo'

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
              {isEditing ? `Edit ${memoTypeLabel}` : `Create ${memoTypeLabel}`}
            </h1>
            <p className="text-gray-600 mt-1">
              {isEditing
                ? 'Update memo details. Changes are saved against the existing memo number.'
                : 'Select memo type and fill out the form to create a new memo.'}
            </p>
          </div>
        </div>

        {/* Memo Type Selector - Only show when creating new memo */}
        {!isEditing && (
          <Card>
            <CardHeader>
              <CardTitle>Memo Type</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {MEMO_TYPES.map((type) => {
                  const IconComponent = type.value === 'procurement' ? ShoppingCart
                    : type.value === 'expense' ? Receipt
                    : type.value === 'imprest' ? Wallet
                    : ClipboardCheck

                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setMemoType(type.value as MemoType)}
                      className={`rounded-xl border-2 p-4 text-left transition-all ${
                        memoType === type.value
                          ? 'border-[#780E20] bg-[#780E20]/5 shadow-sm'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <div className="flex flex-col gap-3">
                        <div className={`rounded-lg p-2 w-fit ${
                          memoType === type.value ? 'bg-[#780E20]/10' : 'bg-gray-100'
                        }`}>
                          <IconComponent className={`w-5 h-5 ${
                            memoType === type.value ? 'text-[#780E20]' : 'text-gray-400'
                          }`} />
                        </div>
                        <div>
                          <span className={`text-sm font-semibold block ${
                            memoType === type.value ? 'text-[#780E20]' : 'text-gray-700'
                          }`}>
                            {type.label}
                          </span>
                          <p className="text-xs text-gray-500 mt-1">{type.description}</p>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Common Fields */}
            <Card>
              <CardHeader>
                <CardTitle>General Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-700">Memo body</label>
                    <button
                      type="button"
                      className="text-xs font-medium text-[#780E20] hover:underline"
                      onClick={() => {
                        if (description.trim() && !window.confirm('Replace what you have written with the outline?')) return
                        const amount = grandTotal > 0
                          ? `₦${grandTotal.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : '₦________'
                        setDescription(
                          `Background:\n[What has happened, and where we are now.]\n\n` +
                          `What we need:\n[What is required: items, work or service, and for which truck, station or unit.]\n\n` +
                          `Why it is needed:\n[The reason, and what happens if it is not done.]\n\n` +
                          `In view of the above, we humbly request that the sum of ${amount} only be approved and released ` +
                          `for the purpose stated.\n\nThank you.`
                        )
                      }}
                    >
                      Insert outline
                    </button>
                  </div>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Write the memo in your own words: what we need, why it is needed, and the request to release the amount."
                    rows={12}
                    className="leading-relaxed"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    This is the letter the reviewer and approver read and the one printed on the memo; the lines below are its breakdown.
                    {grandTotal > 0 && ` The memo total is ₦${grandTotal.toLocaleString('en-NG', { minimumFractionDigits: 2 })}: make sure the amount in your text matches.`}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* PROCUREMENT MEMO FORM */}
            {memoType === 'procurement' && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>Supplier Information</CardTitle>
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
                    {/* Trading → peddling is a stock transfer, not a memo: a memo only adds stock to the receiver */}
                    <a
                      href="/operations/trading/ago/transfers"
                      className="rounded-xl border-2 border-dashed border-gray-200 bg-white p-4 text-left transition-all hover:border-[#D6892E]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg p-2 bg-gray-100">
                          <TrendingUp className="w-5 h-5 text-gray-400" />
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-gray-700">From a Trading Unit?</span>
                          <p className="text-xs text-gray-500 mt-0.5">Use Transfers &amp; Receipts instead of a memo</p>
                        </div>
                      </div>
                    </a>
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
                      </SelectTrigger>
                      <SelectContent>
                        {TRADING_ACTIVITIES.map((ta) => (
                          <SelectItem key={ta.value} value={ta.value}>
                            {ta.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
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
                    </SelectTrigger>
                    <SelectContent>
                      {TARGET_OPERATIONS.map((op) => (
                        <SelectItem key={op.value} value={op.value}>{op.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-400 mt-1">Determines which business unit receives stock when goods arrive.</p>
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
                    const selectedOption = options.find(opt => opt.id === selectedId)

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
                                updated[index] = { ...updated[index], ref_type: 'text', item: 0, product: 0 }
                                setItems(updated)
                              }}
                              className={`px-3 py-1 text-xs font-medium transition-colors ${
                                item.ref_type === 'text'
                                  ? 'bg-gray-800 text-white'
                                  : 'bg-white text-gray-600 hover:bg-gray-50'
                              }`}
                            >
                              Describe it
                            </button>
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
                              {item.ref_type === 'text' ? 'What is bought' : item.ref_type === 'item' ? 'Item' : 'Product'}
                            </label>
                            {item.ref_type === 'text' ? (
                              <SuggestInput
                                value={item.description}
                                placeholder="e.g. Compressor kit"
                                onChange={(v) => updateItem(index, 'description', v)}
                                onPick={(sg) => setItems(prev => prev.map((l, i) => i !== index ? l : {
                                  ...l, description: sg.description,
                                  unit_price: l.unit_price || String(Number(sg.last_price)),
                                  quantity: l.quantity || (sg.last_quantity ? String(Number(sg.last_quantity)) : '1'),
                                }))}
                              />
                            ) : (
                            <div className="flex gap-1">
                              <Select
                                value={selectedId ? String(selectedId) : ''}
                                onValueChange={(val) => updateItem(index, fieldKey, Number(val))}
                              >
                                <SelectTrigger className="flex-1">
                                  <SelectValue placeholder={
                                    (item.ref_type === 'item' && itemsLoading) || (item.ref_type === 'product' && productsLoading)
                                      ? 'Loading...'
                                      : item.ref_type === 'item'
                                        ? 'Select item'
                                        : 'Select product'
                                  } />
                                </SelectTrigger>
                                <SelectContent>
                                  {(item.ref_type === 'item' && itemsLoading) || (item.ref_type === 'product' && productsLoading) ? (
                                    <div className="px-3 py-2 text-sm text-gray-400 text-center">
                                      <Loader2 className="w-4 h-4 animate-spin inline-block mr-2" />
                                      Loading...
                                    </div>
                                  ) : options.length === 0 ? (
                                    <div className="px-3 py-2 text-sm text-gray-400 text-center">
                                      No {item.ref_type === 'item' ? 'items' : 'products'} found. Click + to add one.
                                    </div>
                                  ) : (
                                    options.map((opt) => (
                                      <SelectItem key={opt.id} value={String(opt.id)}>
                                        {opt.name}
                                      </SelectItem>
                                    ))
                                  )}
                                </SelectContent>
                              </Select>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setCurrentLineIndex(index)
                                  if (item.ref_type === 'item') {
                                    setNewItemOpen(true)
                                  } else {
                                    setNewProductOpen(true)
                                  }
                                }}
                                className="flex-shrink-0 h-9 w-9 p-0 border-dashed border-[#780E20] text-[#780E20] hover:bg-[#780E20]/5"
                                title={item.ref_type === 'item' ? 'Add new item' : 'Add new product'}
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                            </div>
                            )}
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

            {/* Delivery Information (Optional) */}
            <Card>
              <CardHeader>
                <CardTitle>Delivery Information (Optional)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Location</label>
                  <Input
                    value={deliveryLocation}
                    onChange={(e) => setDeliveryLocation(e.target.value)}
                    placeholder="Enter delivery address or depot (e.g., Suleja Depot, Niger State)"
                  />
                  <p className="text-xs text-gray-400 mt-1">Specify where items/products should be delivered.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expected Delivery Date</label>
                  <Input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                  />
                  <p className="text-xs text-gray-400 mt-1">When do you expect the delivery?</p>
                </div>
              </CardContent>
            </Card>
              </>
            )}

            {/* EXPENSE APPROVAL MEMO FORM */}
            {memoType === 'expense' && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>Expense Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Business Unit <span className="text-red-500">*</span>
                      </label>
                      <Select value={businessUnit} onValueChange={setBusinessUnit}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select business unit" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableBusinessUnits.map((bu) => (
                            <SelectItem key={bu.value} value={bu.value}>{bu.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Related Trip (Optional)</label>
                      <Input
                        value={relatedTrip}
                        onChange={(e) => setRelatedTrip(e.target.value)}
                        placeholder="e.g., TRP-001, Leave blank if not applicable"
                      />
                      <p className="text-xs text-gray-400 mt-1">Link this expense to a specific trip if applicable.</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Justification</label>
                      <Textarea
                        value={expenseJustification}
                        onChange={(e) => setExpenseJustification(e.target.value)}
                        placeholder="Explain why these expenses are necessary..."
                        rows={3}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Expense Lines */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Expense Lines</CardTitle>
                      <Button variant="outline" size="sm" onClick={addExpenseLine}>
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        Add Expense
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {expenseLines.map((line, index) => (
                        <div key={index} className="rounded-lg border border-gray-200 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500 font-medium">Expense {index + 1}</span>
                            {expenseLines.length > 1 && (
                              <Button variant="ghost" size="sm" onClick={() => removeExpenseLine(index)} className="h-7 w-7 p-0">
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                              </Button>
                            )}
                          </div>

                          <div className="grid grid-cols-12 gap-2">
                            <div className="col-span-4">
                              <label className="block text-xs text-gray-500 mb-1">Expense Type</label>
                              <div className="flex gap-1">
                                <Select
                                  value={line.expense_type}
                                  onValueChange={(val) => updateExpenseLine(index, 'expense_type', val)}
                                >
                                  <SelectTrigger className="flex-1">
                                    <SelectValue placeholder="Select type" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {expenseTypes.map((type) => (
                                      <SelectItem key={type.id} value={String(type.id)}>{type.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setCurrentExpenseLineIndex(index)
                                    setNewExpenseTypeOpen(true)
                                  }}
                                  className="flex-shrink-0 h-9 w-9 p-0 border-dashed border-[#780E20] text-[#780E20] hover:bg-[#780E20]/5"
                                  title="Add new expense type"
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                            <div className="col-span-3">
                              <label className="block text-xs text-gray-500 mb-1">Amount</label>
                              <Input
                                type="number"
                                placeholder="0.00"
                                value={line.amount}
                                onChange={(e) => updateExpenseLine(index, 'amount', e.target.value)}
                              />
                            </div>
                            <div className="col-span-5">
                              <label className="block text-xs text-gray-500 mb-1">Receipt Number</label>
                              <Input
                                placeholder="Receipt #"
                                value={line.receipt_number}
                                onChange={(e) => updateExpenseLine(index, 'receipt_number', e.target.value)}
                              />
                            </div>
                            <div className="col-span-12">
                              <label className="block text-xs text-gray-500 mb-1">Description</label>
                              <SuggestInput
                                placeholder="What it is for, e.g. Brake lining"
                                value={line.description}
                                onChange={(v) => updateExpenseLine(index, 'description', v)}
                                onPick={(sg) => setExpenseLines(prev => prev.map((l, i) => i !== index ? l
                                  : { ...l, description: sg.description, amount: l.amount || String(Number(sg.last_price)) }))}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            {/* IMPREST REQUEST */}
            {memoType === 'imprest' && (
              <Card>
                <CardHeader>
                  <CardTitle>Imprest</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    An imprest is money advanced, not yet an expense. Once it is approved and paid, retire it from the memo
                    with the list of what was spent; the retirement puts each expense on its truck or in the fleet&apos;s books,
                    and from it you can ask for the imprest to be replenished.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        For <span className="text-red-500">*</span>
                      </label>
                      <Select value={activityBusinessUnit} onValueChange={setActivityBusinessUnit}>
                        <SelectTrigger><SelectValue placeholder="Select business unit" /></SelectTrigger>
                        <SelectContent>
                          {availableBusinessUnits.map((bu) => (
                            <SelectItem key={bu.value} value={bu.value}>{bu.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Amount requested <span className="text-red-500">*</span>
                      </label>
                      <Input type="number" placeholder="e.g. 5000000" value={estimatedCost}
                        onChange={(e) => setEstimatedCost(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">What it is for</label>
                    <Textarea rows={3} value={activityJustification} onChange={(e) => setActivityJustification(e.target.value)}
                      placeholder="e.g. Monthly imprest for truck repairs, papers and running costs, January 2027" />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ACTIVITY APPROVAL MEMO FORM */}
            {memoType === 'activity' && (
              <Card>
                <CardHeader>
                  <CardTitle>Activity Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Activity Title <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={activityTitle}
                      onChange={(e) => setActivityTitle(e.target.value)}
                      placeholder="Brief title for the activity"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Business Unit <span className="text-red-500">*</span>
                    </label>
                    <Select value={activityBusinessUnit} onValueChange={setActivityBusinessUnit}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select business unit" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableBusinessUnits.map((bu) => (
                          <SelectItem key={bu.value} value={bu.value}>{bu.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Activity Description</label>
                    <Textarea
                      value={activityDescription}
                      onChange={(e) => setActivityDescription(e.target.value)}
                      placeholder="Describe the activity in detail..."
                      rows={4}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Cost</label>
                      <Input
                        type="number"
                        value={estimatedCost}
                        onChange={(e) => setEstimatedCost(e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Expected Start Date</label>
                      <Input
                        type="date"
                        value={expectedStartDate}
                        onChange={(e) => setExpectedStartDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Business Justification</label>
                    <Textarea
                      value={activityJustification}
                      onChange={(e) => setActivityJustification(e.target.value)}
                      placeholder="Explain why this activity is necessary and beneficial..."
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Invoices — every memo type */}
            <InvoiceAttachmentsField
              existing={existingInvoices}
              removedIds={removedInvoiceIds}
              onRemovedIdsChange={setRemovedInvoiceIds}
              newFiles={newInvoiceFiles}
              onNewFilesChange={setNewInvoiceFiles}
              onError={(message) => addToast({ type: 'error', title: 'Invoice not added', message })}
            />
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
                    <span className="text-gray-500">Memo Type</span>
                    <span className="font-medium">{memoTypeLabel}</span>
                  </div>

                  {memoType === 'procurement' && (
                    <>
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
                        <span className="font-medium text-right">
                          {supplierType === 'external'
                            ? (selectedSupplier ? suppliers.find((s) => s.id === Number(selectedSupplier))?.name || '-' : '-')
                            : (tradingActivity ? TRADING_ACTIVITIES.find(ta => ta.value === tradingActivity)?.label || '-' : '-')
                          }
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Target Operation</span>
                        <span className="font-medium text-right">
                          {targetActivity ? TARGET_OPERATIONS.find(op => op.value === targetActivity)?.label || '-' : '-'}
                        </span>
                      </div>
                    </>
                  )}

                  {memoType === 'expense' && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Business Unit</span>
                        <span className="font-medium text-right">
                          {businessUnit ? availableBusinessUnits.find(bu => bu.value === businessUnit)?.label || '-' : '-'}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Expense Lines</span>
                        <span className="font-medium">{expenseLines.filter(e => e.expense_type && e.amount).length} of {expenseLines.length}</span>
                      </div>
                      {relatedTrip && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Related Trip</span>
                          <span className="font-medium">{relatedTrip}</span>
                        </div>
                      )}
                    </>
                  )}

                  {memoType === 'activity' && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Business Unit</span>
                        <span className="font-medium text-right">
                          {activityBusinessUnit ? availableBusinessUnits.find(bu => bu.value === activityBusinessUnit)?.label || '-' : '-'}
                        </span>
                      </div>
                      {expectedStartDate && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Start Date</span>
                          <span className="font-medium">{new Date(expectedStartDate).toLocaleDateString()}</span>
                        </div>
                      )}
                    </>
                  )}
                  {memoType === 'imprest' && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">For</span>
                      <span className="font-medium text-right">
                        {activityBusinessUnit ? availableBusinessUnits.find(bu => bu.value === activityBusinessUnit)?.label || '-' : '-'}
                      </span>
                    </div>
                  )}
                </div>
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-gray-700">
                      {memoType === 'activity' ? 'Estimated Cost' : memoType === 'imprest' ? 'Imprest requested' : 'Total Amount'}
                    </span>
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

        {/* Add New Item Dialog */}
        <Dialog open={newItemOpen} onOpenChange={setNewItemOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Item</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  placeholder="Item name"
                />
                <p className="text-xs text-gray-400 mt-1">Item code will be auto-generated.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-1">
                    <Select value={itemForm.category} onValueChange={(val) => setItemForm({ ...itemForm, category: val })}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat: any) => (
                          <SelectItem key={cat.id} value={String(cat.id)}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setNewCategoryOpen(true)}
                      className="flex-shrink-0 h-9 w-9 p-0 border-dashed border-[#780E20] text-[#780E20] hover:bg-[#780E20]/5"
                      title="Add new category"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unit of Measure <span className="text-red-500">*</span>
                  </label>
                  <Select value={itemForm.unit_of_measure} onValueChange={(val) => setItemForm({ ...itemForm, unit_of_measure: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      {UNIT_OF_MEASURE_OPTIONS.map((unit) => (
                        <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea
                  value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                  placeholder="Item description"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cost Price</label>
                  <Input
                    type="number"
                    value={itemForm.cost_price}
                    onChange={(e) => setItemForm({ ...itemForm, cost_price: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price</label>
                  <Input
                    type="number"
                    value={itemForm.selling_price}
                    onChange={(e) => setItemForm({ ...itemForm, selling_price: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Stock Level</label>
                  <Input
                    type="number"
                    value={itemForm.minimum_stock_level}
                    onChange={(e) => setItemForm({ ...itemForm, minimum_stock_level: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reorder Point</label>
                  <Input
                    type="number"
                    value={itemForm.reorder_point}
                    onChange={(e) => setItemForm({ ...itemForm, reorder_point: e.target.value })}
                    placeholder="0"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNewItemOpen(false)} disabled={createItemMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleCreateItem} loading={createItemMutation.isPending}>
                Add Item
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add New Product Dialog */}
        <Dialog open={newProductOpen} onOpenChange={setNewProductOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Product</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="Product name (e.g., AGO, PMS, LPG)"
                />
                <p className="text-xs text-gray-400 mt-1">Product code will be auto-generated.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit of Measure <span className="text-red-500">*</span>
                </label>
                <Select value={productForm.unit_of_measure} onValueChange={(val) => setProductForm({ ...productForm, unit_of_measure: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {UNIT_OF_MEASURE_OPTIONS.map((unit) => (
                      <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Product description"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cost Price</label>
                  <Input
                    type="number"
                    value={productForm.cost_price}
                    onChange={(e) => setProductForm({ ...productForm, cost_price: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price</label>
                  <Input
                    type="number"
                    value={productForm.selling_price}
                    onChange={(e) => setProductForm({ ...productForm, selling_price: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNewProductOpen(false)} disabled={createProductMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleCreateProduct} loading={createProductMutation.isPending}>
                Add Product
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add New Expense Type Dialog */}
        <Dialog open={newExpenseTypeOpen} onOpenChange={setNewExpenseTypeOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Expense Type</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Expense Type Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={expenseTypeForm.name}
                  onChange={(e) => setExpenseTypeForm({ ...expenseTypeForm, name: e.target.value })}
                  placeholder="e.g., Fuel, Maintenance, Toll Fees"
                />
                <p className="text-xs text-gray-400 mt-1">Create a new category for expenses.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea
                  value={expenseTypeForm.description}
                  onChange={(e) => setExpenseTypeForm({ ...expenseTypeForm, description: e.target.value })}
                  placeholder="Optional description of this expense type..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNewExpenseTypeOpen(false)} disabled={createExpenseTypeMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleCreateExpenseType} loading={createExpenseTypeMutation.isPending}>
                Add Expense Type
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add New Category Dialog */}
        <Dialog open={newCategoryOpen} onOpenChange={setNewCategoryOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Item Category</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  placeholder="e.g., Vehicle Parts, Safety Equipment"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category Type <span className="text-red-500">*</span>
                </label>
                <Select value={categoryForm.category_type} onValueChange={(val) => setCategoryForm({ ...categoryForm, category_type: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category type" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_TYPE_OPTIONS.map((type) => (
                      <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-400 mt-1">Classify this category as Fuel, Accessories, or Consumables.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  placeholder="Optional description of this category..."
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNewCategoryOpen(false)} disabled={createCategoryMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleCreateCategory} loading={createCategoryMutation.isPending}>
                Add Category
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
