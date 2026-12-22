/**
 * What the signed-in user may do: the permission codenames their role carries (from the
 * server at sign-in). Menus, pages and buttons ask here instead of checking a role name.
 */
import { useAuthStore } from '@/store/authStore'

export type Perm = string | string[]

/** True if the user has the permission (or, for a list, any one of them). */
export function allows(perms: ReadonlySet<string> | undefined, need?: Perm): boolean {
  if (!need || (Array.isArray(need) && need.length === 0)) return true
  if (!perms) return false
  return Array.isArray(need) ? need.some(p => perms.has(p)) : perms.has(need)
}

export function permissionSet(user: unknown): Set<string> {
  const list = (user as { permissions?: unknown } | null)?.permissions
  return new Set(Array.isArray(list) ? list.filter((p): p is string => typeof p === 'string') : [])
}

/** In a component: const can = useCan(); if (can('finance.approve_expenses')) … */
export function useCan() {
  const user = useAuthStore(s => s.user)
  const perms = permissionSet(user)
  return (need?: Perm) => allows(perms, need)
}
