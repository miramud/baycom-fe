import apiClient from './apiClient'
import type { LoginForm } from '@/types'
import type { LoginResponse } from '@/types/api'

const api = {
  // Auth
  login: async (credentials: LoginForm): Promise<LoginResponse> => {
    return apiClient.post('/auth/login/', credentials)
  },

  verifyMFA: async (email: string, totp: string): Promise<LoginResponse> => {
    return apiClient.post('/auth/mfa-verify/', { email, totp })
  },

  logout: async (): Promise<void> => {
    return apiClient.post('/auth/logout/')
  },

  // Generic CRUD helpers
  get: async <T>(url: string, params?: Record<string, any>): Promise<T> => {
    return apiClient.get(url, { params })
  },

  post: async <T>(url: string, data?: any): Promise<T> => {
    return apiClient.post(url, data)
  },

  put: async <T>(url: string, data?: any): Promise<T> => {
    return apiClient.put(url, data)
  },

  patch: async <T>(url: string, data?: any): Promise<T> => {
    return apiClient.patch(url, data)
  },

  delete: async <T>(url: string): Promise<T> => {
    return apiClient.delete(url)
  },
}

export default api
