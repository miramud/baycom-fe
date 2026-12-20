'use client'

import { useRouter } from 'next/navigation'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import {
  Users,
  Package,
  FileText,
  Briefcase,
  Fuel,
  Wrench,
  PlaneTakeoff,
} from 'lucide-react'
import { NairaIcon as DollarSign } from '@/components/ui/NairaIcon'

interface ModuleCard {
  title: string
  description: string
  icon: React.ReactNode
  href: string
  color: string
}

const hrModules: ModuleCard[] = [
  {
    title: 'Employees',
    description: 'Manage employee records, positions, and details',
    icon: <Users className="w-8 h-8" />,
    href: '/hr/employees',
    color: 'text-blue-600',
  },
  {
    title: 'Payroll',
    description: 'Process monthly payroll and generate payslips',
    icon: <DollarSign className="w-8 h-8" />,
    href: '/hr/payroll',
    color: 'text-green-600',
  },
  {
    title: 'Compensation',
    description: 'Manage salary structures and benefits',
    icon: <Briefcase className="w-8 h-8" />,
    href: '/hr/compensation',
    color: 'text-purple-600',
  },
]

const adminModules: ModuleCard[] = [
  {
    title: 'Assets',
    description: 'Track company assets and assignments',
    icon: <Package className="w-8 h-8" />,
    href: '/hr/assets',
    color: 'text-orange-600',
  },
  {
    title: 'Travel Requests',
    description: 'Manage employee travel requests',
    icon: <PlaneTakeoff className="w-8 h-8" />,
    href: '/hr/requests/travel',
    color: 'text-indigo-600',
  },
  {
    title: 'Fuel Requests',
    description: 'Handle fuel requests for vehicles',
    icon: <Fuel className="w-8 h-8" />,
    href: '/hr/requests/fuel',
    color: 'text-red-600',
  },
  {
    title: 'Maintenance',
    description: 'Track asset maintenance requests',
    icon: <Wrench className="w-8 h-8" />,
    href: '/hr/requests/maintenance',
    color: 'text-yellow-600',
  },
  {
    title: 'Consumables',
    description: 'Manage office supplies and consumables',
    icon: <FileText className="w-8 h-8" />,
    href: '/hr/requests/consumables',
    color: 'text-teal-600',
  },
]

export default function HRAdminDashboard() {
  const router = useRouter()

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">HR & Admin</h1>
          <p className="text-gray-600 mt-1">
            Manage employees, payroll, assets, and administrative requests.
          </p>
        </div>

        {/* HR Section */}
        <div>
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Human Resources</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hrModules.map((module) => (
              <Card
                key={module.title}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => router.push(module.href)}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{module.title}</CardTitle>
                    <div className={module.color}>{module.icon}</div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">{module.description}</p>
                  <Button
                    variant="link"
                    className="mt-3 px-0 text-[#780E20] hover:text-[#5a0a18]"
                    onClick={(e) => {
                      e.stopPropagation()
                      router.push(module.href)
                    }}
                  >
                    Open →
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Admin Section */}
        <div>
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Administration</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {adminModules.map((module) => (
              <Card
                key={module.title}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => router.push(module.href)}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{module.title}</CardTitle>
                    <div className={module.color}>{module.icon}</div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">{module.description}</p>
                  <Button
                    variant="link"
                    className="mt-3 px-0 text-[#780E20] hover:text-[#5a0a18]"
                    onClick={(e) => {
                      e.stopPropagation()
                      router.push(module.href)
                    }}
                  >
                    Open →
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
