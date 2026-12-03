'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { useToast } from '@/components/ui/Toast'
import { useApiDetail } from '@/hooks/useApiQuery'
import api from '@/lib/api-client'
import { fetchAllPages } from '@/lib/fetchAllPages'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  ArrowLeft,
  Loader2,
  Package,
  User,
  Calendar,
  MapPin,
  UserCheck,
  RotateCcw,
  Edit,
  History,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface Asset {
  id: number
  asset_number: string
  name: string
  category_name: string
  asset_type: string
  brand: string
  model: string
  serial_number: string
  status: string
  purchase_date: string
  purchase_cost: number
  supplier: string
  current_location: string
  depreciation_rate: number
  current_value: number
  assigned_to: number | null
  assigned_to_name: string | null
  assigned_date: string | null
  last_maintenance_date: string | null
  next_maintenance_date: string | null
  notes: string
}

interface AssignmentHistory {
  id: number
  employee_name: string
  employee_number: string
  assigned_date: string
  returned_date: string | null
  condition_on_assignment: string
  condition_on_return: string
  notes: string
}

interface Employee {
  id: number
  employee_number: string
  first_name: string
  last_name: string
  user_name?: string
}

export default function AssetDetailPage() {
  const router = useRouter()
  const params = useParams()
  const assetId = params?.id as string
  const { addToast } = useToast()

  const { data: asset, isLoading, refetch } = useApiDetail<Asset>('assets', `hr/assets/${assetId}/`)

  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [returnDialogOpen, setReturnDialogOpen] = useState(false)
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [assignments, setAssignments] = useState<AssignmentHistory[]>([])
  const [loadingAssignments, setLoadingAssignments] = useState(false)

  // Assign form
  const [selectedEmployee, setSelectedEmployee] = useState<string>('')
  const [assignDate, setAssignDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [assignCondition, setAssignCondition] = useState<string>('')
  const [assignNotes, setAssignNotes] = useState<string>('')
  const [assignSubmitting, setAssignSubmitting] = useState(false)

  // Return form
  const [returnDate, setReturnDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [returnCondition, setReturnCondition] = useState<string>('')
  const [returnNotes, setReturnNotes] = useState<string>('')
  const [returnSubmitting, setReturnSubmitting] = useState(false)

  useEffect(() => {
    if (assignDialogOpen) {
      fetchEmployees()
    }
  }, [assignDialogOpen])

  useEffect(() => {
    if (asset?.id) {
      fetchAssignmentHistory()
    }
  }, [asset?.id])

  const fetchEmployees = async () => {
    try {
      setLoadingEmployees(true)
      setEmployees(await fetchAllPages<Employee>('hr/employees/', { employment_status: 'active' }))
    } catch (error) {
      addToast({ type: 'error', title: 'Failed to load employees' })
    } finally {
      setLoadingEmployees(false)
    }
  }

  const fetchAssignmentHistory = async () => {
    try {
      setLoadingAssignments(true)
      const response: any = await api.get(`hr/asset-assignments/`, { asset: assetId, page_size: 50 })
      setAssignments(response.results || [])
    } catch (error) {
      console.error('Failed to load assignment history', error)
    } finally {
      setLoadingAssignments(false)
    }
  }

  const handleAssign = async () => {
    if (!selectedEmployee) {
      addToast({ type: 'error', title: 'Please select an employee' })
      return
    }

    try {
      setAssignSubmitting(true)
      await api.post(`hr/assets/${assetId}/assign/`, {
        employee: parseInt(selectedEmployee),
        assigned_date: assignDate,
        condition_on_assignment: assignCondition,
        notes: assignNotes,
      })
      addToast({ type: 'success', title: 'Asset assigned successfully' })
      setAssignDialogOpen(false)
      setSelectedEmployee('')
      setAssignCondition('')
      setAssignNotes('')
      refetch()
      fetchAssignmentHistory()
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to assign asset'
      addToast({ type: 'error', title: message })
    } finally {
      setAssignSubmitting(false)
    }
  }

  const handleReturn = async () => {
    if (!asset?.assigned_to) {
      addToast({ type: 'error', title: 'Asset is not currently assigned' })
      return
    }

    try {
      setReturnSubmitting(true)
      // Find the current active assignment
      const currentAssignment = assignments.find((a) => !a.returned_date)
      if (!currentAssignment) {
        addToast({ type: 'error', title: 'No active assignment found' })
        return
      }

      await api.post(`hr/asset-assignments/${currentAssignment.id}/return/`, {
        returned_date: returnDate,
        condition_on_return: returnCondition,
        notes: returnNotes,
      })
      addToast({ type: 'success', title: 'Asset returned successfully' })
      setReturnDialogOpen(false)
      setReturnCondition('')
      setReturnNotes('')
      refetch()
      fetchAssignmentHistory()
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to return asset'
      addToast({ type: 'error', title: message })
    } finally {
      setReturnSubmitting(false)
    }
  }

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

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading asset details...</span>
        </div>
      </AppLayout>
    )
  }

  if (!asset) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-16 text-gray-500">
          <Package className="w-12 h-12 mb-3 text-gray-300" />
          <p className="text-lg font-medium">Asset not found</p>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{asset.name}</h1>
              <p className="text-gray-600 mt-1 font-mono text-sm">{asset.asset_number}</p>
            </div>
          </div>
          <div className="flex gap-3">
            {!asset.assigned_to && asset.status === 'available' && (
              <Button onClick={() => setAssignDialogOpen(true)}>
                <UserCheck className="w-4 h-4 mr-2" />
                Assign Asset
              </Button>
            )}
            {asset.assigned_to && (
              <Button variant="outline" onClick={() => setReturnDialogOpen(true)}>
                <RotateCcw className="w-4 h-4 mr-2" />
                Return Asset
              </Button>
            )}
            <Button variant="outline" onClick={() => router.push(`/hr/assets/${assetId}/edit`)}>
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
        </div>

        {/* Asset Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Basic Information */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Asset Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Category</p>
                  <p className="font-medium">{asset.category_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Type</p>
                  <p className="font-medium">{getTypeBadge(asset.asset_type)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Brand</p>
                  <p className="font-medium">{asset.brand || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Model</p>
                  <p className="font-medium">{asset.model || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Serial Number</p>
                  <p className="font-medium font-mono text-sm">{asset.serial_number || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <div className="mt-1">{getStatusBadge(asset.status)}</div>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Current Location</p>
                  <p className="font-medium">{asset.current_location || '-'}</p>
                </div>
              </div>

              {asset.notes && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-sm text-gray-500 mb-2">Notes</p>
                  <p className="text-gray-700">{asset.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Summary Cards */}
          <div className="space-y-6">
            {/* Current Assignment */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <User className="w-4 h-4" />
                  Current Assignment
                </CardTitle>
              </CardHeader>
              <CardContent>
                {asset.assigned_to_name ? (
                  <div>
                    <p className="font-medium text-lg">{asset.assigned_to_name}</p>
                    <p className="text-sm text-gray-500 mt-1">
                      Since {formatDate(asset.assigned_date || '')}
                    </p>
                  </div>
                ) : (
                  <p className="text-gray-500">Not assigned</p>
                )}
              </CardContent>
            </Card>

            {/* Financial Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <DollarSign className="w-4 h-4" />
                  Financial Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500">Purchase Cost</p>
                  <p className="font-semibold text-lg">{formatCurrency(asset.purchase_cost)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Current Value</p>
                  <p className="font-semibold text-lg">{formatCurrency(asset.current_value)}</p>
                </div>
                {asset.depreciation_rate > 0 && (
                  <div>
                    <p className="text-sm text-gray-500">Depreciation Rate</p>
                    <p className="font-medium">{asset.depreciation_rate}% annually</p>
                  </div>
                )}
                {asset.supplier && (
                  <div>
                    <p className="text-sm text-gray-500">Supplier</p>
                    <p className="font-medium">{asset.supplier}</p>
                  </div>
                )}
                {asset.purchase_date && (
                  <div>
                    <p className="text-sm text-gray-500">Purchase Date</p>
                    <p className="font-medium">{formatDate(asset.purchase_date)}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Assignment History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="w-5 h-5" />
              Assignment History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingAssignments ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading history...</span>
              </div>
            ) : assignments.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <History className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p>No assignment history</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Assigned Date</TableHead>
                    <TableHead>Returned Date</TableHead>
                    <TableHead>Condition (Assigned)</TableHead>
                    <TableHead>Condition (Returned)</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.map((assignment) => (
                    <TableRow key={assignment.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{assignment.employee_name}</div>
                          <div className="text-xs text-gray-500">{assignment.employee_number}</div>
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(assignment.assigned_date)}</TableCell>
                      <TableCell>
                        {assignment.returned_date ? formatDate(assignment.returned_date) : '-'}
                      </TableCell>
                      <TableCell>{assignment.condition_on_assignment || '-'}</TableCell>
                      <TableCell>{assignment.condition_on_return || '-'}</TableCell>
                      <TableCell>
                        {assignment.returned_date ? (
                          <Badge className="bg-gray-600">Returned</Badge>
                        ) : (
                          <Badge className="bg-blue-600">Active</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Assign Dialog */}
        <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Assign Asset to Employee</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 px-7 pb-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Employee <span className="text-red-500">*</span>
                </label>
                <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                  <SelectTrigger>
                    <SelectValue placeholder={loadingEmployees ? 'Loading...' : 'Select employee'} />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id.toString()}>
                        {emp.user_name || `${emp.first_name} ${emp.last_name}`} ({emp.employee_number})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Assigned Date</label>
                <Input
                  type="date"
                  value={assignDate}
                  onChange={(e) => setAssignDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Condition on Assignment</label>
                <Textarea
                  value={assignCondition}
                  onChange={(e) => setAssignCondition(e.target.value)}
                  placeholder="Describe the condition of the asset..."
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                <Textarea
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Any additional notes..."
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setAssignDialogOpen(false)} disabled={assignSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleAssign} disabled={assignSubmitting}>
                {assignSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Assign Asset
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Return Dialog */}
        <Dialog open={returnDialogOpen} onOpenChange={setReturnDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Return Asset</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 px-7 pb-2">
              <div>
                <p className="text-sm text-gray-600">
                  Returning asset from: <span className="font-medium">{asset.assigned_to_name}</span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Return Date</label>
                <Input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Condition on Return</label>
                <Textarea
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value)}
                  placeholder="Describe the condition of the returned asset..."
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                <Textarea
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Any additional notes..."
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setReturnDialogOpen(false)} disabled={returnSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleReturn} disabled={returnSubmitting}>
                {returnSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Return Asset
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
