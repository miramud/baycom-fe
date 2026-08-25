'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  Plus,
  Search,
  Loader2,
  Package,
  Eye,
} from 'lucide-react'

interface Asset {
  id: number
  asset_number: string
  name: string
  category_name: string
  asset_type: string
  brand: string
  model: string
  status: string
  purchase_date: string
  purchase_cost: number
  current_value: number
  assigned_to_name: string | null
  assigned_date: string | null
  current_location: string
}

const PAGE_SIZE = 10

export default function AssetsPage() {
  const router = useRouter()
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (statusFilter !== 'all') p.status = statusFilter
    if (typeFilter !== 'all') p.asset_type = typeFilter
    return p
  }, [page, search, statusFilter, typeFilter])

  const { data, isLoading } = useApiList<Asset>('assets', 'hr/assets/', params)

  const assets = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      available: { color: 'bg-[#164E20]', label: 'Available' },
      in_use: { color: 'bg-blue-600', label: 'In Use' },
      under_maintenance: { color: 'bg-orange-600', label: 'Under Maintenance' },
      retired: { color: 'bg-gray-600', label: 'Retired' },
      damaged: { color: 'bg-red-600', label: 'Damaged' },
    }
    const config = variants[status] || { color: 'bg-gray-400', label: status }
    return (
      <Badge className={config.color}>
        {config.label}
      </Badge>
    )
  }

  const getTypeBadge = (type: string) => {
    const labels: Record<string, string> = {
      vehicle: 'Vehicle',
      equipment: 'Equipment',
      furniture: 'Furniture',
      computer: 'Computer',
      electronics: 'Electronics',
      other: 'Other',
    }
    return labels[type] || type
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Asset Management</h1>
            <p className="text-gray-600 mt-1">Track company assets, assignments, and maintenance.</p>
          </div>
          <Button onClick={() => router.push('/hr/assets/create')}>
            <Plus className="w-4 h-4 mr-2" />
            Add Asset
          </Button>
        </div>

        {/* Filters & Search */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Assets</CardTitle>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search assets..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                    className="pl-10"
                  />
                </div>
                <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="in_use">In Use</SelectItem>
                    <SelectItem value="under_maintenance">Under Maintenance</SelectItem>
                    <SelectItem value="retired">Retired</SelectItem>
                    <SelectItem value="damaged">Damaged</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={(val) => { setTypeFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="vehicle">Vehicle</SelectItem>
                    <SelectItem value="equipment">Equipment</SelectItem>
                    <SelectItem value="furniture">Furniture</SelectItem>
                    <SelectItem value="computer">Computer</SelectItem>
                    <SelectItem value="electronics">Electronics</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading assets...</span>
              </div>
            ) : assets.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Package className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No assets found</p>
                <p className="text-sm mt-1">
                  {search || statusFilter !== 'all' || typeFilter !== 'all'
                    ? 'Try adjusting your filters.'
                    : 'Add your first asset.'}
                </p>
                {!search && statusFilter === 'all' && typeFilter === 'all' && (
                  <Button className="mt-4" onClick={() => router.push('/hr/assets/create')}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Asset
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Asset #</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Brand/Model</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead className="text-right">Current Value</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assets.map((asset) => (
                      <TableRow key={asset.id}>
                        <TableCell className="font-mono text-xs text-gray-500">
                          {asset.asset_number}
                        </TableCell>
                        <TableCell className="font-medium">
                          {asset.name}
                          <br />
                          <span className="text-xs text-gray-500">{asset.current_location}</span>
                        </TableCell>
                        <TableCell>{asset.category_name}</TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-600">
                            {getTypeBadge(asset.asset_type)}
                          </span>
                        </TableCell>
                        <TableCell>
                          {asset.brand} {asset.model}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(asset.status)}
                        </TableCell>
                        <TableCell>
                          {asset.assigned_to_name ? (
                            <div>
                              <div className="font-medium text-sm">{asset.assigned_to_name}</div>
                              <div className="text-xs text-gray-500">
                                Since {formatDate(asset.assigned_date || '')}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(asset.current_value)}
                          <br />
                          <span className="text-xs text-gray-500">
                            From {formatCurrency(asset.purchase_cost)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/hr/assets/${asset.id}`)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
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
      </div>
    </AppLayout>
  )
}
