'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import Link from 'next/link'
import { Upload, Download, Layers, Activity, ArrowRight } from 'lucide-react'

export default function SageIntegrationPage() {
  const integrationOptions = [
    {
      title: 'Import from Sage',
      description: 'Import chart of accounts and transactions from Sage accounting software',
      icon: Upload,
      href: '/finance/sage/import',
      color: 'blue',
    },
    {
      title: 'Export to Sage',
      description: 'Export chart of accounts and GL transactions to Sage-compatible format',
      icon: Download,
      href: '/finance/sage/export',
      color: 'green',
    },
    {
      title: 'Account Mapping',
      description: 'Map your chart of accounts to Sage account codes for seamless integration',
      icon: Layers,
      href: '/finance/sage/mapping',
      color: 'purple',
    },
    {
      title: 'Sync History',
      description: 'View history of all imports and exports between your system and Sage',
      icon: Activity,
      href: '/finance/sage/history',
      color: 'orange',
    },
  ]

  const colorClasses = {
    blue: {
      bg: 'bg-blue-100',
      icon: 'text-blue-600',
      button: 'bg-blue-600 hover:bg-blue-700',
    },
    green: {
      bg: 'bg-green-100',
      icon: 'text-green-600',
      button: 'bg-green-600 hover:bg-green-700',
    },
    purple: {
      bg: 'bg-purple-100',
      icon: 'text-purple-600',
      button: 'bg-purple-600 hover:bg-purple-700',
    },
    orange: {
      bg: 'bg-orange-100',
      icon: 'text-orange-600',
      button: 'bg-orange-600 hover:bg-orange-700',
    },
  }

  return (
    <AppLayout>
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Sage Integration</h1>
        <p className="text-gray-600 mt-1">
          Seamlessly integrate with Sage accounting software to sync your financial data
        </p>
      </div>

      {/* Integration Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {integrationOptions.map((option) => {
          const Icon = option.icon
          const colors = colorClasses[option.color as keyof typeof colorClasses]

          return (
            <div
              key={option.href}
              className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-lg ${colors.bg} flex-shrink-0`}>
                  <Icon className={`w-6 h-6 ${colors.icon}`} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {option.title}
                  </h3>
                  <p className="text-gray-600 text-sm mb-4">{option.description}</p>
                  <Link href={option.href}>
                    <button
                      className={`px-4 py-2 ${colors.button} text-white rounded-lg flex items-center gap-2 text-sm transition-colors`}
                    >
                      Get Started
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* About Sage Integration */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">About Sage Integration</h2>
        <div className="prose prose-sm max-w-none text-gray-600">
          <p>
            Our Sage integration allows you to seamlessly sync financial data between your
            system and Sage accounting software. This ensures consistency across your
            financial records and eliminates manual data entry.
          </p>
          <h3 className="text-base font-semibold text-gray-900 mt-4 mb-2">Key Features:</h3>
          <ul className="space-y-1">
            <li>
              <strong>Bi-directional sync:</strong> Import from Sage or export to Sage
            </li>
            <li>
              <strong>Account mapping:</strong> Map your accounts to Sage account codes
            </li>
            <li>
              <strong>Transaction history:</strong> Track all imports and exports
            </li>
            <li>
              <strong>Validation:</strong> Ensure data integrity with built-in validation
            </li>
            <li>
              <strong>CSV format:</strong> Standard format compatible with Sage software
            </li>
          </ul>
          <h3 className="text-base font-semibold text-gray-900 mt-4 mb-2">
            Supported Sage Versions:
          </h3>
          <ul className="space-y-1">
            <li>Sage 50cloud</li>
            <li>Sage 100cloud</li>
            <li>Sage 300cloud</li>
            <li>Sage Intacct</li>
          </ul>
        </div>
      </div>

      {/* Getting Started Guide */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-3">Getting Started</h3>
        <ol className="list-decimal list-inside space-y-2 text-sm text-blue-900">
          <li>
            <strong>Set up account mapping:</strong> Map your chart of accounts to Sage codes
          </li>
          <li>
            <strong>Import initial data:</strong> Import your existing chart of accounts from Sage
          </li>
          <li>
            <strong>Regular syncing:</strong> Export transactions periodically to keep Sage updated
          </li>
          <li>
            <strong>Monitor history:</strong> Check sync history to ensure everything is working correctly
          </li>
        </ol>
      </div>
    </div>
    </AppLayout>
  )
}
