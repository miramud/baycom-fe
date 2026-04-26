'use client'

import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { Users } from 'lucide-react'

export default function TeamPage() {
  const team = [
    {
      name: 'Raji Mohammed',
      title: 'Managing Director / CEO',
      bio: 'A seasoned entrepreneur and CEO of Bayscom Energy Limited. A Barrister and Solicitor of the Supreme Court of Nigeria and a partner at Renaissance Chambers in Abuja. Highly driven and performance-focused, with deep experience in business planning, business development, start-up policy, and managerial finance. Passionate about local content development in Nigeria\'s oil and gas sector and youth empowerment, he brings the ability to forge strategic alliances with the best hands in the industry.'
    },
    {
      name: 'Idris Abdulhameed',
      title: 'Chief Financial Officer (CFO)',
      bio: 'Experienced financial leader with expertise in financial management, accounting, and strategic financial planning. Responsible for overseeing all financial operations, budgeting, and financial reporting for Bayscom Energy. Holds a BSc in Accounting and an MBA in Finance and Investments, bringing strong analytical and strategic capabilities to the executive team.'
    },
    {
      name: 'Yusuf Bukar Betara',
      title: 'Logistics and Trading Lead',
      bio: 'Experienced professional responsible for leading logistics operations and trading activities at Bayscom Energy. Oversees the coordination of petroleum product haulage, distribution, and trading operations to ensure efficient supply chain management and optimal business performance across the company\'s downstream operations.'
    }
  ]

  const supportTeam = [
    { name: 'Muhammad Auwa Nurudeen', title: 'Company Secretary', credentials: 'LLB' },
    { name: 'Anaghara Thelma', title: 'Head Corporate Services', credentials: 'BSc Industrial Microbiology' }
  ]

  return (
    <div className="min-h-screen bg-white">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#8B1A1A] via-[#6b1414] to-[#4a0e0e] text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Leadership</div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">Meet Our Team</h1>
            <p className="text-xl text-white/90 max-w-3xl mx-auto">
              Experienced professionals driving excellence in Nigeria's oil and gas sector
            </p>
          </div>
        </div>
      </section>

      {/* Leadership Team */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">Executive Leadership</h2>
            <p className="text-lg text-gray-700">
              Our leadership team brings decades of combined experience in the energy sector
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {team.map((member, index) => (
              <div
                key={index}
                className="bg-white p-8 rounded-2xl border border-gray-200 hover:shadow-lg transition-all duration-300"
              >
                <div className="w-24 h-24 bg-gradient-to-br from-[#8B1A1A]/10 to-[#F08C2E]/10 rounded-full flex items-center justify-center mb-6">
                  <Users className="w-12 h-12 text-[#8B1A1A]" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{member.name}</h3>
                <p className="text-[#F08C2E] font-semibold text-lg mb-4">{member.title}</p>
                <p className="text-gray-700 leading-relaxed">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Support Team */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">Support Team</h2>
            <p className="text-lg text-gray-700">
              Key personnel supporting our operations and growth
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {supportTeam.map((member, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200 text-center hover:border-[#F08C2E]/50 hover:shadow-lg transition-all duration-300"
              >
                <div className="w-16 h-16 bg-[#F08C2E]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-[#F08C2E]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-1">{member.name}</h3>
                <p className="text-[#8B1A1A] font-semibold mb-2">{member.title}</p>
                <p className="text-sm text-gray-600">{member.credentials}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Join Us Section */}
      <section className="py-24 bg-gradient-to-br from-[#8B1A1A] to-[#6b1414] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Join Our Team</h2>
          <p className="text-xl text-white/90 mb-8">
            We foster an environment of innovation and organizational learning for the continued development of the
            company and our employees. We invest in our team through ongoing professional training, workshops, and
            seminars.
          </p>
          <div className="bg-white/10 backdrop-blur-sm p-8 rounded-2xl">
            <p className="text-lg">
              Interested in joining Bayscom Energy? Contact us at{' '}
              <a href="mailto:info@bayscomenergy.com" className="text-[#F08C2E] hover:underline font-semibold">
                info@bayscomenergy.com
              </a>
            </p>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
