'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export default function MfaVerifyPage() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    // TODO: call API to verify TOTP code
    try {
      // Placeholder for MFA verification
      setTimeout(() => {
        setIsLoading(false)
        router.push('/dashboard')
      }, 1000)
    } catch {
      setIsLoading(false)
      setError('Invalid verification code. Please try again.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#780E20] via-[#5a0a18] to-[#3c0410] p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Logo */}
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
            <h1 className="text-2xl font-bold text-gray-900">MFA Verification</h1>
            <p className="text-gray-600 mt-1">Enter the code from your authenticator app</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
                Verification Code
              </label>
              <Input
                id="code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                required
                autoComplete="one-time-code"
                className="text-center text-2xl tracking-widest"
              />
              <p className="mt-2 text-xs text-gray-500">Enter the 6-digit code from your authenticator app.</p>
            </div>

            <Button type="submit" className="w-full bg-[#780E20] hover:bg-[#5a0a18]" loading={isLoading}>
              Verify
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
            <p className="text-xs text-gray-500">
              Bayscom Energy ERP v1.0
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
