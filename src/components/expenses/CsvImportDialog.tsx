'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { useToast } from '@/components/ui/Toast'
import { formatCurrency } from '@/lib/utils'
import { Upload, Download, Loader2, AlertCircle } from 'lucide-react'
import Papa from 'papaparse'

interface CsvImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  expenseCategories: string[]
  getCategoryBadge: (category: string) => React.ReactNode
}

export function CsvImportDialog({
  open,
  onOpenChange,
  expenseCategories,
  getCategoryBadge
}: CsvImportDialogProps) {
  const [csvData, setCsvData] = useState<any[]>([])
  const [csvErrors, setCsvErrors] = useState<string[]>([])
  const [importing, setImporting] = useState(false)
  const { addToast } = useToast()

  const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'POS', 'Cheque']

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const errors: string[] = []
        const validData: any[] = []

        results.data.forEach((row: any, index) => {
          const rowErrors = validateCsvRow(row, index + 1)
          if (rowErrors.length > 0) {
            errors.push(...rowErrors)
          } else {
            validData.push({
              date: row.date || row.Date,
              description: row.description || row.Description,
              category: row.category || row.Category,
              amount: parseFloat(row.amount || row.Amount),
              payment_method: row.payment_method || row['Payment Method'] || 'Cash',
              reference: row.reference || row.Reference || '',
              notes: row.notes || row.Notes || '',
            })
          }
        })

        setCsvData(validData)
        setCsvErrors(errors)
      },
      error: (error) => {
        addToast({ type: 'error', title: 'Error', message: `Failed to parse CSV: ${error.message}` })
      },
    })
  }

  const validateCsvRow = (row: any, rowNumber: number): string[] => {
    const errors: string[] = []

    const date = row.date || row.Date
    const description = row.description || row.Description
    const category = row.category || row.Category
    const amount = row.amount || row.Amount

    if (!date) errors.push(`Row ${rowNumber}: Missing date`)
    if (!description) errors.push(`Row ${rowNumber}: Missing description`)
    if (!category) errors.push(`Row ${rowNumber}: Missing category`)
    if (!amount || isNaN(parseFloat(amount))) errors.push(`Row ${rowNumber}: Invalid amount`)

    if (category && !expenseCategories.includes(category)) {
      errors.push(`Row ${rowNumber}: Invalid category "${category}". Must be one of: ${expenseCategories.join(', ')}`)
    }

    return errors
  }

  const handleImportCsv = async () => {
    if (csvData.length === 0) {
      addToast({ type: 'error', title: 'Error', message: 'No valid data to import' })
      return
    }

    setImporting(true)
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'}/finance/expenses/bulk-create/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''}`
        },
        body: JSON.stringify({ expenses: csvData })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to import expenses')
      }

      addToast({
        type: 'success',
        title: 'Success',
        message: `Successfully imported ${data.created} expenses`
      })
      handleClose()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Error', message: error.message || 'Failed to import expenses' })
    } finally {
      setImporting(false)
    }
  }

  const downloadTemplate = () => {
    const template = [
      {
        date: '2025-06-01',
        description: 'DIESEL',
        category: expenseCategories[0] || 'Other',
        amount: '50000',
        payment_method: 'Cash',
        reference: 'REF-001',
        notes: 'Sample expense',
      },
    ]

    const csv = Papa.unparse(template)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'expenses_template.csv'
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const handleClose = () => {
    onOpenChange(false)
    setCsvData([])
    setCsvErrors([])
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Expenses from CSV</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Instructions */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">CSV Format Instructions:</h3>
            <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
              <li>Required columns: <strong>date, description, category, amount</strong></li>
              <li>Optional columns: payment_method, reference, notes</li>
              <li>Valid categories: {expenseCategories.join(', ')}</li>
              <li>Date format: YYYY-MM-DD (e.g., 2025-06-01)</li>
              <li>Amount should be a number without currency symbols</li>
            </ul>
            <Button
              variant="link"
              size="sm"
              onClick={downloadTemplate}
              className="mt-2 p-0 h-auto text-blue-600"
            >
              <Download className="w-4 h-4 mr-1" />
              Download CSV Template
            </Button>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select CSV File</label>
            <Input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="cursor-pointer"
            />
          </div>

          {/* Errors */}
          {csvErrors.length > 0 && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-red-900">Validation Errors:</h3>
                  <ul className="text-sm text-red-800 space-y-1 mt-2">
                    {csvErrors.map((error, idx) => (
                      <li key={idx}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Preview */}
          {csvData.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Preview ({csvData.length} expenses ready to import)
              </h3>
              <div className="border rounded-lg overflow-hidden">
                <div className="max-h-96 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Payment Method</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {csvData.map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-mono text-sm">{row.date}</TableCell>
                          <TableCell>{row.description}</TableCell>
                          <TableCell>{getCategoryBadge(row.category)}</TableCell>
                          <TableCell className="text-right font-bold text-red-600">
                            {formatCurrency(row.amount)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{row.payment_method}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Summary */}
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-600">Total to Import</p>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCurrency(csvData.reduce((sum, row) => sum + row.amount, 0))}
                    </p>
                    <p className="text-xs text-green-600 mt-1">{csvData.length} expenses</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleImportCsv}
            disabled={csvData.length === 0 || csvErrors.length > 0 || importing}
          >
            {importing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Import {csvData.length} Expenses
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
