'use client'

/** Choose a password from an emailed link: a new user's invite or a forgotten-password reset. */
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import api from '@/lib/api-client'
import { extractErrorMessage } from '@/lib/errorUtils'
import { CheckCircle2, Loader2 } from 'lucide-react'

function SetPassword() {
  const params = useSearchParams()
  const uid = params.get('uid') || ''
  const token = params.get('token') || ''
  const [who, setWho] = useState<{ email: string; first_name: string } | null>(null)
  const [linkError, setLinkError] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!uid || !token) { setLinkError('This link is incomplete. Open it again from your email.'); return }
    api.get<{ email: string; first_name: string }>('/auth/set-password/', { uid, token })
      .then(setWho)
      .catch(e => setLinkError(extractErrorMessage(e, 'This link is wrong, already used or expired.')))
  }, [uid, token])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) { setError('Use at least 8 characters.'); return }
    if (password !== confirm) { setError('The two passwords are not the same.'); return }
    setSaving(true)
    try {
      await api.post('/auth/set-password/', { uid, token, password })
      setDone(true)
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not set the password.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#780E20] via-[#5a0a18] to-[#3c0410] p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6"><BrandLogo className="h-20" priority /></div>
          <h1 className="text-2xl font-bold text-gray-900">Choose your password</h1>
          {who && <p className="text-gray-600 mt-1">{who.first_name ? `${who.first_name}, ` : ''}for {who.email}</p>}
        </div>

        {linkError ? (
          <div className="space-y-4 text-center">
            <p className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{linkError}</p>
            <p className="text-sm text-gray-600">Ask your administrator to send the invite again, or use
              {' '}<a href="/auth/forgot-password" className="text-[#780E20] font-medium">Forgot password</a>.</p>
          </div>
        ) : done ? (
          <div className="space-y-5 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
            <p className="text-sm text-gray-700">Your password is set.</p>
            <a href="/auth/login" className="inline-block w-full rounded-lg bg-[#780E20] hover:bg-[#5a0a18] text-white text-sm font-medium py-2.5">
              Sign in
            </a>
          </div>
        ) : !who ? (
          <div className="py-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">New password</label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="At least 8 characters" autoComplete="new-password" required />
            </div>
            <div>
              <label htmlFor="confirm" className="block text-sm font-medium text-gray-700 mb-2">Type it again</label>
              <Input id="confirm" type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
                autoComplete="new-password" required />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full bg-[#780E20] hover:bg-[#5a0a18]" loading={saving}>Set password</Button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function SetPasswordPage() {
  return <Suspense><SetPassword /></Suspense>
}
