'use client'

import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { MapPin, Building2, Truck } from 'lucide-react'

export default function StationsPage() {
  const stations = [
    { name: 'NNPC', location: 'Sedabuk, Abuja', partner: 'NNPC' },
    { name: 'NNPC', location: 'Misau, Bauchi State', partner: 'NNPC' },
    { name: 'Bayscom Energy', location: 'Suleja, Niger State', partner: 'Bayscom' },
    { name: 'Bayscom Energy', location: 'Keffi Road, Nasarawa State', partner: 'Bayscom' }
  ]

  const facilities = [
    {
      icon: Building2,
      title: 'Corporate Head Office',
      description: 'Modern office facility in Abuja, Nigeria'
    },
    {
      icon: Truck,
      title: '70 Haulage Trucks',
      description: 'Nationwide distribution fleet for bulk petroleum products'
    },
    {
      icon: Truck,
      title: '3 Peddler Trucks',
      description: 'For direct door-to-door delivery service to customers'
    },
    {
      icon: Building2,
      title: 'LPG Plant',
      description: 'Compliant with international safety standards for gas operations'
    }
  ]

  return (
    <div className="min-h-screen bg-white">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#8B1A1A] via-[#6b1414] to-[#4a0e0e] text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Our Network</div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">Stations & Facilities</h1>
            <p className="text-xl text-white/90 max-w-3xl mx-auto">
              Bayscom Energy has established a significant presence across Nigeria's major retail hubs
            </p>
          </div>
        </div>
      </section>

      {/* Stations Grid */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">Stations We Operate</h2>
            <p className="text-lg text-gray-700">
              4 retail stations across Nigeria in partnership with NNPC
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stations.map((station, index) => (
              <div
                key={index}
                className={`bg-white p-6 rounded-xl border-2 transition-all duration-300 hover:shadow-lg ${
                  station.partner === 'NNPC'
                    ? 'border-green-200 hover:border-green-400'
                    : 'border-[#F08C2E]/30 hover:border-[#F08C2E]'
                }`}
              >
                <div className="flex items-start gap-4">
                  <MapPin className="w-5 h-5 text-[#F08C2E] flex-shrink-0 mt-1" />
                  <div>
                    <div
                      className={`inline-block px-2 py-1 text-xs font-semibold rounded-full mb-2 ${
                        station.partner === 'NNPC'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-[#F08C2E]/10 text-[#F08C2E]'
                      }`}
                    >
                      {station.partner}
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">{station.name}</h3>
                    <p className="text-sm text-gray-600">{station.location}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Facilities Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Built for Scale</div>
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">Our Facilities</h2>
            <p className="text-lg text-gray-700 max-w-3xl mx-auto">
              With years of experience, Bayscom Energy takes pride in the bulk sales and distribution of petroleum
              products across the country. Our facilities are designed to keep our operations efficient and our
              customers well served.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {facilities.map((facility, index) => {
              const Icon = facility.icon
              return (
                <div
                  key={index}
                  className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200 text-center hover:border-[#F08C2E]/50 hover:shadow-lg transition-all duration-300"
                >
                  <div className="w-16 h-16 bg-[#8B1A1A]/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-8 h-8 text-[#8B1A1A]" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{facility.title}</h3>
                  <p className="text-gray-600 text-sm">{facility.description}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-16 bg-gradient-to-br from-[#F08C2E]/5 to-[#8B1A1A]/5 p-8 rounded-2xl border border-[#F08C2E]/20">
            <h3 className="text-2xl font-bold text-gray-900 mb-4 text-center">Door-to-Door Delivery Service</h3>
            <p className="text-gray-700 text-center max-w-3xl mx-auto leading-relaxed">
              We run a door-to-door delivery service for all petroleum products to existing and new clients — part of
              an expansion program launched at the end of 2016. Our dedicated fleet ensures timely delivery across
              Nigeria.
            </p>
          </div>
        </div>
      </section>

      {/* Track Record Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Our Track Record</div>
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">Proven Volume. Consistent Delivery.</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Eterna Stations Network (2019)</h3>
              <p className="text-gray-600 mb-6">Annual Sales Summary — Abuja</p>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="text-sm text-gray-600">PMS (Petrol)</span>
                    <span className="text-2xl font-bold text-[#8B1A1A]">44.4M</span>
                  </div>
                  <div className="text-xs text-gray-500">litres</div>
                </div>
                <div>
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="text-sm text-gray-600">AGO (Diesel)</span>
                    <span className="text-2xl font-bold text-[#8B1A1A]">2.5M</span>
                  </div>
                  <div className="text-xs text-gray-500">litres</div>
                </div>
                <div className="pt-4 border-t">
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold text-gray-900">Total Annual Volume</span>
                    <span className="text-3xl font-bold text-[#F08C2E]">47.2M</span>
                  </div>
                  <div className="text-xs text-gray-500 text-right">litres</div>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="text-xl font-bold text-gray-900 mb-4">NNPC Sedabuk Station (2020)</h3>
              <p className="text-gray-600 mb-6">Year-to-Date Summary — Abuja</p>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="text-sm text-gray-600">PMS (Petrol)</span>
                    <span className="text-2xl font-bold text-[#8B1A1A]">7.9M</span>
                  </div>
                  <div className="text-xs text-gray-500">litres</div>
                </div>
                <div>
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="text-sm text-gray-600">AGO (Diesel)</span>
                    <span className="text-2xl font-bold text-[#8B1A1A]">0.9M</span>
                  </div>
                  <div className="text-xs text-gray-500">litres</div>
                </div>
                <div className="pt-4 border-t">
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold text-gray-900">Total YTD Volume</span>
                    <span className="text-3xl font-bold text-[#F08C2E]">8.9M</span>
                  </div>
                  <div className="text-xs text-gray-500 text-right">litres</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
