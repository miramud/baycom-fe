import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { User, LoginForm } from '@/types'

const setCookie = (name: string, value: string, days: number = 7) => {
  if (typeof window === 'undefined') return
  const expires = new Date()
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`
}

const deleteCookie = (name: string) => {
  if (typeof window === 'undefined') return
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  isMfaRequired: boolean
  pendingEmail: string | null
  forcePasswordReset: boolean
  _hasHydrated: boolean

  login: (credentials: LoginForm) => Promise<{ requiresMfa?: boolean; forcePasswordReset?: boolean }>
  verifyMfa: (totp: string) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
  updateUser: (user: Partial<User>) => void
  clearError: () => void
  setHasHydrated: (hasHydrated: boolean) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      isMfaRequired: false,
      pendingEmail: null,
      forcePasswordReset: false,
      _hasHydrated: false,

      login: async (credentials: LoginForm) => {
        set({ isLoading: true, error: null, isMfaRequired: false, pendingEmail: null })
        try {
          const response = await api.login(credentials)

          if (response.is_mfa_required) {
            set({ isLoading: false, isMfaRequired: true, pendingEmail: credentials.email, forcePasswordReset: response.force_password_reset ?? false })
            return { requiresMfa: true }
          }

          if (response.force_password_reset) {
            set({ isLoading: false, forcePasswordReset: true, pendingEmail: credentials.email })
            return { forcePasswordReset: true }
          }

          const user = response.user
          if (user && user.id) {
            const accessToken = response.tokens?.access_token || ''
            if (typeof window !== 'undefined') {
              localStorage.setItem('auth_user', JSON.stringify(user))
              localStorage.setItem('auth_token', accessToken)
              if (response.tokens?.refresh_token) {
                localStorage.setItem('refresh_token', response.tokens.refresh_token)
              }
              setCookie('auth_token', accessToken || 'authenticated', 7)
            }
            set({ user, isAuthenticated: true, isLoading: false, error: null, isMfaRequired: false, pendingEmail: null, forcePasswordReset: false })
            return {}
          } else {
            throw new Error('Invalid user data received from server')
          }
        } catch (error: any) {
          set({ user: null, isAuthenticated: false, isLoading: false, error: extractErrorMessage(error, 'Login failed'), isMfaRequired: false, pendingEmail: null })
          throw error
        }
      },

      verifyMfa: async (totp: string) => {
        const { pendingEmail } = get()
        if (!pendingEmail) throw new Error('No pending MFA verification')

        set({ isLoading: true, error: null })
        try {
          const response = await api.verifyMFA(pendingEmail, totp)
          const user = response.user
          if (user && user.id) {
            const accessToken = response.tokens?.access_token || ''
            if (typeof window !== 'undefined') {
              localStorage.setItem('auth_user', JSON.stringify(user))
              localStorage.setItem('auth_token', accessToken)
              if (response.tokens?.refresh_token) {
                localStorage.setItem('refresh_token', response.tokens.refresh_token)
              }
              setCookie('auth_token', accessToken || 'authenticated', 7)
            }
            set({ user, isAuthenticated: true, isLoading: false, error: null, isMfaRequired: false, pendingEmail: null })
          } else {
            throw new Error('MFA verification failed')
          }
        } catch (error: any) {
          set({ isLoading: false, error: extractErrorMessage(error, 'MFA verification failed') })
          throw error
        }
      },

      logout: async () => {
        set({ isLoading: true })
        try { await api.logout() } catch {}
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('refresh_token')
          localStorage.removeItem('auth_user')
          deleteCookie('auth_token')
        }
        set({ user: null, isAuthenticated: false, isLoading: false, error: null, isMfaRequired: false, pendingEmail: null, forcePasswordReset: false })
      },

      checkAuth: async () => {
        const currentState = get()
        if (currentState.isAuthenticated && currentState.user) {
          set({ isLoading: false })
          return
        }
        set({ isLoading: true })
        if (typeof window === 'undefined') { set({ isLoading: false }); return }

        const token = localStorage.getItem('auth_token')
        const storedUser = localStorage.getItem('auth_user')

        if (!token || !storedUser) {
          set({ user: null, isAuthenticated: false, isLoading: false })
          return
        }

        try {
          const user = JSON.parse(storedUser)
          set({ user, isAuthenticated: true, isLoading: false, error: null })
        } catch {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('auth_user')
          set({ user: null, isAuthenticated: false, isLoading: false })
        }
      },

      updateUser: (updatedUser: Partial<User>) => {
        const currentUser = get().user
        if (currentUser) {
          const newUser = { ...currentUser, ...updatedUser }
          if (typeof window !== 'undefined') localStorage.setItem('auth_user', JSON.stringify(newUser))
          set({ user: newUser })
        }
      },

      clearError: () => set({ error: null }),
      setHasHydrated: (hasHydrated: boolean) => set({ _hasHydrated: hasHydrated }),
    }),
    {
      name: 'bayscom-auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        isMfaRequired: state.isMfaRequired,
        pendingEmail: state.pendingEmail,
        forcePasswordReset: state.forcePasswordReset,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
      skipHydration: false,
    }
  )
)
