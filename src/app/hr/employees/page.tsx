'use client'

import { useState, useMemo, useEffect } from 'react'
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
import { formatDate } from '@/lib/utils'
import api from '@/lib/api-client'
import {
  Plus,
  Search,
  Loader2,
  Users,
  Eye,
  Filter,
  UserPlus,
  Edit2,
} from 'lucide-react'

interface Employee {
  id: number
  employee_number: string
  user: {
    id: number
    first_name: string
    last_name: string
    email: string
  }
  employment_type: string
  employment_status: string
  position: string
  hire_date: string
  department: string
  manager_name?: string
}

interface User {
  id: number
  first_name: string
  last_name: string
  email: string
  role: string
  is_active: boolean
}

interface CombinedRecord {
  userId: number
  firstName: string
  lastName: string
  email: string
  role: string
  isActive: boolean
  employee?: Employee
  hasEmployeeRecord: boolean
}

const PAGE_SIZE = 10

export default function EmployeesPage() {
  const router = useRouter()
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [users, setUsers] = useState<User[]>([])
  const [loadingUsers, setLoadingUsers] = useState(true)

  const params = useMemo(() => {
    const p: Record<string, any> = { page_size: 1000 }
    if (search) p.search = search
    if (statusFilter !== 'all') p.employment_status = statusFilter
    if (typeFilter !== 'all') p.employment_type = typeFilter
    return p
  }, [search, statusFilter, typeFilter])

  const { data: employeesData, isLoading: employeesLoading, refetch } = useApiList<Employee>('employees', 'hr/employees/', params)

  const employees = employeesData?.results ?? []

  // Fetch all users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoadingUsers(true)
        const data: any = await api.get('users/', { params: { page_size: 1000 } })
        setUsers(data.results || [])
      } catch (error) {
        console.error('Failed to fetch users:', error)
      } finally {
        setLoadingUsers(false)
      }
    }
    fetchUsers()
  }, [])

  // Combine users and employees
  const combinedRecords: CombinedRecord[] = useMemo(() => {
    const records: CombinedRecord[] = []

    // Add all users
    users.forEach(user => {
      const employee = employees.find(emp => emp.user.id === user.id)
      records.push({
        userId: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
        isActive: user.is_active,
        employee: employee,
        hasEmployeeRecord: !!employee,
      })
    })

    return records
  }, [users, employees])

  // Apply filters and pagination
  const filteredRecords = useMemo(() => {
    let filtered = combinedRecords

    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(record =>
        record.firstName.toLowerCase().includes(searchLower) ||
        record.lastName.toLowerCase().includes(searchLower) ||
        record.email.toLowerCase().includes(searchLower)
      )
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(record =>
        record.employee?.employment_status === statusFilter
      )
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter(record =>
        record.employee?.employment_type === typeFilter
      )
    }

    return filtered
  }, [combinedRecords, search, statusFilter, typeFilter])

  const totalCount = filteredRecords.length
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const paginatedRecords = filteredRecords.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const isLoading = employeesLoading || loadingUsers

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      active: { color: 'bg-[#164E20]', label: 'Active' },
      on_leave: { color: 'bg-blue-600', label: 'On Leave' },
      suspended: { color: 'bg-orange-600', label: 'Suspended' },
      terminated: { color: 'bg-red-600', label: 'Terminated' },
      resigned: { color: 'bg-gray-600', label: 'Resigned' },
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
      full_time: 'Full Time',
      part_time: 'Part Time',
      contract: 'Contract',
      intern: 'Intern',
      casual: 'Casual',
    }
    return labels[type] || type
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Employee Management</h1>
            <p className="text-gray-600 mt-1">Manage employee records, positions, and details.</p>
          </div>
          <Button onClick={() => router.push('/hr/employees/create')}>
            <Plus className="w-4 h-4 mr-2" />
            Add Employee
          </Button>
        </div>

        {/* Filters & Search */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Employees</CardTitle>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search employees..."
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
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="on_leave">On Leave</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                    <SelectItem value="terminated">Terminated</SelectItem>
                    <SelectItem value="resigned">Resigned</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={(val) => { setTypeFilter(val); setPage(1) }}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="full_time">Full Time</SelectItem>
                    <SelectItem value="part_time">Part Time</SelectItem>
                    <SelectItem value="contract">Contract</SelectItem>
                    <SelectItem value="intern">Intern</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading employees...</span>
              </div>
            ) : paginatedRecords.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Users className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No users found</p>
                <p className="text-sm mt-1">
                  {search || statusFilter !== 'all' || typeFilter !== 'all'
                    ? 'Try adjusting your filters.'
                    : 'No users in the system.'}
                </p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Employee #</TableHead>
                      <TableHead>Position</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedRecords.map((record) => (
                      <TableRow key={record.userId} className={!record.hasEmployeeRecord ? 'bg-amber-50/30' : ''}>
                        <TableCell className="font-medium">
                          {record.firstName} {record.lastName}
                          {!record.hasEmployeeRecord && (
                            <Badge className="ml-2 bg-amber-600">No Employee Record</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-gray-500">{record.email}</TableCell>
                        <TableCell>
                          <Badge className="bg-blue-600">{record.role}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-gray-500">
                          {record.employee?.employee_number || '-'}
                        </TableCell>
                        <TableCell>{record.employee?.position || '-'}</TableCell>
                        <TableCell>
                          {record.employee ? (
                            <span className="text-sm text-gray-600">
                              {getTypeBadge(record.employee.employment_type)}
                            </span>
                          ) : '-'}
                        </TableCell>
                        <TableCell>
                          {record.employee ? (
                            getStatusBadge(record.employee.employment_status)
                          ) : (
                            <Badge className={record.isActive ? 'bg-[#164E20]' : 'bg-gray-400'}>
                              {record.isActive ? 'Active User' : 'Inactive User'}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {record.hasEmployeeRecord ? (
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.push(`/hr/employees/${record.employee!.id}`)}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => router.push(`/hr/employees/${record.employee!.id}`)}
                                className="bg-[#780E20] hover:bg-[#9a1a30]"
                              >
                                <Edit2 className="w-4 h-4 mr-1" />
                                Edit
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => router.push(`/hr/employees/create?userId=${record.userId}`)}
                              className="bg-[#780E20] hover:bg-[#9a1a30]"
                            >
                              <UserPlus className="w-4 h-4 mr-1" />
                              Create Record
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
      </div>
    </AppLayout>
  )
}
