'use client'

import { useParams } from 'next/navigation'
import { useEffect, ReactNode } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { useStation } from '@/contexts/StationContext'
import { Fuel, Flame, Droplets, Construction, ArrowLeft, LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'

const FUEL_ICONS: Record<string, any> = {
  pms: Fuel,
  ago: Fuel,
  lpg: Flame,
  dpk: Droplets,
}

const FUEL_NAMES: Record<string, string> = {
  pms: 'PMS (Petrol)',
  ago: 'AGO (Diesel)',
  lpg: 'LPG (Gas)',
  dpk: 'DPK (Kerosene)',
}

const FUEL_COLORS: Record<string, string> = {
  pms: 'from-[#164E20] to-[#1a5f28]',
  ago: 'from-[#D6892E] to-[#c47a24]',
  lpg: 'from-[#3b82f6] to-[#2563eb]',
  dpk: 'from-[#780E20] to-[#9a1a30]',
}

interface StationOperationPageProps {
  operationName: string
  operationIcon: LucideIcon
  description: string
  features: string[]
  children?: ReactNode
}

export function StationOperationPage({
  operationName,
  operationIcon: OperationIcon,
  description,
  features,
  children,
}: StationOperationPageProps) {
  const params = useParams()
  const { getStationByCode, setCurrentStation } = useStation()

  const stationCode = params.code as string
  const fuelType = params.fuel as string

  const station = getStationByCode(stationCode)
  const FuelIcon = FUEL_ICONS[fuelType?.toLowerCase()] || Fuel
  const fuelName = FUEL_NAMES[fuelType?.toLowerCase()] || fuelType?.toUpperCase()
  const fuelColor = FUEL_COLORS[fuelType?.toLowerCase()] || 'from-gray-600 to-gray-700'

  useEffect(() => {
    if (station) {
      setCurrentStation(station)
    }
  }, [station, setCurrentStation])

  if (!station) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-16">
          <Construction className="w-16 h-16 text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Station Not Found</h2>
          <p className="text-gray-600 mb-6">The station &quot;{stationCode?.toUpperCase()}&quot; could not be found.</p>
          <Link href="/filling-stations">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Stations
            </Button>
          </Link>
        </div>
      </AppLayout>
    )
  }

  if (fuelType && !station.products.includes(fuelType.toUpperCase())) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-16">
          <Construction className="w-16 h-16 text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Product Not Available</h2>
          <p className="text-gray-600 mb-6">
            {station.name} does not sell {fuelName}.
          </p>
          <Link href="/filling-stations">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Stations
            </Button>
          </Link>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-lg bg-gradient-to-r ${fuelColor}`}>
              <FuelIcon className="w-8 h-8 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold text-gray-900">
                  {station.name} - {fuelName}
                </h1>
                <Badge variant="secondary">{station.code}</Badge>
              </div>
              <p className="text-gray-600 mt-1">{description}</p>
            </div>
          </div>
          <Link href="/filling-stations">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              All Stations
            </Button>
          </Link>
        </div>

        {/* Content or Placeholder */}
        {children || (
          <>
            <Card>
              <CardContent className="pt-12 pb-12">
                <div className="text-center">
                  <Construction className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Page Under Construction</h3>
                  <p className="text-gray-600 max-w-md mx-auto mb-4">
                    The {operationName.toLowerCase()} page for {station.name} - {fuelName} is currently being built.
                  </p>
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                    <span>Station:</span>
                    <Badge variant="secondary">{station.name}</Badge>
                    <span>•</span>
                    <span>Fuel:</span>
                    <Badge variant="secondary">{fuelName}</Badge>
                    <span>•</span>
                    <span>Operation:</span>
                    <Badge variant="secondary">{operationName}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-6">
                <div className="flex gap-3">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <OperationIcon className="w-5 h-5 text-blue-600" />
                    </div>
                  </div>
                  <div className="text-sm text-blue-900">
                    <p className="font-medium mb-2">This page will show:</p>
                    <ul className="list-disc list-inside space-y-1 text-blue-800">
                      {features.map((feature, index) => (
                        <li key={index}>{feature}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  )
}
