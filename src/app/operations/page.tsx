'use client'

import Link from 'next/link'
import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { PublicPageHeader } from '@/components/layout/PublicPageHeader'
import { ArrowRight, Check, Droplet, Factory, Flame, Truck, Wind } from 'lucide-react'

const DIVISIONS = [
  {
    id: 'downstream', icon: Droplet, title: 'Downstream',
    text: 'We sell and distribute refined petroleum products: PMS, AGO, DPK and LPG. We trade bulk oil supply within Nigeria and deliver straight to client tanks for major oil and gas firms, construction companies and independent marketers.',
    covers: [
      'Trading product cargoes in joint ventures with major partners',
      'Sales to marketers and traders in the downstream market on an STS basis',
      'Strategic alliances with NNPC Retail and A.Y.M Shafa',
      'Running and managing filling stations across Nigeria',
    ],
  },
  {
    id: 'midstream', icon: Truck, title: 'Midstream',
    text: 'Our operations team runs the haulage of petroleum products with modern safety equipment and strict standards, so deliveries arrive on time and safely. Equipment is maintained routinely to keep it on the road.',
    covers: [
      'Partnerships with regional and international refineries',
      'Sourcing refined products through spot and term contracts',
      'Processing contracts and crude for product swaps',
      'Working relationships with blending and storage facilities',
    ],
  },
  {
    id: 'upstream', icon: Factory, title: 'Upstream',
    text: 'Nigeria\'s upstream industry offers real, lasting opportunities. Our expertise is in adding value across exploration and production.',
    covers: [
      'Seasoned exploration and production professionals',
      'Licence to operate, subsurface and project delivery expertise',
      'Production operations and crude handling',
      'Mechanical construction, equipment leasing, procurement and drilling services',
      'Joint venture agreements with long term local partners',
    ],
  },
  {
    id: 'lpg', icon: Flame, title: 'Liquefied petroleum gas (LPG)',
    text: 'We supply LPG to homes and businesses in cities and rural areas, and run our plants to keep people and the environment safe. Our cylinders meet international specifications.',
    covers: [
      'Cylinders built to international standards, with pressure relief valves',
      'Containers that vent gas safely to flare stacks if they overheat',
      'LPG transported nationwide from our storage',
      'Careful planning and an experienced team behind every operation',
    ],
  },
  {
    id: 'cng', icon: Wind, title: 'Compressed natural gas (CNG)',
    text: 'Demand for CNG keeps growing, and we have built the operations to serve it with clean, affordable gas for many sectors.',
    covers: [
      'Power generation companies and heavy industry',
      'Commercial complexes and estates with central gas systems',
      'Remote sites that need a steady supply on site',
      'CNG retail to end users through joint ventures',
      'Monitored by the regulators for safety and compliance',
    ],
  },
]

export default function OperationsPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />
      <PublicPageHeader eyebrow="Operations" title="What we do, across the oil and gas chain"
        intro="From bulk supply and haulage to LPG, CNG and our own filling stations: fuel solutions in the downstream, midstream and upstream sectors." />

      {/* Jump to a division */}
      <nav aria-label="Divisions" className="sticky top-20 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 text-sm font-medium sm:px-6 lg:px-8">
          {DIVISIONS.map(d => (
            <a key={d.id} href={`#${d.id}`} className="shrink-0 border-b-2 border-transparent py-4 text-gray-600 hover:border-[#F08C2E] hover:text-gray-900">
              {d.title.replace(/ \(.*\)/, '')}
            </a>
          ))}
        </div>
      </nav>

      {DIVISIONS.map(({ id, icon: Icon, title, text, covers }, i) => (
        <section key={id} id={id} className={`scroll-mt-36 py-16 md:py-20 ${i % 2 ? 'bg-gray-50' : ''}`}>
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B1A1A]/5 text-[#8B1A1A]"><Icon className="h-6 w-6" /></span>
              <h2 className="mt-5 text-3xl font-bold tracking-tight">{title}</h2>
              <p className="mt-4 text-lg leading-relaxed text-gray-600">{text}</p>
            </div>
            <div className={`rounded-2xl p-7 ring-1 ring-gray-200 ${i % 2 ? 'bg-white' : 'bg-gray-50'}`}>
              <p className="text-sm font-semibold uppercase tracking-wider text-gray-500">What this covers</p>
              <ul className="mt-5 space-y-3">
                {covers.map(c => (
                  <li key={c} className="flex gap-3 text-gray-700">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#F08C2E]" />{c}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ))}

      {/* Services */}
      <section className="bg-[#8B1A1A] py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#F08C2E]">Our services</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">How we serve our customers</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white/5 p-7 ring-1 ring-white/10">
              <h3 className="text-lg font-semibold">Supply and distribution</h3>
              <p className="mt-2 text-white/75">
                Bulk sales and distribution across the country, backed by our retail stations, peddler trucks,
                haulage trucks and storage.
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 p-7 ring-1 ring-white/10">
              <h3 className="text-lg font-semibold">Delivery to your door</h3>
              <p className="mt-2 text-white/75">
                Since the end of 2016 a fleet of trucks has served outside clients only, delivering any petroleum
                product to new and existing customers wherever they are.
              </p>
            </div>
          </div>
          <Link href="/contact" className="mt-10 inline-flex items-center gap-2 rounded-lg bg-[#F08C2E] px-6 py-3 text-sm font-semibold transition hover:bg-[#d67a26]">
            Request a supply <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
