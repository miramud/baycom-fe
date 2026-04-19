'use client'

import { useEffect, useState } from 'react'
import { Eye, EyeOff, Loader2, User as UserIcon, Lock, Save } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useAuthStore } from '@/store/authStore'
import apiClient from '@/lib/apiClient'
import { extractErrorMessage } from '@/lib/errorUtils'

interface MeResponse {
  id: number
  email: string
  first_name: string
  last_name: string
  phone: string
  department: string
  role: string
  employee_id: string
  avatar: string | null
  is_mfa_enabled: boolean
}

export default function ProfilePage() {
  const { addToast } = useToast()
  const { user: authUser, updateUser } = useAuthStore()

  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const [profile, setProfile] = useState<MeResponse | null>(null)
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    department: '',
  })

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showOld, setShowOld] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const res = await apiClient.get<any, MeResponse>('/users/me/')
        if (!alive) return
        setProfile(res)
        setForm({
          first_name: res.first_name || '',
          last_name: res.last_name || '',
          phone: res.phone || '',
          department: res.department || '',
        })
      } catch (err: any) {
        addToast({
          type: 'error',
          title: 'Failed to load profile',
          message: extractErrorMessage(err, 'Could not load your profile.'),
        })
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [addToast])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const res = await apiClient.patch<any, MeResponse>('/users/me/', form)
      setProfile(res)
      updateUser({
        name: `${res.first_name} ${res.last_name}`.trim(),
        avatar: res.avatar ?? undefined,
      } as any)
      addToast({ type: 'success', title: 'Profile saved', message: 'Your profile has been updated.' })
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save failed',
        message: extractErrorMessage(err, 'Could not update your profile.'),
      })
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      addToast({ type: 'error', title: 'Mismatch', message: 'New passwords do not match.' })
      return
    }
    if (newPassword.length < 8) {
      addToast({ type: 'error', title: 'Too short', message: 'Password must be at least 8 characters.' })
      return
    }
    if (newPassword === oldPassword) {
      addToast({ type: 'error', title: 'Same password', message: 'New password must differ from the current one.' })
      return
    }
    setSavingPassword(true)
    try {
      await apiClient.post('/auth/change-password/', {
        old_password: oldPassword,
        new_password: newPassword,
      })
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      addToast({ type: 'success', title: 'Password changed', message: 'Your password has been updated.' })
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Change failed',
        message: extractErrorMessage(err, 'Could not change your password.'),
      })
    } finally {
      setSavingPassword(false)
    }
  }

  const pwField = (
    id: string,
    label: string,
    value: string,
    setter: (v: string) => void,
    show: boolean,
    setShow: (v: boolean) => void,
    autoComplete: string,
  ) => (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => setter(e.target.value)}
          required
          autoComplete={autoComplete}
          className="pr-10"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
          tabIndex={-1}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  )

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
          <span className="ml-3 text-gray-500">Loading profile...</span>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
          <p className="text-gray-600 mt-1">Manage your personal information and password.</p>
        </div>

        {/* Read-only identity summary */}
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#780E20] to-[#D6892E] flex items-center justify-center text-white text-xl font-bold">
              {(profile?.first_name?.[0] || profile?.email?.[0] || '?').toUpperCase()}
            </div>
            <div className="flex-1">
              <div className="text-lg font-semibold text-gray-900">
                {profile?.first_name} {profile?.last_name}
              </div>
              <div className="text-sm text-gray-500">{profile?.email}</div>
              <div className="text-xs text-gray-400 mt-0.5">
                Role: <span className="font-medium text-gray-600">{profile?.role}</span>
                {profile?.employee_id && (
                  <>
                    {' '}· Employee ID:{' '}
                    <span className="font-medium text-gray-600">{profile.employee_id}</span>
                  </>
                )}
              </div>
            </div>
            <div className="text-xs">
              {profile?.is_mfa_enabled ? (
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded">MFA enabled</span>
              ) : (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded">MFA disabled</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Personal info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-[#780E20]" /> Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                  <Input
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                  <Input
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+234 ..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <Input
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="Operations"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">Email</label>
                <Input value={profile?.email || ''} disabled />
                <p className="text-xs text-gray-400 mt-1">Email changes must be made by an administrator.</p>
              </div>
              <div className="pt-2">
                <Button type="submit" loading={savingProfile}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Change password */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#780E20]" /> Change Password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
              {pwField('cur', 'Current Password', oldPassword, setOldPassword, showOld, setShowOld, 'current-password')}
              {pwField('new', 'New Password', newPassword, setNewPassword, showNew, setShowNew, 'new-password')}
              {pwField('conf', 'Confirm New Password', confirmPassword, setConfirmPassword, showConfirm, setShowConfirm, 'new-password')}
              <div className="pt-2">
                <Button type="submit" loading={savingPassword}>
                  <Lock className="w-4 h-4 mr-2" />
                  Change Password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
