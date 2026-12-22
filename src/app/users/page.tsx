'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate, useApiDelete } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/lib/errorUtils'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api-client'
import {
  Users,
  UserPlus,
  Search,
  Edit2,
  Trash2,
  Shield,
  UserCheck,
  Clock,
  Loader2,
  UserX,
  Mail,
} from 'lucide-react'

interface User {
  id: number
  first_name: string
  last_name: string
  email: string
  phone: string
  role: string
  assigned_role_id?: number | null
  assigned_role_name?: string | null
  additional_role_ids?: number[]
  roles?: { id: number; name: string }[]
  department: string | number | null
  department_name?: string | null
  is_active: boolean
  is_mfa_enabled: boolean
  date_joined: string
  accessible_business_units_details?: { id: number; name: string; code: string }[]
  has_all_unit_access?: boolean
  invite_pending?: boolean
}

interface Role {
  id: number
  name: string
  slug: string
  description?: string
  is_active: boolean
}

interface BusinessUnit {
  id: number
  name: string
  code: string
  is_active: boolean
}

interface Department {
  id: number
  name: string
  code: string
  is_active: boolean
}

const PAGE_SIZE = 10

const roleLabelMap: Record<string, string> = {
  admin: 'Admin',
  coo: 'COO',
  warehouse_officer: 'Warehouse Officer',
  sales_officer: 'Sales Officer',
  fleet_manager: 'Fleet Manager',
  accountant: 'Accountant',
  hr_officer: 'HR Officer',
  managing_director: 'Managing Director',
}

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  role: 'sales_officer' as string,
  assigned_role: null as number | null,
  additional_roles: [] as number[],
  department: null as number | null,
  password: '',
  is_mfa_enabled: false,
  accessible_business_units: [] as number[],
  has_all_unit_access: false,
}

