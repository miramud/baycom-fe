'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { Eye, EyeOff, ArrowLeft, Droplet, Shield, TrendingUp } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { getRedirectPath } from '@/components/RouteTracker'

export default function LoginPage() {
  const router = useRouter()
  const { login, isLoading, error, clearError } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    try {
      const result = await login({ email, password })
      if (result.requiresMfa) {
        router.push('/auth/mfa-verify')
      } else if (result.forcePasswordReset) {
        router.push('/auth/change-password')
      } else {
        router.push(getRedirectPath())
      }
    } catch {}
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          {/* Back to Home Link */}
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#8B1A1A] mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>

          {/* Logo */}
          <div className="mb-8">
            <div className="w-56 h-56 bg-white rounded-xl flex items-center justify-center mb-4 shadow-md overflow-hidden border border-gray-100">
              <Image
                src="/bayscom-logo.jpg"
                alt="Bayscom Energy"
                width={224}
                height={224}
                className="object-cover w-full h-full"
              />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome back</h1>
            <p className="text-gray-600">Sign in to your ERP account</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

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
                className="h-12"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="pr-10 h-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-gray-300 text-[#8B1A1A] focus:ring-[#8B1A1A]" />
                <span className="ml-2 text-sm text-gray-600">Remember me</span>
              </label>
              <a href="/auth/forgot-password" className="text-sm text-[#8B1A1A] hover:text-[#6b1414] font-medium">
                Forgot password?
              </a>
            </div>

            <Button type="submit" className="w-full bg-[#8B1A1A] hover:bg-[#6b1414] h-12 text-base" loading={isLoading}>
              Sign In
            </Button>
          </form>

          <div className="mt-8 pt-8 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              Bayscom Energy ERP v1.0 - © {new Date().getFullYear()} All rights reserved
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Image & Branding */}
      <div className="hidden lg:flex lg:flex-1 relative bg-gradient-to-br from-[#8B1A1A] via-[#6b1414] to-[#4a0e0e] overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0">
          <Image
            src="/office-exterior-1.png"
            alt="Bayscom Energy Office"
            fill
            className="object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#8B1A1A]/90 via-[#6b1414]/90 to-[#4a0e0e]/90" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          {/* Top Section */}
          <div>
            <div className="flex items-center gap-4 mb-2">
              <div className="w-24 h-24 bg-white rounded-lg flex items-center justify-center overflow-hidden">
                <Image
                  src="/bayscom-logo.jpg"
                  alt="Bayscom Energy"
                  width={96}
                  height={96}
                  className="object-cover w-full h-full"
                />
              </div>
              <div>
                <h2 className="text-4xl font-bold">Bayscom Energy</h2>
                <p className="text-lg text-white/80">RC: 105300</p>
              </div>
            </div>
          </div>

          {/* Middle Section */}
          <div className="space-y-8">
            <div>
              <h3 className="text-4xl font-bold mb-4 leading-tight">
                Excellence. Quality. Trust.
              </h3>
              <p className="text-lg text-white/90 max-w-lg">
                Your gateway to managing operations across Nigeria's oil & gas value chain
              </p>
            </div>

            {/* Features */}
            <div className="grid gap-4 max-w-lg">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-white/10 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <Droplet className="w-5 h-5 text-[#F08C2E]" />
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Integrated Operations</h4>
                  <p className="text-sm text-white/80">Manage downstream, midstream, upstream, LPG & CNG operations</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-white/10 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5 text-[#F08C2E]" />
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Real-time Analytics</h4>
                  <p className="text-sm text-white/80">Track performance, inventory, and financial metrics instantly</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-white/10 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <Shield className="w-5 h-5 text-[#F08C2E]" />
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Secure & Reliable</h4>
                  <p className="text-sm text-white/80">Enterprise-grade security with role-based access control</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Section */}
          <div className="pt-8 border-t border-white/10">
            <p className="text-sm text-white/70">
              Serving Nigeria's energy sector since 2012
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
