'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Checkbox } from '@/components/ui/Checkbox'
import { ChevronLeft, ChevronRight, Check, Plus, Trash2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { toast } from 'sonner'

interface Tank {
  id: string
  tankNumber: string
  capacity: string
  minLevel: string
}

interface Pump {
  id: string
  pumpNumber: string
  nozzleCount: number
  connectedTanks: string[] // Tank IDs
}

interface FuelConfig {
  fuelType: string
  enabled: boolean
  tanks: Tank[]
  pumps: Pump[]
}

interface StationFormData {
  // Step 1: Basic Info
  businessUnitName: string
  stationCode: string
  stationType: 'retail' | 'mega'
  locationCoordinates: string
  managerName: string
  managerPhone: string

  // Step 2-3: Fuel configurations
  fuelConfigs: Record<string, FuelConfig>
}

const FUEL_TYPES = [
  { code: 'PMS', name: 'Premium Motor Spirit (Petrol)', defaultCapacity: '50000', defaultMinLevel: '5000' },
  { code: 'AGO', name: 'Automotive Gas Oil (Diesel)', defaultCapacity: '50000', defaultMinLevel: '5000' },
  { code: 'LPG', name: 'Liquified Petroleum Gas', defaultCapacity: '20000', defaultMinLevel: '2000' },
  { code: 'DPK', name: 'Dual Purpose Kerosene', defaultCapacity: '30000', defaultMinLevel: '3000' },
]

const STEPS = [
  { number: 1, title: 'Basic Information', description: 'Station details' },
  { number: 2, title: 'Fuel Types & Tanks', description: 'Configure tanks for each fuel' },
  { number: 3, title: 'Pumps Configuration', description: 'Add pumps and connect to tanks' },
  { number: 4, title: 'Review & Submit', description: 'Verify all information' },
]

interface StationWizardProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: StationFormData) => Promise<void>
  isSubmitting?: boolean
  editMode?: boolean
  initialData?: Partial<StationFormData>
  stationId?: number
}

