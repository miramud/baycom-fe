'use client'

import { BrandLogo } from '@/components/brand/BrandLogo'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'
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
    <div className="flex min-h-screen bg-white">
      {/* Form */}
      <div className="flex w-full flex-col px-6 py-8 sm:px-12 lg:w-[480px] lg:shrink-0 xl:w-[560px]">
        <Link href="/" className="inline-flex w-fit items-center gap-2 rounded text-sm text-gray-500 transition-colors hover:text-[#8B1A1A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1A1A]/40">
          <ArrowLeft className="h-4 w-4" /> Back to the website
        </Link>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <BrandLogo className="h-16 w-fit" priority />
          <h1 className="mt-10 text-2xl font-bold tracking-tight text-gray-900">Sign in</h1>
          <p className="mt-1 text-sm text-gray-500">Use your Bayscom work email to open the staff portal.</p>

          {error && (
            <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">Work email</label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@bayscom.com" required autoComplete="email" autoFocus className="h-11" />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">Password</label>
                <Link href="/auth/forgot-password" className="text-sm font-medium text-[#8B1A1A] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input id="password" type={showPassword ? 'text' : 'password'} value={password}
                  onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password"
                  className="h-11 pr-11" />
                <button type="button" onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-gray-400 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1A1A]/40">
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="h-11 w-full bg-[#8B1A1A] text-base hover:bg-[#6b1414]" loading={isLoading}>
              Sign in
            </Button>
          </form>

          <p className="mt-8 text-sm text-gray-500">
            No account yet? Ask HR or your unit head to set one up for you.
          </p>
        </div>

        <p className="text-xs text-gray-400">© {new Date().getFullYear()} Bayscom Energy Ltd. · RC 105300</p>
      </div>

      {/* Picture */}
      <div className="relative hidden flex-1 overflow-hidden bg-[#2a0b0b] lg:block">
        <Image src="/lpg-plant.png" alt="" fill priority sizes="(min-width:1024px) 60vw, 0px" className="object-cover opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2a0b0b] via-[#2a0b0b]/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white xl:p-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#F08C2E]">Bayscom staff portal</p>
          <p className="mt-3 max-w-lg text-3xl font-bold leading-tight">
            Trading, haulage, stations and LPG: every day&apos;s work in one place.
          </p>
          <p className="mt-4 max-w-lg text-white/70">
            Record sales and lodgements, receive stock, raise memos and see the month&apos;s figures as they happen.
          </p>
        </div>
      </div>
    </div>
  )
}
