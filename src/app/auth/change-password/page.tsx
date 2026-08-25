'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import apiClient from '@/lib/apiClient'
import { extractErrorMessage } from '@/lib/errorUtils'

export default function ChangePasswordPage() {
  const router = useRouter()
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showOld, setShowOld] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.')
      return
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (newPassword === oldPassword) {
      setError('New password must be different from the current password.')
      return
    }

    setIsLoading(true)
    try {
      await apiClient.post('/auth/change-password/', {
        old_password: oldPassword,
        new_password: newPassword,
      })
      setSuccess('Password changed. Redirecting to sign in...')
      setTimeout(() => router.push('/auth/login'), 900)
    } catch (err: any) {
      setError(extractErrorMessage(err, 'Failed to change password.'))
    } finally {
      setIsLoading(false)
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
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => setter(e.target.value)}
          placeholder={label}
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#780E20] via-[#5a0a18] to-[#3c0410] p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <div className="w-56 h-56 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg overflow-hidden">
              <Image
                src="/bayscom-logo.jpg"
                alt="Bayscom Energy"
                width={224}
                height={224}
                className="object-cover w-full h-full"
              />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Change Password</h1>
            <p className="text-gray-600 mt-1">Update your account password</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}
          {success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-700">{success}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {pwField('oldPassword', 'Current Password', oldPassword, setOldPassword, showOld, setShowOld, 'current-password')}
            {pwField('newPassword', 'New Password', newPassword, setNewPassword, showNew, setShowNew, 'new-password')}
            {pwField('confirmPassword', 'Confirm New Password', confirmPassword, setConfirmPassword, showConfirm, setShowConfirm, 'new-password')}

            <Button type="submit" className="w-full bg-[#780E20] hover:bg-[#5a0a18]" loading={isLoading}>
              Change Password
            </Button>

            <div className="text-center">
              <a
                href="/auth/login"
                className="text-sm text-[#780E20] hover:text-[#5a0a18] font-medium"
              >
                Back to Sign In
              </a>
            </div>
          </form>

          <div className="mt-8 text-center">
            <p className="text-xs text-gray-500">Bayscom Energy ERP v1.0</p>
          </div>
        </div>
      </div>
    </div>
  )
}
