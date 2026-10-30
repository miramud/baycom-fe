import apiClient from './apiClient'

interface Page<T> {
  count: number
  next: string | null
  results: T[]
}

/**
 * Every row of a paginated list endpoint, read page by page (500 a page, the
 * API's maximum) — for option lists that must not stop at the first page.
 * Tables should page on the server instead (see <Pagination />).
 */
export async function fetchAllPages<T>(url: string, params: Record<string, any> = {}, maxPages = 40): Promise<T[]> {
  const rows: T[] = []
  for (let page = 1; page <= maxPages; page++) {
    const res: Page<T> = await apiClient.get(url, { params: { ...params, page, page_size: 500 } })
    rows.push(...(res.results ?? []))
    if (!res.next || !res.results?.length) break
  }
  return rows
}

/** Wraps fetchAllPages as the {count, results} shape list screens already read. */
export async function fetchAllAsPage<T>(url: string, params: Record<string, any> = {}) {
  const results = await fetchAllPages<T>(url, params)
  return { count: results.length, next: null, previous: null, results }
}
