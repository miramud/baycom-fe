// Mock filling stations for development and testing

export interface FillingStation {
  id: number
  name: string
  code: string
  location?: string
  products: string[] // ['PMS', 'AGO', 'LPG', 'DPK']
  is_active: boolean
}

export const mockFillingStations: FillingStation[] = [
  {
    id: 1,
    name: 'Ikeja Main Station',
    code: 'IKJ001',
    location: 'Ikeja, Lagos',
    products: ['PMS', 'AGO', 'LPG', 'DPK'],
    is_active: true,
  },
  {
    id: 2,
    name: 'Victoria Island Express',
    code: 'VI002',
    location: 'Victoria Island, Lagos',
    products: ['PMS', 'AGO', 'DPK'],
    is_active: true,
  },
  {
    id: 3,
    name: 'Lekki Gas Point',
    code: 'LKK003',
    location: 'Lekki Phase 1, Lagos',
    products: ['LPG'],
    is_active: true,
  },
  {
    id: 4,
    name: 'Ikoyi Premium Station',
    code: 'IKY004',
    location: 'Ikoyi, Lagos',
    products: ['PMS', 'AGO'],
    is_active: true,
  },
  {
    id: 5,
    name: 'Surulere Central',
    code: 'SRL005',
    location: 'Surulere, Lagos',
    products: ['PMS', 'LPG', 'DPK'],
    is_active: true,
  },
]
