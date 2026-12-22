'use client'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Pagination } from '@/components/ui/Pagination'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate, useApiDelete } from '@/hooks/useApiQuery'
import { formatCurrency } from '@/lib/utils'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { extractErrorMessage } from '@/lib/errorUtils'
import { useAuthStore } from '@/store/authStore'
import Link from 'next/link'
import {
  Plus,
  Search,
  Loader2,
  Edit2,
  Trash2,
  Users,
  UserPlus,
  Fuel,
  Droplets,
  TrendingUp,
  Truck,
} from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

type CustomerType = 'peddling' | 'lubricant' | 'trading' | 'logistics'

interface CustomerCategory {
  id: number
  name: string
  is_active: boolean
}

interface Customer {
  id: number
  customer_type: CustomerType
  customer_type_display: string
  name: string
  display_name?: string
  code: string
  phone: string
  email: string
  tin?: string
  address: string
  categories: number[] | CustomerCategory[]
  credit_limit: number
  current_balance: number
  status: string
  is_active: boolean
  is_internal?: boolean
  internal_vehicle?: number | null
  internal_vehicle_plate?: string | null
  internal_business_unit?: number | null
  internal_business_unit_name?: string | null
}

type InternalKind = 'vehicle' | 'unit' | 'office'

// ── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10

const CUSTOMER_TYPES: { value: CustomerType; label: string; icon: typeof Fuel; description: string; color: string; bgColor: string; borderColor: string; ringColor: string }[] = [
  {
    value: 'peddling',
    label: 'Peddling',
    icon: Fuel,
    description: 'Door-to-door retail distribution',
    color: 'text-[#D6892E]',
    bgColor: 'bg-[#D6892E]/10',
    borderColor: 'border-[#D6892E]',
    ringColor: 'ring-[#D6892E]/30',
  },
  {
    value: 'lubricant',
    label: 'Lubricant',
    icon: Droplets,
    description: 'Lubricant and oil products',
    color: 'text-[#164E20]',
    bgColor: 'bg-[#164E20]/10',
    borderColor: 'border-[#164E20]',
    ringColor: 'ring-[#164E20]/30',
  },
  {
    value: 'trading',
    label: 'Trading',
    icon: TrendingUp,
    description: 'Bulk and wholesale trading',
    color: 'text-[#780E20]',
    bgColor: 'bg-[#780E20]/10',
    borderColor: 'border-[#780E20]',
    ringColor: 'ring-[#780E20]/30',
  },
  {
    value: 'logistics',
    label: 'Logistics',
    icon: Truck,
    description: 'Logistics and haulage customers',
    color: 'text-purple-600',
    bgColor: 'bg-purple-100',
    borderColor: 'border-purple-600',
    ringColor: 'ring-purple-600/30',
  },
]

const CUSTOMER_TYPE_MAP = Object.fromEntries(CUSTOMER_TYPES.map(t => [t.value, t]))

// ── Helpers ──────────────────────────────────────────────────────────────────

