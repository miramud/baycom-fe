'use client'

import { useRef, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { UploadProgress, UploadStatus } from '@/components/ui/UploadProgress'
import { DuplicateHandlingDialog } from '@/components/ui/DuplicateHandlingDialog'
import { extractErrorMessage, extractFetchErrorMessage } from '@/lib/errorUtils'
import api from '@/lib/api-client'
import * as XLSX from 'xlsx'
import {
  Download, Upload, FileSpreadsheet, CheckCircle, AlertTriangle, Loader2,
} from 'lucide-react'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

export interface ImportResult {
  created?: number
  linked?: number
  seeded?: number
  skipped?: number
  /** Rows recorded as historical audit entries — did not affect current stock. */
  historical?: number
  errors?: Array<{ row?: number; detail?: string } | string>
}

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  title: string
  /**
   * Short description of what this import does and what columns are expected.
   */
  description: string
  /** Relative API path returning the CSV template (e.g. `sales/lodgements/import-template/`). */
  templatePath: string
  /** Relative API path receiving the multipart upload (e.g. `sales/lodgements/bulk-import/`). */
  uploadPath: string
  /** Name for the downloaded file. Don't include the extension. */
  templateFileName: string
  /** Extra form fields to send with the upload (e.g. business_unit id). */
  extraFields?: Record<string, string | number | null | undefined>
  /** Accent colour for buttons. */
  accent?: string
  /** Called after a successful import. */
  onSuccess?: (result: ImportResult) => void
}

