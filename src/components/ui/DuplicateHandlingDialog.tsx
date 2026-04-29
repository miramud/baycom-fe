'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react'

interface DuplicateInfo {
  row_number: number
  existing_id: number
  match_fields: Record<string, any>
  existing_record_summary: string
  memo_ref?: string
}

interface DuplicateResponse {
  has_duplicates: boolean
  duplicate_count: number
  entity_type: string
  message: string
  duplicates: DuplicateInfo[]
  available_actions: {
    skip_duplicates: string
    keep_all: string
    override_existing: string
  }
  instructions: string
}

interface Props {
  open: boolean
  onClose: () => void
  duplicates: DuplicateResponse | null
  onAction: (action: 'skip_duplicates' | 'keep_all' | 'override_existing') => void
  loading?: boolean
}

export function DuplicateHandlingDialog({
  open,
  onClose,
  duplicates,
  onAction,
  loading = false,
}: Props) {
  if (!duplicates) return null

  const { duplicate_count, entity_type, message, duplicates: items, available_actions } = duplicates

  return (
    <Dialog open={open} onOpenChange={(o) => !loading && !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            Duplicate Records Found
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-2">
          {/* Summary */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-yellow-800 font-medium mb-1">
              Found {duplicate_count} duplicate {entity_type}(s) in your upload
            </p>
            <p className="text-xs text-yellow-700">
              {message}
            </p>
          </div>

          {/* Duplicate List */}
          <div className="space-y-3 mb-4">
            <h4 className="text-sm font-semibold text-gray-900">Duplicate Details:</h4>
            <div className="max-h-96 overflow-y-auto space-y-2">
              {items.map((dup, index) => (
                <div
                  key={index}
                  className="border border-gray-200 rounded-lg p-3 bg-white hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center text-yellow-700 font-semibold text-sm">
                      {dup.row_number}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-gray-500">Row {dup.row_number}</span>
                        {dup.memo_ref && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                            Memo: {dup.memo_ref}
                          </span>
                        )}
                      </div>

                      {/* Match Fields */}
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-2">
                        {Object.entries(dup.match_fields).map(([key, value]) => (
                          <div key={key} className="flex gap-2">
                            <span className="text-gray-500 capitalize">{key.replace(/_/g, ' ')}:</span>
                            <span className="text-gray-900 font-medium truncate">
                              {typeof value === 'number' && !key.includes('id')
                                ? value.toLocaleString()
                                : String(value)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Existing Record Info */}
                      <div className="bg-gray-50 rounded px-2 py-1 text-xs text-gray-600">
                        <span className="font-medium text-gray-700">Existing:</span> {dup.existing_record_summary}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Options */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-gray-900">How would you like to handle these duplicates?</h4>

            <div className="grid gap-3">
              {/* Skip Duplicates */}
              <ActionOption
                icon={<XCircle className="w-5 h-5 text-blue-600" />}
                title="Skip Duplicates"
                description={available_actions.skip_duplicates}
                action="skip_duplicates"
                onClick={() => onAction('skip_duplicates')}
                loading={loading}
                color="blue"
              />

              {/* Keep All */}
              <ActionOption
                icon={<CheckCircle className="w-5 h-5 text-green-600" />}
                title="Keep All"
                description={available_actions.keep_all}
                action="keep_all"
                onClick={() => onAction('keep_all')}
                loading={loading}
                color="green"
              />

              {/* Override Existing */}
              <ActionOption
                icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
                title="Override Existing"
                description={available_actions.override_existing}
                action="override_existing"
                onClick={() => onAction('override_existing')}
                loading={loading}
                color="red"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface ActionOptionProps {
  icon: React.ReactNode
  title: string
  description: string
  action: string
  onClick: () => void
  loading: boolean
  color: 'blue' | 'green' | 'red'
}

function ActionOption({ icon, title, description, onClick, loading, color }: ActionOptionProps) {
  const colorClasses = {
    blue: 'border-blue-200 hover:bg-blue-50 hover:border-blue-300',
    green: 'border-green-200 hover:bg-green-50 hover:border-green-300',
    red: 'border-red-200 hover:bg-red-50 hover:border-red-300',
  }

  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`
        w-full border-2 rounded-lg p-4 text-left transition-all
        ${colorClasses[color]}
        ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {icon}
        </div>
        <div className="flex-1">
          <h5 className="text-sm font-semibold text-gray-900 mb-1">{title}</h5>
          <p className="text-xs text-gray-600">{description}</p>
        </div>
      </div>
    </button>
  )
}
