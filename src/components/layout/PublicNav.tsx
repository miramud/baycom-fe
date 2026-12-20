'use client'

import { BrandLogo } from '@/components/brand/BrandLogo'
import { useRouter, usePathname } from 'next/navigation'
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
          <Link href="/" className="flex items-center gap-4 hover:opacity-80 transition-opacity" aria-label="Bayscom Energy — home">
            <BrandLogo className="h-14" priority />
            <span className="hidden sm:block border-l border-gray-200 pl-4 text-xs leading-tight text-gray-500">
              Bayscom Energy Ltd.<br />RC 105300
            </span>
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