export function StationWizard({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
  editMode = false,
  initialData,
  stationId
}: StationWizardProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState<StationFormData>({
    businessUnitName: initialData?.businessUnitName || '',
    stationCode: initialData?.stationCode || '',
    stationType: initialData?.stationType || 'retail',
    locationCoordinates: initialData?.locationCoordinates || '',
    managerName: initialData?.managerName || '',
    managerPhone: initialData?.managerPhone || '',
    fuelConfigs: initialData?.fuelConfigs || FUEL_TYPES.reduce((acc, fuel) => ({
      ...acc,
      [fuel.code]: {
        fuelType: fuel.code,
        enabled: false,
        tanks: [],
        pumps: [],
      }
    }), {} as Record<string, FuelConfig>)
  })

  // Reset form data when dialog opens with new initialData
  useEffect(() => {
    if (open) {
      setCurrentStep(1)
      setFormData({
        businessUnitName: initialData?.businessUnitName || '',
        stationCode: initialData?.stationCode || '',
        stationType: initialData?.stationType || 'retail',
        locationCoordinates: initialData?.locationCoordinates || '',
        managerName: initialData?.managerName || '',
        managerPhone: initialData?.managerPhone || '',
        fuelConfigs: initialData?.fuelConfigs || FUEL_TYPES.reduce((acc, fuel) => ({
          ...acc,
          [fuel.code]: {
            fuelType: fuel.code,
            enabled: false,
            tanks: [],
            pumps: [],
          }
        }), {} as Record<string, FuelConfig>)
      })
    }
  }, [open, initialData])

  const updateFormData = (updates: Partial<StationFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }))
  }

  const updateFuelConfig = (fuelCode: string, updates: Partial<FuelConfig>) => {
    setFormData(prev => ({
      ...prev,
      fuelConfigs: {
        ...prev.fuelConfigs,
        [fuelCode]: {
          ...prev.fuelConfigs[fuelCode],
          ...updates,
        }
      }
    }))
  }

  const toggleFuelType = (fuelCode: string, enabled: boolean) => {
    updateFuelConfig(fuelCode, { enabled })
  }

  const addTank = (fuelCode: string) => {
    const fuel = FUEL_TYPES.find(f => f.code === fuelCode)!
    const config = formData.fuelConfigs[fuelCode]
    const newTank: Tank = {
      id: `${fuelCode}-tank-${Date.now()}`,
      tankNumber: `${fuelCode}-T${(config.tanks.length + 1).toString().padStart(2, '0')}`,
      capacity: fuel.defaultCapacity,
      minLevel: fuel.defaultMinLevel,
    }
    updateFuelConfig(fuelCode, {
      tanks: [...config.tanks, newTank]
    })
  }

  const removeTank = (fuelCode: string, tankId: string) => {
    const config = formData.fuelConfigs[fuelCode]
    // Remove tank
    const updatedTanks = config.tanks.filter(t => t.id !== tankId)
    // Remove tank connections from pumps
    const updatedPumps = config.pumps.map(pump => ({
      ...pump,
      connectedTanks: pump.connectedTanks.filter(id => id !== tankId)
    }))
    updateFuelConfig(fuelCode, {
      tanks: updatedTanks,
      pumps: updatedPumps,
    })
  }

  const updateTank = (fuelCode: string, tankId: string, updates: Partial<Tank>) => {
    const config = formData.fuelConfigs[fuelCode]
    updateFuelConfig(fuelCode, {
      tanks: config.tanks.map(t => t.id === tankId ? { ...t, ...updates } : t)
    })
  }

  const addPump = (fuelCode: string) => {
    const config = formData.fuelConfigs[fuelCode]
    const newPump: Pump = {
      id: `${fuelCode}-pump-${Date.now()}`,
      pumpNumber: `${fuelCode}-P${(config.pumps.length + 1).toString().padStart(2, '0')}`,
      nozzleCount: 2,
      connectedTanks: [],
    }
    updateFuelConfig(fuelCode, {
      pumps: [...config.pumps, newPump]
    })
  }

  const removePump = (fuelCode: string, pumpId: string) => {
    const config = formData.fuelConfigs[fuelCode]
    updateFuelConfig(fuelCode, {
      pumps: config.pumps.filter(p => p.id !== pumpId)
    })
  }

  const updatePump = (fuelCode: string, pumpId: string, updates: Partial<Pump>) => {
    const config = formData.fuelConfigs[fuelCode]
    updateFuelConfig(fuelCode, {
      pumps: config.pumps.map(p => p.id === pumpId ? { ...p, ...updates } : p)
    })
  }

  const toggleTankConnection = (fuelCode: string, pumpId: string, tankId: string) => {
    const config = formData.fuelConfigs[fuelCode]
    const pump = config.pumps.find(p => p.id === pumpId)!
    const isConnected = pump.connectedTanks.includes(tankId)

    updatePump(fuelCode, pumpId, {
      connectedTanks: isConnected
        ? pump.connectedTanks.filter(id => id !== tankId)
        : [...pump.connectedTanks, tankId]
    })
  }

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        if (!formData.businessUnitName.trim()) {
          toast.error('Business unit name is required')
          return false
        }
        if (!formData.stationCode.trim()) {
          toast.error('Station code is required')
          return false
        }
        if (!formData.managerName.trim()) {
          toast.error('Manager name is required')
          return false
        }
        return true

      case 2:
        const enabledFuels = Object.values(formData.fuelConfigs).filter(c => c.enabled)
        if (enabledFuels.length === 0) {
          toast.error('Please select at least one fuel type')
          return false
        }
        for (const config of enabledFuels) {
          if (config.tanks.length === 0) {
            toast.error(`Please add at least one tank for ${config.fuelType}`)
            return false
          }
          for (const tank of config.tanks) {
            if (!tank.tankNumber.trim()) {
              toast.error('All tanks must have a tank number')
              return false
            }
            if (!tank.capacity || parseFloat(tank.capacity) <= 0) {
              toast.error('All tanks must have a valid capacity')
              return false
            }
          }
        }
        return true

      case 3:
        const configsWithTanks = Object.values(formData.fuelConfigs).filter(c => c.enabled)
        for (const config of configsWithTanks) {
          if (config.pumps.length === 0) {
            toast.error(`Please add at least one pump for ${config.fuelType}`)
            return false
          }
          for (const pump of config.pumps) {
            if (!pump.pumpNumber.trim()) {
              toast.error('All pumps must have a pump number')
              return false
            }
            if (pump.connectedTanks.length === 0) {
              toast.error(`Pump ${pump.pumpNumber} must be connected to at least one tank`)
              return false
            }
          }
        }
        return true

      default:
        return true
    }
  }

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length))
    }
  }

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1))
  }

  const handleSubmit = async () => {
    if (validateStep(3)) {
      await onSubmit(formData)
    }
  }

  const resetForm = () => {
    setCurrentStep(1)
    setFormData({
      businessUnitName: '',
      stationCode: '',
      stationType: 'retail',
      locationCoordinates: '',
      managerName: '',
      managerPhone: '',
      fuelConfigs: FUEL_TYPES.reduce((acc, fuel) => ({
        ...acc,
        [fuel.code]: {
          fuelType: fuel.code,
          enabled: false,
          tanks: [],
          pumps: [],
        }
      }), {} as Record<string, FuelConfig>)
    })
  }

  return (
    <Dialog open={open} onOpenChange={(newOpen) => {
      onOpenChange(newOpen)
      if (!newOpen) resetForm()
    }}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editMode ? 'Edit Filling Station' : 'Create New Filling Station'}</DialogTitle>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="flex items-center justify-between mb-6">
          {STEPS.map((step, index) => (
            <div key={step.number} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                  currentStep > step.number
                    ? 'bg-green-500 border-green-500 text-white'
                    : currentStep === step.number
                    ? 'border-blue-500 text-blue-500'
                    : 'border-gray-300 text-gray-300'
                }`}>
                  {currentStep > step.number ? <Check className="w-5 h-5" /> : step.number}
                </div>
                <div className="text-xs mt-1 text-center">
                  <div className="font-medium">{step.title}</div>
                  <div className="text-gray-500">{step.description}</div>
                </div>
              </div>
              {index < STEPS.length - 1 && (
                <div className={`h-0.5 flex-1 ${
                  currentStep > step.number ? 'bg-green-500' : 'bg-gray-300'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="min-h-[400px]">
          {/* Step 1: Basic Information */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="businessUnitName">Business Unit Name *</Label>
                  <Input
                    id="businessUnitName"
                    value={formData.businessUnitName}
                    onChange={(e) => updateFormData({ businessUnitName: e.target.value })}
                    placeholder="e.g., Bayscom Ikeja Station"
                  />
                </div>
                <div>
                  <Label htmlFor="stationCode">Station Code *</Label>
                  <Input
                    id="stationCode"
                    value={formData.stationCode}
                    onChange={(e) => updateFormData({ stationCode: e.target.value.toUpperCase() })}
                    placeholder="e.g., BCM-IKJ-001"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="stationType">Station Type</Label>
                  <Select
                    value={formData.stationType}
                    onValueChange={(value) => updateFormData({ stationType: value as 'retail' | 'mega' })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="retail">Retail</SelectItem>
                      <SelectItem value="mega">Mega</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="locationCoordinates">Location Coordinates</Label>
                  <Input
                    id="locationCoordinates"
                    value={formData.locationCoordinates}
                    onChange={(e) => updateFormData({ locationCoordinates: e.target.value })}
                    placeholder="e.g., 6.5244, 3.3792"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="managerName">Manager Name *</Label>
                  <Input
                    id="managerName"
                    value={formData.managerName}
                    onChange={(e) => updateFormData({ managerName: e.target.value })}
                    placeholder="e.g., John Doe"
                  />
                </div>
                <div>
                  <Label htmlFor="managerPhone">Manager Phone</Label>
                  <Input
                    id="managerPhone"
                    value={formData.managerPhone}
                    onChange={(e) => updateFormData({ managerPhone: e.target.value })}
                    placeholder="e.g., +234 800 000 0000"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Fuel Types & Tanks */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 mb-4">
                Select the fuel types available at this station and configure tanks for each type.
              </p>
              {FUEL_TYPES.map((fuel) => {
                const config = formData.fuelConfigs[fuel.code]
                return (
                  <Card key={fuel.code}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            checked={config.enabled}
                            onCheckedChange={(checked) => toggleFuelType(fuel.code, checked as boolean)}
                          />
                          <div>
                            <CardTitle className="text-base">{fuel.name}</CardTitle>
                            <CardDescription>{fuel.code}</CardDescription>
                          </div>
                        </div>
                        {config.enabled && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => addTank(fuel.code)}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Tank
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    {config.enabled && (
                      <CardContent>
                        {config.tanks.length === 0 ? (
                          <p className="text-sm text-gray-500">No tanks configured. Click "Add Tank" to add one.</p>
                        ) : (
                          <div className="space-y-3">
                            {config.tanks.map((tank) => (
                              <div key={tank.id} className="flex items-center gap-3 p-3 border rounded-lg">
                                <div className="flex-1 grid grid-cols-3 gap-3">
                                  <div>
                                    <Label className="text-xs">Tank Number</Label>
                                    <Input
                                      value={tank.tankNumber}
                                      onChange={(e) => updateTank(fuel.code, tank.id, { tankNumber: e.target.value })}
                                      placeholder="e.g., PMS-T01"
                                    />
                                  </div>
                                  <div>
                                    <Label className="text-xs">Capacity (L or kg)</Label>
                                    <Input
                                      type="number"
                                      value={tank.capacity}
                                      onChange={(e) => updateTank(fuel.code, tank.id, { capacity: e.target.value })}
                                      placeholder="50000"
                                    />
                                  </div>
                                  <div>
                                    <Label className="text-xs">Min level (L or kg)</Label>
                                    <Input
                                      type="number"
                                      value={tank.minLevel}
                                      onChange={(e) => updateTank(fuel.code, tank.id, { minLevel: e.target.value })}
                                      placeholder="5000"
                                    />
                                  </div>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeTank(fuel.code, tank.id)}
                                  className="text-red-500 hover:text-red-700"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    )}
                  </Card>
                )
              })}
            </div>
          )}

          {/* Step 3: Pumps Configuration */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 mb-4">
                Configure pumps for each fuel type and connect them to the appropriate tanks.
              </p>
              {Object.entries(formData.fuelConfigs)
                .filter(([_, config]) => config.enabled)
                .map(([fuelCode, config]) => {
                  const fuel = FUEL_TYPES.find(f => f.code === fuelCode)!
                  return (
                    <Card key={fuelCode}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="text-base">{fuel.name}</CardTitle>
                            <CardDescription>{config.tanks.length} tank(s) configured</CardDescription>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => addPump(fuelCode)}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Pump
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        {config.pumps.length === 0 ? (
                          <p className="text-sm text-gray-500">No pumps configured. Click "Add Pump" to add one.</p>
                        ) : (
                          <div className="space-y-3">
                            {config.pumps.map((pump) => (
                              <div key={pump.id} className="p-3 border rounded-lg">
                                <div className="flex items-start gap-3 mb-3">
                                  <div className="flex-1 grid grid-cols-2 gap-3">
                                    <div>
                                      <Label className="text-xs">Pump Number</Label>
                                      <Input
                                        value={pump.pumpNumber}
                                        onChange={(e) => updatePump(fuelCode, pump.id, { pumpNumber: e.target.value })}
                                        placeholder="e.g., PMS-P01"
                                      />
                                    </div>
                                    <div>
                                      <Label className="text-xs">Number of Nozzles</Label>
                                      <Input
                                        type="number"
                                        min="1"
                                        max="8"
                                        value={pump.nozzleCount}
                                        onChange={(e) => updatePump(fuelCode, pump.id, { nozzleCount: parseInt(e.target.value) || 2 })}
                                      />
                                    </div>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removePump(fuelCode, pump.id)}
                                    className="text-red-500 hover:text-red-700"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                                <div>
                                  <Label className="text-xs mb-2 block">Connected Tanks</Label>
                                  <div className="flex flex-wrap gap-2">
                                    {config.tanks.map((tank) => (
                                      <label
                                        key={tank.id}
                                        className={`flex items-center px-3 py-2 border rounded cursor-pointer ${
                                          pump.connectedTanks.includes(tank.id)
                                            ? 'bg-blue-50 border-blue-500'
                                            : 'border-gray-300 hover:border-gray-400'
                                        }`}
                                      >
                                        <Checkbox
                                          checked={pump.connectedTanks.includes(tank.id)}
                                          onCheckedChange={() => toggleTankConnection(fuelCode, pump.id, tank.id)}
                                        />
                                        <span className="ml-2 text-sm">{tank.tankNumber}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
            </div>
          )}

          {/* Step 4: Review & Submit */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Station Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Business Unit:</span> {formData.businessUnitName}
                    </div>
                    <div>
                      <span className="font-medium">Station Code:</span> {formData.stationCode}
                    </div>
                    <div>
                      <span className="font-medium">Type:</span> {formData.stationType}
                    </div>
                    <div>
                      <span className="font-medium">Manager:</span> {formData.managerName}
                    </div>
                    {formData.managerPhone && (
                      <div>
                        <span className="font-medium">Manager Phone:</span> {formData.managerPhone}
                      </div>
                    )}
                    {formData.locationCoordinates && (
                      <div>
                        <span className="font-medium">Location:</span> {formData.locationCoordinates}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {Object.entries(formData.fuelConfigs)
                .filter(([_, config]) => config.enabled)
                .map(([fuelCode, config]) => {
                  const fuel = FUEL_TYPES.find(f => f.code === fuelCode)!
                  return (
                    <Card key={fuelCode}>
                      <CardHeader>
                        <CardTitle className="text-base">{fuel.name} ({fuelCode})</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div>
                          <h4 className="font-medium text-sm mb-2">Tanks ({config.tanks.length})</h4>
                          <div className="space-y-1">
                            {config.tanks.map((tank) => (
                              <div key={tank.id} className="text-sm p-2 bg-gray-50 rounded">
                                <span className="font-medium">{tank.tankNumber}</span> -
                                Capacity: {tank.capacity}L/Kg, Min Level: {tank.minLevel}L/Kg
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="font-medium text-sm mb-2">Pumps ({config.pumps.length})</h4>
                          <div className="space-y-1">
                            {config.pumps.map((pump) => (
                              <div key={pump.id} className="text-sm p-2 bg-gray-50 rounded">
                                <span className="font-medium">{pump.pumpNumber}</span> -
                                {pump.nozzleCount} nozzle(s), Connected to: {
                                  pump.connectedTanks.map(tankId => {
                                    const tank = config.tanks.find(t => t.id === tankId)
                                    return tank?.tankNumber
                                  }).join(', ')
                                }
                              </div>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={prevStep}
            disabled={currentStep === 1}
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>

          {currentStep < STEPS.length ? (
            <Button type="button" onClick={nextStep}>
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button type="button" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? (editMode ? 'Updating Station...' : 'Creating Station...') : (editMode ? 'Update Station' : 'Create Station')}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
