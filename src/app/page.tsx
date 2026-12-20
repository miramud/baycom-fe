'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { useAuthStore } from '@/store/authStore'
import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { ArrowRight, Building2, Flame, ShieldCheck, Truck, Warehouse, Fuel } from 'lucide-react'

/* The figures the company publishes (About page) */
const FACTS = [
  { value: '2012', label: 'In business since' },
  { value: '5', label: 'Stations' },
  { value: '3', label: 'Peddler trucks' },
]

/* The value chain, in the order the product moves */
const CHAIN = [
  {
    icon: Fuel, step: '01', title: 'Trading',
    text: 'Bulk supply of PMS, AGO, DPK and LPG bought from the depots and sold on to oil companies, construction firms and independent marketers.',
  },
  {
    icon: Truck, step: '02', title: 'Haulage',
    text: 'Our own tanker fleet moves the product, run to strict safety standards and maintained to keep it on the road.',
  },
  {
    icon: Warehouse, step: '03', title: 'Storage & LPG',
    text: 'Product is held at our storage plant. LPG cylinders meet international specifications and are kept in containers fitted with pressure relief valves.',
  },
  {
    icon: Flame, step: '04', title: 'Distribution & retail',
    text: 'Peddler trucks deliver to dealers and straight to client tanks, and our filling stations serve motorists and households.',
  },
]

export default function Home() {
  const router = useRouter()
  const { isAuthenticated, _hasHydrated } = useAuthStore()

  // Staff who are signed in go to their dashboard; everyone else sees the site
  useEffect(() => {
    if (_hasHydrated && isAuthenticated) router.replace('/dashboard')
  }, [isAuthenticated, _hasHydrated, router])

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-[#2a0b0b]">
        <Image src="/lpg-plant.png" alt="Bayscom Energy LPG plant" fill priority sizes="100vw"
          className="-z-10 object-cover opacity-60" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#2a0b0b] via-[#2a0b0b]/85 to-[#2a0b0b]/20" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-40 md:pt-32 md:pb-48">
          <div className="max-w-2xl text-white">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F08C2E]" />
              Indigenous Nigerian oil &amp; gas company
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
              Fuel and gas for Nigeria, <span className="text-[#F08C2E]">from the depot to the last mile.</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-white/80">
              Bayscom Energy buys, hauls, stores and sells PMS, AGO, DPK and LPG for oil companies,
              construction firms, independent marketers, dealers and households.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <a href="#what-we-do"
                className="inline-flex items-center gap-2 rounded-lg bg-[#F08C2E] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-black/20 transition hover:bg-[#d67a26] focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
                What we do <ArrowRight className="h-4 w-4" />
              </a>
              <Link href="/contact"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
                Request a supply
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Figures, overlapping the hero ────────────────────────────────── */}
      <section className="relative z-10 mx-auto -mt-20 max-w-6xl px-4 sm:px-6 lg:px-8">
        <dl className="mx-auto grid max-w-4xl grid-cols-3 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-black/5">
          {FACTS.map((f, i) => (
            <div key={f.label} className={`px-3 py-7 text-center sm:px-6 ${i > 0 ? 'border-l border-gray-100' : ''}`}>
              <dt className="text-sm text-gray-500">{f.label}</dt>
              <dd className="mt-1 text-3xl font-bold tracking-tight text-[#8B1A1A] md:text-4xl">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── What we do: the value chain ──────────────────────────────────── */}
      <section id="what-we-do" className="scroll-mt-24 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#F08C2E]">What we do</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">One company, the whole journey of the product</h2>
              <p className="mt-4 text-gray-600">We handle every step ourselves, so what leaves the depot is what reaches you.</p>
            </div>
            <Link href="/operations" className="inline-flex items-center gap-1 text-sm font-semibold text-[#8B1A1A] hover:underline">
              Our operations <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CHAIN.map(({ icon: Icon, step, title, text }) => (
              <li key={step} className="relative rounded-2xl border border-gray-200 bg-white p-6 transition hover:border-[#F08C2E]/50 hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B1A1A]/5 text-[#8B1A1A]"><Icon className="h-5 w-5" /></span>
                  <span className="font-mono text-sm text-gray-300">{step}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Facilities ───────────────────────────────────────────────────── */}
      <section className="bg-gray-50 py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="grid grid-cols-2 gap-4">
            <div className="relative col-span-2 aspect-[16/9] overflow-hidden rounded-2xl">
              <Image src="/office-exterior-1.png" alt="Bayscom Energy head office, Utako, Abuja" fill sizes="(min-width:1024px) 600px, 100vw" className="scale-[1.04] object-cover" />
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image src="/boardroom-1.png" alt="Boardroom" fill sizes="(min-width:1024px) 300px, 50vw" className="scale-[1.04] object-cover" />
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image src="/reception-area-1.png" alt="Reception" fill sizes="(min-width:1024px) 300px, 50vw" className="scale-[1.04] object-cover" />
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#F08C2E]">Our facilities</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Run from Abuja, built for safety</h2>
            <p className="mt-4 leading-relaxed text-gray-600">
              Our head office in Utako, Abuja runs trading, haulage and retail across the country. Equipment is
              routinely maintained, and our LPG plant works to international standards to keep people and
              product safe.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                [ShieldCheck, 'Safety first', 'Trained crews and maintained equipment on every delivery.'],
                [Building2, 'Our own assets', 'Storage, tankers, peddler trucks and stations we run ourselves.'],
              ].map(([Icon, title, text]) => {
                const I = Icon as typeof ShieldCheck
                return (
                  <li key={title as string} className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#8B1A1A] ring-1 ring-gray-200"><I className="h-5 w-5" /></span>
                    <div><p className="font-semibold">{title as string}</p><p className="text-sm text-gray-600">{text as string}</p></div>
                  </li>
                )
              })}
            </ul>
            <Link href="/facilities" className="mt-8 inline-flex items-center gap-1 text-sm font-semibold text-[#8B1A1A] hover:underline">
              See our facilities <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Contact ──────────────────────────────────────────────────────── */}
      <section className="bg-[#8B1A1A] py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Need fuel or gas delivered?</h2>
            <p className="mt-4 max-w-xl text-white/80">
              Tell us the product, the quantity and where it should go. Our team will come back to you with a supply.
            </p>
          </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link href="/contact"
                className="inline-flex items-center gap-2 rounded-lg bg-[#F08C2E] px-6 py-3 text-sm font-semibold transition hover:bg-[#d67a26]">
                Contact us <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/auth/login"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-6 py-3 text-sm font-semibold transition hover:bg-white/10">
                Staff portal
              </Link>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