export default function UsersPage() {
  const { addToast } = useToast()

  // State
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)

  // API
  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])

  const { data, isLoading } = useApiList<User>('users', 'users/', params)
  const createMutation = useApiCreate<User>('users/', 'users')
  const updateMutation = useApiUpdate<User>('users/', 'users')
  const deleteMutation = useApiDelete('users/', 'users')

  // Fetch roles, business units, and departments for dropdowns
  const { data: rolesData } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get<{ results: Role[] }>('/roles/', { page_size: 100 }),
  })

  const { data: businessUnitsData } = useQuery({
    queryKey: ['business-units'],
    queryFn: () => api.get<{ results: BusinessUnit[] }>('/business-units/', { page_size: 100 }),
  })

  const { data: departmentsData } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.get<{ results: Department[] }>('/departments/', { page_size: 100 }),
  })

  const users = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const allRoles: Role[] = (rolesData as any)?.results || []
  const allBusinessUnits: BusinessUnit[] = (businessUnitsData as any)?.results || []
  const allDepartments: Department[] = (departmentsData as any)?.results || []

  // Stats
  const activeCount = users.filter((u) => u.is_active).length
  const adminCount = users.filter((u) => u.role === 'admin').length
  const recentCount = users.filter((u) => {
    const joined = new Date(u.date_joined)
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return joined >= weekAgo
  }).length

  // Handlers
  const openCreate = () => {
    setEditingUser(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (user: User) => {
    setEditingUser(user)
    const departmentId = typeof user.department === 'number' ? user.department
      : (allDepartments.find(d => d.name === user.department)?.id ?? null)
    setForm({
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      phone: user.phone || '',
      role: user.role || 'sales_officer',
      assigned_role: user.assigned_role_id || null,
      additional_roles: user.additional_role_ids || [],
      department: departmentId,
      password: '',
      is_mfa_enabled: !!user.is_mfa_enabled,
      accessible_business_units: user.accessible_business_units_details?.map(bu => bu.id) || [],
      has_all_unit_access: !!user.has_all_unit_access,
    })
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.first_name || !form.last_name || !form.email || !form.assigned_role) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please fill in all required fields, including the role.' })
      return
    }

    // Prepare the payload
    // the server keeps the department as its name (blank when none)
    const departmentName = allDepartments.find(d => d.id === form.department)?.name ?? ''
    const payload = {
      ...form,
      department: departmentName,
      assigned_role: form.assigned_role || null,
      additional_roles: form.additional_roles.filter(id => id !== form.assigned_role),
      accessible_business_units: form.accessible_business_units || [],
    }

    if (editingUser) {
      const { password, ...updateData } = payload
      updateMutation.mutate(
        { id: editingUser.id, data: updateData },
        {
          onSuccess: () => {
            addToast({ type: 'success', title: 'User Updated', message: `${form.first_name} ${form.last_name} has been updated.` })
            setDialogOpen(false)
          },
          onError: (error: any) => {
            addToast({ type: 'error', title: 'Update Failed', message: extractErrorMessage(error, 'Could not update user.') })
          },
        }
      )
    } else {
      // no password: the server emails an invite to choose one
      const { password: _unused, ...inviteData } = payload
      createMutation.mutate(inviteData, {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Invite sent', message: `${form.first_name} gets an email at ${form.email} to choose a password and sign in.` })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Creation Failed', message: extractErrorMessage(error, 'Could not create user.') })
        },
      })
    }
  }

  const resendInvite = async (user: User) => {
    try {
      await api.post(`/users/${user.id}/invite/`)
      addToast({ type: 'success', title: 'Invite sent', message: `A new link has gone to ${user.email}.` })
    } catch (e) {
      addToast({ type: 'error', title: 'Invite not sent', message: extractErrorMessage(e, 'Could not send the invite.') })
    }
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        addToast({ type: 'success', title: 'User Deleted', message: `${deleteTarget.first_name} ${deleteTarget.last_name} has been removed.` })
        setDeleteTarget(null)
      },
      onError: (error: any) => {
        addToast({ type: 'error', title: 'Delete Failed', message: extractErrorMessage(error, 'Could not delete user.') })
        setDeleteTarget(null)
      },
    })
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    setPage(1)
  }

  const saving = createMutation.isPending || updateMutation.isPending

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600 mt-1">Manage system users, roles, and permissions.</p>
          </div>
          <Button onClick={openCreate}>
            <UserPlus className="w-4 h-4 mr-2" />
            Add User
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-[#780E20]/10">
                <Users className="w-6 h-6 text-[#780E20]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{totalCount}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-[#164E20]/10">
                <UserCheck className="w-6 h-6 text-[#164E20]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Users</p>
                <p className="text-2xl font-bold text-gray-900">{activeCount}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-[#D6892E]/10">
                <Shield className="w-6 h-6 text-[#D6892E]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Admin Users</p>
                <p className="text-2xl font-bold text-gray-900">{adminCount}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-blue-50">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Recently Added</p>
                <p className="text-2xl font-bold text-gray-900">{recentCount}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search + Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Users</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search users..."
                  value={search}
                  onChange={handleSearchChange}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading users...</span>
              </div>
            ) : users.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <UserX className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No users found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Get started by adding a new user.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add User
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">
                          {user.first_name} {user.last_name}
                        </TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            <Badge variant="secondary">
                              {user.assigned_role_name || roleLabelMap[user.role] || user.role}
                            </Badge>
                            {(user.roles || []).slice(1).map(r => (
                              <Badge key={r.id} variant="outline">{r.name}</Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>{user.department_name || (typeof user.department === 'string' ? user.department : '-')}</TableCell>
                        <TableCell>
                          <Badge
                            variant={user.is_active ? 'default' : 'destructive'}
                            className={user.is_active ? 'bg-[#164E20]' : ''}
                          >
                            {user.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                          {user.invite_pending && (
                            <Badge variant="outline" className="ml-1 border-amber-300 text-amber-700">Invited</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {user.invite_pending && (
                              <Button variant="ghost" size="sm" title="Send the invite again" onClick={() => resendInvite(user)}>
                                <Mail className="w-4 h-4" />
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => openEdit(user)}>
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(user)}>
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
              <DialogTitle>{editingUser ? 'Edit User' : 'Invite a User'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    placeholder="John"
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
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="john.doe@bayscom.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+234 800 000 0000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role <span className="text-red-500">*</span>
                </label>
                <Select
                  value={form.assigned_role?.toString() || ''}
                  onValueChange={(val) => setForm({ ...form, assigned_role: val ? parseInt(val) : null })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select the user's job" />
                  </SelectTrigger>
                  <SelectContent>
                    {allRoles.filter(r => r.is_active).map((r) => (
                      <SelectItem key={r.id} value={r.id.toString()}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-400 mt-1">
                  {(() => {
                    const r = allRoles.find(x => x.id === form.assigned_role)
                    return r?.description || 'What the user can do comes from the role’s permissions (Roles & Permissions). Which units they work in is set below.'
                  })()}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Also covers</label>
                <div className="flex flex-wrap gap-2">
                  {allRoles.filter(r => r.is_active && r.id !== form.assigned_role).map(r => {
                    const on = form.additional_roles.includes(r.id)
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setForm({
                          ...form,
                          additional_roles: on ? form.additional_roles.filter(id => id !== r.id) : [...form.additional_roles, r.id],
                        })}
                        className={`px-2.5 py-1 rounded-full text-xs border ${on ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                      >
                        {r.name}
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Optional. For someone who does more than one job, e.g. a station and a depot: they get the permissions of every role ticked here as well as the main one.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                <Select
                  value={form.department?.toString() || ''}
                  onValueChange={(val) => setForm({ ...form, department: val ? parseInt(val) : null })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                    <SelectContent>
                      {allDepartments.filter(d => d.is_active).map((d) => (
                        <SelectItem key={d.id} value={d.id.toString()}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
                <p className="text-xs text-gray-400 mt-1">
                  {allDepartments.length === 0 ? 'No departments available. Create departments first.' : 'Select the department this user belongs to.'}
                </p>
              </div>
              {!editingUser && (
                <div className="flex gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
                  <Mail className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>We email {form.email || 'the user'} an invite with a link to choose their own password. Nobody else sees it.</p>
                </div>
              )}

              {/* Business Unit Access */}
              <div className="space-y-3 rounded-lg border border-gray-200 p-4 bg-gray-50">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-900">Business Unit Access</label>
                  <div className="flex items-center gap-2">
                    <input
                      id="has_all_unit_access"
                      type="checkbox"
                      checked={form.has_all_unit_access}
                      onChange={(e) => setForm({ ...form, has_all_unit_access: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-[#780E20] focus:ring-[#780E20]"
                    />
                    <label htmlFor="has_all_unit_access" className="text-sm text-gray-700 cursor-pointer">
                      Grant access to all business units
                    </label>
                  </div>
                </div>

                {!form.has_all_unit_access && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Business Units
                    </label>
                    <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-lg bg-white">
                      {allBusinessUnits.filter(bu => bu.is_active).length === 0 ? (
                        <p className="text-sm text-gray-500 p-3">No business units available. Create business units first.</p>
                      ) : (
                        allBusinessUnits.filter(bu => bu.is_active).map((bu) => (
                          <label
                            key={bu.id}
                            className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                          >
                            <input
                              type="checkbox"
                              checked={form.accessible_business_units.includes(bu.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setForm({ ...form, accessible_business_units: [...form.accessible_business_units, bu.id] })
                                } else {
                                  setForm({ ...form, accessible_business_units: form.accessible_business_units.filter(id => id !== bu.id) })
                                }
                              }}
                              className="h-4 w-4 rounded border-gray-300 text-[#780E20] focus:ring-[#780E20]"
                            />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">{bu.name}</p>
                              <p className="text-xs text-gray-500">{bu.code}</p>
                            </div>
                          </label>
                        ))
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {form.accessible_business_units.length} business unit(s) selected
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-gray-200 p-3">
                <input
                  id="is_mfa_enabled"
                  type="checkbox"
                  checked={form.is_mfa_enabled}
                  onChange={(e) => setForm({ ...form, is_mfa_enabled: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-[#780E20] focus:ring-[#780E20]"
                />
                <label htmlFor="is_mfa_enabled" className="flex-1 cursor-pointer">
                  <div className="text-sm font-medium text-gray-900">
                    Require two-factor authentication (MFA)
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    When enabled, the user must enter a one-time code sent to their email on every login.
                  </div>
                </label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={saving}>
                {editingUser ? 'Save Changes' : 'Send invite'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          title="Delete User"
          description={`Are you sure you want to delete ${deleteTarget?.first_name} ${deleteTarget?.last_name}? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="destructive"
          onConfirm={handleDelete}
          loading={deleteMutation.isPending}
        />
      </div>
    </AppLayout>
  )
}
