'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { Badge } from '@/components/ui/Badge'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate } from '@/hooks/useApiQuery'
import { formatCurrency, formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Plus,
  Search,
  Loader2,
  FileText,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Edit,
  AlertTriangle,
} from 'lucide-react'

interface JournalLine {
  id?: number
  account: string
  account_code?: string
  account_name?: string
  debit: string
  credit: string
  description: string
}

interface JournalEntry {
  id: number
  journal_number: string
  date: string
  description: string
  status: 'draft' | 'posted' | 'voided'
  lines: JournalLine[]
  total_debit: number
  total_credit: number
  created_by: number | null
  created_by_name?: string
  created_at: string
  posted_at?: string | null
}

interface Account {
  id: number
  code: string
  name: string
  account_type: string
}

const emptyLine = (): JournalLine => ({
  account: '',
  debit: '',
  credit: '',
  description: '',
})

const emptyForm = {
  date: new Date().toISOString().split('T')[0],
  description: '',
  lines: [emptyLine(), emptyLine()],
}

export default function JournalEntriesPage() {
  const { addToast } = useToast()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [expandedEntry, setExpandedEntry] = useState<number | null>(null)
  const [form, setForm] = useState(emptyForm)
  const pageSize = 20

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: pageSize, ordering: '-created_at' }
    if (search) p.search = search
    if (statusFilter) p.status = statusFilter
    return p
  }, [page, search, statusFilter])

  const { data, isLoading } = useApiList<JournalEntry>('journal-entries', 'finance/journal-entries/', params)
  const { data: accountsData } = useApiList<Account>('je-accounts', 'finance/chart-of-accounts/', {
    page_size: 500,
    is_header: false,
  })
  const createMutation = useApiCreate<JournalEntry>('finance/journal-entries/', 'journal-entries')
  const updateMutation = useApiUpdate<JournalEntry>('finance/journal-entries/', 'journal-entries')

  const entries = data?.results || []
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)
  const accounts = accountsData?.results || []

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const addLine = () => {
    setForm({ ...form, lines: [...form.lines, emptyLine()] })
  }

  const removeLine = (index: number) => {
    if (form.lines.length <= 2) return
    setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })
  }

  const updateLine = (index: number, field: keyof JournalLine, value: string) => {
    const newLines = [...form.lines]
    newLines[index] = { ...newLines[index], [field]: value }

    // Auto-clear opposite field
    if (field === 'debit' && value) {
      newLines[index].credit = ''
    } else if (field === 'credit' && value) {
      newLines[index].debit = ''
    }

    setForm({ ...form, lines: newLines })
  }

  const totals = useMemo(() => {
    const totalDebit = form.lines.reduce((sum, line) => sum + (parseFloat(line.debit) || 0), 0)
    const totalCredit = form.lines.reduce((sum, line) => sum + (parseFloat(line.credit) || 0), 0)
    const difference = Math.abs(totalDebit - totalCredit)
    const isBalanced = difference < 0.01
    return { totalDebit, totalCredit, difference, isBalanced }
  }, [form.lines])

  const handleSubmit = async () => {
    // Validation
    if (!form.description) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Description is required.' })
      return
    }

    const validLines = form.lines.filter(line => line.account && (line.debit || line.credit))
    if (validLines.length < 2) {
      addToast({ type: 'error', title: 'Validation Error', message: 'At least 2 valid lines are required.' })
      return
    }

    if (!totals.isBalanced) {
      addToast({ type: 'error', title: 'Validation Error', message: `Journal entry is not balanced. Difference: ${formatCurrency(totals.difference)}` })
      return
    }

    const payload = {
      date: form.date,
      description: form.description,
      lines: validLines.map(line => ({
        account: Number(line.account),
        debit: parseFloat(line.debit) || 0,
        credit: parseFloat(line.credit) || 0,
        description: line.description,
      })),
    }

    try {
      await createMutation.mutateAsync(payload)
      addToast({ type: 'success', title: 'Journal Entry Created', message: 'Journal entry has been saved as draft.' })
      setDialogOpen(false)
      setForm(emptyForm)
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  const handlePost = async (entryId: number) => {
    try {
      await updateMutation.mutateAsync({
        id: entryId,
        data: { status: 'posted' },
      })
      addToast({ type: 'success', title: 'Journal Entry Posted', message: 'Entry posted to General Ledger.' })
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  const handleVoid = async (entryId: number) => {
    if (!confirm('Are you sure you want to void this journal entry?')) return

    try {
      await updateMutation.mutateAsync({
        id: entryId,
        data: { status: 'voided' },
      })
      addToast({ type: 'success', title: 'Journal Entry Voided', message: 'Entry has been voided.' })
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', message: extractErrorMessage(err) })
    }
  }

  const getStatusBadge = (status: string) => {
    const badges = {
      draft: <Badge variant="outline" className="bg-gray-100 text-gray-800 border-gray-200"><Clock className="w-3 h-3 mr-1" />Draft</Badge>,
      posted: <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200"><CheckCircle className="w-3 h-3 mr-1" />Posted</Badge>,
      voided: <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200"><XCircle className="w-3 h-3 mr-1" />Voided</Badge>,
    }
    return badges[status as keyof typeof badges] || <Badge>{status}</Badge>
  }

  const getAccountDisplay = (accountId: string) => {
    const account = accounts.find(a => String(a.id) === accountId)
    return account ? `${account.code} - ${account.name}` : 'Select account'
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
              <FileText className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Journal Entries</h1>
              <p className="text-gray-600 text-sm mt-0.5">Manual GL postings and adjustments</p>
            </div>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            New Journal Entry
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="py-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search journal number, description..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-9"
                />
              </div>
              <div className="w-full sm:w-48">
                <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setPage(1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Statuses</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="posted">Posted</SelectItem>
                    <SelectItem value="voided">Voided</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Entries Table */}
        <Card>
          <CardHeader>
            <CardTitle>Journal Entries ({totalCount})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : entries.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No journal entries found.</p>
                <Button onClick={openCreate} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Entry
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {entries.map((entry) => {
                    const isExpanded = expandedEntry === entry.id
                    const isBalanced = Math.abs(entry.total_debit - entry.total_credit) < 0.01

                    return (
                      <div key={entry.id} className="border border-gray-200 rounded-lg overflow-hidden">
                        {/* Header */}
                        <div
                          className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
                          onClick={() => setExpandedEntry(isExpanded ? null : entry.id)}
                        >
                          <div className="flex items-center gap-4">
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-gray-600" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-600" />
                            )}
                            <div>
                              <div className="font-mono font-bold text-[#780E20]">{entry.journal_number}</div>
                              <div className="text-sm text-gray-600">{entry.description}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-sm text-gray-600">{formatDate(entry.date)}</div>
                            <div className="text-right">
                              <div className="text-sm font-semibold">
                                DR: {formatCurrency(entry.total_debit)} | CR: {formatCurrency(entry.total_credit)}
                              </div>
                              {!isBalanced && (
                                <div className="text-xs text-red-600 flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" />
                                  Unbalanced
                                </div>
                              )}
                            </div>
                            {getStatusBadge(entry.status)}
                            {entry.status === 'draft' && (
                              <div className="flex items-center gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-green-500 text-green-700 hover:bg-green-50"
                                  onClick={(e) => { e.stopPropagation(); handlePost(entry.id) }}
                                  disabled={!isBalanced}
                                >
                                  <CheckCircle className="w-3.5 h-3.5 mr-1" />
                                  Post
                                </Button>
                              </div>
                            )}
                            {entry.status === 'posted' && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-red-500 text-red-700 hover:bg-red-50"
                                onClick={(e) => { e.stopPropagation(); handleVoid(entry.id) }}
                              >
                                <XCircle className="w-3.5 h-3.5 mr-1" />
                                Void
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Expanded Lines */}
                        {isExpanded && (
                          <div className="p-4 bg-white">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Account</TableHead>
                                  <TableHead>Description</TableHead>
                                  <TableHead className="text-right">Debit</TableHead>
                                  <TableHead className="text-right">Credit</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {entry.lines.map((line, idx) => (
                                  <TableRow key={line.id || idx}>
                                    <TableCell>
                                      <div className="font-mono text-sm">{line.account_code}</div>
                                      <div className="text-xs text-gray-500">{line.account_name}</div>
                                    </TableCell>
                                    <TableCell className="text-sm">{line.description}</TableCell>
                                    <TableCell className="text-right font-mono text-sm">
                                      {Number(line.debit) > 0 && <span className="text-blue-600 font-semibold">{formatCurrency(Number(line.debit))}</span>}
                                    </TableCell>
                                    <TableCell className="text-right font-mono text-sm">
                                      {Number(line.credit) > 0 && <span className="text-green-600 font-semibold">{formatCurrency(Number(line.credit))}</span>}
                                    </TableCell>
                                  </TableRow>
                                ))}
                                <TableRow className="border-t-2 border-gray-300 font-bold bg-gray-50">
                                  <TableCell colSpan={2} className="text-right">Total</TableCell>
                                  <TableCell className="text-right font-mono text-blue-600">
                                    {formatCurrency(entry.total_debit)}
                                  </TableCell>
                                  <TableCell className="text-right font-mono text-green-600">
                                    {formatCurrency(entry.total_credit)}
                                  </TableCell>
                                </TableRow>
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="mt-4">
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      totalCount={totalCount}
                      pageSize={pageSize}
                      onPageChange={setPage}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Journal Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="e.g., Adjusting entry for depreciation"
                  rows={2}
                />
              </div>
            </div>

            {/* Lines */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-900">Journal Lines</h3>
                <Button variant="outline" size="sm" onClick={addLine}>
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Add Line
                </Button>
              </div>

              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[35%]">Account</TableHead>
                      <TableHead className="w-[30%]">Description</TableHead>
                      <TableHead className="w-[15%] text-right">Debit</TableHead>
                      <TableHead className="w-[15%] text-right">Credit</TableHead>
                      <TableHead className="w-[5%]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {form.lines.map((line, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Select
                            value={line.account}
                            onValueChange={(val) => updateLine(index, 'account', val)}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select account" />
                            </SelectTrigger>
                            <SelectContent>
                              {accounts.map(acc => (
                                <SelectItem key={acc.id} value={String(acc.id)}>
                                  {acc.code} - {acc.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            value={line.description}
                            onChange={(e) => updateLine(index, 'description', e.target.value)}
                            placeholder="Line description"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.01"
                            value={line.debit}
                            onChange={(e) => updateLine(index, 'debit', e.target.value)}
                            placeholder="0.00"
                            className="text-right"
                            disabled={!!line.credit}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.01"
                            value={line.credit}
                            onChange={(e) => updateLine(index, 'credit', e.target.value)}
                            placeholder="0.00"
                            className="text-right"
                            disabled={!!line.debit}
                          />
                        </TableCell>
                        <TableCell>
                          {form.lines.length > 2 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeLine(index)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {/* Totals Row */}
                    <TableRow className="border-t-2 border-gray-300 font-bold bg-gray-50">
                      <TableCell colSpan={2} className="text-right">Total</TableCell>
                      <TableCell className={`text-right ${totals.totalDebit > 0 ? 'text-blue-600' : ''}`}>
                        {formatCurrency(totals.totalDebit)}
                      </TableCell>
                      <TableCell className={`text-right ${totals.totalCredit > 0 ? 'text-green-600' : ''}`}>
                        {formatCurrency(totals.totalCredit)}
                      </TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                    {/* Balance Check Row */}
                    <TableRow className={`${totals.isBalanced ? 'bg-green-50' : 'bg-red-50'}`}>
                      <TableCell colSpan={2} className="text-right font-semibold">
                        {totals.isBalanced ? (
                          <span className="text-green-700 flex items-center justify-end gap-2">
                            <CheckCircle className="w-4 h-4" />
                            Balanced
                          </span>
                        ) : (
                          <span className="text-red-700 flex items-center justify-end gap-2">
                            <AlertTriangle className="w-4 h-4" />
                            Difference
                          </span>
                        )}
                      </TableCell>
                      <TableCell colSpan={2} className={`text-right font-bold ${totals.isBalanced ? 'text-green-700' : 'text-red-700'}`}>
                        {formatCurrency(totals.difference)}
                      </TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              loading={createMutation.isPending}
              disabled={!totals.isBalanced}
            >
              {totals.isBalanced ? 'Save as Draft' : 'Entry Not Balanced'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
