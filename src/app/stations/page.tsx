'use client'

import Link from 'next/link'
import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { PublicPageHeader } from '@/components/layout/PublicPageHeader'
import { ArrowRight, MapPin } from 'lucide-react'

const STATIONS: { name: string; place: string; partner: string; note?: string }[] = [
  { name: 'Bayscom LPG Station, Garki', place: 'Garki, Abuja', partner: 'Bayscom', note: 'Cooking gas (LPG) and accessories' },
  { name: 'NNPC Sedabuk', place: 'Lugbe, Abuja', partner: 'With NNPC' },
  { name: 'NNPC Misau', place: 'Bauchi State', partner: 'With NNPC' },
  { name: 'Bayscom Energy Suleja', place: 'Niger State', partner: 'Bayscom' },
  { name: 'Bayscom Energy Kuchikau', place: 'Keffi Road, Nasarawa State', partner: 'Bayscom', note: 'Our LPG storage plant' },
]

/* Published sales volumes, in millions of litres */
const RECORDS = [
  { title: 'Eterna stations network', period: 'Sales for 2019, Abuja', pms: 44.4, ago: 2.5, total: 46.9, totalLabel: 'Total for the year' },
  { title: 'NNPC Sedabuk station', period: 'Sales for 2020 to date, Lugbe, Abuja', pms: 7.9, ago: 0.9, total: 8.9, totalLabel: 'Total to date' },
]

export default function StationsPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />
      <PublicPageHeader eyebrow="Stations" title="Where to find us"
        intro="Retail stations in the country's busiest hubs, run by Bayscom and in partnership with NNPC." />

      {/* Stations */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight">Our stations</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {STATIONS.map(s => (
              <div key={s.name} className="rounded-2xl border border-gray-200 p-6 transition hover:border-[#F08C2E]/50 hover:shadow-lg">
                <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${s.partner === 'Bayscom' ? 'bg-[#8B1A1A]/5 text-[#8B1A1A]' : 'bg-emerald-50 text-emerald-700'}`}>
                  {s.partner}
                </span>
                <h3 className="mt-4 font-semibold">{s.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500"><MapPin className="h-4 w-4 text-[#F08C2E]" />{s.place}</p>
                {s.note && <p className="mt-2 text-xs text-gray-500">{s.note}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Track record */}
      <section className="bg-gray-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#F08C2E]">Track record</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Proven volume, steady delivery</h2>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {RECORDS.map(r => (
              <div key={r.title} className="rounded-2xl bg-white p-7 ring-1 ring-gray-200">
                <h3 className="text-lg font-semibold">{r.title}</h3>
                <p className="text-sm text-gray-500">{r.period}</p>
                <div className="mt-6 space-y-4">
                  {[['PMS (petrol)', r.pms], ['AGO (diesel)', r.ago]].map(([label, v]) => (
                    <div key={label as string}>
                      <div className="flex justify-between text-sm"><span className="text-gray-600">{label}</span>
                        <span className="font-semibold">{v} million litres</span></div>
                      <div className="mt-1.5 h-2 rounded-full bg-gray-100">
                        <div className="h-2 rounded-full bg-[#8B1A1A]" style={{ width: `${Math.max(2, ((v as number) / r.total) * 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex items-baseline justify-between border-t border-gray-100 pt-4">
                  <span className="font-medium">{r.totalLabel}</span>
                  <span className="text-2xl font-bold text-[#F08C2E]">{r.total} million litres</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Delivery */}
      <section className="py-20">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight">Can&apos;t come to a station? We deliver.</h2>
            <p className="mt-2 text-gray-600">
              Since the end of 2016 our own trucks have delivered every petroleum product to new and existing
              customers, wherever they are in Nigeria.
            </p>
          </div>
          <Link href="/contact" className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#8B1A1A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6b1414]">
            Request a delivery <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
