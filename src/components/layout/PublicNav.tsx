'use client'

import { useRouter, usePathname } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/Button'
import { Shield, ChevronRight } from 'lucide-react'
import Link from 'next/link'

export function PublicNav() {
  const router = useRouter()
  const pathname = usePathname()

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/about', label: 'About' },
    { href: '/operations', label: 'Operations' },
    { href: '/stations', label: 'Stations' },
    { href: '/facilities', label: 'Facilities' },
    { href: '/team', label: 'Team' },
    { href: '/policies', label: 'Policies' },
    { href: '/contact', label: 'Contact' }
  ]

  return (
    <header className="border-b bg-white sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link href="/" className="flex items-center space-x-4 hover:opacity-80 transition-opacity">
            <div className="w-20 h-20 bg-white rounded-xl flex items-center justify-center overflow-hidden">
              <Image
                src="/bayscom-logo.jpg"
                alt="Bayscom Energy"
                width={80}
                height={80}
                className="object-cover w-full h-full"
                priority
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-[#8B1A1A]">Bayscom Energy</h1>
              <p className="text-sm text-gray-600">LTD. RC:105300</p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors ${
                  pathname === link.href
                    ? 'text-[#F08C2E]'
                    : 'text-gray-700 hover:text-[#F08C2E]'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Button
              onClick={() => router.push('/auth/login')}
              className="bg-[#F08C2E] hover:bg-[#d67a26] flex items-center gap-2"
            >
              <Shield className="w-4 h-4" />
              Staff Portal
              <ChevronRight className="w-4 h-4" />
            </Button>
          </nav>

          {/* Mobile Navigation */}
          <div className="md:hidden">
            <Button
              onClick={() => router.push('/auth/login')}
              className="bg-[#F08C2E] hover:bg-[#d67a26] flex items-center gap-2"
            >
              <Shield className="w-4 h-4" />
              Login
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        <nav className="md:hidden pb-4 flex flex-wrap gap-4">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm font-medium transition-colors ${
                pathname === link.href
                  ? 'text-[#F08C2E]'
                  : 'text-gray-700 hover:text-[#F08C2E]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
