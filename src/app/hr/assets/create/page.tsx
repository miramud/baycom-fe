'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/Toast'
import { useApiCreate } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import {
  ArrowLeft,
  Loader2,
  Package,
} from 'lucide-react'

interface AssetCategory {
  id: number
  name: string
}

interface CreateAssetForm {
  name: string
  category: string
  asset_type: string
  brand: string
  model: string
  serial_number: string
  purchase_date: string
  purchase_cost: string
  supplier: string
  status: string
  current_location: string
  depreciation_rate: string
  current_value: string
  notes: string
}

const emptyForm: CreateAssetForm = {
  name: '',
  category: '',
  asset_type: 'equipment',
  brand: '',
  model: '',
  serial_number: '',
  purchase_date: '',
  purchase_cost: '',
  supplier: '',
  status: 'available',
  current_location: '',
  depreciation_rate: '',
  current_value: '',
  notes: '',
}

export default function CreateAssetPage() {
  const router = useRouter()
  const { addToast } = useToast()
  const [form, setForm] = useState<CreateAssetForm>(emptyForm)
  const [categories, setCategories] = useState<AssetCategory[]>([])
  const [loadingCategories, setLoadingCategories] = useState(true)

  const createMutation = useApiCreate<any>('hr/assets/', 'assets')

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true)
      const response: any = await api.get('hr/asset-categories/', { params: { page_size: 100 } })
      setCategories(response.data.results || [])
    } catch (error) {
      addToast({ type: 'error', title: 'Failed to load asset categories' })
    } finally {
      setLoadingCategories(false)
    }
  }

  const handleChange = (field: keyof CreateAssetForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!form.name.trim()) {
      addToast({ type: 'error', title: 'Asset name is required' })
      return
    }
    if (!form.category) {
      addToast({ type: 'error', title: 'Category is required' })
      return
    }
    if (!form.asset_type) {
      addToast({ type: 'error', title: 'Asset type is required' })
      return
    }

    const payload: any = {
      name: form.name,
      category: parseInt(form.category),
      asset_type: form.asset_type,
      status: form.status,
    }

    // Optional fields
    if (form.brand) payload.brand = form.brand
    if (form.model) payload.model = form.model
    if (form.serial_number) payload.serial_number = form.serial_number
    if (form.purchase_date) payload.purchase_date = form.purchase_date
    if (form.purchase_cost) payload.purchase_cost = parseFloat(form.purchase_cost)
    if (form.supplier) payload.supplier = form.supplier
    if (form.current_location) payload.current_location = form.current_location
    if (form.depreciation_rate) payload.depreciation_rate = parseFloat(form.depreciation_rate)
    if (form.current_value) payload.current_value = parseFloat(form.current_value)
    if (form.notes) payload.notes = form.notes

    createMutation.mutate(payload, {
      onSuccess: (data) => {
        addToast({ type: 'success', title: 'Asset created successfully' })
        router.push(`/hr/assets/${data.id}`)
      },
      onError: (error: any) => {
        const message = error.response?.data?.detail || 'Failed to create asset'
        addToast({ type: 'error', title: message })
      },
    })
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Add New Asset</h1>
            <p className="text-gray-600 mt-1">Create a new company asset</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Asset Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Asset Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Asset Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={form.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    placeholder="e.g., Dell Laptop, Toyota Hilux, Office Desk"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.category} onValueChange={(val) => handleChange('category', val)}>
                    <SelectTrigger>
                      <SelectValue placeholder={loadingCategories ? 'Loading...' : 'Select category'} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Asset Type <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.asset_type} onValueChange={(val) => handleChange('asset_type', val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="vehicle">Vehicle</SelectItem>
                      <SelectItem value="equipment">Equipment</SelectItem>
                      <SelectItem value="furniture">Furniture</SelectItem>
                      <SelectItem value="computer">Computer</SelectItem>
                      <SelectItem value="electronics">Electronics</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <Select value={form.status} onValueChange={(val) => handleChange('status', val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="available">Available</SelectItem>
                      <SelectItem value="in_use">In Use</SelectItem>
                      <SelectItem value="under_maintenance">Under Maintenance</SelectItem>
                      <SelectItem value="retired">Retired</SelectItem>
                      <SelectItem value="damaged">Damaged</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
                  <Input
                    value={form.brand}
                    onChange={(e) => handleChange('brand', e.target.value)}
                    placeholder="e.g., Dell, Toyota, Herman Miller"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Model</label>
                  <Input
                    value={form.model}
                    onChange={(e) => handleChange('model', e.target.value)}
                    placeholder="e.g., Latitude 5520, Hilux 2023"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Serial Number</label>
                  <Input
                    value={form.serial_number}
                    onChange={(e) => handleChange('serial_number', e.target.value)}
                    placeholder="e.g., SN123456789"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Current Location</label>
                  <Input
                    value={form.current_location}
                    onChange={(e) => handleChange('current_location', e.target.value)}
                    placeholder="e.g., Head Office, IT Department"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Purchase Information */}
          <Card>
            <CardHeader>
              <CardTitle>Purchase Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Purchase Date</label>
                  <Input
                    type="date"
                    value={form.purchase_date}
                    onChange={(e) => handleChange('purchase_date', e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Purchase Cost (₦)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.purchase_cost}
                    onChange={(e) => handleChange('purchase_cost', e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Supplier</label>
                  <Input
                    value={form.supplier}
                    onChange={(e) => handleChange('supplier', e.target.value)}
                    placeholder="e.g., Computer Warehouse Ltd"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Current Value (₦)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.current_value}
                    onChange={(e) => handleChange('current_value', e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Depreciation Rate (%)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.depreciation_rate}
                    onChange={(e) => handleChange('depreciation_rate', e.target.value)}
                    placeholder="e.g., 20.00"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Additional Information */}
          <Card>
            <CardHeader>
              <CardTitle>Additional Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  placeholder="Any additional notes about this asset..."
                  rows={4}
                />
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create Asset
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  )
}
