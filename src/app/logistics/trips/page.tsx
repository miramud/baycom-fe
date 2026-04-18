'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/Select'
import { Pagination } from '@/components/ui/Pagination'
import { useToast } from '@/components/ui/Toast'
import { useApiList, useApiCreate, useApiUpdate } from '@/hooks/useApiQuery'
import { formatDate } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import {
  Plus,
  Search,
  Loader2,
  MapPin,
  Play,
  CheckCircle,
  Navigation,
  ArrowRight,
} from 'lucide-react'

interface Vehicle {
  id: number
  plate_number: string
  vehicle_type: string
}

interface Driver {
  id: number
  name: string
}

interface Trip {
  id: number
  vehicle: number
  vehicle_detail?: { id: number; plate_number: string }
  vehicle_plate?: string
  driver: number
  driver_detail?: { id: number; name: string }
  driver_name?: string
  origin: string
  destination: string
  status: string
  departure_date: string | null
  arrival_date: string | null
  notes: string
  created_at: string
}

const PAGE_SIZE = 10

const statusBadge = (status: string) => {
  switch (status) {
    case 'planned':
      return <Badge variant="secondary">Planned</Badge>
    case 'in_transit':
      return <Badge variant="outline" className="border-blue-400 text-blue-700 bg-blue-50">In Transit</Badge>
    case 'delivered':
      return <Badge variant="outline" className="border-green-500 text-green-700 bg-green-50">Delivered</Badge>
    case 'completed':
      return <Badge variant="default" className="bg-[#164E20]">Completed</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

const emptyForm = {
  vehicle: '',
  driver: '',
  origin: '',
  destination: '',
  departure_date: '',
  notes: '',
}

export default function TripsPage() {
  const { addToast } = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const params = useMemo(() => {
    const p: Record<string, any> = { page, page_size: PAGE_SIZE }
    if (search) p.search = search
    return p
  }, [page, search])

  const { data, isLoading } = useApiList<Trip>('trips', 'trips/', params)
  const { data: vehiclesData } = useApiList<Vehicle>('vehicles-select', 'vehicles/', { page_size: 100, status: 'active' })
  const { data: driversData } = useApiList<Driver>('drivers-select', 'drivers/', { page_size: 100, status: 'active' })
  const createMutation = useApiCreate<Trip>('trips/', 'trips')
  const updateMutation = useApiUpdate<Trip>('trips/', 'trips')

  const trips = data?.results ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const vehicles = vehiclesData?.results ?? []
  const drivers = driversData?.results ?? []

  const openCreate = () => {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!form.vehicle || !form.driver || !form.origin || !form.destination) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Vehicle, driver, origin, and destination are required.' })
      return
    }

    createMutation.mutate(
      {
        vehicle: Number(form.vehicle),
        driver: Number(form.driver),
        origin: form.origin,
        destination: form.destination,
        departure_date: form.departure_date || null,
        notes: form.notes,
      },
      {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Trip Planned', message: 'New trip has been created.' })
          setDialogOpen(false)
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create trip.') })
        },
      }
    )
  }

  const handleStatusUpdate = (tripId: number, newStatus: string) => {
    const data: Record<string, any> = { status: newStatus }
    if (newStatus === 'in_transit') {
      data.departure_date = new Date().toISOString()
    }
    if (newStatus === 'completed') {
      data.arrival_date = new Date().toISOString()
    }

    updateMutation.mutate(
      { id: tripId, data },
      {
        onSuccess: () => {
          addToast({ type: 'success', title: 'Trip Updated', message: `Trip status changed to ${newStatus.replace('_', ' ')}.` })
        },
        onError: (error: any) => {
          addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not update trip.') })
        },
      }
    )
  }

  const getVehiclePlate = (trip: Trip) => {
    if (trip.vehicle_plate) return trip.vehicle_plate
    if (trip.vehicle_detail?.plate_number) return trip.vehicle_detail.plate_number
    const found = vehicles.find((v) => v.id === trip.vehicle)
    return found?.plate_number || `Vehicle #${trip.vehicle}`
  }

  const getDriverName = (trip: Trip) => {
    if (trip.driver_name) return trip.driver_name
    if (trip.driver_detail?.name) return trip.driver_detail.name
    const found = drivers.find((d) => d.id === trip.driver)
    return found?.name || `Driver #${trip.driver}`
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Trip Management</h1>
            <p className="text-gray-600 mt-1">Plan and track product transport trips.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Plan Trip
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>All Trips</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search trips..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" />
                <span className="ml-3 text-gray-500">Loading trips...</span>
              </div>
            ) : trips.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <Navigation className="w-12 h-12 mb-3 text-gray-300" />
                <p className="text-lg font-medium">No trips found</p>
                <p className="text-sm mt-1">
                  {search ? 'Try adjusting your search query.' : 'Plan your first trip.'}
                </p>
                {!search && (
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    Plan Trip
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vehicle</TableHead>
                      <TableHead>Driver</TableHead>
                      <TableHead>Route</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Departure</TableHead>
                      <TableHead>Arrival</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {trips.map((trip) => (
                      <TableRow key={trip.id}>
                        <TableCell className="font-medium">{getVehiclePlate(trip)}</TableCell>
                        <TableCell>{getDriverName(trip)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm">
                            <span>{trip.origin}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                            <span>{trip.destination}</span>
                          </div>
                        </TableCell>
                        <TableCell>{statusBadge(trip.status)}</TableCell>
                        <TableCell>{trip.departure_date ? formatDate(trip.departure_date) : '-'}</TableCell>
                        <TableCell>{trip.arrival_date ? formatDate(trip.arrival_date) : '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {trip.status === 'planned' && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-blue-400 text-blue-700 hover:bg-blue-50"
                                onClick={() => handleStatusUpdate(trip.id, 'in_transit')}
                              >
                                <Play className="w-3.5 h-3.5 mr-1" />
                                Start
                              </Button>
                            )}
                            {trip.status === 'in_transit' && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-green-500 text-green-700 hover:bg-green-50"
                                onClick={() => handleStatusUpdate(trip.id, 'delivered')}
                              >
                                <MapPin className="w-3.5 h-3.5 mr-1" />
                                Delivered
                              </Button>
                            )}
                            {trip.status === 'delivered' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleStatusUpdate(trip.id, 'completed')}
                              >
                                <CheckCircle className="w-3.5 h-3.5 mr-1" />
                                Complete
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  className="mt-4"
                />
              </>
            )}
          </CardContent>
        </Card>

        {/* Create Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Plan New Trip</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-2 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vehicle <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.vehicle} onValueChange={(val) => setForm({ ...form, vehicle: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select vehicle" />
                      <SelectContent>
                        {vehicles.map((v) => (
                          <SelectItem key={v.id} value={String(v.id)}>
                            {v.plate_number} ({v.vehicle_type})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Driver <span className="text-red-500">*</span>
                  </label>
                  <Select value={form.driver} onValueChange={(val) => setForm({ ...form, driver: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select driver" />
                      <SelectContent>
                        {drivers.map((d) => (
                          <SelectItem key={d.id} value={String(d.id)}>
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Origin <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={form.origin}
                    onChange={(e) => setForm({ ...form, origin: e.target.value })}
                    placeholder="Departure location"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Destination <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={form.destination}
                    onChange={(e) => setForm({ ...form, destination: e.target.value })}
                    placeholder="Delivery location"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Departure Date</label>
                <Input
                  type="datetime-local"
                  value={form.departure_date}
                  onChange={(e) => setForm({ ...form, departure_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Additional trip notes..."
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} loading={createMutation.isPending}>
                Create Trip
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
