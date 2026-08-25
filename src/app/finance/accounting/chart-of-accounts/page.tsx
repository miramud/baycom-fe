'use client'

import React, { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate } from '@/hooks/useApiQuery'
import { formatCurrency } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Plus,
  Search,
  Loader2,
  FileSpreadsheet,
  Edit,
  ChevronRight,
  ChevronDown,
  Building,
  Receipt,
  PieChart,
  TrendingUp,
  TrendingDown,
} from 'lucide-react'

interface Account {
  id: number
  code: string
  name: string
  account_type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
  parent_account: number | null
  parent_account_name?: string
  is_header: boolean
  balance: number
  sage_account_code: string | null
  children?: Account[]
  created_at: string
}

const ACCOUNT_TYPES = [
  { value: 'asset', label: 'Asset', icon: Building, color: 'blue' },
  { value: 'liability', label: 'Liability', icon: Receipt, color: 'orange' },
  { value: 'equity', label: 'Equity', icon: PieChart, color: 'purple' },
  { value: 'revenue', label: 'Revenue', icon: TrendingUp, color: 'green' },
  { value: 'expense', label: 'Expense', icon: TrendingDown, color: 'red' },
]

const emptyForm: {
  code: string
  name: string
  account_type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
  parent_account: string
  is_header: boolean
  sage_account_code: string
} = {
  code: '',
  name: '',
  account_type: 'asset',
  parent_account: '',
  is_header: false,
  sage_account_code: '',
}