const statusBadge = (status: string) => {
  switch (status) {
    case 'active':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Active</Badge>
    case 'inactive':
      return <Badge variant="secondary">Inactive</Badge>
    case 'suspended':
      return <Badge variant="destructive">Suspended</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

const customerTypeBadge = (type: CustomerType) => {
  const config = CUSTOMER_TYPE_MAP[type]
  if (!config) return <Badge variant="secondary">{type}</Badge>
  const Icon = config.icon
  return (
    <Badge variant="outline" className={`${config.borderColor} ${config.color} ${config.bgColor} gap-1.5 font-medium`}>
      <Icon className="w-3 h-3" />
      {config.label}
    </Badge>
  )
}

const emptyForm = {
  customer_type: '' as CustomerType | '',
  name: '',
  phone: '',
  email: '',
  tin: '',
  address: '',
  credit_limit: '',
  categories: [] as number[],
  is_internal: false,
  internal_kind: 'vehicle' as InternalKind,
  internal_vehicle: '',
  internal_business_unit: '',
}

// ── Page Component ───────────────────────────────────────────────────────────

export default function CustomersPage() {
  const { addToast } = useToast()
  const { user } = useAuthStore()
  // Logistics hauls only for AYM-SHAFA: a Logistics-only user adds no customers
  const myUnits = user?.accessible_business_units_details ?? []
  const onlyLogistics = !user?.has_all_unit_access && myUnits.length > 0 &&
    myUnits.every(bu => (bu as any).activity_type === 'logistics' || bu.code?.toUpperCase().startsWith('LOGISTICS'))

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<CustomerType | 'all'>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)

  // Determine if user should be restricted to specific customer type based on their business unit
  const restrictedCustomerType = useMemo(() => {
    if (!user || user.has_all_unit_access || !user.accessible_business_units_details) {
      return null
    }

    const unitCodes = user.accessible_business_units_details.map(bu =>
      bu.code?.toLowerCase() || bu.name?.toLowerCase() || ''
    )

    // If user only has logistics access, restrict to logistics customers
    if (unitCodes.some(code => code.includes('logistics'))) {
      return 'logistics'
    }

    // If user only has peddling access, restrict to peddling customers
    if (unitCodes.some(code => code.includes('peddling'))) {
      return 'peddling'
    }

    // If user only has trading access, restrict to trading customers
    if (unitCodes.some(code => code.includes('trading'))) {
      return 'trading'
    }

    return null
  }, [user?.accessible_business_units_details, user?.has_all_unit_access])

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search

    // Apply customer type filter
    // If user is restricted to a specific type, use that; otherwise use the selected filter
    const effectiveTypeFilter = restrictedCustomerType || typeFilter
    if (effectiveTypeFilter !== 'all') {
      p.customer_type = effectiveTypeFilter
    }

    // Also try business unit filtering (if backend supports it)
    if (user && !user.has_all_unit_access && user.accessible_business_units_details) {
      const businessUnitIds = user.accessible_business_units_details.map(bu => bu.id)
      if (businessUnitIds.length > 0) {
        p.business_unit__in = businessUnitIds.join(',')
      }
    }

    return p
  }, [page, search, typeFilter, restrictedCustomerType, user?.accessible_business_units_details, user?.has_all_unit_access])

  const { data, isLoading } = useApiList<Customer>('customers', 'customers/', params)
  const { data: categoriesData } = useApiList<CustomerCategory>('customer-categories', 'customers/categories/', { page_size: 100 })
  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles-all', 'all'],
    queryFn: () => fetchAllAsPage<{ id: number; plate_number: string; vehicle_type: string }>('logistics/vehicles/'),
  })
  const { data: unitsData } = useApiList<{ id: number; name: string }>('business-units-all', 'business-units/', { page_size: 100 })
  const createMutation = useApiCreate<Customer>('customers/', 'customers')
  const updateMutation = useApiUpdate<Customer>('customers/', 'customers')
  const deleteMutation = useApiDelete('customers/', 'customers')

  const customers = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const categories = categoriesData?.results ?? []

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (customer: Customer) => {
    setEditing(customer)
    const catIds = customer.categories.map((c: any) => (typeof c === 'number' ? c : c.id))
    setForm({
      customer_type: customer.customer_type,
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      tin: customer.tin || '',
      address: customer.address || '',
      credit_limit: String(customer.credit_limit || ''),
      categories: catIds,
      is_internal: !!customer.is_internal,
      internal_kind: customer.internal_business_unit ? 'unit' : customer.internal_vehicle ? 'vehicle' : (customer.is_internal ? 'office' : 'vehicle'),
      internal_vehicle: customer.internal_vehicle ? String(customer.internal_vehicle) : '',
      internal_business_unit: customer.internal_business_unit ? String(customer.internal_business_unit) : '',
    })
    setDialogOpen(true)
  }

  const toggleCategory = (catId: number) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(catId)
        ? prev.categories.filter((id) => id !== catId)
        : [...prev.categories, catId],
    }))
  }

  const handleSubmit = () => {
    if (!form.customer_type) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a customer type.' })
      return
    }
    if (!form.name || (!form.phone && !form.is_internal)) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Name and phone are required.' })
      return
    }
    if (form.is_internal && form.internal_kind === 'vehicle' && !form.internal_vehicle) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Select the company vehicle this account fuels.' })
      return
    }
    if (form.is_internal && form.internal_kind === 'unit' && !form.internal_business_unit) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Select the business unit this account represents.' })
      return
    }

    const payload = {
      customer_type: form.customer_type,
      name: form.name,
      phone: form.phone,
      email: form.email,
      tin: form.tin.trim(),
      address: form.address,
      credit_limit: form.credit_limit || '0',
      categories: form.categories,
      is_internal: form.is_internal,
      internal_vehicle: form.is_internal && form.internal_kind === 'vehicle' ? Number(form.internal_vehicle) : null,
      internal_business_unit: form.is_internal && form.internal_kind === 'unit' ? Number(form.internal_business_unit) : null,
    }

    if (editing) {
      updateMutation.mutate(
        { id: editing.id, data: payload },
        {
          onSuccess: () => {
            addToast({ type: 'success', title: 'Customer Updated', message: `${form.name} has been updated.` })
            setDialogOpen(false)
          },
          onError: (error: any) => {
            addToast({ type: 'error', title: 'Update Failed', message: extractErrorMessage(error, 'Could not update customer.') })
          },
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Customer Added', message: `${form.name} has been added.` })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Creation Failed', message: extractErrorMessage(error, 'Could not add customer.') })
        },
      })
    }
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'Customer Deleted', message: `${deleteTarget.name} has been removed.` })
        setDeleteTarget(null)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Delete Failed', message: extractErrorMessage(error, 'Could not delete customer.') })
        setDeleteTarget(null)
      },
    })
  }

  const getCategoryNames = (customer: Customer) => {
    if (!customer.categories || customer.categories.length === 0) return []
    return customer.categories.map((c: any) => {
      if (typeof c === 'object' && c.name) return c.name
      const found = categories.find((cat) => cat.id === c)
      return found?.name || `Category #${c}`
    })
  }

  const saving = createMutation.isPending || updateMutation.isPending

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Customers</h1>
            <p className="text-gray-600 mt-1">Manage peddling, lubricant, trading, and logistics customers.</p>
          </div>
          {!onlyLogistics && (
            <Button onClick={openCreate}>
              <UserPlus className="w-4 h-4 mr-2" />
              Add Customer
            </Button>
          )}
        </div>

        {/* Type Filter Tabs */}
        {!restrictedCustomerType && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => { setTypeFilter('all'); setPage(1) }}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                typeFilter === 'all'
                  ? 'bg-gradient-to-r from-[#780E20] to-[#9a1a30] text-white shadow-md shadow-[#780E20]/20'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <span className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                All Types
              </span>
            </button>
            {CUSTOMER_TYPES.map((type) => {
              const Icon = type.icon
              const isActive = typeFilter === type.value
              return (
                <button
                  key={type.value}
                  onClick={() => { setTypeFilter(type.value); setPage(1) }}
                  className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? `${type.bgColor} ${type.color} ${type.borderColor} border shadow-sm ring-2 ${type.ringColor}`
                      : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    {type.label}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {/* Show current filter for restricted users */}
        {restrictedCustomerType && (
          <div className="flex items-center gap-2">
            <div className="px-4 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-[#780E20] to-[#9a1a30] text-white shadow-md shadow-[#780E20]/20">
              <span className="flex items-center gap-2">
                {(() => {
                  const config = CUSTOMER_TYPE_MAP[restrictedCustomerType]
                  const Icon = config?.icon || Users
                  return (
                    <>
                      <Icon className="w-4 h-4" />
                      {config?.label || restrictedCustomerType} Customers
                    </>
                  )
                })()}
              </span>
            </div>
            <p className="text-sm text-gray-500">
              (Filtered by your business unit access)
            </p>
          </div>
        )}

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>
                {restrictedCustomerType
                  ? `${CUSTOMER_TYPE_MAP[restrictedCustomerType]?.label} Customers`
                  : typeFilter === 'all'
                  ? 'All Customers'
                  : `${CUSTOMER_TYPE_MAP[typeFilter]?.label} Customers`}
              </CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search customers..."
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
                <span className="ml-3 text-gray-500">Loading customers...</span>
              </div>
            ) : customers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Users className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No customers found</p>
                <p className="text-sm mt-1">
                  {search || typeFilter !== 'all' ? 'Try adjusting your filters.' : 'Add your first customer.'}
                </p>
                {!onlyLogistics && !search && typeFilter === 'all' && (
                  <Button className="mt-4" onClick={openCreate}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add Customer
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
                      <TableHead>Type</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Categories</TableHead>
                      <TableHead className="text-right">Credit Limit</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map((customer) => (
                      <TableRow key={customer.id}>
                        <TableCell>
                          <Link
                            href={`/customers/${customer.id}`}
                            className="font-medium text-[#780E20] hover:text-[#9a1a30] hover:underline transition-colors"
                          >
                            {customer.display_name || customer.name}
                          </Link>
                          {customer.is_internal && (
                            <Badge variant="outline" className="ml-2 text-[10px] px-1.5 py-0 border-gray-300 text-gray-600">
                              {customer.internal_business_unit_name ? `Unit: ${customer.internal_business_unit_name}`
                                : customer.internal_vehicle_plate ? `Company truck ${customer.internal_vehicle_plate}` : 'Company use'}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-gray-500">{customer.code}</TableCell>
                        <TableCell>{customerTypeBadge(customer.customer_type)}</TableCell>
                        <TableCell>{customer.phone}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {getCategoryNames(customer).map((name, i) => (
                              <Badge key={i} variant="outline" className="text-xs border-[#D6892E] text-[#D6892E]">
                                {name}
                              </Badge>
                            ))}
                            {getCategoryNames(customer).length === 0 && (
                              <span className="text-gray-400 text-sm">-</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(customer.credit_limit)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(customer.current_balance)}</TableCell>
                        <TableCell>{statusBadge(customer.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openEdit(customer)}>
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(customer)}>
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

        {/* Create / Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              {/* Customer Type Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Customer Type <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {CUSTOMER_TYPES.map((type) => {
                    const Icon = type.icon
                    const isSelected = form.customer_type === type.value
                    return (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => setForm({ ...form, customer_type: type.value })}
                        className={`relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                          isSelected
                            ? `${type.borderColor} ${type.bgColor} ring-2 ${type.ringColor}`
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-200 ${
                          isSelected ? `${type.bgColor} ${type.color}` : 'bg-gray-100 text-gray-500'
                        }`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className={`text-sm font-semibold transition-colors duration-200 ${
                          isSelected ? type.color : 'text-gray-700'
                        }`}>
                          {type.label}
                        </span>
                        <span className="text-[11px] text-gray-500 text-center leading-tight">{type.description}</span>
                        {isSelected && (
                          <div className={`absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center ${type.bgColor}`}>
                            <svg className={`w-3 h-3 ${type.color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Customer name"
                />
                {!editing && (
                  <p className="text-xs text-gray-400 mt-1">Customer code will be auto-generated based on type.</p>
                )}
                {editing && (
                  <p className="text-xs text-gray-400 mt-1">Code: <span className="font-mono font-medium text-[#780E20]">{editing.code}</span></p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone {!form.is_internal && <span className="text-red-500">*</span>}
                  </label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+234 800 000 0000"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="customer@email.com"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tax ID (TIN)</label>
                <Input
                  value={form.tin}
                  onChange={(e) => setForm({ ...form, tin: e.target.value })}
                  placeholder="e.g. 12345678-0001"
                />
                <p className="text-xs text-gray-400 mt-1">A business customer&apos;s TIN: their invoices are cleared with NRS (e-invoicing). Leave blank for individuals.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <Textarea
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Customer address"
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Credit Limit</label>
                <Input
                  type="number"
                  value={form.credit_limit}
                  onChange={(e) => setForm({ ...form, credit_limit: e.target.value })}
                  placeholder="0.00"
                />
              </div>

              {/* Internal account: company truck, office or another business unit */}
              <div className="rounded-lg border border-gray-200 p-3 space-y-3">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_internal}
                    onChange={(e) => setForm({ ...form, is_internal: e.target.checked })}
                    className="mt-0.5 rounded border-gray-300 text-[#780E20] focus:ring-[#780E20]"
                  />
                  <span>
                    <span className="block text-sm font-medium text-gray-700">Company account</span>
                    <span className="block text-xs text-gray-500">
                      A company truck, office or other business unit, not an outside buyer.
                      Product it draws is not counted as a sale to a customer.
                    </span>
                  </span>
                </label>
                {form.is_internal && (
                  <div className="space-y-3 pl-6">
                    <div className="grid grid-cols-3 gap-2">
                      {([['vehicle', 'Company truck'], ['office', 'Office / other'], ['unit', 'Another unit']] as [InternalKind, string][]).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setForm({ ...form, internal_kind: k })}
                          className={`rounded-md border px-2 py-1.5 text-xs font-medium ${form.internal_kind === k ? 'border-[#780E20] bg-[#780E20]/5 text-[#780E20]' : 'border-gray-200 text-gray-600'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {form.internal_kind === 'vehicle' && (
                      <select
                        aria-label="Company vehicle"
                        value={form.internal_vehicle}
                        onChange={(e) => setForm({ ...form, internal_vehicle: e.target.value })}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      >
                        <option value="">Select vehicle…</option>
                        {(vehiclesData?.results ?? []).map(v => (
                          <option key={v.id} value={v.id}>{v.plate_number}: {v.vehicle_type}</option>
                        ))}
                      </select>
                    )}
                    {form.internal_kind === 'unit' && (
                      <select
                        aria-label="Business unit"
                        value={form.internal_business_unit}
                        onChange={(e) => setForm({ ...form, internal_business_unit: e.target.value })}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      >
                        <option value="">Select business unit…</option>
                        {(unitsData?.results ?? []).map(u => (
                          <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                      </select>
                    )}
                    <p className="text-xs text-gray-500">
                      {form.internal_kind === 'unit'
                        ? 'Sales are revenue for this unit, owed by the other unit and settled internally. Never expected at the bank.'
                        : 'Product is issued at cost and booked as an expense (truck fuelling for a vehicle). Nothing is owed or lodged.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Categories multi-select checkboxes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Categories</label>
                {categories.length === 0 ? (
                  <p className="text-sm text-gray-400">No categories available.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {categories.filter(c => c.is_active).map((cat) => (
                      <label
                        key={cat.id}
                        className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                          form.categories.includes(cat.id)
                            ? 'border-[#780E20] bg-[#780E20]/5'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={form.categories.includes(cat.id)}
                          onChange={() => toggleCategory(cat.id)}
                          className="rounded border-gray-300 text-[#780E20] focus:ring-[#780E20]"
                        />
                        <span className="text-sm">{cat.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={saving}>
                {editing ? 'Save Changes' : 'Add Customer'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          title="Delete Customer"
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
