'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/authStore'
import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { Button } from '@/components/ui/Button'
import { ImageSlider } from '@/components/ui/ImageSlider'
import { Shield, ChevronRight, Droplet, Truck, Factory, Flame, ArrowRight, Building2 } from 'lucide-react'

export default function Home() {
  const router = useRouter()
  const { isAuthenticated, _hasHydrated } = useAuthStore()
  const [showLanding, setShowLanding] = useState(false)

  useEffect(() => {
    if (_hasHydrated) {
      if (isAuthenticated) {
        router.push('/dashboard')
      } else {
        // Show landing page for non-authenticated users
        setShowLanding(true)
      }
    }
  }, [isAuthenticated, _hasHydrated, router])

  if (!showLanding) {
    return null
  }

  const heroSlides = [
    {
      src: '/office-exterior-1.png',
      alt: 'Bayscom Energy Corporate Headquarters',
      title: 'Modern Infrastructure',
      description: 'State-of-the-art facilities supporting our operations across Nigeria'
    },
    {
      src: '/lpg-plant.png',
      alt: 'LPG Plant Operations',
      title: 'Advanced LPG Operations',
      description: 'International-standard LPG plant delivering quality energy solutions'
    },
    {
      src: '/boardroom-1.png',
      alt: 'Boardroom Facilities',
      title: 'Professional Excellence',
      description: 'World-class facilities designed for strategic business operations'
    },
    {
      src: '/workstation-1.png',
      alt: 'Modern Workspaces',
      title: 'Collaborative Environment',
      description: 'Modern workspaces fostering innovation and productivity'
    }
  ]

  const quickLinks = [
    {
      icon: Droplet,
      title: 'Operations',
      description: 'Downstream, Midstream, Upstream, LPG & CNG',
      href: '/operations'
    },
    {
      icon: Truck,
      title: 'Stations',
      description: '4 retail stations across Nigeria',
      href: '/stations'
    },
    {
      icon: Building2,
      title: 'Facilities',
      description: 'View our corporate offices and LPG plant',
      href: '/facilities'
    },
    {
      icon: Factory,
      title: 'About Us',
      description: 'Learn about our vision and values',
      href: '/about'
    },
    {
      icon: Shield,
      title: 'Contact',
      description: 'Get in touch with our team',
      href: '/contact'
    }
  ]

  return (
    <div className="min-h-screen bg-white">
      <PublicNav />

      {/* Hero Section with Image Slider */}
      <section className="relative h-[600px] md:h-[700px] text-white overflow-hidden">
        {/* Background Image Slider */}
        <div className="absolute inset-0">
          <ImageSlider images={heroSlides} autoPlayInterval={6000} />
        </div>

        {/* Content Overlay */}
        <div className="relative h-full flex items-center justify-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className="text-center max-w-4xl mx-auto">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full mb-8">
                <span className="text-sm font-medium">Indigenous Nigerian Oil & Gas Company</span>
              </div>

              <h2 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
                Excellence. Quality. Trust.
              </h2>

              <p className="text-xl text-white/90 mb-12 leading-relaxed max-w-3xl mx-auto">
                We are Bayscom Energy — delivering reliable, high-quality energy across Nigeria's downstream,
                midstream, and upstream value chain since 2012.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button
                  onClick={() => router.push('/auth/login')}
                  className="bg-[#F08C2E] hover:bg-[#d67a26] text-white text-lg px-8 py-6 h-auto"
                >
                  <Shield className="w-5 h-5 mr-2" />
                  Staff Portal Login
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Strip */}
        <div className="border-t border-white/10 bg-black/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div>
                <div className="text-4xl font-bold text-[#F08C2E]">12+</div>
                <div className="text-sm text-white/80 mt-1">Years in Market</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-[#F08C2E]">4</div>
                <div className="text-sm text-white/80 mt-1">Retail Stations</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-[#F08C2E]">70</div>
                <div className="text-sm text-white/80 mt-1">Haulage Trucks</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-[#F08C2E]">3</div>
                <div className="text-sm text-white/80 mt-1">Peddler Trucks</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Links Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-[#8B1A1A] mb-4">Explore Bayscom Energy</h2>
            <p className="text-lg text-gray-700">
              Discover more about our operations, facilities, team, and how to reach us
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {quickLinks.map((link, index) => {
              const Icon = link.icon
              return (
                <Link
                  key={index}
                  href={link.href}
                  className="group bg-white p-8 rounded-2xl border border-gray-200 hover:border-[#F08C2E]/50 hover:shadow-xl transition-all duration-300"
                >
                  <div className="w-14 h-14 bg-[#F08C2E]/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-[#F08C2E]/20 transition-colors">
                    <Icon className="w-7 h-7 text-[#F08C2E]" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#8B1A1A] transition-colors">
                    {link.title}
                  </h3>
                  <p className="text-gray-600 text-sm mb-4">{link.description}</p>
                  <div className="flex items-center gap-2 text-[#F08C2E] font-semibold text-sm">
                    <span>Learn more</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-br from-[#8B1A1A] to-[#6b1414] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Ready to Work With Us?</h2>
          <p className="text-xl text-white/90 mb-8">
            Access our staff portal to manage operations and business activities
          </p>
          <Button
            onClick={() => router.push('/auth/login')}
            className="bg-[#F08C2E] hover:bg-[#d67a26] text-white text-lg px-8 py-6 h-auto"
          >
            <Shield className="w-5 h-5 mr-2" />
            Staff Portal Login
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
