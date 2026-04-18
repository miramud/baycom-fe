/**
 * Centralised error-message extraction for user-facing toasts/dialogs.
 *
 * The bayscom backend returns errors in several shapes depending on layer:
 *   1. DomainException:      { "type": "business_error", "code": "...", "detail": "..." }
 *   2. DRF validation error: { "field": ["Error 1", "Error 2"], "other_field": [...] }
 *   3. DRF auth errors:      { "detail": "Authentication credentials were not provided." }
 *   4. DRF non-field errors: { "non_field_errors": ["..."] }
 *   5. Ad-hoc:               { "detail": "..." }
 *
 * Plus client-side errors:
 *   6. Network / CORS:       axios error with no `response`
 *   7. Generic JS Error:     { message: "..." }
 *   8. Thrown strings:       "something"
 *
 * This utility returns a single human-readable string suitable for display.
 */

const FIELD_LABEL_OVERRIDES: Record<string, string> = {
  non_field_errors: '',
  __all__: '',
  detail: '',
}

/** Convert a snake_case field name into "Sentence case" for display. */
function humanizeField(field: string): string {
  const mapped = FIELD_LABEL_OVERRIDES[field]
  if (mapped !== undefined) return mapped
  return field
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
}

/** Flatten any nested-array / object value into a list of plain strings. */
function flattenMessages(value: unknown): string[] {
  if (value == null) return []
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(flattenMessages)
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).flatMap(flattenMessages)
  }
  return [String(value)]
}

/**
 * Extract a single descriptive error message from any error shape.
 * @param error Anything — axios rejection, Error, plain object, string.
 * @param fallback Message to show when nothing descriptive can be extracted.
 */
export function extractErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (error == null) return fallback

  // Primitive string
  if (typeof error === 'string') return error

  // Native Error instance
  if (error instanceof Error) {
    // Axios attaches request/response to the error object when available.
    // If there's no response, it's usually a network error.
    const withAxios = error as Error & {
      response?: { data?: unknown; status?: number }
      request?: unknown
      code?: string
    }
    if (!withAxios.response && withAxios.request) {
      return "Can't reach the server. Check your internet connection and try again."
    }
    if (withAxios.response?.data) {
      const msg = extractFromPayload(withAxios.response.data)
      if (msg) return msg
    }
    return error.message || fallback
  }

  // Plain object — typically the backend response body (axios interceptor
  // resolves rejections with `error.response?.data`).
  if (typeof error === 'object') {
    const msg = extractFromPayload(error)
    if (msg) return msg
  }

  return fallback
}

/** Inspect a backend JSON payload and find the most descriptive message. */
function extractFromPayload(payload: unknown): string | null {
  if (payload == null) return null
  if (typeof payload === 'string') return payload

  if (typeof payload !== 'object') return null
  const obj = payload as Record<string, unknown>

  // DomainException / DRF standard shape
  if (typeof obj.detail === 'string' && obj.detail.trim()) {
    return obj.detail
  }

  // Array under `detail` (rare but possible)
  if (Array.isArray(obj.detail)) {
    const joined = obj.detail.filter(Boolean).join(' ')
    if (joined) return joined
  }

  // DRF non-field errors
  if (Array.isArray(obj.non_field_errors) && obj.non_field_errors.length) {
    const joined = obj.non_field_errors.filter(Boolean).join(' ')
    if (joined) return joined
  }

  // Message-style fallback
  if (typeof obj.message === 'string' && obj.message.trim()) {
    return obj.message
  }

  // Error-style fallback (some endpoints return { error: "..." })
  if (typeof obj.error === 'string' && obj.error.trim()) {
    return obj.error
  }

  // DRF field-level validation errors — format each as "Field: first message"
  const fieldMessages: string[] = []
  for (const [field, value] of Object.entries(obj)) {
    if (['detail', 'non_field_errors', 'message', 'error', 'type', 'code'].includes(field)) continue
    const msgs = flattenMessages(value)
    if (!msgs.length) continue
    const label = humanizeField(field)
    const first = msgs[0]
    fieldMessages.push(label ? `${label}: ${first}` : first)
  }
  if (fieldMessages.length) return fieldMessages.join('  ')

  return null
}

/**
 * Parse a failed `fetch` response into a user-visible string.
 * Best-effort JSON parse; falls back to status-based messages.
 */
export async function extractFetchErrorMessage(
  res: Response,
  fallback = 'The request failed. Please try again.',
): Promise<string> {
  try {
    const contentType = res.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      const body = await res.json()
      const msg = extractFromPayload(body)
      if (msg) return msg
    } else {
      const text = await res.text()
      if (text && text.length < 500 && !text.trim().startsWith('<')) {
        return text
      }
    }
  } catch {
    // swallow — fall through to status-based default
  }

  if (res.status === 401) return 'Your session has expired. Please sign in again.'
  if (res.status === 403) return "You don't have permission to perform this action."
  if (res.status === 404) return 'The requested resource was not found.'
  if (res.status >= 500) return 'Server error. Please try again in a moment.'
  return fallback
}
