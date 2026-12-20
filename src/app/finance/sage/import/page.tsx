'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { useState } from 'react'
import { Upload, FileSpreadsheet, CheckCircle, XCircle, AlertCircle } from 'lucide-react'

export default function SageImportPage() {
  const [file, setFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<{
    success: boolean
    message: string
    imported?: number
    failed?: number
    errors?: string[]
  } | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      // Validate file type
      if (!selectedFile.name.endsWith('.csv') && !selectedFile.name.endsWith('.xlsx')) {
        alert('Please select a CSV or Excel file')
        return
      }
      setFile(selectedFile)
      setResult(null)
    }
  }

  const handleImport = async () => {
    if (!file) return

    setImporting(true)
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/v1/finance/sage/import/', {
        method: 'POST',
        body: formData,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })

      const data = await response.json()

      if (response.ok) {
        setResult({
          success: true,
          message: 'Import completed successfully',
          imported: data.imported_count,
          failed: data.failed_count,
          errors: data.errors,
        })
        setFile(null)
      } else {
        setResult({
          success: false,
          message: data.error || 'Import failed',
        })
      }
    } catch (error) {
      setResult({
        success: false,
        message: 'Network error. Please try again.',
      })
    } finally {
      setImporting(false)
    }
  }

  return (
    <AppLayout>
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Sage Import</h1>
        <p className="text-gray-600 mt-1">
          Import chart of accounts and transactions from Sage accounting software
        </p>
      </div>

      {/* Import Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-900 space-y-2">
            <p className="font-semibold">Import Instructions:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Export your chart of accounts from Sage as CSV or Excel</li>
              <li>Ensure the file has columns: Account Code, Account Name, Account Type</li>
              <li>Valid account types: Asset, Liability, Equity, Revenue, Expense</li>
              <li>Upload the file below and click Import</li>
            </ol>
          </div>
        </div>
      </div>

      {/* File Upload Section */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload Sage Export File</h2>

        <div className="space-y-4">
          {/* File Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select File (CSV or Excel)
            </label>
            <div className="flex items-center gap-4">
              <label className="flex-1 cursor-pointer">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
                  <FileSpreadsheet className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">
                    {file ? (
                      <span className="font-medium text-blue-600">{file.name}</span>
                    ) : (
                      <>
                        Click to browse or drag and drop
                        <br />
                        <span className="text-xs text-gray-500">CSV or XLSX files only</span>
                      </>
                    )}
                  </p>
                </div>
                <input
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Import Button */}
          <div className="flex justify-end">
            <button
              onClick={handleImport}
              disabled={!file || importing}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4" />
              {importing ? 'Importing...' : 'Import Data'}
            </button>
          </div>
        </div>
      </div>

      {/* Import Result */}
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
              {result.success && (
                <div className="mt-2 text-sm text-green-800">
                  <p>
                    Successfully imported: <strong>{result.imported}</strong> records
                  </p>
                  {result.failed && result.failed > 0 && (
                    <p className="text-yellow-700">
                      Failed: <strong>{result.failed}</strong> records
                    </p>
                  )}
                </div>
              )}
              {result.errors && result.errors.length > 0 && (
                <div className="mt-3 space-y-1">
                  <p className="text-sm font-medium text-red-800">Errors:</p>
                  <ul className="list-disc list-inside text-sm text-red-700 space-y-0.5">
                    {result.errors.map((error, idx) => (
                      <li key={idx}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sample Format */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Sample File Format</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">
                  Account Code
                </th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">
                  Account Name
                </th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">
                  Account Type
                </th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">
                  Parent Account Code
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              <tr>
                <td className="px-4 py-2 text-gray-900">1000</td>
                <td className="px-4 py-2 text-gray-900">Cash in Hand</td>
                <td className="px-4 py-2 text-gray-900">Asset</td>
                <td className="px-4 py-2 text-gray-500"></td>
              </tr>
              <tr className="bg-gray-50">
                <td className="px-4 py-2 text-gray-900">1100</td>
                <td className="px-4 py-2 text-gray-900">Bank Account</td>
                <td className="px-4 py-2 text-gray-900">Asset</td>
                <td className="px-4 py-2 text-gray-500"></td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-gray-900">2000</td>
                <td className="px-4 py-2 text-gray-900">Accounts Payable</td>
                <td className="px-4 py-2 text-gray-900">Liability</td>
                <td className="px-4 py-2 text-gray-500"></td>
              </tr>
              <tr className="bg-gray-50">
                <td className="px-4 py-2 text-gray-900">4000</td>
                <td className="px-4 py-2 text-gray-900">Sales Revenue</td>
                <td className="px-4 py-2 text-gray-900">Revenue</td>
                <td className="px-4 py-2 text-gray-500"></td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-gray-900">5000</td>
                <td className="px-4 py-2 text-gray-900">Operating Expenses</td>
                <td className="px-4 py-2 text-gray-900">Expense</td>
                <td className="px-4 py-2 text-gray-500"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </AppLayout>
  )
}
