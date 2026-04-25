'use client'

import { useState } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Textarea } from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate, useApiDelete } from '@/hooks/useApiQuery'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { Pagination } from '@/components/ui/Pagination'
import {
  Shield, Plus, Edit2, Trash2, Lock, Users, Check, Search,
  ChevronRight, Loader2,
} from 'lucide-react'

const PAGE_SIZE = 10

interface Permission {
  id: number
  name: string
  codename: string
  description: string
  module: string
  is_active: boolean
}

interface Role {
  id: number
  name: string
  slug: string
  description: string
  permissions: Permission[]
  permission_count?: number
  user_count: number
  is_system: boolean
  is_active: boolean
  created_at: string
}

const MODULE_COLORS: Record<string, string> = {
  users: 'bg-rose-100 text-rose-700 border-rose-200',
  roles: 'bg-pink-100 text-pink-700 border-pink-200',
  business_units: 'bg-purple-100 text-purple-700 border-purple-200',
  products: 'bg-blue-100 text-blue-700 border-blue-200',
  inventory: 'bg-green-100 text-green-700 border-green-200',
  sales: 'bg-amber-100 text-amber-700 border-amber-200',
  procurement: 'bg-orange-100 text-orange-700 border-orange-200',
  logistics: 'bg-cyan-100 text-cyan-700 border-cyan-200',
  customers: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  finance: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  items: 'bg-teal-100 text-teal-700 border-teal-200',
  reports: 'bg-violet-100 text-violet-700 border-violet-200',
  activity_log: 'bg-slate-100 text-slate-700 border-slate-200',
}

