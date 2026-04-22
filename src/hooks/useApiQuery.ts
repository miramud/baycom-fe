'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api-client'

interface PaginatedResponse<T> {
  results: T[]
  count: number
  next: string | null
  previous: string | null
}

export function useApiList<T>(
  key: string,
  url: string,
  params?: Record<string, any>,
  enabled = true,
) {
  return useQuery<PaginatedResponse<T>>({
    queryKey: [key, params],
    queryFn: () => api.get<PaginatedResponse<T>>(url, params),
    enabled,
  })
}

export function useApiDetail<T>(key: string, url: string, enabled = true) {
  return useQuery<T>({
    queryKey: [key],
    queryFn: () => api.get<T>(url),
    enabled,
  })
}

export function useApiCreate<T>(url: string, invalidateKey: string) {
  const queryClient = useQueryClient()
  return useMutation<T, Error, any>({
    mutationFn: (data: any) => api.post<T>(url, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [invalidateKey] })
    },
  })
}

export function useApiUpdate<T>(url: string, invalidateKey: string) {
  const queryClient = useQueryClient()
  return useMutation<T, Error, { id: number | string; data: any }>({
    mutationFn: ({ id, data }) => api.patch<T>(`${url}${id}/`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [invalidateKey] })
    },
  })
}

export function useApiDelete(url: string, invalidateKey: string) {
  const queryClient = useQueryClient()
  return useMutation<void, Error, number | string>({
    mutationFn: (id) => api.delete(`${url}${id}/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [invalidateKey] })
    },
  })
}
