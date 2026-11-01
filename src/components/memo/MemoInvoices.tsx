'use client'

import { useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { formatDate } from '@/lib/utils'
import api from '@/lib/api-client'
import { ExternalLink, Eye, FileText, Image as ImageIcon, Paperclip, Trash2, Undo2, Upload } from 'lucide-react'

export interface MemoAttachment {
  id: number
  original_name: string
  content_type: string
  size: number
  url: string | null
  uploaded_by: number | null
  uploaded_by_name?: string | null
  created_at: string
}

// Same limits the API enforces
const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.gif']
const MAX_BYTES = 10 * 1024 * 1024
const ACCEPT = 'application/pdf,image/png,image/jpeg,image/webp,image/gif'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

/** Uploaded files come back as "/media/…" when stored on the API server — serve them from the API host. */
export function mediaUrl(url: string | null | undefined): string {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  return new URL(url, new URL(API_BASE_URL).origin).toString()
}

const isPdf = (name: string) => name.toLowerCase().endsWith('.pdf')

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function FileIcon({ name }: { name: string }) {
  return isPdf(name)
    ? <FileText className="w-5 h-5 text-red-600 shrink-0" />
    : <ImageIcon className="w-5 h-5 text-blue-600 shrink-0" />
}

/** Removes the marked invoices, then uploads the new ones. */
export async function syncMemoInvoices(memoId: number | string, newFiles: File[], removedIds: number[] = []) {
  for (const id of removedIds) {
    await api.delete(`memos/${memoId}/attachments/${id}/`)
  }
  if (newFiles.length) {
    const fd = new FormData()
    newFiles.forEach((f) => fd.append('files', f))
    await api.post(`memos/${memoId}/attachments/`, fd)
  }
}

function InvoicePreviewDialog({ file, onClose }: { file: MemoAttachment | null; onClose: () => void }) {
  const src = mediaUrl(file?.url)
  return (
    <Dialog open={!!file} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl !p-0 overflow-hidden">
        <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-gray-900 truncate">{file?.original_name}</h2>
          {src && (
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-[#780E20] hover:underline flex items-center gap-1 shrink-0 mr-8"
            >
              <ExternalLink className="w-4 h-4" />
              Open in new tab
            </a>
          )}
        </div>
        <div className="p-4 bg-gray-50">
          {file && src && (isPdf(file.original_name) ? (
            <object data={src} type="application/pdf" className="w-full h-[75vh] rounded-lg">
              <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                <p className="text-sm mb-3">Your browser can&apos;t preview this PDF here.</p>
                <a href={src} target="_blank" rel="noopener noreferrer" className="text-[#780E20] underline text-sm">
                  Open the invoice
                </a>
              </div>
            </object>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={file.original_name} className="w-full max-h-[75vh] object-contain rounded-lg" />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Read-only list of a memo's invoices. Previews in a dialog; `compact` (for use
 * inside another dialog, which can't stack a second one) opens them in a new tab.
 */
export function MemoInvoiceList({ attachments, compact = false }: { attachments: MemoAttachment[]; compact?: boolean }) {
  const [preview, setPreview] = useState<MemoAttachment | null>(null)
  if (!attachments.length) {
    return <p className="text-sm text-gray-500">No invoice attached.</p>
  }
  if (compact) {
    return (
      <ul className="space-y-1">
        {attachments.map((a) => (
          <li key={a.id}>
            <a
              href={mediaUrl(a.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-2 text-sm text-blue-600 hover:underline"
            >
              <FileIcon name={a.original_name} />
              <span className="truncate">{a.original_name}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <>
      <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
        {attachments.map((a) => (
          <li key={a.id} className="flex items-center gap-3 px-3 py-2">
            <FileIcon name={a.original_name} />
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setPreview(a)}
                className="block max-w-full truncate text-left text-sm font-medium text-gray-900 hover:text-[#780E20] hover:underline"
              >
                {a.original_name}
              </button>
              <p className="text-xs text-gray-500">
                {formatSize(a.size)} · {a.uploaded_by_name ? `${a.uploaded_by_name}, ` : ''}{formatDate(a.created_at)}
              </p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => setPreview(a)}>
              <Eye className="w-4 h-4 mr-1" />
              View
            </Button>
          </li>
        ))}
      </ul>
      <InvoicePreviewDialog file={preview} onClose={() => setPreview(null)} />
    </>
  )
}

/** "Invoices" card for screens that display a memo. */
export function MemoInvoicesCard({ attachments }: { attachments?: MemoAttachment[] }) {
  const list = attachments ?? []
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Paperclip className="w-5 h-5 text-gray-500" />
          Invoices{list.length ? ` (${list.length})` : ''}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <MemoInvoiceList attachments={list} />
      </CardContent>
    </Card>
  )
}

interface FieldProps {
  /** Invoices already on the memo (when editing) */
  existing?: MemoAttachment[]
  removedIds: number[]
  onRemovedIdsChange: (ids: number[]) => void
  newFiles: File[]
  onNewFilesChange: (files: File[]) => void
  onError: (message: string) => void
}

/** Invoice picker for the create/edit memo form. Changes are saved along with the memo. */
export function InvoiceAttachmentsField({
  existing = [], removedIds, onRemovedIdsChange, newFiles, onNewFilesChange, onError,
}: FieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [preview, setPreview] = useState<MemoAttachment | null>(null)

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return
    const accepted: File[] = []
    for (const f of Array.from(list)) {
      const ext = f.name.slice(f.name.lastIndexOf('.')).toLowerCase()
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        onError(`${f.name}: only PDF or image files (PNG, JPG, WEBP, GIF) can be attached.`)
      } else if (f.size > MAX_BYTES) {
        onError(`${f.name} is larger than 10 MB.`)
      } else {
        accepted.push(f)
      }
    }
    if (accepted.length) onNewFilesChange([...newFiles, ...accepted])
  }

  const toggleRemoved = (id: number) =>
    onRemovedIdsChange(removedIds.includes(id) ? removedIds.filter((x) => x !== id) : [...removedIds, id])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Paperclip className="w-5 h-5 text-gray-500" />
          Invoices
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click() }}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
          className={`flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-6 text-center cursor-pointer transition-colors ${
            dragging ? 'border-[#780E20] bg-red-50' : 'border-gray-300 hover:border-[#780E20] hover:bg-gray-50'
          }`}
        >
          <Upload className="w-6 h-6 text-gray-400" />
          <p className="text-sm font-medium text-gray-700">Attach invoice — click or drop files here</p>
          <p className="text-xs text-gray-500">PDF or image, up to 10 MB each</p>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => { addFiles(e.target.files); e.target.value = '' }}
          />
        </div>

        {(existing.length > 0 || newFiles.length > 0) && (
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {existing.map((a) => {
              const removed = removedIds.includes(a.id)
              return (
                <li key={`e-${a.id}`} className="flex items-center gap-3 px-3 py-2">
                  <FileIcon name={a.original_name} />
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setPreview(a)}
                      className={`block max-w-full truncate text-left text-sm font-medium hover:underline ${
                        removed ? 'text-gray-400 line-through' : 'text-gray-900 hover:text-[#780E20]'
                      }`}
                    >
                      {a.original_name}
                    </button>
                    <p className="text-xs text-gray-500">
                      {removed ? 'Will be removed when you save' : `${formatSize(a.size)} · attached`}
                    </p>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={() => toggleRemoved(a.id)}>
                    {removed
                      ? <><Undo2 className="w-4 h-4 mr-1" />Keep</>
                      : <><Trash2 className="w-4 h-4 mr-1 text-red-600" />Remove</>}
                  </Button>
                </li>
              )
            })}
            {newFiles.map((f, i) => (
              <li key={`n-${i}-${f.name}`} className="flex items-center gap-3 px-3 py-2">
                <FileIcon name={f.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900">{f.name}</p>
                  <p className="text-xs text-gray-500">{formatSize(f.size)} · uploads when you save</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onNewFilesChange(newFiles.filter((_, j) => j !== i))}
                >
                  <Trash2 className="w-4 h-4 mr-1 text-red-600" />
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        <InvoicePreviewDialog file={preview} onClose={() => setPreview(null)} />
      </CardContent>
    </Card>
  )
}
