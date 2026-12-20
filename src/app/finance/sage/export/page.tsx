'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { useState } from 'react'
import { Download, FileSpreadsheet, CheckCircle, XCircle, AlertCircle, Calendar } from 'lucide-react'

export default function SageExportPage() {
  const [exporting, setExporting] = useState(false)
  const [exportType, setExportType] = useState<'chart_of_accounts' | 'transactions'>('chart_of_accounts')
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: '',
  })
  const [result, setResult] = useState<{
    success: boolean
    message: string
    downloadUrl?: string
  } | null>(null)

  const handleExport = async () => {
    setExporting(true)
    setResult(null)

    try {
      const params = new URLSearchParams({
        export_type: exportType,
      })

      if (exportType === 'transactions' && dateRange.startDate && dateRange.endDate) {
        params.append('start_date', dateRange.startDate)
        params.append('end_date', dateRange.endDate)
      }

      const response = await fetch(`/api/v1/finance/sage/export/?${params.toString()}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })

      if (response.ok) {
        // Create blob from response
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)

        // Trigger download
        const a = document.createElement('a')
        a.href = url
        a.download = `sage_export_${exportType}_${new Date().toISOString().split('T')[0]}.csv`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)

        setResult({
          success: true,
          message: 'Export completed successfully. File download started.',
        })
      } else {
        const data = await response.json()
        setResult({
          success: false,
          message: data.error || 'Export failed',
        })
      }
    } catch (error) {
      setResult({
        success: false,
        message: 'Network error. Please try again.',
      })
    } finally {
      setExporting(false)
    }
  }

  return (
    <AppLayout>
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Sage Export</h1>
        <p className="text-gray-600 mt-1">
          Export chart of accounts and transactions to Sage-compatible format
        </p>
      </div>

      {/* Export Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-900 space-y-2">
            <p className="font-semibold">Export Instructions:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Select the type of data you want to export</li>
              <li>For transactions, specify the date range</li>
              <li>Click Export to download the CSV file</li>
              <li>Import the CSV file into Sage accounting software</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Export Configuration */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Export Configuration</h2>

        <div className="space-y-6">
          {/* Export Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Export Type
            </label>
            <div className="space-y-3">
              <label className="flex items-start gap-3 p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="exportType"
                  value="chart_of_accounts"
                  checked={exportType === 'chart_of_accounts'}
                  onChange={(e) => setExportType(e.target.value as any)}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">Chart of Accounts</div>
                  <div className="text-sm text-gray-600 mt-1">
                    Export all accounts with codes, names, types, and balances
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="exportType"
                  value="transactions"
                  checked={exportType === 'transactions'}
                  onChange={(e) => setExportType(e.target.value as any)}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">General Ledger Transactions</div>
                  <div className="text-sm text-gray-600 mt-1">
                    Export all journal entries and GL postings for a date range
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Date Range (for transactions only) */}
          {exportType === 'transactions' && (
            <div className="border-t border-gray-200 pt-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Date Range
              </label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Start Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="date"
                      value={dateRange.startDate}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, startDate: e.target.value })
                      }
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">End Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="date"
                      value={dateRange.endDate}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, endDate: e.target.value })
                      }
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Export Button */}
          <div className="flex justify-end pt-4">
            <button
              onClick={handleExport}
              disabled={
                exporting ||
                (exportType === 'transactions' && (!dateRange.startDate || !dateRange.endDate))
              }
              className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              {exporting ? 'Exporting...' : 'Export to CSV'}
            </button>
          </div>
        </div>
      </div>

      {/* Export Result */}
      {result && (
        <div
          className={`border rounded-lg p-4 ${
            result.success
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {result.success ? (
              <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
            )}
            <div className="flex-1">
              <p
                className={`font-semibold ${
                  result.success ? 'text-green-900' : 'text-red-900'
                }`}
              >
                {result.message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Export Format Information */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Export File Format</h3>

        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Chart of Accounts Format:</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Column</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  <tr>
                    <td className="px-4 py-2 text-gray-900">Account Code</td>
                    <td className="px-4 py-2 text-gray-600">Unique account identifier</td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2 text-gray-900">Account Name</td>
                    <td className="px-4 py-2 text-gray-600">Full account name</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-gray-900">Account Type</td>
                    <td className="px-4 py-2 text-gray-600">Asset, Liability, Equity, Revenue, or Expense</td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2 text-gray-900">Balance</td>
                    <td className="px-4 py-2 text-gray-600">Current account balance</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-gray-900">Sage Code</td>
                    <td className="px-4 py-2 text-gray-600">Sage account code mapping (if exists)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 className="font-medium text-gray-900 mb-2">Transactions Format:</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Column</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  <tr>
                    <td className="px-4 py-2 text-gray-900">Date</td>
                    <td className="px-4 py-2 text-gray-600">Transaction date</td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2 text-gray-900">Reference</td>
                    <td className="px-4 py-2 text-gray-600">Journal entry or source reference number</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-gray-900">Account Code</td>
                    <td className="px-4 py-2 text-gray-600">Account code being debited/credited</td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2 text-gray-900">Description</td>
                    <td className="px-4 py-2 text-gray-600">Transaction description</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-gray-900">Debit</td>
                    <td className="px-4 py-2 text-gray-600">Debit amount</td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2 text-gray-900">Credit</td>
                    <td className="px-4 py-2 text-gray-600">Credit amount</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
    </AppLayout>
  )
}