export default function RolesPage() {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showPermissionsDialog, setShowPermissionsDialog] = useState(false)
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)
  const [formData, setFormData] = useState({ name: '', slug: '', description: '' })
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([])
  const [permSearch, setPermSearch] = useState('')
  const [rolesPage, setRolesPage] = useState(1)

  // Fetch roles
  const { data: rolesData, isLoading: rolesLoading } = useApiList<Role>('roles', '/roles/', { search })

  // Fetch all permissions (increased to 200 to handle all granular permissions)
  const { data: permsData } = useQuery({
    queryKey: ['permissions'],
    queryFn: () => api.get<{ results: Permission[] }>('/permissions/', { page_size: 200 }),
  })

  const allRoles = (rolesData as any)?.results || []
  const rolesTotalPages = Math.ceil(allRoles.length / PAGE_SIZE)
  const roles = allRoles.slice((rolesPage - 1) * PAGE_SIZE, rolesPage * PAGE_SIZE)
  const allPermissions: Permission[] = (permsData as any)?.results || []

  // Group permissions by module
  const permsByModule = allPermissions.reduce((acc, p) => {
    const mod = p.module || 'other'
    if (!acc[mod]) acc[mod] = []
    acc[mod].push(p)
    return acc
  }, {} as Record<string, Permission[]>)

  // Mutations
  const createRole = useApiCreate<Role>('/roles/', 'roles')
  const updateRole = useApiUpdate<Role>('/roles/', 'roles')
  const deleteRole = useApiDelete('/roles/', 'roles')

  const setPermissionsMutation = useMutation({
    mutationFn: ({ roleId, permissionIds }: { roleId: number; permissionIds: number[] }) =>
      api.post(`/roles/${roleId}/set-permissions/`, { permission_ids: permissionIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] })
      addToast({ type: 'success', title: 'Permissions updated successfully' })
      setShowPermissionsDialog(false)
    },
    onError: (error: any) => addToast({ type: 'error', title: 'Failed to update permissions', message: extractErrorMessage(error) }),
  })

  const handleCreate = () => {
    setFormData({ name: '', slug: '', description: '' })
    setShowCreateDialog(true)
  }

  const handleEdit = (role: Role) => {
    setSelectedRole(role)
    setFormData({ name: role.name, slug: role.slug, description: role.description })
    setShowEditDialog(true)
  }

  const handleManagePermissions = async (role: Role) => {
    try {
      const detail = await api.get<Role>(`/roles/${role.id}/`)
      const fullRole = detail as any
      setSelectedRole(fullRole)
      setSelectedPermissions(fullRole.permissions?.map((p: Permission) => p.id) || [])
      setPermSearch('')
      setShowPermissionsDialog(true)
    } catch {
      addToast({ type: 'error', title: 'Failed to load role details' })
    }
  }

  const handleSubmitCreate = () => {
    const slug = formData.slug || formData.name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')
    createRole.mutate(
      { ...formData, slug },
      {
        onSuccess: () => { addToast({ type: 'success', title: 'Role created' }); setShowCreateDialog(false) },
        onError: (error: any) => addToast({ type: 'error', title: 'Failed to create role', message: extractErrorMessage(error) }),
      }
    )
  }

  const handleSubmitEdit = () => {
    if (!selectedRole) return
    updateRole.mutate(
      { id: selectedRole.id, data: formData },
      {
        onSuccess: () => { addToast({ type: 'success', title: 'Role updated' }); setShowEditDialog(false) },
        onError: (error: any) => addToast({ type: 'error', title: 'Failed to update role', message: extractErrorMessage(error) }),
      }
    )
  }

  const togglePermission = (permId: number) => {
    setSelectedPermissions(prev =>
      prev.includes(permId) ? prev.filter(id => id !== permId) : [...prev, permId]
    )
  }

  const toggleModule = (module: string) => {
    const modulePermIds = permsByModule[module].map(p => p.id)
    const allSelected = modulePermIds.every(id => selectedPermissions.includes(id))
    if (allSelected) {
      setSelectedPermissions(prev => prev.filter(id => !modulePermIds.includes(id)))
    } else {
      setSelectedPermissions(prev => Array.from(new Set([...prev, ...modulePermIds])))
    }
  }

  const handleSavePermissions = () => {
    if (!selectedRole) return
    setPermissionsMutation.mutate({ roleId: selectedRole.id, permissionIds: selectedPermissions })
  }

  const filteredModules = Object.entries(permsByModule).filter(([module, perms]) => {
    if (!permSearch) return true
    const q = permSearch.toLowerCase()
    return module.includes(q) || perms.some(p => p.name.toLowerCase().includes(q) || p.codename.includes(q))
  })

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Roles & Permissions</h1>
            <p className="text-gray-600 mt-1">Manage roles and assign granular permissions to each role.</p>
          </div>
          <Button onClick={handleCreate} className="bg-[#780E20] hover:bg-[#5a0a18]">
            <Plus className="w-4 h-4 mr-2" /> Create Role
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-[#780E20]/10 rounded-xl"><Shield className="w-6 h-6 text-[#780E20]" /></div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{allRoles.length}</p>
                <p className="text-sm text-gray-500">Total Roles</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-[#164E20]/10 rounded-xl"><Lock className="w-6 h-6 text-[#164E20]" /></div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{allPermissions.length}</p>
                <p className="text-sm text-gray-500">Total Permissions</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-[#D6892E]/10 rounded-xl"><Users className="w-6 h-6 text-[#D6892E]" /></div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{Object.keys(permsByModule).length}</p>
                <p className="text-sm text-gray-500">Permission Modules</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input placeholder="Search roles..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>

        {/* Roles Table */}
        <Card>
          <CardContent className="p-0">
            {rolesLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : roles.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Shield className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No roles found.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Role</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-center">Permissions</TableHead>
                    <TableHead className="text-center">Users</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roles.map((role: Role) => (
                    <TableRow key={role.id}>
                      <TableCell className="font-semibold text-gray-900">{role.name}</TableCell>
                      <TableCell><code className="text-xs bg-gray-100 px-2 py-1 rounded">{role.slug}</code></TableCell>
                      <TableCell className="text-gray-600 max-w-xs truncate">{role.description}</TableCell>
                      <TableCell className="text-center">
                        <button onClick={() => handleManagePermissions(role)} className="inline-flex items-center gap-1 text-sm font-medium text-[#780E20] hover:text-[#5a0a18] cursor-pointer">
                          <Lock className="w-3.5 h-3.5" />
                          {role.permission_count ?? '—'}
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">{role.user_count}</Badge>
                      </TableCell>
                      <TableCell>
                        {role.is_system ? (
                          <Badge variant="outline" className="text-[#780E20] border-[#780E20]/30">System</Badge>
                        ) : (
                          <Badge variant="secondary">Custom</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleManagePermissions(role)} title="Manage Permissions">
                            <Lock className="w-4 h-4 text-[#780E20]" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(role)} title="Edit">
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          {!role.is_system && (
                            <Button variant="ghost" size="icon" onClick={() => {
                              if (confirm(`Delete role "${role.name}"?`)) {
                                deleteRole.mutate(role.id, {
                                  onSuccess: () => addToast({ type: 'success', title: 'Role deleted' }),
                                  onError: (error: any) => addToast({ type: 'error', title: 'Failed to delete role', message: extractErrorMessage(error) }),
                                })
                              }
                            }} title="Delete">
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {rolesTotalPages > 1 && (
              <div className="p-4 border-t border-gray-100">
                <Pagination currentPage={rolesPage} totalPages={rolesTotalPages} totalCount={allRoles.length} pageSize={PAGE_SIZE} onPageChange={setRolesPage} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* ========== CREATE ROLE DIALOG ========== */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Create Role</DialogTitle></DialogHeader>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role Name</label>
                <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') })} placeholder="e.g. Branch Manager" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
                <Input value={formData.slug} onChange={e => setFormData({ ...formData, slug: e.target.value })} placeholder="e.g. branch_manager" className="font-mono text-sm" />
                <p className="text-xs text-gray-400 mt-1">Auto-generated from name. Used as identifier.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="What this role is responsible for..." rows={3} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
              <Button onClick={handleSubmitCreate} loading={createRole.isPending} className="bg-[#780E20] hover:bg-[#5a0a18]">Create Role</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========== EDIT ROLE DIALOG ========== */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Edit Role — {selectedRole?.name}</DialogTitle></DialogHeader>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role Name</label>
                <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
                <Input value={formData.slug} onChange={e => setFormData({ ...formData, slug: e.target.value })} className="font-mono text-sm" disabled={selectedRole?.is_system} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} rows={3} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowEditDialog(false)}>Cancel</Button>
              <Button onClick={handleSubmitEdit} loading={updateRole.isPending} className="bg-[#780E20] hover:bg-[#5a0a18]">Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========== PERMISSIONS DIALOG ========== */}
        <Dialog open={showPermissionsDialog} onOpenChange={setShowPermissionsDialog}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#780E20]" />
                Manage Permissions — {selectedRole?.name}
              </DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <p className="text-sm text-gray-500">
                    {selectedPermissions.length} of {allPermissions.length} permissions selected
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedPermissions(allPermissions.map(p => p.id))}
                      className="h-8 text-xs"
                    >
                      Select All
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedPermissions([])}
                      className="h-8 text-xs"
                    >
                      Deselect All
                    </Button>
                  </div>
                </div>
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input placeholder="Filter permissions..." value={permSearch} onChange={e => setPermSearch(e.target.value)} className="pl-10 h-9 text-sm" />
                </div>
              </div>

              <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-2">
                {filteredModules.map(([module, perms]) => {
                  const modulePermIds = perms.map(p => p.id)
                  const selectedInModule = modulePermIds.filter(id => selectedPermissions.includes(id)).length
                  const allSelected = selectedInModule === perms.length
                  const colorClass = MODULE_COLORS[module] || 'bg-gray-100 text-gray-700 border-gray-200'

                  return (
                    <div key={module} className="border rounded-xl overflow-hidden">
                      <button onClick={() => toggleModule(module)} className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer">
                        <div className="flex items-center gap-3">
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${allSelected ? 'bg-[#780E20] border-[#780E20]' : 'border-gray-300'}`}>
                            {allSelected && <Check className="w-3 h-3 text-white" />}
                          </div>
                          <Badge className={`${colorClass} border`}>
                            {module.replace(/_/g, ' ').toUpperCase()}
                          </Badge>
                          <span className="text-sm text-gray-500">{selectedInModule}/{perms.length}</span>
                        </div>
                      </button>

                      <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                        {perms.map(perm => {
                          const isSelected = selectedPermissions.includes(perm.id)
                          return (
                            <button
                              key={perm.id}
                              onClick={() => togglePermission(perm.id)}
                              title={perm.description || perm.name}
                              className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-all cursor-pointer ${
                                isSelected ? 'border-[#780E20]/30 bg-[#780E20]/5' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                              }`}
                            >
                              <div className={`w-4 h-4 mt-0.5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                                isSelected ? 'bg-[#780E20] border-[#780E20]' : 'border-gray-300'
                              }`}>
                                {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-gray-900">{perm.name}</p>
                                <p className="text-xs text-gray-400 font-mono truncate">{perm.codename}</p>
                                {perm.description && (
                                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{perm.description}</p>
                                )}
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPermissionsDialog(false)}>Cancel</Button>
              <Button onClick={handleSavePermissions} loading={setPermissionsMutation.isPending} className="bg-[#780E20] hover:bg-[#5a0a18]">
                Save Permissions ({selectedPermissions.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
