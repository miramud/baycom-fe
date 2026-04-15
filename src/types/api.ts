// API Response Types
export type NotificationType = 'system' | 'order' | 'payment' | 'inventory' | 'alert' | 'reminder' | 'task' | 'message' | 'promotion'

export interface Notification {
  id: number
  title: string
  message: string
  notification_type: NotificationType
  status: 'read' | 'unread'
  created_at: string
}

export interface UnreadCount {
  total: number
}

export interface LoginResponse {
  user: import('./index').User
  tokens?: {
    access_token: string
    refresh_token?: string
  }
  is_mfa_required?: boolean
  force_password_reset?: boolean
}
