'use client'

import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { Eye, Target, TrendingUp, Handshake, Award, Shield, Lightbulb } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

export default function AboutPage() {
  const values = [
    {
      icon: Handshake,
      title: 'Relationships',
      description: 'We value transparency and open, honest communication between our staff, partners, and Board of Directors. Our partnerships have always been productive, owing to the high level of professionalism shown by all parties.'
    },
    {
      icon: Award,
      title: 'Experience',
      description: 'We believe the input and actions of our employees are vital to optimizing operations. We invest in our team through ongoing professional training, workshops, and seminars to achieve operational excellence.'
    },
    {
      icon: Shield,
      title: 'Integrity',
      description: 'Our team always does the right thing with respect to safety, business, and environmental protection. Each member is trained to exhibit the highest level of professionalism and adherence to the law.'
    },
    {
      icon: Lightbulb,
      title: 'Growth',
      description: 'We foster an environment of innovation and organizational learning. We believe innovation extends beyond technology — into information management, communication, business practices, and relationship building.'
    }
  ]

  return (
    <div className="min-h-screen bg-white">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#8B1A1A] via-[#6b1414] to-[#4a0e0e] text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Who We Are</div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">About Bayscom Energy</h1>
            <p className="text-xl text-white/90 max-w-3xl mx-auto">
              A Nigerian indigenous oil and gas company delivering excellence since 2012
            </p>
          </div>
        </div>
      </section>

      {/* About Content */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <p className="text-lg text-gray-700 leading-relaxed mb-6">
              Bayscom Energy Ltd is a Nigerian indigenous oil and gas company that began marketing and distributing
              petroleum products in 2012. Headquartered in Abuja, we were fully incorporated that same year as an
              integrated oil and gas company.
            </p>
            <p className="text-lg text-gray-700 leading-relaxed mb-6">
              We are a prominent player in the Nigerian oil industry, with operations spanning the entire downstream
              value chain — petroleum product storage, haulage and distribution, and retail sales and management.
              Over the years, Bayscom Energy has grown into a full-fledged oil and gas company in Nigeria with multiple
              operating divisions.
            </p>
            <p className="text-lg text-gray-700 leading-relaxed mb-8">
              Our strong financial performance has been built on strategic transactions that have transformed the company
              and established our position in the industry. We continually manage our asset portfolio with an eye toward
              adding value through new acquisitions or, where appropriate, through divestment.
            </p>
            <div className="bg-white p-8 rounded-2xl border-l-4 border-[#F08C2E] shadow-sm">
              <p className="text-2xl text-gray-900 font-semibold italic">
                "We offer the greatest standards with the promise of exceptional value."
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Facilities Showcase */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Our Workspace</div>
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">Professional Facilities</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Modern offices and state-of-the-art facilities designed to support our operations and serve our customers
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <div className="relative aspect-video rounded-2xl overflow-hidden border border-gray-200 shadow-lg group">
              <Image
                src="/office-exterior-1.png"
                alt="Bayscom Energy Office Building"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
                <p className="text-white font-semibold p-4">Corporate Headquarters</p>
              </div>
            </div>

            <div className="relative aspect-video rounded-2xl overflow-hidden border border-gray-200 shadow-lg group">
              <Image
                src="/reception-area-1.png"
                alt="Reception Area"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
                <p className="text-white font-semibold p-4">Reception & Visitor Area</p>
              </div>
            </div>

            <div className="relative aspect-video rounded-2xl overflow-hidden border border-gray-200 shadow-lg group">
              <Image
                src="/workstation-1.png"
                alt="Modern Workstations"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
                <p className="text-white font-semibold p-4">Modern Workspaces</p>
              </div>
            </div>
          </div>

          <div className="text-center">
            <Link
              href="/facilities"
              className="inline-flex items-center gap-2 text-[#F08C2E] hover:text-[#d67a26] font-semibold transition-colors"
            >
              View all facilities
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* Vision, Mission, Goals */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">Our Direction</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200">
              <Eye className="w-12 h-12 text-[#F08C2E] mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Vision</h3>
              <p className="text-gray-700 leading-relaxed">
                To be a leading independent oil and gas company in Nigeria through innovation and optimization.
                We aim to create strong financial returns for our shareholders, employees, and partners by continually
                improving our operational and organizational performance.
              </p>
            </div>

            <div className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200">
              <Target className="w-12 h-12 text-[#F08C2E] mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Mission</h3>
              <p className="text-gray-700 leading-relaxed">
                To provide oil and natural gas products to the Nigerian and West African markets through innovation
                and development, using best practices that drive sustainable business growth.
              </p>
            </div>

            <div className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200">
              <TrendingUp className="w-12 h-12 text-[#F08C2E] mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Goals</h3>
              <p className="text-gray-700 leading-relaxed">
                To offer a reliable, high-quality energy supply that is environmentally friendly and improves the
                well-being of people, promotes economic and social development in our host communities, and creates
                sustainable value for all stakeholders.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Our Values</div>
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">What We Stand For</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {values.map((value, index) => {
              const Icon = value.icon
              return (
                <div
                  key={index}
                  className="bg-white p-8 rounded-2xl border border-gray-200 hover:border-[#F08C2E]/50 hover:shadow-lg transition-all duration-300"
                >
                  <div className="w-14 h-14 bg-[#F08C2E]/10 rounded-xl flex items-center justify-center mb-4">
                    <Icon className="w-7 h-7 text-[#F08C2E]" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">{value.title}</h3>
                  <p className="text-gray-700 leading-relaxed">{value.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
