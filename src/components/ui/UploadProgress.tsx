'use client'

import { CheckCircle, Loader2, AlertTriangle, FileUp, X } from 'lucide-react'

export interface UploadStatus {
  /** Current upload state */
  status: 'idle' | 'uploading' | 'processing' | 'success' | 'error'
  /** Upload progress percentage (0-100) */
  progress: number
  /** Current operation message */
  message?: string
  /** File being uploaded */
  fileName?: string
  /** File size in bytes */
  fileSize?: number
  /** Number of rows processed (optional) */
  rowsProcessed?: number
  /** Total rows to process (optional) */
  totalRows?: number
  /** Error message if status is 'error' */
  error?: string
}

interface Props {
  /** Current upload status */
  status: UploadStatus
  /** Whether to show the component */
  show?: boolean
  /** Accent color for progress bar */
  accentColor?: string
  /** Callback when close button is clicked */
  onClose?: () => void
  /** Whether to show close button */
  showClose?: boolean
}

/**
 * Reusable upload progress indicator component.
 * Shows file upload progress with visual feedback.
 *
 * @example
 * ```tsx
 * const [uploadStatus, setUploadStatus] = useState<UploadStatus>({
 *   status: 'idle',
 *   progress: 0
 * })
 *
 * <UploadProgress
 *   status={uploadStatus}
 *   show={uploadStatus.status !== 'idle'}
 *   onClose={() => setUploadStatus({ status: 'idle', progress: 0 })}
 * />
 * ```
 */
export function UploadProgress({
  status,
  show = true,
  accentColor = '#780E20',
  onClose,
  showClose = true,
}: Props) {
  if (!show || status.status === 'idle') {
    return null
  }

  const { status: state, progress, message, fileName, fileSize, rowsProcessed, totalRows, error } = status

  // Determine the icon and colors based on state
  const getStateDisplay = () => {
    switch (state) {
      case 'uploading':
        return {
          icon: <Loader2 className="w-5 h-5 animate-spin" style={{ color: accentColor }} />,
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200',
          textColor: 'text-blue-800',
          title: 'Uploading...',
        }
      case 'processing':
        return {
          icon: <Loader2 className="w-5 h-5 animate-spin" style={{ color: accentColor }} />,
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          textColor: 'text-yellow-800',
          title: 'Processing...',
        }
      case 'success':
        return {
          icon: <CheckCircle className="w-5 h-5 text-green-600" />,
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          textColor: 'text-green-800',
          title: 'Upload Complete',
        }
      case 'error':
        return {
          icon: <AlertTriangle className="w-5 h-5 text-red-600" />,
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          textColor: 'text-red-800',
          title: 'Upload Failed',
        }
      default:
        return {
          icon: <FileUp className="w-5 h-5" style={{ color: accentColor }} />,
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          textColor: 'text-gray-800',
          title: 'Ready',
        }
    }
  }

  const display = getStateDisplay()

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className={`${display.bgColor} border ${display.borderColor} rounded-lg p-4 space-y-3 relative`}>
      {/* Close button */}
      {showClose && onClose && (state === 'success' || state === 'error') && (
        <button
          onClick={onClose}
          className="absolute top-2 right-2 p-1 rounded hover:bg-white/50 transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4 text-gray-500" />
        </button>
      )}

      {/* Header */}
      <div className="flex items-center gap-3">
        {display.icon}
        <div className="flex-1">
          <h3 className={`text-sm font-semibold ${display.textColor}`}>{display.title}</h3>
          {fileName && (
            <p className="text-xs text-gray-600 mt-0.5">
              {fileName}
              {fileSize && <span className="ml-2 text-gray-500">({formatFileSize(fileSize)})</span>}
            </p>
          )}
        </div>
      </div>

      {/* Progress bar (show for uploading and processing) */}
      {(state === 'uploading' || state === 'processing') && (
        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-gray-600">
              {message || (state === 'uploading' ? 'Uploading file...' : 'Processing data...')}
            </span>
            <span className="text-xs font-medium text-gray-700">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${progress}%`,
                backgroundColor: accentColor,
              }}
            />
          </div>
        </div>
      )}

      {/* Row progress (optional) */}
      {rowsProcessed !== undefined && totalRows !== undefined && totalRows > 0 && (
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>
            Processing rows: {rowsProcessed.toLocaleString()} / {totalRows.toLocaleString()}
          </span>
          <span className="font-medium">
            {totalRows > 0 ? Math.round((rowsProcessed / totalRows) * 100) : 0}%
          </span>
        </div>
      )}

      {/* Success message */}
      {state === 'success' && message && (
        <p className="text-sm text-green-700">{message}</p>
      )}

      {/* Error message */}
      {state === 'error' && error && (
        <div className="text-sm text-red-700 space-y-1">
          <p className="font-medium">Error:</p>
          <p className="text-xs bg-red-100 rounded p-2 font-mono">{error}</p>
        </div>
      )}
    </div>
  )
}
