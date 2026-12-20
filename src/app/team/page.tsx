'use client'

import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { PublicPageHeader } from '@/components/layout/PublicPageHeader'
import { Mail } from 'lucide-react'

const LEADERS = [
  {
    name: 'Raji Mohammed', role: 'Managing Director and CEO',
    bio: 'A seasoned entrepreneur, Barrister and Solicitor of the Supreme Court of Nigeria, and a partner at Renaissance Chambers in Abuja. He brings deep experience in business planning, business development, startup policy and managerial finance, and a passion for local content in Nigeria\'s oil and gas sector and for youth empowerment. He builds strategic alliances with the best hands in the industry.',
  },
  {
    name: 'Idris Abdulhameed', role: 'Chief Financial Officer',
    bio: 'Leads all of Bayscom\'s finances: budgeting, accounting and financial reporting, and strategic financial planning. He holds a BSc in Accounting and an MBA in Finance and Investments.',
  },
  {
    name: 'Yusuf Bukar Betara', role: 'Logistics and Trading Lead',
    bio: 'Leads logistics and trading, coordinating the haulage, distribution and trading of petroleum products so the supply chain runs efficiently across our downstream operations.',
  },
]

const SUPPORT = [
  { name: 'Muhammad Auwa Nurudeen', role: 'Company Secretary', credentials: 'LLB' },
  { name: 'Anaghara Thelma', role: 'Head, Corporate Services', credentials: 'BSc Industrial Microbiology' },
]

const initials = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('')

function Avatar({ name, size = 'lg' }: { name: string; size?: 'lg' | 'md' }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full bg-[#8B1A1A] font-semibold text-white ring-4 ring-[#8B1A1A]/10 ${size === 'lg' ? 'h-16 w-16 text-xl' : 'h-12 w-12 text-base'}`}>
      {initials(name)}
    </span>
  )
}

export default function TeamPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />
      <PublicPageHeader eyebrow="Our team" title="The people leading Bayscom"
        intro="Experienced professionals running trading, haulage, finance and operations across Nigeria's oil and gas sector."
        image="/boardroom-1.png" />

      {/* Leadership */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight">Leadership</h2>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {LEADERS.map(p => (
              <article key={p.name} className="flex flex-col rounded-2xl border border-gray-200 p-7">
                <div className="flex items-center gap-4">
                  <Avatar name={p.name} />
                  <div>
                    <h3 className="text-lg font-semibold">{p.name}</h3>
                    <p className="text-sm font-medium text-[#8B1A1A]">{p.role}</p>
                  </div>
                </div>
                <p className="mt-5 text-sm leading-relaxed text-gray-600">{p.bio}</p>
              </article>
            ))}
          </div>

          <h2 className="mt-16 text-xl font-bold tracking-tight">Support team</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUPPORT.map(p => (
              <div key={p.name} className="flex items-center gap-4 rounded-2xl bg-gray-50 p-5">
                <Avatar name={p.name} size="md" />
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-sm text-[#8B1A1A]">{p.role}</p>
                  <p className="text-xs text-gray-500">{p.credentials}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Careers */}
      <section className="bg-gray-50 py-20">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight">Work with us</h2>
            <p className="mt-2 text-gray-600">
              We encourage new ideas and keep learning, and we invest in our people through training, workshops and
              seminars. If you would like to join Bayscom Energy, write to us.
            </p>
          </div>
          <a href="mailto:info@bayscomenergy.com" className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#8B1A1A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6b1414]">
            <Mail className="h-4 w-4" /> info@bayscomenergy.com
          </a>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
