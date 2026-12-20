'use client'

import Image from 'next/image'
import Link from 'next/link'
import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { PublicPageHeader } from '@/components/layout/PublicPageHeader'
import { ArrowRight, Award, Eye, Handshake, Lightbulb, Shield, Target, TrendingUp } from 'lucide-react'

const TIMELINE = [
  { year: '2012', title: 'Company founded', text: 'Bayscom Energy Ltd was incorporated in Abuja and began marketing and distributing petroleum products in Nigeria.' },
  { year: '2013 to 2015', title: 'Early growth', text: 'Built our place in the downstream sector with product storage, haulage and distribution.' },
  { year: '2016 to 2018', title: 'Retail stations', text: 'Opened our first filling stations across Nigeria and built lasting partnerships.' },
  { year: '2019 to 2021', title: 'LPG and CNG', text: 'Added LPG and CNG and became a fully integrated oil and gas company with several operating divisions.' },
  { year: '2022 to today', title: 'Where we are now', text: '5 stations, including our LPG station in Garki and our LPG plant at Kuchikau, plus 3 peddler trucks and our own haulage fleet.' },
]

const DIRECTION = [
  { icon: Eye, title: 'Vision', text: 'To be a leading independent oil and gas company in Nigeria through innovation and optimisation, creating strong returns for our shareholders, employees and partners by always improving how we operate.' },
  { icon: Target, title: 'Mission', text: 'To provide oil and natural gas products to the Nigerian and West African markets through innovation and development, using best practices that drive sustainable growth.' },
  { icon: TrendingUp, title: 'Goals', text: 'To offer a reliable, high quality energy supply that is kind to the environment, improves people\'s lives, supports our host communities and creates lasting value for everyone involved.' },
]

const VALUES = [
  { icon: Handshake, title: 'Relationships', text: 'We value open, honest communication between our staff, partners and Board of Directors. Our partnerships work because everyone involved acts professionally.' },
  { icon: Award, title: 'Experience', text: 'Our people make our operations work. We invest in them through ongoing training, workshops and seminars.' },
  { icon: Shield, title: 'Integrity', text: 'We do the right thing on safety, business and the environment. Every member of the team is trained to act professionally and within the law.' },
  { icon: Lightbulb, title: 'Growth', text: 'We encourage new ideas and learning, in technology and also in how we manage information, communicate, work and build relationships.' },
]

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />
      <PublicPageHeader eyebrow="About us" title="An indigenous Nigerian oil and gas company"
        intro="Founded in Abuja in 2012, Bayscom Energy now trades, hauls, stores and sells fuel and gas across Nigeria."
        image="/office-exterior-1.png" />

      {/* Who we are */}
      <section className="py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="space-y-5 text-lg leading-relaxed text-gray-700">
            <p>
              Bayscom Energy Ltd began marketing and distributing petroleum products in 2012. We are headquartered
              in Abuja and were incorporated that same year as an integrated oil and gas company.
            </p>
            <p>
              Our work covers the whole downstream chain: storing petroleum products, hauling and distributing them,
              and selling them through our own retail stations. Over the years we have grown into a full oil and gas
              company with several operating divisions.
            </p>
            <p>
              We manage our assets with an eye on long term value, adding to them through new acquisitions and
              letting go of what no longer fits.
            </p>
            <blockquote className="border-l-4 border-[#F08C2E] pl-5 text-xl font-semibold text-gray-900">
              &ldquo;We offer the greatest standards with the promise of exceptional value.&rdquo;
            </blockquote>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src="/reception-area-1.png" alt="Reception at the Bayscom Energy head office" fill
              sizes="(min-width:1024px) 600px, 100vw" className="scale-[1.04] object-cover" />
          </div>
        </div>
      </section>

      {/* Our journey */}
      <section className="bg-gray-50 py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#F08C2E]">Our journey</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">How we grew</h2>
          <ol className="mt-12 border-l-2 border-[#8B1A1A]/15">
            {TIMELINE.map((t, i) => (
              <li key={t.year} className="relative pb-10 pl-8 last:pb-0">
                <span className={`absolute -left-[9px] top-1.5 h-4 w-4 rounded-full border-4 border-gray-50 ${i === TIMELINE.length - 1 ? 'bg-[#F08C2E]' : 'bg-[#8B1A1A]'}`} />
                <p className="text-sm font-semibold text-[#8B1A1A]">{t.year}</p>
                <h3 className="mt-1 text-lg font-semibold">{t.title}</h3>
                <p className="mt-1 text-gray-600">{t.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Vision, mission, goals */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#F08C2E]">Our direction</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Where we are going</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {DIRECTION.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-gray-200 p-7">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B1A1A]/5 text-[#8B1A1A]"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-gray-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#F08C2E]">Our values</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">What we stand for</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl bg-white p-7 ring-1 ring-gray-200">
                <Icon className="h-6 w-6 text-[#F08C2E]" />
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap gap-6 text-sm font-semibold text-[#8B1A1A]">
            <Link href="/team" className="inline-flex items-center gap-1 hover:underline">Meet the team <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/facilities" className="inline-flex items-center gap-1 hover:underline">See our facilities <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