export default function ChartOfAccountsPage() {
  const { addToast } = useToast()
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingAccount, setEditingAccount] = useState<Account | null>(null)
  const [expandedAccounts, setExpandedAccounts] = useState<Set<number>>(new Set())

  const { data, isLoading } = useApiList<Account>('chart-of-accounts', 'finance/chart-of-accounts/', {
    page_size: 500,
    search,
  })
  const createMutation = useApiCreate<Account>('finance/chart-of-accounts/', 'chart-of-accounts')
  const updateMutation = useApiUpdate<Account>('finance/chart-of-accounts/', 'chart-of-accounts')

  const accounts = data?.results || []

  // Build hierarchy
  const accountHierarchy = useMemo(() => {
    const accountsMap = new Map<number, Account>()
    const rootAccounts: Account[] = []

    // First pass: create map
    accounts.forEach(acc => {
      accountsMap.set(acc.id, { ...acc, children: [] })
    })

    // Second pass: build hierarchy
    accounts.forEach(acc => {
      const account = accountsMap.get(acc.id)!
      if (acc.parent_account) {
        const parent = accountsMap.get(acc.parent_account)
        if (parent) {
          parent.children = parent.children || []
          parent.children.push(account)
        } else {
          rootAccounts.push(account)
        }
      } else {
        rootAccounts.push(account)
      }
    })

    // Sort by account code
    const sortByCode = (a: Account, b: Account) => a.code.localeCompare(b.code)
    rootAccounts.sort(sortByCode)
    rootAccounts.forEach(root => {
      if (root.children) root.children.sort(sortByCode)
    })

    return rootAccounts
  }, [accounts])

  // Summary by type
  const summary = useMemo(() => {
    const result: Record<string, { count: number; balance: number }> = {
      asset: { count: 0, balance: 0 },
      liability: { count: 0, balance: 0 },
      equity: { count: 0, balance: 0 },
      revenue: { count: 0, balance: 0 },
      expense: { count: 0, balance: 0 },
    }

    accounts.forEach(acc => {
      if (!acc.is_header) {
        result[acc.account_type].count++
        result[acc.account_type].balance += acc.balance
      }
    })

    return result
  }, [accounts])

  const openCreate = () => {
    setForm(emptyForm)
    setEditingAccount(null)
    setDialogOpen(true)
  }

  const openEdit = (account: Account) => {
    setForm({
      code: account.code,
      name: account.name,
      account_type: account.account_type,
      parent_account: account.parent_account ? String(account.parent_account) : '',
      is_header: account.is_header,
      sage_account_code: account.sage_account_code || '',
    })
    setEditingAccount(account)
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.code || !form.name) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Account code and name are required.' })
      return
    }

    const payload: any = {
      code: form.code,
      name: form.name,
      account_type: form.account_type,
      is_header: form.is_header,
      parent_account: form.parent_account ? Number(form.parent_account) : null,
      sage_account_code: form.sage_account_code || null,
    }

    try {
      if (editingAccount) {
        await updateMutation.mutateAsync({ id: editingAccount.id, data: payload })
        addToast({ type: 'success', title: 'Account Updated', message: 'Chart of account updated successfully.' })
      } else {
        await createMutation.mutateAsync(payload)
        addToast({ type: 'success', title: 'Account Created', message: 'Chart of account created successfully.' })
      }
      setDialogOpen(false)
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  const toggleExpand = (accountId: number) => {
    setExpandedAccounts(prev => {
      const newSet = new Set(prev)
      if (newSet.has(accountId)) {
        newSet.delete(accountId)
      } else {
        newSet.add(accountId)
      }
      return newSet
    })
  }

  const getAccountTypeBadge = (type: string) => {
    const typeInfo = ACCOUNT_TYPES.find(t => t.value === type)
    if (!typeInfo) return <Badge variant="secondary">{type}</Badge>

    const colors: Record<string, string> = {
      blue: 'bg-blue-100 text-blue-800 border-blue-200',
      orange: 'bg-orange-100 text-orange-800 border-orange-200',
      purple: 'bg-purple-100 text-purple-800 border-purple-200',
      green: 'bg-green-100 text-green-800 border-green-200',
      red: 'bg-red-100 text-red-800 border-red-200',
    }

    const Icon = typeInfo.icon

    return (
      <Badge className={`flex items-center gap-1 ${colors[typeInfo.color]}`}>
        <Icon className="w-3 h-3" />
        {typeInfo.label}
      </Badge>
    )
  }

  const renderAccount = (account: Account, depth = 0): React.ReactElement => {
    const hasChildren = account.children && account.children.length > 0
    const isExpanded = expandedAccounts.has(account.id)

    return (
      <>
        <TableRow
          key={account.id}
          className={`${account.is_header ? 'bg-gray-50 font-semibold' : ''} ${depth > 0 ? 'hover:bg-gray-50' : ''}`}
        >
          <TableCell className="font-mono" style={{ paddingLeft: `${depth * 24 + 16}px` }}>
            <div className="flex items-center gap-2">
              {hasChildren && (
                <button onClick={() => toggleExpand(account.id)} className="p-0.5 hover:bg-gray-200 rounded">
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-600" />
                  )}
                </button>
              )}
              {!hasChildren && <div className="w-5" />}
              <span className={account.is_header ? 'font-bold' : ''}>{account.code}</span>
            </div>
          </TableCell>
          <TableCell className={account.is_header ? 'font-bold' : ''}>{account.name}</TableCell>
          <TableCell>{getAccountTypeBadge(account.account_type)}</TableCell>
          <TableCell className="text-right font-mono">
            {!account.is_header && formatCurrency(account.balance)}
          </TableCell>
          <TableCell className="font-mono text-sm text-gray-500">
            {account.sage_account_code || '-'}
          </TableCell>
          <TableCell className="text-right">
            <Button variant="ghost" size="sm" onClick={() => openEdit(account)}>
              <Edit className="w-4 h-4" />
            </Button>
          </TableCell>
        </TableRow>
        {hasChildren && isExpanded && account.children?.map(child => renderAccount(child, depth + 1))}
      </>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Chart of Accounts</h1>
              <p className="text-gray-600 text-sm mt-0.5">Manage your account hierarchy and structure</p>
            </div>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            New Account
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {ACCOUNT_TYPES.map(type => {
            const Icon = type.icon
            const stats = summary[type.value]
            return (
              <Card key={type.value} className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className={`w-4 h-4 text-${type.color}-600`} />
                    <p className="text-xs font-medium text-gray-600">{type.label}</p>
                  </div>
                  <p className="text-xl font-bold text-gray-900">{stats.count}</p>
                  <p className="text-xs text-gray-500 mt-1">{formatCurrency(stats.balance)}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Accounts Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Accounts ({accounts.length})</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search accounts..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : accountHierarchy.length === 0 ? (
              <div className="text-center py-12">
                <FileSpreadsheet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No accounts found.</p>
                <Button onClick={openCreate} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Account
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Account Code</TableHead>
                      <TableHead>Account Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead>Sage Code</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {accountHierarchy.map(account => renderAccount(account))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingAccount ? 'Edit Account' : 'New Account'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Account Code *</label>
              <Input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g., 1000, 2100, 4000"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Account Type *</label>
              <Select value={form.account_type} onValueChange={(val: any) => setForm({ ...form, account_type: val })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACCOUNT_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Account Name *</label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Cash at Bank, Accounts Receivable"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Parent Account</label>
              <Select value={form.parent_account} onValueChange={(val) => setForm({ ...form, parent_account: val })}>
                <SelectTrigger>
                  <SelectValue placeholder="None (Root Account)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None (Root Account)</SelectItem>
                  {accounts
                    .filter(acc => acc.is_header && acc.id !== editingAccount?.id)
                    .map(acc => (
                      <SelectItem key={acc.id} value={String(acc.id)}>
                        {acc.code} - {acc.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Sage Account Code</label>
              <Input
                value={form.sage_account_code}
                onChange={(e) => setForm({ ...form, sage_account_code: e.target.value })}
                placeholder="Sage account reference"
              />
            </div>

            <div className="col-span-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_header}
                  onChange={(e) => setForm({ ...form, is_header: e.target.checked })}
                  className="rounded border-gray-300 text-[#780E20] focus:ring-[#780E20]"
                />
                <span className="text-sm font-medium text-gray-700">
                  Header Account (no posting, only for grouping)
                </span>
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} loading={createMutation.isPending || updateMutation.isPending}>
              {editingAccount ? 'Update Account' : 'Create Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
