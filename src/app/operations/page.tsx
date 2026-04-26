'use client'

import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { Droplet, Truck, Factory, Flame } from 'lucide-react'

export default function OperationsPage() {
  const operations = [
    {
      icon: Droplet,
      title: 'Downstream',
      description: 'A foremost truly indigenous oil and gas company, Bayscom Energy is actively involved in the sale and distribution of refined petroleum products including PMS, AGO, DPK, and LPG. We engage in the full trading of bulk oil supply within Nigeria and deliver products directly to client tanks — serving major oil and gas firms, construction companies, and independent marketers.',
      details: [
        'Trading of product cargos on a joint-venture basis with major partners',
        'Sales to various marketers and traders in the downstream market on an STS basis',
        'Strategic alliances with NNPC Retail and A.Y.M Shafa',
        'Operation and management of stations across Nigeria'
      ]
    },
    {
      icon: Truck,
      title: 'Midstream',
      description: 'Bayscom Energy has mastered the art of haulage services for petroleum products. Our operations department oversees haulage with state-of-the-art safety equipment and standards, ensuring timely delivery without compromising safety. Our equipment is routinely maintained to maximize performance and minimize downtime.',
      details: [
        'Partnership with regional and international refineries',
        'Sourcing and securing refined petroleum products through spot/term contracts',
        'Processing contracts and crude-for-product swaps',
        'Relationships with blending and storage facilities for operational flexibility'
      ]
    },
    {
      icon: Factory,
      title: 'Upstream',
      description: 'The upstream oil and gas industry in Nigeria offers significant and sustainable opportunities. Our expertise lies in optimizing and delivering value across the entire hydrocarbon exploration and production chain.',
      details: [
        'Seasoned E&P professionals with extensive experience',
        'License-to-Operate, Sub-surface, and Project Delivery expertise',
        'Production Operations and Crude Handling capabilities',
        'Mechanical construction, equipment leasing, strategic procurement, and drilling services',
        'Joint-venture agreements with long-term local partnerships'
      ]
    },
    {
      icon: Flame,
      title: 'Liquefied Petroleum Gas (LPG)',
      description: 'Bayscom Energy is fully operational in the LPG space, serving both urban and rural end-users while mitigating environmental hazards and reducing accidents within our plants. Our LPG cylinders meet international specifications and are stored in containers fitted with pressure relief valves.',
      details: [
        'International-standard LPG cylinders with pressure relief valves',
        'Containers fitted with valves that vent pressurized LPG to flare stacks under heat',
        'Nationwide LPG transportation from Lagos storage facilities',
        'Critical planning and experienced team commitment for safe operations'
      ]
    },
    {
      icon: Flame,
      title: 'Compressed Natural Gas (CNG)',
      description: 'The demand for compressed natural gas has been on the rise, and we have built operational processes to tap into this growing market. We deliver clean, cost-effective CNG to various sectors.',
      details: [
        'Power generation companies and heavy industries',
        'Commercial complexes and residential estates with centralized gas systems',
        'Remote locations for on-site continuous fuel supply',
        'CNG retail to end-users through joint ventures with partners',
        'Monitoring by regulating agencies for safety and compliance'
      ]
    }
  ]

  return (
    <div className="min-h-screen bg-white">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#8B1A1A] via-[#6b1414] to-[#4a0e0e] text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">What We Do</div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">Our Operations</h1>
            <p className="text-xl text-white/90 max-w-3xl mx-auto">
              Bayscom is an efficient fuel solutions provider with competencies across the downstream, midstream,
              and upstream oil and gas sectors
            </p>
          </div>
        </div>
      </section>

      {/* Operations Content */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-16">
            <p className="text-lg text-gray-700 leading-relaxed max-w-4xl mx-auto text-center">
              We are actively involved in every part of the value chain — bulk oil supply within Nigeria, upstream
              procurements, project delivery, production operations, and retail services.
            </p>
          </div>

          <div className="space-y-12">
            {operations.map((operation, index) => {
              const Icon = operation.icon
              return (
                <div
                  key={index}
                  className="bg-white p-8 md:p-12 rounded-2xl border border-gray-200 shadow-sm"
                >
                  <div className="flex items-start gap-6">
                    <div className="w-16 h-16 bg-[#8B1A1A]/10 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Icon className="w-8 h-8 text-[#8B1A1A]" />
                    </div>
                    <div className="flex-1">
                      <h2 className="text-3xl font-bold text-gray-900 mb-4">{operation.title}</h2>
                      <p className="text-gray-700 leading-relaxed mb-6">{operation.description}</p>

                      {operation.details && (
                        <ul className="space-y-3">
                          {operation.details.map((detail, idx) => (
                            <li key={idx} className="flex items-start gap-3">
                              <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                              <span className="text-gray-700">{detail}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">What We Deliver</div>
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">Our Services</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <div className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Supply & Distribution of Petroleum Products</h3>
              <p className="text-gray-700 leading-relaxed">
                Our activities span the supply and distribution chain of the Nigerian midstream industry. With years of
                experience, Bayscom Energy takes pride in bulk sales and distribution across the country — backed by
                retail service stations, peddler trucks, haulage trucks, and storage facilities.
              </p>
            </div>

            <div className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Door-to-Door Service Delivery</h3>
              <p className="text-gray-700 leading-relaxed">
                To serve our clients better, we operate a fleet of trucks dedicated to external clients, offering
                door-to-door delivery of all petroleum products to existing and new customers. This was launched as part
                of our expansion program at the end of 2016.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
