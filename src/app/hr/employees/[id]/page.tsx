'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { useToast } from '@/components/ui/Toast'
import { useApiDetail, useApiList } from '@/hooks/useApiQuery'
import { formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import {
  ArrowLeft,
  Loader2,
  Edit2,
  Save,
  X,
  User,
  Briefcase,
  CreditCard,
  Users as UsersIcon,
} from 'lucide-react'

interface Department {
  id: number
  name: string
}

interface Employee {
  id: number
  employee_number: string
  user: {
    id: number
    first_name: string
    last_name: string
    email: string
    phone: string
    department: number | null
  }
  employment_type: string
  employment_status: string
  position: string
  hire_date: string
  confirmation_date: string | null
  address: string
  bank_name: string
  bank_account_number: string
  bank_account_name: string
  next_of_kin: string
  next_of_kin_phone: string
  manager_name: string | null
  created_at: string
}

export default function EmployeeDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { addToast } = useToast()

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<any>(null)

  const employeeId = params?.id as string

  const { data: employee, isLoading, refetch } = useApiDetail<Employee>('employees', employeeId, `hr/employees/${employeeId}/`)
  const { data: departmentsData } = useApiList<Department>('departments', 'departments/', { page_size: 100 })

  const departments = departmentsData?.results ?? []

  const handleEdit = () => {
    if (employee) {
      setForm({
        first_name: employee.user.first_name,
        last_name: employee.user.last_name,
        email: employee.user.email,
        phone: employee.user.phone,
        department: employee.user.department ? String(employee.user.department) : '',
        employment_type: employee.employment_type,
        employment_status: employee.employment_status,
        position: employee.position,
        hire_date: employee.hire_date,
        confirmation_date: employee.confirmation_date || '',
        address: employee.address,
        bank_name: employee.bank_name,
        bank_account_number: employee.bank_account_number,
        bank_account_name: employee.bank_account_name,
        next_of_kin: employee.next_of_kin,
        next_of_kin_phone: employee.next_of_kin_phone,
      })
      setEditing(true)
    }
  }

  const handleSave = async () => {
    if (!form) return

    setSaving(true)
    try {
      await api.patch(`hr/employees/${employeeId}/`, {
        user: {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          phone: form.phone,
          department: form.department || null,
        },
        employment_type: form.employment_type,
        employment_status: form.employment_status,
        position: form.position,
        hire_date: form.hire_date,
        confirmation_date: form.confirmation_date || null,
        address: form.address,
        bank_name: form.bank_name,
        bank_account_number: form.bank_account_number,
        bank_account_name: form.bank_account_name,
        next_of_kin: form.next_of_kin,
        next_of_kin_phone: form.next_of_kin_phone,
      })

      addToast({
        type: 'success',
        title: 'Employee Updated',
        message: 'Employee information has been updated.',
      })
      setEditing(false)
      refetch()
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: extractErrorMessage(error, 'Could not update employee.'),
      })
    } finally {
      setSaving(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      active: { color: 'bg-[#164E20]', label: 'Active' },
      on_leave: { color: 'bg-blue-600', label: 'On Leave' },
      suspended: { color: 'bg-orange-600', label: 'Suspended' },
      terminated: { color: 'bg-red-600', label: 'Terminated' },
      resigned: { color: 'bg-gray-600', label: 'Resigned' },
    }
    const config = variants[status] || { color: 'bg-gray-400', label: status }
    return <Badge className={config.color}>{config.label}</Badge>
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

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading employee...</span>
        </div>
      </AppLayout>
    )
  }

  if (!employee) {
    return (
      <AppLayout>
        <div className="text-center py-16">
          <p className="text-gray-500">Employee not found.</p>
        </div>
      </AppLayout>
    )
  }

  const currentData = editing ? form : employee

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
              <h1 className="text-3xl font-bold text-gray-900">
                {employee.user.first_name} {employee.user.last_name}
              </h1>
              <p className="text-gray-600 mt-1">Employee #{employee.employee_number}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {getStatusBadge(employee.employment_status)}
            {!editing ? (
              <Button onClick={handleEdit}>
                <Edit2 className="w-4 h-4 mr-2" />
                Edit
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setEditing(false)} disabled={saving}>
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button onClick={handleSave} loading={saving}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Personal Information */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-gray-600" />
              <CardTitle>Personal Information</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                {editing ? (
                  <Input
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.user.first_name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                {editing ? (
                  <Input
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.user.last_name}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                {editing ? (
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.user.email}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                {editing ? (
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.user.phone || '-'}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              {editing ? (
                <Textarea
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  rows={2}
                />
              ) : (
                <p className="text-gray-900">{employee.address || '-'}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Employment Details */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-gray-600" />
              <CardTitle>Employment Details</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Position</label>
                {editing ? (
                  <Input
                    value={form.position}
                    onChange={(e) => setForm({ ...form, position: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.position}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                {editing ? (
                  <Select value={form.department} onValueChange={(val) => setForm({ ...form, department: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">No Department</SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={String(dept.id)}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-gray-900">
                    {departments.find(d => d.id === employee.user.department)?.name || '-'}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employment Type</label>
                {editing ? (
                  <Select value={form.employment_type} onValueChange={(val) => setForm({ ...form, employment_type: val })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full_time">Full Time</SelectItem>
                      <SelectItem value="part_time">Part Time</SelectItem>
                      <SelectItem value="contract">Contract</SelectItem>
                      <SelectItem value="intern">Intern</SelectItem>
                      <SelectItem value="casual">Casual</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-gray-900">{getTypeBadge(employee.employment_type)}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employment Status</label>
                {editing ? (
                  <Select value={form.employment_status} onValueChange={(val) => setForm({ ...form, employment_status: val })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="on_leave">On Leave</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                      <SelectItem value="terminated">Terminated</SelectItem>
                      <SelectItem value="resigned">Resigned</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div>{getStatusBadge(employee.employment_status)}</div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hire Date</label>
                {editing ? (
                  <Input
                    type="date"
                    value={form.hire_date}
                    onChange={(e) => setForm({ ...form, hire_date: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{formatDate(employee.hire_date)}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirmation Date</label>
                {editing ? (
                  <Input
                    type="date"
                    value={form.confirmation_date}
                    onChange={(e) => setForm({ ...form, confirmation_date: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.confirmation_date ? formatDate(employee.confirmation_date) : '-'}</p>
                )}
              </div>
            </div>

            {employee.manager_name && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Manager</label>
                <p className="text-gray-900">{employee.manager_name}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bank Details */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-gray-600" />
              <CardTitle>Bank Account Details</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
              {editing ? (
                <Input
                  value={form.bank_name}
                  onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                />
              ) : (
                <p className="text-gray-900">{employee.bank_name || '-'}</p>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
                {editing ? (
                  <Input
                    value={form.bank_account_number}
                    onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.bank_account_number || '-'}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Name</label>
                {editing ? (
                  <Input
                    value={form.bank_account_name}
                    onChange={(e) => setForm({ ...form, bank_account_name: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.bank_account_name || '-'}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Next of Kin */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UsersIcon className="w-5 h-5 text-gray-600" />
              <CardTitle>Next of Kin</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                {editing ? (
                  <Input
                    value={form.next_of_kin}
                    onChange={(e) => setForm({ ...form, next_of_kin: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.next_of_kin || '-'}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                {editing ? (
                  <Input
                    value={form.next_of_kin_phone}
                    onChange={(e) => setForm({ ...form, next_of_kin_phone: e.target.value })}
                  />
                ) : (
                  <p className="text-gray-900">{employee.next_of_kin_phone || '-'}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
