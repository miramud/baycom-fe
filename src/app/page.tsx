'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/Button'
import {
  Package,
  TrendingUp,
  Shield,
  Clock,
  BarChart3,
  Users,
  Truck,
  FileText,
  ChevronRight
} from 'lucide-react'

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

  const features = [
    {
      icon: Package,
      title: 'Inventory Management',
      description: 'Track fuel stock, batches, and daily movements in real-time'
    },
    {
      icon: TrendingUp,
      title: 'Sales & Trading',
      description: 'Manage customer sales, lodgements, and revenue tracking'
    },
    {
      icon: Truck,
      title: 'Logistics & Fleet',
      description: 'Monitor trips, vehicles, and transportation operations'
    },
    {
      icon: FileText,
      title: 'Procurement',
      description: 'Handle purchase orders, suppliers, and payment vouchers'
    },
    {
      icon: BarChart3,
      title: 'Financial Reports',
      description: 'Generate P&L statements, executive dashboards, and analytics'
    },
    {
      icon: Users,
      title: 'User Management',
      description: 'Role-based access control and team collaboration'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      {/* Header/Navbar */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-md overflow-hidden">
                <Image
                  src="/bayscom-logo.jpg"
                  alt="Bayscom Energy"
                  width={56}
                  height={56}
                  className="object-cover w-full h-full"
                />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Bayscom Energy</h1>
                <p className="text-sm text-gray-600">Enterprise ERP System</p>
              </div>
            </div>
            <Button
              onClick={() => router.push('/auth/login')}
              className="bg-[#780E20] hover:bg-[#5a0a18] flex items-center gap-2"
            >
              <Shield className="w-4 h-4" />
              Staff Portal Login
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#780E20]/5 via-transparent to-[#780E20]/5" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 relative">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#780E20]/10 rounded-full mb-8">
              <Clock className="w-4 h-4 text-[#780E20]" />
              <span className="text-sm font-medium text-[#780E20]">Powered by Modern Technology</span>
            </div>

            <h2 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Fuel & Energy Distribution
              <span className="block text-[#780E20]">Management System</span>
            </h2>

            <p className="text-xl text-gray-600 mb-12 leading-relaxed max-w-3xl mx-auto">
              Streamline your petroleum distribution operations with our comprehensive ERP solution.
              Manage inventory, sales, procurement, logistics, and financial reporting all in one place.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                onClick={() => router.push('/auth/login')}
                className="bg-[#780E20] hover:bg-[#5a0a18] text-lg px-8 py-6 h-auto"
              >
                <Shield className="w-5 h-5 mr-2" />
                Access Staff Portal
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Complete Business Management
            </h3>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Everything you need to run your fuel distribution business efficiently
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div
                  key={index}
                  className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200 hover:border-[#780E20]/30 hover:shadow-lg transition-all duration-300"
                >
                  <div className="w-12 h-12 bg-[#780E20]/10 rounded-xl flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-[#780E20]" />
                  </div>
                  <h4 className="text-xl font-semibold text-gray-900 mb-2">
                    {feature.title}
                  </h4>
                  <p className="text-gray-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 bg-gradient-to-br from-[#780E20] via-[#5a0a18] to-[#3c0410]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            {[
              { label: 'Real-time Tracking', value: '24/7' },
              { label: 'Integrated Modules', value: '12+' },
              { label: 'Security First', value: '100%' },
              { label: 'Cloud-based', value: 'Always On' }
            ].map((stat, index) => (
              <div key={index} className="text-white">
                <div className="text-4xl font-bold mb-2">{stat.value}</div>
                <div className="text-white/80">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Shield className="w-16 h-16 text-[#780E20] mx-auto mb-6" />
          <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
            Ready to Get Started?
          </h3>
          <p className="text-lg text-gray-600 mb-8">
            Access the staff portal to manage your business operations
          </p>
          <Button
            onClick={() => router.push('/auth/login')}
            className="bg-[#780E20] hover:bg-[#5a0a18] text-lg px-8 py-6 h-auto"
          >
            <Shield className="w-5 h-5 mr-2" />
            Login to Staff Portal
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-4 mb-4 md:mb-0">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center overflow-hidden">
                <Image
                  src="/bayscom-logo.jpg"
                  alt="Bayscom Energy"
                  width={48}
                  height={48}
                  className="object-cover w-full h-full"
                />
              </div>
              <div>
                <div className="font-semibold">Bayscom Energy</div>
                <div className="text-sm text-gray-400">ERP v1.0</div>
              </div>
            </div>
            <div className="text-sm text-gray-400">
              © {new Date().getFullYear()} Bayscom Energy. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
