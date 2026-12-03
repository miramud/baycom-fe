'use client'

import { useAuthStore } from '@/store/authStore'
import { useState, useMemo, useEffect } from 'react'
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
import { formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import { fetchAllPages } from '@/lib/fetchAllPages'
import {
  Plus,
  Loader2,
  Package as PackageIcon,
  Search,
  CheckCircle,
  XCircle,
} from 'lucide-react'

interface ConsumableRequest {
  id: number
  requested_by?: number | null
  request_number: string
  requested_by_name: string
  consumable_name: string
  consumable_item_code: string
  quantity_requested: number
  quantity_approved: number
  quantity_issued: number
  unit: string
  purpose: string
  priority: string
  status: string
  approved_by_name: string | null
  approved_at: string | null
  issued_at: string | null
  created_at: string
}

interface Consumable {
  id: number
  item_code: string
  name: string
  current_stock: number
  unit: string
}

const PAGE_SIZE = 10

const emptyForm = {
  consumable: '',
  quantity_requested: '',
  purpose: '',
  priority: 'medium',
}

export default function ConsumableRequestsPage() {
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
  const [selectedRequest, setSelectedRequest] = useState<ConsumableRequest | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [approveNotes, setApproveNotes] = useState('')
  const [approvedQuantity, setApprovedQuantity] = useState('')
  const [consumables, setConsumables] = useState<Consumable[]>([])
  const [loadingConsumables, setLoadingConsumables] = useState(false)

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (statusFilter !== 'all') p.status = statusFilter
    return p
  }, [page, search, statusFilter])

  const { data, isLoading, refetch } = useApiList<ConsumableRequest>('consumable-requests', 'hr/consumable-requests/', params)
  const createMutation = useApiCreate<ConsumableRequest>('hr/consumable-requests/', 'consumable-requests')

  const requests = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  useEffect(() => {
    if (dialogOpen) {
      fetchConsumables()
    }
  }, [dialogOpen])

  const fetchConsumables = async () => {
    try {
      setLoadingConsumables(true)
      setConsumables(await fetchAllPages<Consumable>('hr/consumables/', { is_active: true }))
    } catch (error) {
      addToast({ type: 'error', title: 'Failed to load consumables' })
    } finally {
      setLoadingConsumables(false)
    }
  }

  const handleSubmit = () => {
    if (!form.consumable || !form.quantity_requested || !form.purpose) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fill in all required fields.',
      })
      return
    }

    const payload = {
      consumable: parseInt(form.consumable),
      quantity_requested: parseFloat(form.quantity_requested),
      purpose: form.purpose,
      priority: form.priority,
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        addToast({
          type: 'success',
          title: 'Consumable Request Created',
          message: 'Consumable request has been created successfully.',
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
          message: message || 'Failed to create consumable request.',
        })
      },
    })
  }

  // An approved request is handed out from stock (stock goes down; the request is completed)
  const handleIssue = async (id: number) => {
    try {
      setActionLoading(true)
      const r: any = await api.post(`hr/consumable-requests/${id}/issue/`, {})
      addToast({ type: 'success', title: 'Issued', message: r?.message ?? 'Items issued from stock.' })
      refetch()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Not issued', message: extractErrorMessage(error) })
    } finally {
      setActionLoading(false)
    }
  }

  const handleApproveReject = async (action: 'approve' | 'reject') => {
    if (!selectedRequest) return

    if (action === 'approve' && !approvedQuantity) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please enter the approved quantity.',
      })
      return
    }

    try {
      setActionLoading(true)
      await api.post(`hr/consumable-requests/${selectedRequest.id}/approve/`, {
        action,
        quantity_approved: action === 'approve' ? parseFloat(approvedQuantity) : undefined,
        notes: approveNotes,
      })

      addToast({
        type: 'success',
        title: action === 'approve' ? 'Request Approved' : 'Request Rejected',
        message: `Consumable request has been ${action === 'approve' ? 'approved' : 'rejected'}.`,
      })
      setApproveDialogOpen(false)
      setSelectedRequest(null)
      setApproveNotes('')
      setApprovedQuantity('')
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

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      draft: { color: 'bg-gray-500', label: 'Draft' },
      pending: { color: 'bg-yellow-600', label: 'Pending' },
      approved: { color: 'bg-blue-600', label: 'Approved' },
      issued: { color: 'bg-[#164E20]', label: 'Issued' },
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

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Consumable Requests</h1>
            <p className="text-gray-600 mt-1">Manage requests for office supplies and consumables.</p>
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
              <CardTitle>All Consumable Requests</CardTitle>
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
                    <SelectItem value="issued">Issued</SelectItem>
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
                <PackageIcon className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No consumable requests found</p>
                <p className="text-sm mt-1">
                  {search || statusFilter !== 'all'
                    ? 'Try adjusting your filters.'
                    : 'Create your first consumable request.'}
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
                      <TableHead>Item</TableHead>
                      <TableHead>Requested</TableHead>
                      <TableHead>Approved</TableHead>
                      <TableHead>Issued</TableHead>
                      <TableHead>Purpose</TableHead>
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
                        <TableCell>
                          <div className="font-medium">{request.consumable_name}</div>
                          <div className="text-xs text-gray-500">{request.consumable_item_code}</div>
                        </TableCell>
                        <TableCell>
                          {request.quantity_requested} {request.unit}
                        </TableCell>
                        <TableCell>
                          {request.quantity_approved > 0 ? `${request.quantity_approved} ${request.unit}` : '-'}
                        </TableCell>
                        <TableCell>
                          {request.quantity_issued > 0 ? `${request.quantity_issued} ${request.unit}` : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs truncate" title={request.purpose}>
                            {request.purpose}
                          </div>
                        </TableCell>
                        <TableCell>{getPriorityBadge(request.priority)}</TableCell>
                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          <div className="text-sm">{formatDate(request.created_at)}</div>
                          <div className="text-xs text-gray-500">{request.requested_by_name}</div>
                        </TableCell>
                        <TableCell className="text-right">
                          {reviewer && request.status === 'pending' && request.requested_by !== myId && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedRequest(request)
                                setApprovedQuantity(request.quantity_requested.toString())
                                setApproveDialogOpen(true)
                              }}
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Review
                            </Button>
                          )}
                          {reviewer && request.status === 'approved' && (
                            <Button variant="ghost" size="sm" disabled={actionLoading} onClick={() => handleIssue(request.id)}>
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Issue
                            </Button>
                          )}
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
              <DialogTitle>New Consumable Request</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 px-7 pb-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Item <span className="text-red-500">*</span>
                </label>
                <Select value={form.consumable} onValueChange={(val) => setForm({ ...form, consumable: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder={loadingConsumables ? 'Loading...' : 'Select item'} />
                  </SelectTrigger>
                  <SelectContent>
                    {consumables.map((item) => (
                      <SelectItem key={item.id} value={item.id.toString()}>
                        {item.name} ({item.item_code}) - Stock: {item.current_stock} {item.unit}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quantity <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.quantity_requested}
                    onChange={(e) => setForm({ ...form, quantity_requested: e.target.value })}
                    placeholder="0.00"
                  />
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
                  Purpose <span className="text-red-500">*</span>
                </label>
                <Textarea
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  placeholder="Describe the purpose of this request..."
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
              <DialogTitle>Review Consumable Request</DialogTitle>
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
                    <div className="col-span-2">
                      <p className="text-sm text-gray-500">Item</p>
                      <p className="font-medium">{selectedRequest.consumable_name}</p>
                      <p className="text-xs text-gray-500">{selectedRequest.consumable_item_code}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Quantity Requested</p>
                      <p className="font-semibold">
                        {selectedRequest.quantity_requested} {selectedRequest.unit}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Purpose</p>
                    <p className="text-sm">{selectedRequest.purpose}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Approved Quantity <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={approvedQuantity}
                    onChange={(e) => setApprovedQuantity(e.target.value)}
                    placeholder="0.00"
                  />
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
      </div>
    </AppLayout>
  )
}
