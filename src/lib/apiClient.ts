import axios from 'axios'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

// Request interceptor — attach JWT Bearer token
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }
    // Let the browser set multipart/form-data with the correct boundary
    // when the payload is FormData — otherwise the instance-level
    // application/json default wins and the body is JSON-stringified to '{}'.
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor — handle 401, normalise error shapes
apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config

    // 401 → try silent refresh, else boot to login
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refresh_token') : null

      if (refreshToken) {
        try {
          const refreshResponse = await axios.post(
            `${API_BASE_URL.replace('/api/v1', '')}/api/token/refresh/`,
            { refresh: refreshToken },
            { headers: { 'Content-Type': 'application/json' } }
          )

          const newAccessToken = refreshResponse.data.access
          if (typeof window !== 'undefined') {
            localStorage.setItem('auth_token', newAccessToken)
          }
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
          return apiClient(originalRequest)
        } catch {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('auth_token')
            localStorage.removeItem('refresh_token')
            localStorage.removeItem('auth_user')
            window.location.href = '/auth/login'
          }
        }
      } else {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('auth_user')
          window.location.href = '/auth/login'
        }
      }
    }

    // Normalise the rejection so every `catch` downstream sees a useful detail.
    // Order of preference:
    //   1. Backend response body (DRF/DomainException shape) — pass through
    //   2. Network error (request fired, no response) → friendly message
    //   3. Status-based fallback
    const data = error.response?.data
    if (data && typeof data === 'object') {
      return Promise.reject(data)
    }
    if (data && typeof data === 'string') {
      return Promise.reject({ detail: data })
    }

    if (!error.response && error.request) {
      return Promise.reject({
        detail: "Can't reach the server. Check your internet connection and try again.",
      })
    }

    const status = error.response?.status
    if (status === 403) {
      return Promise.reject({ detail: "You don't have permission to perform this action." })
    }
    if (status === 404) {
      return Promise.reject({ detail: 'The requested resource was not found.' })
    }
    if (status && status >= 500) {
      return Promise.reject({ detail: 'Server error. Please try again in a moment.' })
    }

    return Promise.reject({ detail: error.message || 'The request failed. Please try again.' })
  }
)

export default apiClient
