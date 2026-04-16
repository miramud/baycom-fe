// API Response Types
export type NotificationType = 'system' | 'order' | 'payment' | 'inventory' | 'alert' | 'reminder' | 'task' | 'message' | 'promotion'

export interface Notification {
  id: number
  user: number
  title: string
  message: string
  notification_type: NotificationType
  notification_type_display: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  priority_display: string
  status: 'unread' | 'read' | 'archived'
  status_display: string
  action_url: string
  reference_type: string
  reference_id: number | null
  created_at: string
  read_at: string | null
}

export interface UnreadCount {
  total: number
  unread_count: number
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

export interface ActivityLog {
  id: number
  user: number | null
  user_email: string | null
  user_name: string | null
  method: string
  path: string
  status_code: number
  duration_ms: number
  ip_address: string | null
  user_agent: string
  query_params: Record<string, any> | null
  request_body: Record<string, any> | null
  response_status: string
  timestamp: string
}