export function ImportDialog({
  open, onOpenChange, title, description,
  templatePath, uploadPath, templateFileName,
  extraFields = {}, accent = '#780E20', onSuccess,
}: Props) {
  const { addToast } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>({
    status: 'idle',
    progress: 0,
  })
  const [duplicateResponse, setDuplicateResponse] = useState<any>(null)
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false)
  const [processedFile, setProcessedFile] = useState<File | null>(null)

  const close = () => {
    onOpenChange(false)
    setFile(null)
    setResult(null)
    setUploadStatus({ status: 'idle', progress: 0 })
    setDuplicateResponse(null)
    setShowDuplicateDialog(false)
    setProcessedFile(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleDownloadTemplate = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    // Build the URL with extra fields as query params so the template can be
    // BU-specific or activity-specific.
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(extraFields)) {
      if (v != null && v !== '') params.set(k, String(v))
    }
    const url = `${API_BASE_URL}/${templatePath}${params.toString() ? `?${params}` : ''}`

    try {
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!res.ok) {
        const msg = await extractFetchErrorMessage(res, 'Could not download template.')
        throw new Error(msg)
      }
      const blob = await res.blob()
      const href = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = href
      a.download = `${templateFileName}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(href)
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Download Failed',
        message: extractErrorMessage(err, 'Could not download the template.'),
      })
    }
  }

  const normalizeCSV = async (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const csvText = e.target?.result as string
          const lines = csvText.split('\n')

          if (lines.length === 0) {
            reject(new Error('CSV file is empty'))
            return
          }

          // Parse headers
          const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'))
          const activityTypeColIndex = headers.findIndex(h => h === 'activity_type')

          // If no activity_type column, return original file
          if (activityTypeColIndex === -1) {
            resolve(file)
            return
          }

          // Process rows and normalize activity_type
          const processedLines = [lines[0]] // Keep original header
          for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim()
            if (!line) continue

            // Simple CSV parsing (handles quoted fields)
            const cells: string[] = []
            let currentCell = ''
            let inQuotes = false

            for (let j = 0; j < line.length; j++) {
              const char = line[j]
              if (char === '"') {
                inQuotes = !inQuotes
              } else if (char === ',' && !inQuotes) {
                cells.push(currentCell)
                currentCell = ''
              } else {
                currentCell += char
              }
            }
            cells.push(currentCell)

            // Normalize activity_type cell
            if (activityTypeColIndex < cells.length) {
              const value = cells[activityTypeColIndex].trim().replace(/^"|"$/g, '')
              cells[activityTypeColIndex] = value.toLowerCase().replace(/\s+/g, '_')
            }

            processedLines.push(cells.join(','))
          }

          const processedCSV = processedLines.join('\n')
          const csvBlob = new Blob([processedCSV], { type: 'text/csv' })
          const csvFile = new File([csvBlob], file.name, { type: 'text/csv' })
          resolve(csvFile)
        } catch (error) {
          reject(error)
        }
      }
      reader.onerror = () => reject(new Error('Failed to read CSV file'))
      reader.readAsText(file)
    })
  }

  const convertExcelToCSV = async (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = e.target?.result
          const workbook = XLSX.read(data, { type: 'binary', cellDates: true })
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]]

          // Convert to JSON first to normalize headers
          const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '', raw: false })

          if (jsonData.length === 0) {
            reject(new Error('Excel file is empty'))
            return
          }

          // Find the header row (skip title rows)
          let headerRowIndex = 0
          for (let i = 0; i < Math.min(5, jsonData.length); i++) {
            const row = jsonData[i] as any[]
            const firstCell = String(row[0] || '').toLowerCase().trim()
            // Look for common header indicators
            if (firstCell === 'date' || firstCell.includes('date')) {
              headerRowIndex = i
              break
            }
          }

          // Normalize headers (trim spaces, handle case, replace spaces with underscores)
          const headers = (jsonData[headerRowIndex] as any[]).map((h: any) =>
            String(h).trim().toLowerCase().replace(/\s+/g, '_')
          )

          // Find date column index
          const dateColIndex = headers.findIndex((h: string) => h === 'date')
          // Find activity_type column index
          const activityTypeColIndex = headers.findIndex((h: string) => h === 'activity_type')

          // Helper function to normalize activity_type values
          const normalizeActivityType = (value: any): string => {
            if (!value) return ''
            const str = String(value).trim().toLowerCase()
            // Replace spaces with underscores (e.g., "ago peddling" -> "ago_peddling")
            return str.replace(/\s+/g, '_')
          }

          // Helper function to format dates to YYYY-MM-DD
          const formatDate = (value: any): string => {
            if (!value) return ''

            // If it's already a Date object
            if (value instanceof Date) {
              const year = value.getFullYear()
              const month = String(value.getMonth() + 1).padStart(2, '0')
              const day = String(value.getDate()).padStart(2, '0')
              return `${year}-${month}-${day}`
            }

            // Try parsing various date formats
            const str = String(value).trim()

            // Already in YYYY-MM-DD format
            if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
              return str
            }

            // Handle DD/MM/YYYY or D/M/YYYY formats
            const ddmmyyyyMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
            if (ddmmyyyyMatch) {
              const [, day, month, year] = ddmmyyyyMatch
              return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
            }

            // Handle MM/DD/YYYY or M/D/YYYY formats
            const mmddyyyyMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
            if (mmddyyyyMatch) {
              const [, first, second, year] = mmddyyyyMatch
              // Assume day/month if first number > 12, otherwise month/day
              if (parseInt(first) > 12) {
                return `${year}-${second.padStart(2, '0')}-${first.padStart(2, '0')}`
              } else {
                return `${year}-${first.padStart(2, '0')}-${second.padStart(2, '0')}`
              }
            }

            return str
          }

          // Build CSV with normalized headers
          const rows = jsonData.slice(headerRowIndex + 1)
            .filter((row: any) => {
              // Skip empty rows
              return (row as any[]).some((cell: any) => cell !== '' && cell != null)
            })
            .map((row: any) =>
              (row as any[]).map((cell: any, index: number) => {
                // Format date columns
                if (index === dateColIndex) {
                  return formatDate(cell)
                }

                // Normalize activity_type column
                if (index === activityTypeColIndex) {
                  return normalizeActivityType(cell)
                }

                const value = String(cell ?? '')
                // Escape values that contain commas, quotes, or newlines
                if (value.includes(',') || value.includes('"') || value.includes('\n')) {
                  return `"${value.replace(/"/g, '""')}"`
                }
                return value
              }).join(',')
            )

          const csv = [headers.join(','), ...rows].join('\n')
          const csvBlob = new Blob([csv], { type: 'text/csv' })
          const csvFile = new File([csvBlob], file.name.replace(/\.(xlsx?|xls)$/i, '.csv'), { type: 'text/csv' })
          resolve(csvFile)
        } catch (error) {
          reject(error)
        }
      }
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsBinaryString(file)
    })
  }

  const performUpload = async (fileToUpload: File, duplicateAction?: string) => {
    const fd = new FormData()
    fd.append('file', fileToUpload)
    for (const [k, v] of Object.entries(extraFields)) {
      if (v != null && v !== '') fd.append(k, String(v))
    }
    if (duplicateAction) {
      fd.append('duplicate_action', duplicateAction)
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    const response = await fetch(`${API_BASE_URL}/${uploadPath}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    })

    const data = await response.json()

    if (response.status === 409 && data.has_duplicates) {
      // Duplicates detected
      return { isDuplicate: true, data }
    }

    if (!response.ok) {
      throw new Error(data.detail || data.message || 'Upload failed')
    }

    return { isDuplicate: false, data }
  }

  const handleUpload = async (duplicateAction?: string) => {
    if (!file && !processedFile) {
      addToast({ type: 'error', title: 'Required', message: 'Choose a CSV or Excel file to upload.' })
      return
    }

    setUploading(true)
    setResult(null)

    // Initialize upload status
    setUploadStatus({
      status: 'uploading',
      progress: 0,
      fileName: file?.name || processedFile?.name || '',
      fileSize: file?.size || processedFile?.size || 0,
      message: duplicateAction ? 'Re-uploading with selected action...' : 'Preparing file...',
    })

    try {
      let fileToUpload = processedFile || file!

      // Only process if we don't have a processed file yet
      if (!processedFile) {
        // Convert Excel to CSV if needed (already includes normalization)
        if (file!.name.match(/\.(xlsx?|xls)$/i)) {
          setUploadStatus(prev => ({ ...prev, progress: 10, message: 'Converting Excel to CSV...' }))
          try {
            fileToUpload = await convertExcelToCSV(file!)
            setUploadStatus(prev => ({ ...prev, progress: 30, message: 'Conversion complete' }))
          } catch (conversionError) {
            setUploadStatus({
              status: 'error',
              progress: 0,
              error: 'Could not convert Excel file to CSV. Please check the file format.',
            })
            addToast({
              type: 'error',
              title: 'Conversion Failed',
              message: 'Could not convert Excel file to CSV. Please check the file format.',
            })
            setUploading(false)
            return
          }
        } else if (file!.name.match(/\.csv$/i)) {
          // Normalize CSV files (handles activity_type formatting)
          setUploadStatus(prev => ({ ...prev, progress: 10, message: 'Processing CSV file...' }))
          try {
            fileToUpload = await normalizeCSV(file!)
            setUploadStatus(prev => ({ ...prev, progress: 30, message: 'Processing complete' }))
          } catch (normalizationError) {
            setUploadStatus({
              status: 'error',
              progress: 0,
              error: 'Could not process CSV file. Please check the file format.',
            })
            addToast({
              type: 'error',
              title: 'Processing Failed',
              message: 'Could not process CSV file. Please check the file format.',
            })
            setUploading(false)
            return
          }
        }

        // Store the processed file for potential re-upload
        setProcessedFile(fileToUpload)
      }

      setUploadStatus(prev => ({ ...prev, progress: 50, message: 'Uploading to server...' }))
      setUploadStatus(prev => ({ ...prev, status: 'processing', progress: 70, message: 'Processing data on server...' }))

      const result = await performUpload(fileToUpload, duplicateAction)

      if (result.isDuplicate) {
        // Show duplicate dialog
        setDuplicateResponse(result.data)
        setShowDuplicateDialog(true)
        setUploadStatus({
          status: 'idle',
          progress: 0,
        })
        setUploading(false)
        return
      }

      setResult(result.data)

      setUploadStatus({
        status: 'success',
        progress: 100,
        message: 'Import completed successfully!',
        fileName: fileToUpload.name,
        fileSize: fileToUpload.size,
      })
      const errorCount = result.data?.errors?.length || 0
      const createdCount = (result.data?.created ?? 0) + (result.data?.linked ?? 0) + (result.data?.seeded ?? 0)
      const historicalCount = result.data?.historical ?? 0
      addToast({
        type: errorCount > 0 ? 'warning' : 'success',
        title: 'Import Complete',
        message:
          `${createdCount} row(s) added to stock. ` +
          (historicalCount > 0
            ? `${historicalCount} older row(s) recorded as history (no stock change). `
            : '') +
          `${errorCount} error(s).`,
      })
      if (!errorCount) {
        onSuccess?.(result.data)
      }
    } catch (err) {
      const errorMsg = extractErrorMessage(err, 'Could not import the file.')
      setUploadStatus({
        status: 'error',
        progress: 0,
        error: errorMsg,
        fileName: file?.name || processedFile?.name || '',
        fileSize: file?.size || processedFile?.size || 0,
      })
      addToast({
        type: 'error',
        title: 'Upload Failed',
        message: errorMsg,
      })
    } finally {
      setUploading(false)
    }
  }

  const handleDuplicateAction = async (action: 'skip_duplicates' | 'keep_all' | 'override_existing') => {
    setShowDuplicateDialog(false)
    setDuplicateResponse(null)
    // Re-upload with the selected action
    await handleUpload(action)
  }

  return (
    <>
      <DuplicateHandlingDialog
        open={showDuplicateDialog}
        onClose={() => setShowDuplicateDialog(false)}
        duplicates={duplicateResponse}
        onAction={handleDuplicateAction}
        loading={uploading}
      />

      <Dialog open={open} onOpenChange={(o) => { if (!o) close() }}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>

        <div className="px-6 pb-2 space-y-4">
          <p className="text-sm text-gray-600">{description}</p>

          {/* Template download */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-gray-500" />
              <span className="text-sm font-medium text-gray-900">CSV Template</span>
            </div>
            <p className="text-xs text-gray-500">
              Start by downloading this template, fill it in with your data, and upload it below.
              The first few rows are explanatory comments — safe to leave or remove.
              You can also open the CSV in Excel, edit it, and upload the Excel file directly.
            </p>
            <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
              <Download className="w-4 h-4 mr-1" />
              Download Template
            </Button>
          </div>

          {/* File input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Upload filled CSV or Excel file
            </label>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv,.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm border border-gray-200 rounded-lg p-2 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-sm file:font-medium file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
              disabled={uploading}
            />
            {file && !uploading && (
              <p className="text-xs text-gray-500 mt-1">
                Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                {file.name.match(/\.(xlsx?|xls)$/i) && (
                  <span className="ml-2 text-blue-600">(will be converted to CSV)</span>
                )}
              </p>
            )}
          </div>

          {/* Upload Progress */}
          <UploadProgress
            status={uploadStatus}
            show={uploadStatus.status !== 'idle'}
            accentColor={accent}
            onClose={() => setUploadStatus({ status: 'idle', progress: 0 })}
            showClose={false}
          />

          {/* Result summary */}
          {result && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2">
              <p className="text-sm font-semibold text-blue-800 flex items-center gap-1">
                <CheckCircle className="w-4 h-4" />
                Import Summary
              </p>
              <div className="grid grid-cols-3 gap-3 text-xs">
                {'created' in result && result.created !== undefined && (
                  <Stat label="Created" value={result.created} />
                )}
                {'linked' in result && result.linked !== undefined && (
                  <Stat label="Linked" value={result.linked} />
                )}
                {'seeded' in result && result.seeded !== undefined && (
                  <Stat label="Stock seeded" value={result.seeded} />
                )}
                {'historical' in result && result.historical !== undefined && (
                  <Stat label="Historical" value={result.historical} />
                )}
                {'skipped' in result && result.skipped !== undefined && (
                  <Stat label="Skipped" value={result.skipped} />
                )}
              </div>
              {result.historical !== undefined && result.historical > 0 && (
                <p className="text-xs text-blue-700 mt-1">
                  Rows dated earlier than existing stock activity were logged as history
                  and did not change current stock levels.
                </p>
              )}
              {result.errors && result.errors.length > 0 && (
                <div className="mt-2 pt-2 border-t border-blue-200">
                  <p className="text-xs font-semibold text-red-600 mb-1 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {result.errors.length} error(s)
                  </p>
                  <ul className="max-h-40 overflow-y-auto text-xs text-red-700 space-y-0.5 list-disc pl-4">
                    {result.errors.slice(0, 15).map((e, i) => {
                      const row = typeof e === 'string' ? null : e.row
                      const detail = typeof e === 'string' ? e : e.detail
                      return (
                        <li key={i}>
                          {row ? <span className="font-mono">Row {row}: </span> : null}
                          {detail}
                        </li>
                      )
                    })}
                    {result.errors.length > 15 && <li>… and {result.errors.length - 15} more</li>}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={uploading}>
            {result ? 'Close' : 'Cancel'}
          </Button>
          <Button
            onClick={() => handleUpload()}
            loading={uploading}
            disabled={!file || uploading}
            style={{ backgroundColor: accent }}
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                Processing…
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-1" />
                Upload & Import
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-gray-500">{label}</p>
      <p className="text-lg font-bold text-blue-700">{value}</p>
    </div>
  )
}
