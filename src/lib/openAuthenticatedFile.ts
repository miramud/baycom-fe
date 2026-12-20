/**
 * Open a file the API serves to signed-in users (PDFs of memos, POs, payslips…).
 * A plain window.open(url) sends no login token, so the server refuses it; this fetches
 * with the token and opens what comes back.
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

export async function openAuthenticatedFile(path: string): Promise<void> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}/${path.replace(/^\//, '')}`
  // Open the tab first so the browser treats it as the user's click, then fill it
  const tab = typeof window !== 'undefined' ? window.open('', '_blank') : null
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!res.ok) {
    tab?.close()
    let message = `Could not open the file (${res.status}).`
    try {
      const body = await res.json()
      message = body?.detail || body?.error || message
    } catch { /* not JSON */ }
    throw new Error(message)
  }
  const blobUrl = URL.createObjectURL(await res.blob())
  if (tab) tab.location.href = blobUrl
  else window.open(blobUrl, '_blank')
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000)
}
