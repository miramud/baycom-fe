'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useQuery } from '@tanstack/react-query'
import { useApiList, useApiCreate, useApiUpdate } from '@/hooks/useApiQuery'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Plus,
  Loader2,
  Briefcase,
  Search,
  Edit2,
} from 'lucide-react'

interface Employee {
  id: number
  employee_number: string
  user: {
    first_name: string
    last_name: string
  }
}

interface CompensationTemplate {
  id: number
  employee: number
  employee_number: string
  employee_name: string
  effective_from: string
  effective_to: string | null
  basic_salary: number
  housing_allowance: number
  transport_allowance: number
  medical_allowance: number
  lunch_allowance: number
  utility_allowance: number
  other_allowances: number
  gross_monthly_salary: number
  pension_rate: number
  nhis_amount: number
  nhf_rate: number
  tax_relief: number
  is_active: boolean
}

const PAGE_SIZE = 10

const emptyForm = {
  employee: '',
  effective_from: '',
  effective_to: '',
  basic_salary: '',
  housing_allowance: '0',
  transport_allowance: '0',
  medical_allowance: '0',
  lunch_allowance: '0',
  utility_allowance: '0',
  other_allowances: '0',
  pension_rate: '8',
  nhis_amount: '0',
  nhf_rate: '2.5',
  tax_relief: '200000',
  is_active: 'true',
}

