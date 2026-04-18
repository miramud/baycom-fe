import { useEffect, useState } from 'react'
import { extractFetchErrorMessage } from '@/lib/errorUtils'

/**
 * Fetches a URL that requires JWT authentication and returns an object-URL
 * suitable for <iframe> / <img> / <object>. An authenticated <iframe src=…>
 * doesn't work because iframes don't forward the Authorization header.
 *
 * Returns `{ blobUrl, loading, error }`. The blob URL is revoked when the
 * component unmounts or the input url changes.
 */
export function useAuthenticatedBlobUrl(url: string | null | undefined) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (!url) {
      setBlobUrl(null)
      return
    }

    let revoked = false
    let objectUrl: string | null = null

    setLoading(true)
    setError(null)

    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (r) => {
        if (!r.ok) {
          const message = await extractFetchErrorMessage(r)
          throw new Error(message)
        }
        return r.blob()
      })
      .then((blob) => {
        if (revoked) return
        objectUrl = URL.createObjectURL(blob)
        setBlobUrl(objectUrl)
      })
      .catch((err) => {
        if (!revoked) setError(err)
      })
      .finally(() => {
        if (!revoked) setLoading(false)
      })

    return () => {
      revoked = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url])

  return { blobUrl, loading, error }
}
