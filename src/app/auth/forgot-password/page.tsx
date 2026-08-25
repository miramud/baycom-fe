'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    // TODO: call API to send reset email
    setTimeout(() => {
      setIsLoading(false)
      setSubmitted(true)
    }, 1000)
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
            <h1 className="text-2xl font-bold text-gray-900">Forgot Password</h1>
            <p className="text-gray-600 mt-1">Enter your email to receive a reset link</p>
          </div>

          {submitted ? (
            <div className="text-center space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-700">
                  If an account exists with that email, a password reset link has been sent.
                </p>
              </div>
              <a
                href="/auth/login"
                className="inline-block text-sm text-[#780E20] hover:text-[#5a0a18] font-medium"
              >
                Back to Sign In
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@bayscom.com"
                  required
                  autoComplete="email"
                />
              </div>

              <Button type="submit" className="w-full bg-[#780E20] hover:bg-[#5a0a18]" loading={isLoading}>
                Send Reset Link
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
          )}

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
