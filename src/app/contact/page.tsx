'use client'

import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { Building2, Phone, Mail, MapPin } from 'lucide-react'

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#8B1A1A] via-[#6b1414] to-[#4a0e0e] text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Let's Work Together</div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">Get in Touch</h1>
            <p className="text-xl text-white/90 max-w-3xl mx-auto">
              Whether you're a partner, customer, or community member — we'd love to hear from you
            </p>
          </div>
        </div>
      </section>

      {/* Contact Information */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center hover:shadow-lg transition-all duration-300">
              <div className="w-16 h-16 bg-[#F08C2E]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Building2 className="w-8 h-8 text-[#F08C2E]" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Head Office</h3>
              <p className="text-sm text-gray-600">
                No. 45, T.O.S. Benson Crescent<br />
                Utako District<br />
                Abuja, Nigeria
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center hover:shadow-lg transition-all duration-300">
              <div className="w-16 h-16 bg-[#F08C2E]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Phone className="w-8 h-8 text-[#F08C2E]" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Phone</h3>
              <p className="text-sm text-gray-600">
                <a href="tel:+2348037867867" className="hover:text-[#F08C2E] transition-colors">
                  +234 803 786 7867
                </a>
                <br />
                <a href="tel:+2348137900018" className="hover:text-[#F08C2E] transition-colors">
                  +234 813 790 0018
                </a>
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center hover:shadow-lg transition-all duration-300">
              <div className="w-16 h-16 bg-[#F08C2E]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-8 h-8 text-[#F08C2E]" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Email</h3>
              <p className="text-sm text-gray-600">
                <a href="mailto:info@bayscomenergy.com" className="hover:text-[#F08C2E] transition-colors">
                  info@bayscomenergy.com
                </a>
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center hover:shadow-lg transition-all duration-300">
              <div className="w-16 h-16 bg-[#F08C2E]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-8 h-8 text-[#F08C2E]" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Location</h3>
              <p className="text-sm text-gray-600">
                Abuja, FCT<br />
                Nigeria
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Map & Address Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Map Placeholder */}
            <div className="bg-gray-100 rounded-2xl overflow-hidden h-96">
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center">
                  <MapPin className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Map View</p>
                  <p className="text-sm text-gray-500 mt-2">
                    No. 45, T.O.S. Benson Crescent<br />
                    Utako District, Abuja
                  </p>
                </div>
              </div>
            </div>

            {/* Business Hours & Info */}
            <div className="space-y-8">
              <div>
                <h2 className="text-3xl font-bold text-[#8B1A1A] mb-4">Visit Our Office</h2>
                <p className="text-gray-700 leading-relaxed mb-6">
                  Our corporate head office is located in the heart of Abuja, Nigeria. We welcome partners,
                  customers, and stakeholders to visit us during business hours.
                </p>
              </div>

              <div className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Business Hours</h3>
                <div className="space-y-3 text-gray-700">
                  <div className="flex justify-between">
                    <span>Monday - Friday:</span>
                    <span className="font-semibold">8:00 AM - 5:00 PM</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Saturday:</span>
                    <span className="font-semibold">9:00 AM - 2:00 PM</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sunday:</span>
                    <span className="font-semibold">Closed</span>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-[#F08C2E]/5 to-[#8B1A1A]/5 p-8 rounded-2xl border border-[#F08C2E]/20">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Emergency Contact</h3>
                <p className="text-gray-700 mb-4">
                  For urgent matters and 24/7 operational support, please contact:
                </p>
                <p className="text-lg font-semibold text-[#8B1A1A]">
                  +234 803 786 7867
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partnerships Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-6">Partnership Opportunities</h2>
          <p className="text-lg text-gray-700 mb-8">
            We value transparency and open, honest communication between our staff, partners, and Board of Directors.
            Our partnerships have always been productive, owing to the high level of professionalism shown by all parties.
          </p>
          <div className="bg-white p-8 rounded-2xl border border-gray-200 inline-block">
            <p className="text-gray-700 mb-2">Interested in partnering with us?</p>
            <a
              href="mailto:info@bayscomenergy.com"
              className="text-[#F08C2E] hover:text-[#d67a26] font-semibold text-lg transition-colors"
            >
              info@bayscomenergy.com
            </a>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
