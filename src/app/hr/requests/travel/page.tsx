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
  PlaneTakeoff,
  Search,
  CheckCircle,
  XCircle,
} from 'lucide-react'

interface TravelRequest {
  id: number
  requested_by?: number | null
  request_number: string
  requested_by_name: string
  travel_type: string
  destination: string
  purpose: string
  departure_date: string
  return_date: string
  estimated_cost: number
  approved_budget: number | null
  priority: string
  status: string
  approved_by_name: string | null
  approved_at: string | null
  created_at: string
}

const PAGE_SIZE = 10

const emptyForm = {
  travel_type: 'domestic',
  destination: '',
  purpose: '',
  departure_date: '',
  return_date: '',
  estimated_cost: '',
  priority: 'medium',
}

export default function TravelRequestsPage() {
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
  const [selectedRequest, setSelectedRequest] = useState<TravelRequest | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [approveNotes, setApproveNotes] = useState('')

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    if (statusFilter !== 'all') p.status = statusFilter
    return p
  }, [page, search, statusFilter])

  const { data, isLoading, refetch } = useApiList<TravelRequest>('travel-requests', 'hr/travel-requests/', params)
  const createMutation = useApiCreate<TravelRequest>('hr/travel-requests/', 'travel-requests')

  const requests = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const handleSubmit = () => {
    if (!form.destination || !form.purpose || !form.departure_date || !form.return_date || !form.estimated_cost) {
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
          title: 'Request Created',
          message: 'Travel request has been submitted.',
        })
        setDialogOpen(false)
        setForm(emptyForm)
      },
      onError: (error: any) => {
        addToast({
          type: 'error',
          title: 'Creation Failed',
          message: extractErrorMessage(error, 'Could not create travel request.'),
        })
      },
    })
  }

  const handleApprove = async (action: 'approve' | 'reject') => {
    if (!selectedRequest) return

    setActionLoading(true)
    try {
      await api.post(`hr/travel-requests/${selectedRequest.id}/approve/`, {
        action,
        notes: approveNotes,
      })
      addToast({
        type: 'success',
        title: action === 'approve' ? 'Request Approved' : 'Request Rejected',
        message: `Travel request ${selectedRequest.request_number} has been ${action === 'approve' ? 'approved' : 'rejected'}.`,
      })
      setApproveDialogOpen(false)
      setSelectedRequest(null)
      setApproveNotes('')
      refetch()
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Action Failed',
        message: extractErrorMessage(error, 'Could not process request.'),
      })
    } finally {
      setActionLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      pending: { color: 'bg-orange-600', label: 'Pending' },
      approved: { color: 'bg-[#164E20]', label: 'Approved' },
      rejected: { color: 'bg-red-600', label: 'Rejected' },
      completed: { color: 'bg-blue-600', label: 'Completed' },
    }
    const config = variants[status] || { color: 'bg-gray-400', label: status }
    return (
      <Badge className={config.color}>
        {config.label}
      </Badge>
    )
  }

  const getPriorityBadge = (priority: string) => {
    const variants: Record<string, { color: string }> = {
      high: { color: 'bg-red-500' },
      medium: { color: 'bg-yellow-500' },
      low: { color: 'bg-gray-500' },
    }
    const config = variants[priority] || { color: 'bg-gray-400' }
    return (
      <Badge className={config.color}>
        {priority.toUpperCase()}
      </Badge>
    )
  }

  const saving = createMutation.isPending

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Travel Requests</h1>
            <p className="text-gray-600 mt-1">Manage employee business travel requests.</p>
          </div>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Request
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Requests</CardTitle>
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
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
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
                <PlaneTakeoff className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No travel requests found</p>
                <p className="text-sm mt-1">
                  {search || statusFilter !== 'all'
                    ? 'Try adjusting your filters.'
                    : 'Create your first travel request.'}
                </p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Request #</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Destination</TableHead>
                      <TableHead>Travel Dates</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-mono text-xs">
                          {request.request_number}
                        </TableCell>
                        <TableCell className="font-medium">
                          {request.requested_by_name}
                        </TableCell>
                        <TableCell>
                          {request.destination}
                          <br />
                          <span className="text-xs text-gray-500">{request.purpose}</span>
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatDate(request.departure_date)} - {formatDate(request.return_date)}
                        </TableCell>
                        <TableCell className="capitalize text-sm">
                          {request.travel_type.replace('_', ' ')}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(request.estimated_cost)}
                        </TableCell>
                        <TableCell>
                          {getPriorityBadge(request.priority)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(request.status)}
                        </TableCell>
                        <TableCell className="text-right">
                          {reviewer && request.status === 'pending' && request.requested_by !== myId && (
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedRequest(request)
                                  setApproveDialogOpen(true)
                                }}
                              >
                                <CheckCircle className="w-4 h-4 text-green-600" />
                              </Button>
                            </div>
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
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>New Travel Request</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Travel Type <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.travel_type} onValueChange={(val) => setForm({ ...form, travel_type: val })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="domestic">Domestic</SelectItem>
                      <SelectItem value="international">International</SelectItem>
                      <SelectItem value="local">Local</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.priority} onValueChange={(val) => setForm({ ...form, priority: val })}>
                    <SelectTrigger>
                      <SelectValue />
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
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Destination <span className="text-red-500">*</span>
                </label>
                <Input
                  value={form.destination}
                  onChange={(e) => setForm({ ...form, destination: e.target.value })}
                  placeholder="e.g. Lagos, Nigeria"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Purpose <span className="text-red-500">*</span>
                </label>
                <Textarea
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  placeholder="Purpose of travel"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Departure Date <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={form.departure_date}
                    onChange={(e) => setForm({ ...form, departure_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Return Date <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={form.return_date}
                    onChange={(e) => setForm({ ...form, return_date: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Estimated Cost <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  value={form.estimated_cost}
                  onChange={(e) => setForm({ ...form, estimated_cost: e.target.value })}
                  placeholder="0.00"
                  step="0.01"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={saving}>
                Submit Request
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Approve/Reject Dialog */}
        <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Review Travel Request</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              {selectedRequest && (
                <div className="space-y-2 text-sm">
                  <p><span className="font-medium">Destination:</span> {selectedRequest.destination}</p>
                  <p><span className="font-medium">Requested By:</span> {selectedRequest.requested_by_name}</p>
                  <p><span className="font-medium">Travel Dates:</span> {formatDate(selectedRequest.departure_date)} - {formatDate(selectedRequest.return_date)}</p>
                  <p><span className="font-medium">Estimated Cost:</span> {formatCurrency(selectedRequest.estimated_cost)}</p>
                  <p><span className="font-medium">Purpose:</span> {selectedRequest.purpose}</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes (Optional)
                </label>
                <Textarea
                  value={approveNotes}
                  onChange={(e) => setApproveNotes(e.target.value)}
                  placeholder="Add any notes"
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleApprove('reject')}
                  loading={actionLoading}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
                <Button
                  onClick={() => handleApprove('approve')}
                  loading={actionLoading}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Approve
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
