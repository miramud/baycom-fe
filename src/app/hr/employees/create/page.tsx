'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useApiCreate, useApiList } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import {
  ArrowLeft,
  Loader2,
  UserPlus,
} from 'lucide-react'

interface Department {
  id: number
  name: string
}

const emptyForm = {
  user_id: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  employment_type: 'full_time',
  employment_status: 'active',
  position: '',
  department: '',
  hire_date: '',
  confirmation_date: '',
  address: '',
  bank_name: '',
  bank_account_number: '',
  bank_account_name: '',
  next_of_kin: '',
  next_of_kin_phone: '',
}

function CreateEmployeeForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { addToast } = useToast()

  const [form, setForm] = useState(emptyForm)
  const [loadingUser, setLoadingUser] = useState(false)

  const userId = searchParams?.get('userId')

  const { data: departmentsData } = useApiList<Department>('departments', 'departments/', { page_size: 100 })
  const createMutation = useApiCreate<any>('hr/employees/', 'employees')

  const departments = departmentsData?.results ?? []

  // Fetch user details if userId is provided
  useEffect(() => {
    if (userId) {
      const fetchUser = async () => {
        try {
          setLoadingUser(true)
          const user: any = await api.get(`users/${userId}/`)
          setForm(prev => ({
            ...prev,
            user_id: userId,
            first_name: user.first_name || '',
            last_name: user.last_name || '',
            email: user.email || '',
            phone: user.phone || '',
          }))
        } catch (error) {
          addToast({
            type: 'error',
            title: 'Error',
            message: 'Failed to load user details.',
          })
        } finally {
          setLoadingUser(false)
        }
      }
      fetchUser()
    }
  }, [userId, addToast])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!form.first_name || !form.last_name || !form.email || !form.position || !form.hire_date) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fill in all required fields.',
      })
      return
    }

    const payload: any = {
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
    }

    // If user_id is provided, link to existing user, otherwise create new user
    if (form.user_id) {
      payload.user_id = parseInt(form.user_id)
    } else {
      payload.user = {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone: form.phone,
        department: form.department || null,
      }
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        addToast({
          type: 'success',
          title: 'Employee Created',
          message: `${form.first_name} ${form.last_name} has been added.`,
        })
        router.push('/hr/employees')
      },
      onError: (error: any) => {
        addToast({
          type: 'error',
          title: 'Creation Failed',
          message: extractErrorMessage(error, 'Could not create employee.'),
        })
      },
    })
  }

  const saving = createMutation.isPending

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.back()}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {form.user_id ? 'Create Employee Record for Existing User' : 'Add New Employee'}
            </h1>
            <p className="text-gray-600 mt-1">
              {form.user_id ? 'Add employment details for the selected user.' : 'Create a new employee record.'}
            </p>
          </div>
        </div>

        {loadingUser ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
            <span className="ml-3 text-gray-500">Loading user details...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              {/* Personal Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Personal Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {form.user_id && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                      Creating employee record for existing system user. Personal details are read-only.
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        First Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={form.first_name}
                        onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                        placeholder="John"
                        required
                        disabled={!!form.user_id}
                        className={form.user_id ? 'bg-gray-100' : ''}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Last Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={form.last_name}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                      placeholder="Doe"
                      required
                      disabled={!!form.user_id}
                      className={form.user_id ? 'bg-gray-100' : ''}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="john.doe@company.com"
                      required
                      disabled={!!form.user_id}
                      className={form.user_id ? 'bg-gray-100' : ''}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone
                    </label>
                    <Input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+234 800 000 0000"
                      disabled={!!form.user_id}
                      className={form.user_id ? 'bg-gray-100' : ''}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address
                  </label>
                  <Textarea
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Employee address"
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Employment Details */}
            <Card>
              <CardHeader>
                <CardTitle>Employment Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Position <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={form.position}
                      onChange={(e) => setForm({ ...form, position: e.target.value })}
                      placeholder="e.g. Software Engineer"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Department
                    </label>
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
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Employment Type <span className="text-red-500">*</span>
                    </label>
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
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Employment Status <span className="text-red-500">*</span>
                    </label>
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
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Hire Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={form.hire_date}
                      onChange={(e) => setForm({ ...form, hire_date: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Confirmation Date
                    </label>
                    <Input
                      type="date"
                      value={form.confirmation_date}
                      onChange={(e) => setForm({ ...form, confirmation_date: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Bank Details */}
            <Card>
              <CardHeader>
                <CardTitle>Bank Account Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bank Name
                  </label>
                  <Input
                    value={form.bank_name}
                    onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                    placeholder="e.g. First Bank, GTBank, Access Bank"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Account Number
                    </label>
                    <Input
                      value={form.bank_account_number}
                      onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })}
                      placeholder="0123456789"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Account Name
                    </label>
                    <Input
                      value={form.bank_account_name}
                      onChange={(e) => setForm({ ...form, bank_account_name: e.target.value })}
                      placeholder="Account holder name"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Next of Kin */}
            <Card>
              <CardHeader>
                <CardTitle>Next of Kin</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Next of Kin Name
                    </label>
                    <Input
                      value={form.next_of_kin}
                      onChange={(e) => setForm({ ...form, next_of_kin: e.target.value })}
                      placeholder="Full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Next of Kin Phone
                    </label>
                    <Input
                      value={form.next_of_kin_phone}
                      onChange={(e) => setForm({ ...form, next_of_kin_phone: e.target.value })}
                      placeholder="+234 800 000 0000"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                <UserPlus className="w-4 h-4 mr-2" />
                Create Employee
              </Button>
            </div>
          </div>
        </form>
        )}
      </div>
    </AppLayout>
  )
}

export default function CreateEmployeePage() {
  return (
    <Suspense fallback={
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
        </div>
      </AppLayout>
    }>
      <CreateEmployeeForm />
    </Suspense>
  )
}