export default function CompensationPage() {
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CompensationTemplate | null>(null)
  const [form, setForm] = useState(emptyForm)

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])

  const { data, isLoading } = useApiList<CompensationTemplate>('compensation-templates', 'hr/compensation-templates/', params)
  const { data: employeesData } = useQuery({
    queryKey: ['employees', 'all', { employment_status: 'active' }],
    queryFn: () => fetchAllAsPage<Employee>('hr/employees/', { employment_status: 'active' }),
  })
  const createMutation = useApiCreate<CompensationTemplate>('hr/compensation-templates/', 'compensation-templates')
  const updateMutation = useApiUpdate<CompensationTemplate>('hr/compensation-templates/', 'compensation-templates')

  const templates = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const employees = employeesData?.results ?? []

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (template: CompensationTemplate) => {
    setEditing(template)
    setForm({
      employee: String(template.employee),
      effective_from: template.effective_from,
      effective_to: template.effective_to || '',
      basic_salary: String(template.basic_salary),
      housing_allowance: String(template.housing_allowance),
      transport_allowance: String(template.transport_allowance),
      medical_allowance: String(template.medical_allowance),
      lunch_allowance: String(template.lunch_allowance),
      utility_allowance: String(template.utility_allowance),
      other_allowances: String(template.other_allowances),
      pension_rate: String(template.pension_rate),
      nhis_amount: String(template.nhis_amount),
      nhf_rate: String(template.nhf_rate),
      tax_relief: String(template.tax_relief),
      is_active: template.is_active ? 'true' : 'false',
    })
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.employee || !form.effective_from || !form.basic_salary) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fill in all required fields.',
      })
      return
    }

    const payload = {
      employee: parseInt(form.employee),
      effective_from: form.effective_from,
      effective_to: form.effective_to || null,
      basic_salary: parseFloat(form.basic_salary),
      housing_allowance: parseFloat(form.housing_allowance),
      transport_allowance: parseFloat(form.transport_allowance),
      medical_allowance: parseFloat(form.medical_allowance),
      lunch_allowance: parseFloat(form.lunch_allowance),
      utility_allowance: parseFloat(form.utility_allowance),
      other_allowances: parseFloat(form.other_allowances),
      pension_rate: parseFloat(form.pension_rate),
      nhis_amount: parseFloat(form.nhis_amount),
      nhf_rate: parseFloat(form.nhf_rate),
      tax_relief: parseFloat(form.tax_relief),
      is_active: form.is_active === 'true',
    }

    if (editing) {
      updateMutation.mutate(
        { id: editing.id, data: payload },
        {
          onSuccess: () => {
            addToast({
              type: 'success',
              title: 'Template Updated',
              message: 'Compensation template has been updated.',
            })
            setDialogOpen(false)
          },
          onError: (error: any) => {
            addToast({
              type: 'error',
              title: 'Update Failed',
              message: extractErrorMessage(error, 'Could not update template.'),
            })
          },
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          addToast({
            type: 'success',
            title: 'Template Created',
            message: 'Compensation template has been created.',
          })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({
            type: 'error',
            title: 'Creation Failed',
            message: extractErrorMessage(error, 'Could not create template.'),
          })
        },
      })
    }
  }

  const saving = createMutation.isPending || updateMutation.isPending

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Compensation Templates</h1>
            <p className="text-gray-600 mt-1">Manage employee salary structures and benefits.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            New Template
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Templates</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search templates..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading templates...</span>
              </div>
            ) : templates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Briefcase className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No compensation templates found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Create your first template.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    New Template
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Effective From</TableHead>
                      <TableHead className="text-right">Basic Salary</TableHead>
                      <TableHead className="text-right">Allowances</TableHead>
                      <TableHead className="text-right">Gross Monthly</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {templates.map((template) => {
                      const allowances =
                        template.housing_allowance +
                        template.transport_allowance +
                        template.medical_allowance +
                        template.lunch_allowance +
                        template.utility_allowance +
                        template.other_allowances

                      return (
                        <TableRow key={template.id}>
                          <TableCell>
                            <div className="font-medium">{template.employee_name}</div>
                            <div className="text-xs text-gray-500">{template.employee_number}</div>
                          </TableCell>
                          <TableCell>{formatDate(template.effective_from)}</TableCell>
                          <TableCell className="text-right font-semibold">
                            {formatCurrency(template.basic_salary)}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(allowances)}
                          </TableCell>
                          <TableCell className="text-right font-bold text-[#164E20]">
                            {formatCurrency(template.gross_monthly_salary)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={template.is_active ? 'default' : 'secondary'}
                              className={template.is_active ? 'bg-[#164E20]' : ''}
                            >
                              {template.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" onClick={() => openEdit(template)}>
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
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

        {/* Create/Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit Compensation Template' : 'New Compensation Template'}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Employee <span className="text-red-500">*</span>
                  </label>
                  {editing ? (
                    <div className="flex h-10 w-full items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm opacity-60">
                      {employees.find(emp => String(emp.id) === form.employee)?.user.first_name} {employees.find(emp => String(emp.id) === form.employee)?.user.last_name}
                    </div>
                  ) : (
                    <Select value={form.employee} onValueChange={(val) => setForm({ ...form, employee: val })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select employee" />
                      </SelectTrigger>
                      <SelectContent>
                        {employees.map((emp) => (
                          <SelectItem key={emp.id} value={String(emp.id)}>
                            {emp.user.first_name} {emp.user.last_name} ({emp.employee_number})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Effective From <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={form.effective_from}
                    onChange={(e) => setForm({ ...form, effective_from: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Effective To</label>
                  <Input
                    type="date"
                    value={form.effective_to}
                    onChange={(e) => setForm({ ...form, effective_to: e.target.value })}
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-800 mb-3">Salary Components</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Basic Salary <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      value={form.basic_salary}
                      onChange={(e) => setForm({ ...form, basic_salary: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Housing Allowance</label>
                    <Input
                      type="number"
                      value={form.housing_allowance}
                      onChange={(e) => setForm({ ...form, housing_allowance: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Transport Allowance</label>
                    <Input
                      type="number"
                      value={form.transport_allowance}
                      onChange={(e) => setForm({ ...form, transport_allowance: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Medical Allowance</label>
                    <Input
                      type="number"
                      value={form.medical_allowance}
                      onChange={(e) => setForm({ ...form, medical_allowance: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Lunch Allowance</label>
                    <Input
                      type="number"
                      value={form.lunch_allowance}
                      onChange={(e) => setForm({ ...form, lunch_allowance: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Utility Allowance</label>
                    <Input
                      type="number"
                      value={form.utility_allowance}
                      onChange={(e) => setForm({ ...form, utility_allowance: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Other Allowances</label>
                    <Input
                      type="number"
                      value={form.other_allowances}
                      onChange={(e) => setForm({ ...form, other_allowances: e.target.value })}
                      step="0.01"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-800 mb-3">Statutory Deductions</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Pension Rate (%)</label>
                    <Input
                      type="number"
                      value={form.pension_rate}
                      onChange={(e) => setForm({ ...form, pension_rate: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">NHF Rate (%)</label>
                    <Input
                      type="number"
                      value={form.nhf_rate}
                      onChange={(e) => setForm({ ...form, nhf_rate: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">NHIS Amount</label>
                    <Input
                      type="number"
                      value={form.nhis_amount}
                      onChange={(e) => setForm({ ...form, nhis_amount: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tax Relief (Annual)</label>
                    <Input
                      type="number"
                      value={form.tax_relief}
                      onChange={(e) => setForm({ ...form, tax_relief: e.target.value })}
                      step="0.01"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <Select value={form.is_active} onValueChange={(val) => setForm({ ...form, is_active: val })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={saving}>
                {editing ? 'Save Changes' : 'Create Template'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
