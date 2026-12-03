'use client'

import { useAuthStore } from '@/store/authStore'
import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import {
  Plus,
  Loader2,
  Wrench,
  Search,
  CheckCircle,
  XCircle,
  CheckCheck,
} from 'lucide-react'

interface MaintenanceRequest {
  id: number
  requested_by?: number | null
  request_number: string
  requested_by_name: string
  asset_name: string | null
  maintenance_type: string
  subject: string
  description: string
  estimated_cost: number
  actual_cost: number
  priority: string
  status: string
  approved_by_name: string | null
  approved_at: string | null
  completed_at: string | null
  created_at: string
}

const PAGE_SIZE = 10

const emptyForm = {
  maintenance_type: 'corrective',
  subject: '',
  description: '',
  estimated_cost: '',
  priority: 'medium',
}

export default function MaintenanceRequestsPage() {
  const me = useAuthStore().user as any
  const myId = me?.id                                  // whoever raised a request does not review it
  const reviewer = ['admin', 'coo', 'managing_director', 'hr_officer'].includes(me?.role)   // HR and management review
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [approveDialogOpen, setApproveDialogOpen] = useState(false)
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<MaintenanceRequest | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [approveNotes, setApproveNotes] = useState('')
  const [actualCost, setActualCost] = useState('')
  const [completeNotes, setCompleteNotes] = useState('')

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (statusFilter !== 'all') p.status = statusFilter
    return p
  }, [page, search, statusFilter])

  const { data, isLoading, refetch } = useApiList<MaintenanceRequest>('maintenance-requests', 'hr/maintenance-requests/', params)
  const createMutation = useApiCreate<MaintenanceRequest>('hr/maintenance-requests/', 'maintenance-requests')

  const requests = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const handleSubmit = () => {
    if (!form.subject || !form.description || !form.estimated_cost) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fill in all required fields.',
      })
      return
    }

    const payload = {
      ...form,
      estimated_cost: parseFloat(form.estimated_cost),
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        addToast({
          type: 'success',
          title: 'Maintenance Request Created',
          message: 'Maintenance request has been created successfully.',
        })
        setDialogOpen(false)
        setForm(emptyForm)
        refetch()
      },
      onError: (error: any) => {
        const message = extractErrorMessage(error)
        addToast({
          type: 'error',
          title: 'Error',
          message: message || 'Failed to create maintenance request.',
        })
      },
    })
  }

  const handleApproveReject = async (action: 'approve' | 'reject') => {
    if (!selectedRequest) return

    try {
      setActionLoading(true)
      await api.post(`hr/maintenance-requests/${selectedRequest.id}/approve/`, {
        action,
        notes: approveNotes,
      })

      addToast({
        type: 'success',
        title: action === 'approve' ? 'Request Approved' : 'Request Rejected',
        message: `Maintenance request has been ${action === 'approve' ? 'approved' : 'rejected'}.`,
      })
      setApproveDialogOpen(false)
      setSelectedRequest(null)
      setApproveNotes('')
      refetch()
    } catch (error: any) {
      const message = extractErrorMessage(error)
      addToast({
        type: 'error',
        title: 'Error',
        message: message || `Failed to ${action} request.`,
      })
    } finally {
      setActionLoading(false)
    }
  }

  const handleComplete = async () => {
    if (!selectedRequest) return

    try {
      setActionLoading(true)
      await api.post(`hr/maintenance-requests/${selectedRequest.id}/complete/`, {
        actual_cost: parseFloat(actualCost || '0'),
        notes: completeNotes,
      })

      addToast({
        type: 'success',
        title: 'Request Completed',
        message: 'Maintenance request has been marked as completed.',
      })
      setCompleteDialogOpen(false)
      setSelectedRequest(null)
      setActualCost('')
      setCompleteNotes('')
      refetch()
    } catch (error: any) {
      const message = extractErrorMessage(error)
      addToast({
        type: 'error',
        title: 'Error',
        message: message || 'Failed to complete request.',
      })
    } finally {
      setActionLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      draft: { color: 'bg-gray-500', label: 'Draft' },
      pending: { color: 'bg-yellow-600', label: 'Pending' },
      approved: { color: 'bg-blue-600', label: 'Approved' },
      in_progress: { color: 'bg-orange-600', label: 'In Progress' },
      completed: { color: 'bg-[#164E20]', label: 'Completed' },
      rejected: { color: 'bg-red-600', label: 'Rejected' },
      cancelled: { color: 'bg-gray-600', label: 'Cancelled' },
    }
    const config = variants[status] || { color: 'bg-gray-400', label: status }
    return (
      <Badge className={config.color}>
        {config.label}
      </Badge>
    )
  }

  const getPriorityBadge = (priority: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      low: { color: 'bg-gray-500', label: 'Low' },
      medium: { color: 'bg-blue-600', label: 'Medium' },
      high: { color: 'bg-red-600', label: 'High' },
    }
    const config = variants[priority] || { color: 'bg-gray-400', label: priority }
    return (
      <Badge className={config.color}>
        {config.label}
      </Badge>
    )
  }

  const getMaintenanceTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      preventive: 'Preventive',
      corrective: 'Corrective',
      emergency: 'Emergency',
    }
    return labels[type] || type
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Maintenance Requests</h1>
            <p className="text-gray-600 mt-1">Manage maintenance requests for assets and facilities.</p>
          </div>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Request
          </Button>
        </div>

        {/* Filters & Search */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Maintenance Requests</CardTitle>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search requests..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                    className="pl-10"
                  />
                </div>
                <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading requests...</span>
              </div>
            ) : requests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Wrench className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No maintenance requests found</p>
                <p className="text-sm mt-1">
                  {search || statusFilter !== 'all'
                    ? 'Try adjusting your filters.'
                    : 'Create your first maintenance request.'}
                </p>
                {!search && statusFilter === 'all' && (
                  <Button className="mt-4" onClick={() => setDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    New Request
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Request #</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Asset</TableHead>
                      <TableHead>Est. Cost</TableHead>
                      <TableHead>Actual Cost</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-mono text-xs text-gray-500">
                          {request.request_number}
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="max-w-xs truncate" title={request.subject}>
                            {request.subject}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {getMaintenanceTypeLabel(request.maintenance_type)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">{request.asset_name || '-'}</span>
                        </TableCell>
                        <TableCell>{formatCurrency(request.estimated_cost)}</TableCell>
                        <TableCell>
                          {request.actual_cost > 0 ? formatCurrency(request.actual_cost) : '-'}
                        </TableCell>
                        <TableCell>{getPriorityBadge(request.priority)}</TableCell>
                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          <div className="text-sm">{formatDate(request.created_at)}</div>
                          <div className="text-xs text-gray-500">{request.requested_by_name}</div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            {reviewer && request.status === 'pending' && request.requested_by !== myId && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedRequest(request)
                                  setApproveDialogOpen(true)
                                }}
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Review
                              </Button>
                            )}
                            {reviewer && (request.status === 'approved' || request.status === 'in_progress') && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedRequest(request)
                                  setCompleteDialogOpen(true)
                                }}
                              >
                                <CheckCheck className="w-4 h-4 mr-1" />
                                Complete
                              </Button>
                            )}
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

        {/* Create Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Maintenance Request</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 px-7 pb-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject <span className="text-red-500">*</span>
                </label>
                <Input
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Brief summary of maintenance needed"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Maintenance Type <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.maintenance_type} onValueChange={(val) => setForm({ ...form, maintenance_type: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="preventive">Preventive</SelectItem>
                      <SelectItem value="corrective">Corrective</SelectItem>
                      <SelectItem value="emergency">Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                  <Select value={form.priority} onValueChange={(val) => setForm({ ...form, priority: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Estimated Cost (₦) <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.estimated_cost}
                  onChange={(e) => setForm({ ...form, estimated_cost: e.target.value })}
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Detailed description of the maintenance request..."
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setDialogOpen(false)} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create Request
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Approve/Reject Dialog */}
        <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Review Maintenance Request</DialogTitle>
            </DialogHeader>
            {selectedRequest && (
              <div className="space-y-4 px-7 pb-2">
                <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-sm text-gray-500">Request #</p>
                      <p className="font-mono text-sm">{selectedRequest.request_number}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Requested By</p>
                      <p className="font-medium">{selectedRequest.requested_by_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Type</p>
                      <p className="font-medium">{getMaintenanceTypeLabel(selectedRequest.maintenance_type)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Estimated Cost</p>
                      <p className="font-semibold">{formatCurrency(selectedRequest.estimated_cost)}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Subject</p>
                    <p className="font-medium">{selectedRequest.subject}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Description</p>
                    <p className="text-sm">{selectedRequest.description}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <Textarea
                    value={approveNotes}
                    onChange={(e) => setApproveNotes(e.target.value)}
                    placeholder="Add approval/rejection notes (optional)..."
                    rows={3}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={() => setApproveDialogOpen(false)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button
                variant="outline"
                onClick={() => handleApproveReject('reject')}
                disabled={actionLoading}
              >
                {actionLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                <XCircle className="w-4 h-4 mr-2" />
                Reject
              </Button>
              <Button onClick={() => handleApproveReject('approve')} disabled={actionLoading}>
                {actionLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Complete Dialog */}
        <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Complete Maintenance Request</DialogTitle>
            </DialogHeader>
            {selectedRequest && (
              <div className="space-y-4 px-7 pb-2">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500">Subject</p>
                  <p className="font-medium">{selectedRequest.subject}</p>
                  <p className="text-sm text-gray-500 mt-2">Estimated Cost</p>
                  <p className="font-semibold">{formatCurrency(selectedRequest.estimated_cost)}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Actual Cost (₦) <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={actualCost}
                    onChange={(e) => setActualCost(e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Completion Notes</label>
                  <Textarea
                    value={completeNotes}
                    onChange={(e) => setCompleteNotes(e.target.value)}
                    placeholder="Add notes about the completion..."
                    rows={3}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={() => setCompleteDialogOpen(false)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button onClick={handleComplete} disabled={actionLoading}>
                {actionLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                <CheckCheck className="w-4 h-4 mr-2" />
                Mark as Complete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
