'use client'
import { ReceiptButton } from '@/components/finance/ReceiptButton'
import { InvoiceButton } from '@/components/finance/InvoiceButton'

import { useOperationParams } from '@/hooks/useOperationParams'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { Pagination } from '@/components/ui/Pagination'
import { CustomerSelect, type CustomerOption } from '@/components/ui/CustomerSelect'
import { DepotSelect, type DepotOption } from '@/components/ui/DepotSelect'
import { BatchSelect, type BatchOption } from '@/components/ui/BatchSelect'
import { VehicleSelect, type VehicleOption } from '@/components/ui/VehicleSelect'
import { ImportDialog } from '@/components/ui/ImportDialog'
import { useApiList } from '@/hooks/useApiQuery'
import { useAuthStore } from '@/store/authStore'
import api from '@/lib/api-client'
import { fetchAllAsPage } from '@/lib/fetchAllPages'
import { formatCurrency, formatDate, todayISO } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/errorUtils'
import { BELOW_COST_CODE, errorCode } from '@/lib/dealer-price-api'
import { DealerPriceHint } from '@/components/dealer-prices/DealerPriceHint'
import Link from 'next/link'
import {
  Plus,
  Loader2,
  Fuel,
  Flame,
  Droplets,
  Truck,
  Package,
  CheckCircle,
  Calendar,
  Trash2,
  Users,
  AlertTriangle,
  ClipboardCheck,
  Pencil,
  Check,
  X,
  Warehouse,
} from 'lucide-react'

// ── Config ───────────────────────────────────────────────────────────────────

const PRODUCT_LABELS: Record<string, string> = {
  ago: 'AGO (Automotive Gas Oil)',
  pms: 'PMS (Premium Motor Spirit)',
  dpk: 'DPK (Dual Purpose Kerosene)',
  lpg: 'LPG (Liquefied Petroleum Gas)',
  lubricant: 'Lubricant',
}

const PRODUCT_SHORT: Record<string, string> = {
  ago: 'AGO', pms: 'PMS', dpk: 'DPK', lpg: 'LPG', lubricant: 'Lubricant',
}

const PRODUCT_ICONS: Record<string, typeof Fuel> = {
  ago: Fuel, pms: Fuel, dpk: Flame, lpg: Flame, lubricant: Droplets,
}

const PRODUCT_UNITS: Record<string, string> = {
  ago: 'Litres', pms: 'Litres', dpk: 'Litres', lpg: 'kg', lubricant: 'Litres',
}

const TYPE_LABELS: Record<string, string> = { peddling: 'Peddling', trading: 'Trading' }

// ── Types ────────────────────────────────────────────────────────────────────

interface SimpleBatchOption {
  id: number
  title: string
}

interface SaleEntryItem {
  id: number
  customer_name: string
  quantity: number
  unit_price: number
  total: number
  amount_paid: number
  balance: number
  payment_status: 'paid' | 'partial' | 'unpaid'
  customer: number | null
  depot: number | null
  depot_name: string | null
  batch: number | null
  batch_number: string | null
  created_at: string
  sale_type?: 'customer' | 'internal_use' | 'inter_unit'
  list_unit_price?: number | null
  waybill_quantity?: number | null
}

interface DailyActivityRecord {
  /** A station's accessories sold that day (cash, banked with the day). */
  accessory_sales?: string
  id: number
  activity_type: string
  date: string
  opening_stock: number
  waybill_quantity: number
  transit_loss?: number
  quantity_sold: number
  transfer_out_quantity?: number
  closing_stock: number
  unit_price: number
  revenue: number
  vehicles_used: number
  physical_closing_stock: number | null
  shortage: number
  /** That day's own loss (+) or gain (−) since the previous count (the STOCK sheet's DAILY OVERAGE) */
  day_shortage?: string | null
  /** Book against count since the month opened from last month's count (the sheet's DIFF) */
  month_shortage?: string | null
  customers_served: number
  sale_entries: SaleEntryItem[]
}

interface OpeningStockResponse {
  available_stock: string
  yesterday_closing: number | null
  yesterday_date: string | null
  last_count?: { date: string; counted: number; book: number; gap: number } | null
  today_receipts: number
  opening_stock: number
  today_waybill: string
  has_today_record: boolean
  today_activity: DailyActivityRecord | null
  date: string
  business_unit_id: number | null
  business_unit_name: string | null
  product_id: number | null
  product_name: string | null
}

// ── Page Component ───────────────────────────────────────────────────────────

export default function OperationsActivityPage() {
  const { type, activity, activityType, basePath, station } = useOperationParams()
  // A filling station sells only through its pumps (walk-in customers): no typed sales
  const pumpSales = station?.station_type === 'retail'

  const queryClient = useQueryClient()
  const { addToast } = useToast()

  // State
  const [openingData, setOpeningData] = useState<OpeningStockResponse | null>(null)
  const [todayActivity, setTodayActivity] = useState<DailyActivityRecord | null>(null)
  const [openingLoading, setOpeningLoading] = useState(true)
  const [showOpeningPopup, setShowOpeningPopup] = useState(false)

  // Add entry form
  const [entryCustomer, setEntryCustomer] = useState('')
  const [entryQuantity, setEntryQuantity] = useState('')
  const [entryPrice, setEntryPrice] = useState('')
  const [entryAmountPaid, setEntryAmountPaid] = useState('')
  // Most peddling sales are paid on the spot (the PAYMENT RECORD's PAID): a sale is paid
  // in full unless marked credit, or part-paid with the amount received. A trading load is
  // paid for later by transfer (the trading report's PAYMENT DATE), so it starts as credit.
  const defaultPayMode: 'paid' | 'credit' = type === 'trading' ? 'credit' : 'paid'
  const [payMode, setPayMode] = useState<'paid' | 'credit' | 'part'>(defaultPayMode)
  const qtyRef = useRef<HTMLInputElement>(null)
  useEffect(() => { setPayMode(defaultPayMode) }, [defaultPayMode])
  const { user } = useAuthStore()
  const managesStock = ['admin', 'coo', 'managing_director', 'accountant'].includes((user as any)?.role) || !!(user as any)?.is_superuser
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null)
  // LPG Trading: a price below FIFO cost needs a reason (dealer price list, Phase 5)
  const [belowCostReason, setBelowCostReason] = useState('')
  const [addingEntry, setAddingEntry] = useState(false)
  const [removingId, setRemovingId] = useState<number | null>(null)

  // Depot & batch (trading only)
  const [entryDepot, setEntryDepot] = useState('')
  const [selectedDepotId, setSelectedDepotId] = useState<number | null>(null)
  const [entryBatch, setEntryBatch] = useState('')
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null)
  const [entryWaybill, setEntryWaybill] = useState('')
  // Truck (all activity types)
  const [entryVehicle, setEntryVehicle] = useState('')
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null)
  // Sale date — defaults to today; set a past date to back-fill an earlier day
  const [entryDate, setEntryDate] = useState(todayISO())
  const isTrading = type === 'trading'

  // History pagination
  const [historyPage, setHistoryPage] = useState(1)
  const HISTORY_PAGE_SIZE = 15

  // Close day dialog
  const [showCloseDay, setShowCloseDay] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [physicalStock, setPhysicalStock] = useState('')
  const [closingDay, setClosingDay] = useState(false)

  // Opening stock dialog
  const [showOpeningStock, setShowOpeningStock] = useState(false)
  const [openingStockQty, setOpeningStockQty] = useState('')
  const [openingStockDate, setOpeningStockDate] = useState('')
  const [settingOpeningStock, setSettingOpeningStock] = useState(false)

  const productLabel = PRODUCT_LABELS[activity] || activity
  const productShort = PRODUCT_SHORT[activity] || activity
  const typeLabel = TYPE_LABELS[type] || type
  const unit = PRODUCT_UNITS[activity] || 'Units'
  const ProductIcon = PRODUCT_ICONS[activity] || Fuel
  const pageTitle = `${productShort} ${typeLabel}`
  const accent = type === 'peddling' ? '#D6892E' : '#780E20'

  // Map operation type to customer_type
  const customerType = type === 'peddling' ? 'peddling' : type === 'trading' ? 'trading' : 'peddling'

  // Fetch customers for this operation type — every page, so the picker is complete
  const customerParams = useMemo(() => ({ customer_type: customerType, is_active: true }), [customerType])
  const { data: customersData, refetch: refetchCustomers } = useQuery({
    queryKey: [`customers-${customerType}`, 'all', customerParams],
    queryFn: () => fetchAllAsPage<CustomerOption>('customers/', customerParams),
  })
  const customers = customersData?.results ?? []

  // Fetch depots (trading only)
  const { data: depotsData, refetch: refetchDepots } = useQuery({
    queryKey: ['depots', 'all', { is_active: true }],
    queryFn: () => fetchAllAsPage<DepotOption>('depots/', { is_active: true }),
  })
  const depots = depotsData?.results ?? []

  const handleCreateDepot = async (name: string): Promise<DepotOption | null> => {
    try {
      const newDepot = await api.post<DepotOption>('depots/', { name })
      addToast({ type: 'success', title: 'Depot Added', message: `${name} has been added.` })
      refetchDepots()
      return newDepot as any
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create depot.') })
      return null
    }
  }

  // Fetch batches (trading only)
  const { data: batchesData, refetch: refetchBatches } = useQuery({
    queryKey: ['batches', 'all', { is_active: true }],
    queryFn: () => fetchAllAsPage<SimpleBatchOption>('batches/', { is_active: true }),
  })
  const batches = batchesData?.results ?? []

  // Fetch trucks (vehicles) — this activity + general + unassigned. The API's
  // `activity` filter is an exact match (no OR / null), so read every active
  // vehicle and narrow here.
  const { data: vehiclesData, refetch: refetchVehicles } = useQuery({
    queryKey: [`vehicles-${activityType}`, 'all', { is_active: true }],
    queryFn: () => fetchAllAsPage<VehicleOption>('logistics/vehicles/', { is_active: true }),
  })
  // A peddler sells off its own trucks: only those, and the truck is required on each sale
  const isPeddlingSale = activityType.endsWith('_peddling')
  const vehicles = (vehiclesData?.results ?? []).filter(
    v => isPeddlingSale ? v.activity === activityType
      : (!v.activity || v.activity === activityType || v.activity === 'general'),
  )
  const onlyTruck = isPeddlingSale && vehicles.length === 1 ? vehicles[0] : null
  // The unit's only truck, else the truck used last time on this device
  const truckKey = `last-truck:${activityType}`
  useEffect(() => {
    if (selectedVehicleId) return
    const remembered = Number(typeof window !== 'undefined' ? localStorage.getItem(truckKey) : 0)
    const pick = onlyTruck ?? vehicles.find(v => v.id === remembered)
    if (pick) {
      setEntryVehicle(pick.plate_number)
      setSelectedVehicleId(pick.id)
    }
  }, [onlyTruck, selectedVehicleId, vehicles.length])  // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreateVehicle = async (plate: string): Promise<VehicleOption | null> => {
    try {
      const newVehicle = await api.post<VehicleOption>('logistics/vehicles/', {
        plate_number: plate,
        vehicle_type: 'Truck',
        capacity: 0,
        activity: activityType,
        status: 'active',
      })
      addToast({ type: 'success', title: 'Truck Added', message: `${plate} has been added.` })
      refetchVehicles()
      return newVehicle as any
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create truck.') })
      return null
    }
  }

  const handleCreateBatch = async (title: string): Promise<BatchOption | null> => {
    try {
      const newBatch = await api.post<BatchOption>('batches/', { title })
      addToast({ type: 'success', title: 'Batch Added', message: `${title} has been added.` })
      refetchBatches()
      return newBatch as any
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create batch.') })
      return null
    }
  }

  const handleCreateCustomer = async (name: string): Promise<CustomerOption | null> => {
    try {
      const newCustomer = await api.post<CustomerOption>('customers/', {
        name,
        customer_type: customerType,
        phone: '',
        activity_type: activityType, // the customer belongs to this unit
      })
      addToast({ type: 'success', title: 'Customer Added', message: `${name} has been added.` })
      refetchCustomers()
      return newCustomer as any
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not create customer.') })
      return null
    }
  }

  // Fetch history list — paged on the server
  useEffect(() => { setHistoryPage(1) }, [activityType])
  const listParams = useMemo(() => ({
    activity_type: activityType,
    page: historyPage,
    page_size: HISTORY_PAGE_SIZE,
    ordering: '-date',
  }), [activityType, historyPage])

  const { data, isLoading: historyLoading, refetch: refetchHistoryPage } = useApiList<DailyActivityRecord>(
    `daily-activities-${activityType}`,
    'sales/daily-activities/',
    listParams,
  )
  const historyEntries = data?.results ?? []
  const historyTotalCount = data?.count ?? 0
  const historyTotalPages = Math.ceil(historyTotalCount / HISTORY_PAGE_SIZE)

  // All-time totals for the summary header come with the page (``totals``
  // covers every day that matches, not just the 15 shown).
  const historyTotals = (data as any)?.totals as { revenue: number; quantity_sold: number } | undefined
  const refetchHistory = () => { refetchHistoryPage() }

  // Fetch opening stock + today's activity
  const fetchToday = async (showPopup = false) => {
    setOpeningLoading(true)
    try {
      const res = await api.get<OpeningStockResponse>('sales/daily-activities/opening-stock/', {
        activity_type: activityType,
      })
      setOpeningData(res as any)
      setTodayActivity((res as any).today_activity || null)
      // once a day per business: the day's opening, not a pop-up on every visit
      if (showPopup) {
        const seenKey = `opening-seen:${activityType}:${new Date().toISOString().slice(0, 10)}`
        if (!localStorage.getItem(seenKey)) {
          localStorage.setItem(seenKey, '1')
          setShowOpeningPopup(true)
        }
      }
    } catch {
      // Non-critical
    } finally {
      setOpeningLoading(false)
    }
  }

  useEffect(() => { fetchToday(!isTrading) }, [activityType])

  const formatNum = (n: number) => new Intl.NumberFormat('en-NG').format(n)
  const todayStr = todayISO()
  const isBackdated = entryDate !== todayStr
  const isToday = (date: string) => date === todayStr
  const availableStock = Number(openingData?.available_stock || 0)

  // Today's entries
  const todayEntries = todayActivity?.sale_entries ?? []
  const todayRevenue = todayActivity?.revenue || 0
  const todaySold = todayActivity?.quantity_sold || 0
  // Distinct customers: one buyer taking two loads is still one customer served
  const todayCustomers = new Set(todayEntries.map((e) => e.customer ?? e.customer_name)).size

  // Summary from history
  const totalRevenue = historyTotals?.revenue ?? 0
  const totalSold = historyTotals?.quantity_sold ?? 0

  // ── Add sale entry ─────────────────────────────────────────────────────────

  const saleTotal = (Number(entryQuantity) || 0) * (Number(entryPrice) || 0)
  const amountPaidFor = () =>
    payMode === 'paid' ? saleTotal.toFixed(2) : payMode === 'credit' ? '0' : (entryAmountPaid || '0')

  // A customer's usual price: what they paid last time in this unit
  const fillLastPrice = async (customerId: number) => {
    try {
      const r = await api.get<{ unit_price: string | null }>('sales/daily-activities/last-price/', {
        activity_type: activityType, customer_id: customerId,
      }) as any
      if (r?.unit_price) setEntryPrice(String(Number(r.unit_price)))
    } catch { /* the price is typed instead */ }
  }

  const handleAddEntry = async () => {
    if (!entryCustomer.trim()) {
      addToast({ type: 'error', title: 'Required', message: 'Enter customer name.' })
      return
    }
    if (!entryQuantity || !entryPrice) {
      addToast({ type: 'error', title: 'Required', message: 'Enter quantity and price.' })
      return
    }
    if (!entryDate || entryDate > todayStr) {
      addToast({ type: 'error', title: 'Invalid date', message: 'Sale date cannot be empty or in the future.' })
      return
    }
    if (isPeddlingSale && !selectedVehicleId) {
      addToast({ type: 'error', title: 'Required', message: 'Pick the truck that made the sale.' })
      return
    }
    if (payMode === 'part' && !(Number(entryAmountPaid) > 0 && Number(entryAmountPaid) < saleTotal)) {
      addToast({ type: 'error', title: 'Amount paid', message: 'Enter what the customer paid: more than 0 and less than the sale.' })
      return
    }

    setAddingEntry(true)
    try {
      const payload: Record<string, any> = {
        activity_type: activityType,
        customer_name: entryCustomer.trim(),
        customer_id: selectedCustomerId,
        quantity: entryQuantity,
        unit_price: entryPrice,
        amount_paid: amountPaidFor(),
      }
      if (isTrading) {
        if (selectedDepotId) payload.depot_id = selectedDepotId
        if (selectedBatchId) payload.batch_id = selectedBatchId
        if (entryWaybill) payload.waybill_quantity = entryWaybill
      }
      if (selectedVehicleId) payload.vehicle_id = selectedVehicleId
      if (isBackdated) payload.date = entryDate
      if (belowCostReason.trim()) payload.below_cost_reason = belowCostReason.trim()
      const res = await api.post<DailyActivityRecord>('sales/daily-activities/add-entry/', payload)
      // A back-dated entry returns that past day's record — keep today's panel as is
      if (!isBackdated) setTodayActivity(res as any)
      if (selectedVehicleId) localStorage.setItem(truckKey, String(selectedVehicleId))
      setEntryCustomer('')
      setEntryQuantity('')
      setEntryAmountPaid('')
      setPayMode(defaultPayMode)
      setEntryWaybill('')
      setSelectedCustomerId(null)
      setBelowCostReason('')
      // Keep depot — usually same depot for the day
      // Keep price — usually same for the day
      addToast({
        type: 'success',
        title: 'Sale Recorded',
        message: `${entryCustomer.trim()}: ${entryQuantity} ${unit}${payMode === 'credit' ? ', on credit' : payMode === 'part' ? ', part paid' : ', paid'}${isBackdated ? ` on ${formatDate(entryDate)}` : ''}`,
      })
      refetchHistory()
      // Refresh available stock
      fetchToday()
    } catch (error: any) {
      addToast({
        type: 'error',
        title: errorCode(error) === BELOW_COST_CODE ? 'Below cost: reason needed' : 'Failed',
        message: extractErrorMessage(error, 'Could not add sale entry.'),
      })
    } finally {
      setAddingEntry(false)
    }
  }

  // ── Remove sale entry ──────────────────────────────────────────────────────

  const handleRemoveEntry = async (entryId: number) => {
    setRemovingId(entryId)
    try {
      const res = await api.delete<DailyActivityRecord>(`sales/daily-activities/remove-entry/${entryId}/`)
      setTodayActivity(res as any)
      addToast({ type: 'success', title: 'Entry Removed', message: 'Sale entry has been removed.' })
      refetchHistory()
      fetchToday()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not remove entry.') })
    } finally {
      setRemovingId(null)
    }
  }

  // ── Update sale entry (inline edit) ─────────────────────────────────────────

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editCustomer, setEditCustomer] = useState('')
  const [editQty, setEditQty] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [editAmountPaid, setEditAmountPaid] = useState('')
  const [updatingEntry, setUpdatingEntry] = useState(false)

  const startEdit = (entry: SaleEntryItem) => {
    setEditingId(entry.id)
    setEditCustomer(entry.customer_name)
    setEditQty(String(entry.quantity))
    setEditPrice(String(entry.unit_price))
    setEditAmountPaid(String(entry.amount_paid || 0))
  }

  const cancelEdit = () => {
    setEditingId(null)
  }

  const saveEdit = async (belowCostReasonForEdit?: string) => {
    if (!editingId) return
    setUpdatingEntry(true)
    try {
      const res = await api.patch<DailyActivityRecord>(`sales/daily-activities/update-entry/${editingId}/`, {
        customer_name: editCustomer.trim(),
        quantity: editQty,
        unit_price: editPrice,
        amount_paid: editAmountPaid || '0',
        ...(belowCostReasonForEdit ? { below_cost_reason: belowCostReasonForEdit } : {}),
      })
      setTodayActivity(res as any)
      setEditingId(null)
      addToast({ type: 'success', title: 'Entry Updated', message: 'Sale entry has been updated.' })
      refetchHistory()
      fetchToday()
    } catch (error: any) {
      if (errorCode(error) === BELOW_COST_CODE && !belowCostReasonForEdit) {
        // The new price is below FIFO cost: ask why, then save again with the reason.
        const reason = window.prompt(`${extractErrorMessage(error, 'Below cost.')}

Reason:`)?.trim()
        setUpdatingEntry(false)
        if (reason) await saveEdit(reason)
        return
      }
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not update entry.') })
    } finally {
      setUpdatingEntry(false)
    }
  }

  // ── Inline physical stock close (from history table) ──────────────────────

  const [inlinePhysicalId, setInlinePhysicalId] = useState<number | null>(null)
  const [inlinePhysicalVal, setInlinePhysicalVal] = useState('')
  const [savingPhysical, setSavingPhysical] = useState(false)

  const saveInlinePhysical = async (activityId: number) => {
    if (!inlinePhysicalVal) return
    setSavingPhysical(true)
    try {
      const res = await api.post<DailyActivityRecord>(`sales/daily-activities/${activityId}/close-day/`, {
        physical_closing_stock: inlinePhysicalVal,
      })
      if (todayActivity && todayActivity.id === activityId) {
        setTodayActivity(res as any)
      }
      setInlinePhysicalId(null)
      setInlinePhysicalVal('')
      addToast({ type: 'success', title: 'Day Closed', message: 'Physical stock recorded.' })
      refetchHistory()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not save.') })
    } finally {
      setSavingPhysical(false)
    }
  }

  // ── Close day ──────────────────────────────────────────────────────────────

  const handleCloseDay = async () => {
    if (!todayActivity || !physicalStock) return
    setClosingDay(true)
    try {
      const res = await api.post<DailyActivityRecord>(`sales/daily-activities/${todayActivity.id}/close-day/`, {
        physical_closing_stock: physicalStock,
      })
      setTodayActivity(res as any)
      setShowCloseDay(false)
      setPhysicalStock('')
      addToast({ type: 'success', title: 'Day Closed', message: 'Physical stock recorded and shortage computed.' })
      refetchHistory()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not close day.') })
    } finally {
      setClosingDay(false)
    }
  }

  // ── Set opening stock ──────────────────────────────────────────────────────────

  const handleSetOpeningStock = async () => {
    if (!openingStockQty || !openingStockDate) {
      addToast({ type: 'error', title: 'Required', message: 'Enter quantity and date.' })
      return
    }
    setSettingOpeningStock(true)
    try {
      // Call the set-opening-stock endpoint
      await api.post('sales/daily-activities/set-opening-stock/', {
        activity_type: activityType,
        quantity: openingStockQty,
        date: openingStockDate,
        unit_cost: '0',  // Default to 0, can be updated later
      })

      setShowOpeningStock(false)
      setOpeningStockQty('')
      setOpeningStockDate('')
      addToast({
        type: 'success',
        title: 'Opening Stock Set',
        message: `${formatNum(Number(openingStockQty))} ${unit} added as opening stock for ${openingStockDate}.`
      })
      fetchToday()
    } catch (error: any) {
      addToast({ type: 'error', title: 'Failed', message: extractErrorMessage(error, 'Could not set opening stock.') })
    } finally {
      setSettingOpeningStock(false)
    }
  }

  const computedClosing = todayActivity ? todayActivity.closing_stock : availableStock
  // Today's own loss: the gap now less the gap the last count already left (as the STOCK
  // sheet's DAILY OVERAGE), so an old shortage is not reported again every day
  const carriedGap = Number(openingData?.last_count?.gap || 0)
  const shortageVal = physicalStock ? computedClosing - Number(physicalStock) - carriedGap : 0
  const dayGap = (d: { day_shortage?: string | null; shortage: number }) =>
    d.day_shortage !== undefined && d.day_shortage !== null ? Number(d.day_shortage) : Number(d.shortage)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${accent}15` }}>
              <ProductIcon className="w-6 h-6" style={{ color: accent }} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{pageTitle}</h1>
              <p className="text-gray-500 mt-0.5">{productLabel}: {new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`${basePath}/products`}>
              <Button variant="outline">
                <Package className="w-4 h-4 mr-2" />
                Products
              </Button>
            </Link>
            {!pumpSales && managesStock && (
              <Button variant="outline" onClick={() => setShowImport(true)}>
                <Package className="w-4 h-4 mr-2" />
                Import Sales
              </Button>
            )}
            {managesStock && <Button variant="outline" onClick={() => {
              setShowOpeningStock(true)
              // Default to first day of current month
              // Local YYYY-MM-01 — toISOString() would shift local midnight
              // back into the previous month in UTC+1
              setOpeningStockDate(`${todayISO().slice(0, 8)}01`)
            }}>
              <Warehouse className="w-4 h-4 mr-2" />
              Set Opening Stock
            </Button>}
            {todayActivity && todayEntries.length > 0 && (
              <Button variant="outline" onClick={() => setShowCloseDay(true)}>
                <ClipboardCheck className="w-4 h-4 mr-2" />
                {todayActivity.physical_closing_stock === null ? 'Close Day' : 'Count again'}
              </Button>
            )}
          </div>
        </div>

        {openingLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: accent }} />
            <span className="ml-3 text-gray-500">Loading...</span>
          </div>
        ) : (
          <>
            {/* ── Today's Stock Overview ─────────────────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Available Stock</p>
                  <p className="text-xl font-bold" style={{ color: accent }}>{formatNum(availableStock)} <span className="text-xs font-normal text-gray-400">{unit}</span></p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Today&apos;s Sales</p>
                  <p className="text-xl font-bold text-gray-900">{formatNum(todaySold)} <span className="text-xs font-normal text-gray-400">{unit}</span></p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">Today&apos;s Revenue</p>
                  <p className="text-xl font-bold text-[#164E20]">{formatCurrency(todayRevenue)}</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardContent className="p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">{pumpSales ? 'Pumps Read' : 'Customers Served'}</p>
                  <p className="text-xl font-bold text-gray-900">{todayCustomers}</p>
                </CardContent>
              </Card>
              {todayActivity?.physical_closing_stock !== null && todayActivity?.physical_closing_stock !== undefined && (
                <Card className={`border-0 shadow-sm ring-1 ${dayGap(todayActivity) > 0.5 ? 'ring-red-200 bg-red-50/50' : 'ring-green-200 bg-green-50/50'}`}>
                  <CardContent className="p-4">
                    <p className="text-xs font-medium text-gray-500 mb-1">{dayGap(todayActivity) > 0.5 ? 'Short today' : dayGap(todayActivity) < -0.5 ? 'Over today' : 'Count today'}</p>
                    <p className={`text-xl font-bold ${dayGap(todayActivity) > 0.5 ? 'text-red-600' : 'text-green-600'}`}>
                      {Math.abs(dayGap(todayActivity)) < 0.5 ? 'Agrees' : <>{dayGap(todayActivity) > 0 ? '−' : '+'}{formatNum(Math.abs(dayGap(todayActivity)))} <span className="text-xs font-normal text-gray-400">{unit}</span></>}
                    </p>
                    {todayActivity.month_shortage != null && Math.abs(Number(todayActivity.month_shortage)) >= 0.5 && (
                      <p className="text-[11px] text-gray-400 mt-0.5">This month: {Number(todayActivity.month_shortage) > 0 ? '−' : '+'}{formatNum(Math.abs(Number(todayActivity.month_shortage)))} {unit}</p>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* ── Add Customer Sale Entry ────────────────────────────────────── */}
            {pumpSales ? (
              <Card className="border-0 shadow-sm ring-1 ring-blue-100 bg-blue-50/40">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">Sales come from the pumps</p>
                    <p className="text-sm text-gray-600">Walk-in customers are served at the pumps. Record each pump&apos;s opening and closing meter; the reading becomes the day&apos;s cash sale below.</p>
                    {Number(todayActivity?.accessory_sales || 0) > 0 && (
                      <p className="text-sm text-gray-700 mt-1">
                        Accessories sold today: <span className="font-semibold">{formatCurrency(Number(todayActivity?.accessory_sales))}</span>
                        {' '}— banked with the day&apos;s takings ({formatCurrency(Number(todayRevenue) + Number(todayActivity?.accessory_sales || 0))} in all).
                      </p>
                    )}
                  </div>
                  <Link href={`${basePath}/pump-readings`}><Button>Daily Pump Readings</Button></Link>
                </CardContent>
              </Card>
            ) : (
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Plus className="w-4 h-4" style={{ color: accent }} />
                    Record Customer Sale
                  </CardTitle>
                  {todayActivity && (
                    <Badge variant="outline" className="text-xs" style={{ borderColor: `${accent}40`, color: accent }}>
                      {todayEntries.length} {todayEntries.length === 1 ? 'sale' : 'sales'} today
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <CustomerSelect
                      customers={customers}
                      value={entryCustomer}
                      onChange={(name) => {
                        setEntryCustomer(name)
                        const match = customers.find(c => c.name === name)
                        setSelectedCustomerId(match?.id || null)
                      }}
                      onCreateNew={async (name) => {
                        const c = await handleCreateCustomer(name)
                        if (c) setSelectedCustomerId(c.id)
                        return c
                      }}
                      onSelected={(c) => {
                        setSelectedCustomerId(c.id)
                        fillLastPrice(c.id)
                        setTimeout(() => qtyRef.current?.focus(), 0)
                      }}
                      placeholder="Search customer..."
                    />
                  </div>
                  <div className="w-full sm:w-36">
                    <Input
                      ref={qtyRef}
                      type="number"
                      value={entryQuantity}
                      onChange={(e) => setEntryQuantity(e.target.value)}
                      placeholder={`Qty (${unit})`}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddEntry()}
                    />
                  </div>
                  <div className="w-full sm:w-36">
                    <Input
                      type="number"
                      value={entryPrice}
                      onChange={(e) => setEntryPrice(e.target.value)}
                      placeholder="Price/unit"
                      onKeyDown={(e) => e.key === 'Enter' && handleAddEntry()}
                    />
                  </div>
                  <div className="flex w-full sm:w-auto items-center gap-2">
                    <div role="radiogroup" aria-label="Payment" className="flex h-10 shrink-0 rounded-lg border border-gray-200 p-0.5 text-xs font-medium">
                      {(['paid', 'credit', 'part'] as const).map(m => (
                        <button key={m} type="button" role="radio" aria-checked={payMode === m} tabIndex={-1}
                          onClick={() => setPayMode(m)}
                          className={`rounded-md px-2.5 ${payMode === m
                            ? (m === 'credit' ? 'bg-red-50 text-red-700' : m === 'part' ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-800')
                            : 'text-gray-500 hover:text-gray-800'}`}>
                          {m === 'paid' ? 'Paid' : m === 'credit' ? 'Credit' : 'Part'}
                        </button>
                      ))}
                    </div>
                    {payMode === 'part' && (
                      <Input
                        type="number"
                        className="w-32"
                        value={entryAmountPaid}
                        onChange={(e) => setEntryAmountPaid(e.target.value)}
                        placeholder="Amount paid"
                        onKeyDown={(e) => e.key === 'Enter' && handleAddEntry()}
                      />
                    )}
                  </div>
                  <Button
                    onClick={handleAddEntry}
                    loading={addingEntry}
                    disabled={!entryCustomer.trim() || !entryQuantity || !entryPrice}
                    className="sm:w-auto"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add
                  </Button>
                </div>
                {/* Depot & Batch row — trading only */}
                {isTrading && (
                  <div className="flex flex-col sm:flex-row gap-3 mt-3">
                    <div className="flex-1">
                      <DepotSelect
                        depots={depots}
                        value={entryDepot}
                        onChange={(name, id) => {
                          setEntryDepot(name)
                          setSelectedDepotId(id)
                        }}
                        onCreateNew={handleCreateDepot}
                        placeholder="Search depot..."
                      />
                    </div>
                    <div className="flex-1">
                      <BatchSelect
                        batches={batches}
                        value={entryBatch}
                        onChange={(title, id) => {
                          setEntryBatch(title)
                          setSelectedBatchId(id)
                        }}
                        onCreateNew={handleCreateBatch}
                        placeholder="Search batch..."
                      />
                    </div>
                    <div className="w-full sm:w-40">
                      <Input
                        type="number"
                        value={entryWaybill}
                        onChange={(e) => setEntryWaybill(e.target.value)}
                        placeholder={`Waybill qty (${unit})`}
                        title="Waybill quantity loaded for this customer, when more than was delivered"
                      />
                    </div>
                  </div>
                )}
                {/* Truck + sale date row — all activity types */}
                <div className="flex flex-col sm:flex-row gap-3 mt-3">
                  <div className="w-full sm:w-44">
                    <label htmlFor="entry-date" className="sr-only">Sale date</label>
                    <Input
                      id="entry-date"
                      type="date"
                      value={entryDate}
                      max={todayStr}
                      onChange={(e) => setEntryDate(e.target.value)}
                      title="Sale date"
                    />
                  </div>
                  <div className="flex-1">
                    <VehicleSelect
                      vehicles={vehicles}
                      value={entryVehicle}
                      onChange={(plate, id) => {
                        setEntryVehicle(plate)
                        setSelectedVehicleId(id)
                      }}
                      onCreateNew={handleCreateVehicle}
                      placeholder="Search truck by plate…"
                    />
                  </div>
                </div>
                {!isBackdated && todayActivity?.physical_closing_stock != null && (
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-amber-800 bg-amber-50 rounded-md px-3 py-2">
                    <span>
                      Today&apos;s stock was counted ({formatNum(Number(todayActivity.physical_closing_stock))} {unit}). A sale added now
                      makes that count out of date: count again once the day&apos;s sales are in.
                    </span>
                    <button type="button" className="font-semibold underline" onClick={() => setShowCloseDay(true)}>Count again</button>
                  </div>
                )}
                {isBackdated && entryDate && (
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-amber-700 bg-amber-50 rounded-md px-3 py-2">
                    <span>
                      Recording for <span className="font-semibold">{formatDate(entryDate)}</span>, not today.
                      Later days&apos; opening stock will be recalculated.
                    </span>
                    <button
                      type="button"
                      className="font-semibold underline"
                      onClick={() => setEntryDate(todayStr)}
                    >
                      Back to today
                    </button>
                  </div>
                )}
                <DealerPriceHint
                  activityType={activityType}
                  customerId={selectedCustomerId}
                  date={entryDate}
                  price={entryPrice}
                  quantity={entryQuantity}
                  amountPaid={entryAmountPaid}
                  onPrice={setEntryPrice}
                  reason={belowCostReason}
                  onReason={setBelowCostReason}
                />
                {entryQuantity && entryPrice && (
                  <div className="flex items-center gap-4 text-xs text-gray-400 mt-2">
                    <span>Total: <span className="font-semibold text-gray-600">{formatCurrency(Number(entryQuantity) * Number(entryPrice))}</span></span>
                    {entryAmountPaid && Number(entryAmountPaid) < Number(entryQuantity) * Number(entryPrice) && (
                      <span>Balance: <span className="font-semibold text-red-500">{formatCurrency(Number(entryQuantity) * Number(entryPrice) - Number(entryAmountPaid))}</span></span>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
            )}

            {/* ── Today's Customer Entries ───────────────────────────────────── */}
            {todayEntries.length > 0 && (
              <Card className="border-0 shadow-sm ring-1 ring-gray-100">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="w-4 h-4 text-gray-400" />
                      Today&apos;s Sales: {new Date().toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </CardTitle>
                    <span className="text-sm font-semibold" style={{ color: accent }}>
                      {formatCurrency(todayRevenue)}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-8">#</TableHead>
                          <TableHead>Customer</TableHead>
                          {isTrading && <TableHead>Depot</TableHead>}
                          {isTrading && <TableHead>Batch</TableHead>}
                          <TableHead className="text-right">Quantity</TableHead>
                          <TableHead className="text-right">Price/{unit === 'kg' ? 'kg' : 'L'}</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="text-right">Paid</TableHead>
                          <TableHead className="text-right">Balance</TableHead>
                          <TableHead className="w-10"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {todayEntries.map((entry, idx) => {
                          const isEditing = editingId === entry.id
                          const dayClosed = todayActivity?.physical_closing_stock !== null && todayActivity?.physical_closing_stock !== undefined

                          return (
                          <TableRow key={entry.id} className={isEditing ? 'bg-amber-50/40' : ''}>
                            <TableCell className="text-gray-400 text-xs">{idx + 1}</TableCell>
                            <TableCell>
                              {isEditing ? (
                                <Input className="h-8 text-sm" value={editCustomer} onChange={(e) => setEditCustomer(e.target.value)} />
                              ) : (
                                <span className="font-medium text-gray-900">{entry.customer_name}</span>
                              )}
                              {!isEditing && entry.sale_type === 'internal_use' && (
                                <span className="block text-[11px] text-gray-500 mt-0.5">
                                  Company use, at cost{entry.list_unit_price ? ` (pump ${formatCurrency(Number(entry.list_unit_price))})` : ''}, booked as expense
                                </span>
                              )}
                              {!isEditing && entry.sale_type === 'inter_unit' && (
                                <span className="block text-[11px] text-gray-500 mt-0.5">Inter-unit, settled internally</span>
                              )}
                              {!isEditing && entry.waybill_quantity && Number(entry.waybill_quantity) > Number(entry.quantity) && (
                                <span className="block text-[11px] text-red-600 mt-0.5">
                                  Loaded {formatNum(Number(entry.waybill_quantity))}, short {formatNum(Number(entry.waybill_quantity) - Number(entry.quantity))}
                                </span>
                              )}
                            </TableCell>
                            {isTrading && (
                              <TableCell>
                                <span className="text-sm text-gray-600">{entry.depot_name || <span className="text-gray-300">—</span>}</span>
                              </TableCell>
                            )}
                            {isTrading && (
                              <TableCell>
                                <span className="text-xs font-mono text-gray-500">{entry.batch_number || <span className="text-gray-300">—</span>}</span>
                              </TableCell>
                            )}
                            <TableCell className="text-right">
                              {isEditing ? (
                                <Input className="h-8 text-sm text-right w-24 ml-auto" type="number" value={editQty} onChange={(e) => setEditQty(e.target.value)} />
                              ) : (
                                <span className="font-mono text-sm">{formatNum(entry.quantity)}</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {isEditing ? (
                                <Input className="h-8 text-sm text-right w-24 ml-auto" type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)}
                                  onKeyDown={(e) => e.key === 'Enter' && saveEdit()} />
                              ) : (
                                <span className="text-sm">{formatCurrency(entry.unit_price)}</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-sm">
                              {isEditing
                                ? formatCurrency(Number(editQty || 0) * Number(editPrice || 0))
                                : formatCurrency(entry.total)
                              }
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {isEditing ? (
                                <Input
                                  className="h-8 text-sm text-right w-28 ml-auto"
                                  type="number"
                                  value={editAmountPaid}
                                  onChange={(e) => setEditAmountPaid(e.target.value)}
                                  onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                                  placeholder="0"
                                />
                              ) : (
                                <span className="text-[#164E20] font-medium">{entry.amount_paid > 0 ? formatCurrency(entry.amount_paid) : <span className="text-gray-300">—</span>}</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {(() => {
                                const bal = isEditing
                                  ? (Number(editQty || 0) * Number(editPrice || 0)) - Number(editAmountPaid || 0)
                                  : entry.balance
                                return bal > 0 ? (
                                  <span className="text-red-500 font-semibold">{formatCurrency(bal)}</span>
                                ) : (
                                  <span className="text-green-600 font-semibold">{formatCurrency(0)}</span>
                                )
                              })()}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-0.5">
                              {!isEditing && (entry.sale_type ?? 'customer') === 'customer' && !entry.customer_name?.startsWith('PUMP SALES') && (
                                <InvoiceButton saleEntry={entry.id} compact />
                              )}
                              {!isEditing && Number(entry.amount_paid) > 0 && !entry.customer_name?.startsWith('PUMP SALES') && (
                                <ReceiptButton saleEntry={entry.id} compact />
                              )}
                              {dayClosed ? null : isEditing ? (
                                <div className="flex items-center gap-1">
                                  <button type="button" onClick={() => saveEdit()} disabled={updatingEntry}
                                    className="p-1.5 text-green-500 hover:bg-green-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50">
                                    {updatingEntry ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                  </button>
                                  <button type="button" onClick={cancelEdit}
                                    className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer">
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : entry.customer_name?.startsWith('PUMP SALES') ? (
                                <span className="text-[11px] text-gray-400" title="Correct or delete the pump reading instead">via readings</span>
                              ) : (
                                <div className="flex items-center gap-0.5">
                                  <button type="button" onClick={() => startEdit(entry)}
                                    className="p-1.5 text-gray-300 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer">
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button type="button" onClick={() => handleRemoveEntry(entry.id)} disabled={removingId === entry.id}
                                    className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50">
                                    {removingId === entry.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              )}
                              </div>
                            </TableCell>
                          </TableRow>
                          )
                        })}
                        {/* Totals row */}
                        <TableRow className="border-t-2 border-gray-200 bg-gray-50/50">
                          <TableCell></TableCell>
                          <TableCell className="font-semibold text-gray-700">{todayCustomers} {pumpSales ? 'pumps' : 'customers'}</TableCell>
                          {isTrading && <TableCell></TableCell>}
                          {isTrading && <TableCell></TableCell>}
                          <TableCell className="text-right font-bold text-sm" style={{ color: accent }}>{formatNum(todaySold)}</TableCell>
                          <TableCell className="text-right text-sm text-gray-500">
                            avg {todayActivity?.unit_price ? formatCurrency(todayActivity.unit_price) : '-'}
                          </TableCell>
                          <TableCell className="text-right font-bold text-sm" style={{ color: accent }}>{formatCurrency(todayRevenue)}</TableCell>
                          <TableCell className="text-right text-sm font-semibold text-[#164E20]">
                            {formatCurrency(todayEntries.reduce((s, e) => s + (Number(e.amount_paid) || 0), 0))}
                          </TableCell>
                          <TableCell className="text-right text-sm font-semibold text-red-500">
                            {(() => {
                              const totalBal = todayEntries.reduce((s, e) => s + (Number(e.balance) || 0), 0)
                              return totalBal > 0 ? formatCurrency(totalBal) : ''
                            })()}
                          </TableCell>
                          <TableCell></TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── Daily History Table ────────────────────────────────────────── */}
            <Card className="border-0 shadow-sm ring-1 ring-gray-100">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Daily Sales Summary</CardTitle>
                  <span className="text-sm text-gray-400">
                    Total: {formatCurrency(totalRevenue)} / {formatNum(totalSold)} {unit}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                {historyLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-8 h-8 animate-spin" style={{ color: accent }} />
                    <span className="ml-3 text-gray-500">Loading sales data...</span>
                  </div>
                ) : historyTotalCount === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                    <Package className="w-12 h-12 mb-3 text-gray-200" />
                    <p className="text-lg font-medium">No sales recorded yet</p>
                    <p className="text-sm text-gray-400 mt-1">Add your first customer sale above to get started.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-center">Customers</TableHead>
                          <TableHead className="text-right">Total Sold</TableHead>
                          <TableHead className="text-right">Revenue</TableHead>
                          <TableHead className="text-right">Opening</TableHead>
                          <TableHead className="text-right">Receipt</TableHead>
                          <TableHead className="text-right">Sent Out</TableHead>
                          <TableHead className="text-right">Closing</TableHead>
                          {!isTrading && <TableHead className="text-right">Physical</TableHead>}
                          {!isTrading && <TableHead className="text-right" title="How far the physical count is below the book stock that day. The book is not reset to the count, so a gap stays until stock is found or written off.">Book vs count</TableHead>}
                          <TableHead className="text-right">Price/{unit === 'kg' ? 'kg' : 'L'}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {historyEntries.map((entry) => (
                          <TableRow key={entry.id} className={isToday(entry.date) ? 'bg-amber-50/30' : ''}>
                            <TableCell>
                              <Link
                                href={`${basePath}/day/${entry.id}`}
                                className="flex items-center gap-1.5 hover:underline underline-offset-2 decoration-dotted"
                                style={{ color: accent }}
                              >
                                <Calendar className="w-3.5 h-3.5" />
                                <span className="text-sm font-medium">{formatDate(entry.date)}</span>
                                {isToday(entry.date) && (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-300 text-amber-600 bg-amber-50 ml-1">Today</Badge>
                                )}
                              </Link>
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Users className="w-3.5 h-3.5 text-gray-400" />
                                <span className="text-sm font-medium">{entry.customers_served}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-semibold text-sm" style={{ color: accent }}>{formatNum(entry.quantity_sold)}</TableCell>
                            <TableCell className="text-right font-bold text-sm">{formatCurrency(entry.revenue)}</TableCell>
                            <TableCell className="text-right font-mono text-sm text-gray-600">{formatNum(entry.opening_stock)}</TableCell>
                            <TableCell className="text-right font-mono text-sm text-green-600">
                              {entry.waybill_quantity > 0 ? `+${formatNum(entry.waybill_quantity)}` : '-'}
                              {Number(entry.transit_loss || 0) > 0 && (
                                <span className="block text-[10px] text-red-600 font-sans">{formatNum(Number(entry.transit_loss))} lost in transit</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm text-[#780E20]">
                              {Number(entry.transfer_out_quantity || 0) > 0 ? `-${formatNum(Number(entry.transfer_out_quantity))}` : '-'}
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm text-gray-600">{formatNum(entry.closing_stock)}</TableCell>
                            {!isTrading && (<>
                            <TableCell className="text-right text-sm">
                              {entry.physical_closing_stock !== null ? (
                                <span className="font-mono">{formatNum(entry.physical_closing_stock)}</span>
                              ) : entry.customers_served > 0 ? (
                                inlinePhysicalId === entry.id ? (
                                  <div className="flex items-center gap-1 justify-end">
                                    <Input
                                      className="h-7 text-sm text-right w-24"
                                      type="number"
                                      value={inlinePhysicalVal}
                                      onChange={(e) => setInlinePhysicalVal(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') saveInlinePhysical(entry.id)
                                        if (e.key === 'Escape') { setInlinePhysicalId(null); setInlinePhysicalVal('') }
                                      }}
                                      autoFocus
                                      placeholder={String(entry.closing_stock)}
                                    />
                                    <button type="button" onClick={() => saveInlinePhysical(entry.id)} disabled={savingPhysical || !inlinePhysicalVal}
                                      className="p-1 text-green-500 hover:bg-green-50 rounded cursor-pointer disabled:opacity-50">
                                      {savingPhysical ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => { setInlinePhysicalId(entry.id); setInlinePhysicalVal('') }}
                                    className="text-gray-400 hover:text-[#780E20] text-xs underline decoration-dashed underline-offset-2 cursor-pointer"
                                  >
                                    Enter stock
                                  </button>
                                )
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {entry.physical_closing_stock !== null ? (
                                <span className="flex flex-col items-end leading-tight"
                                  title="That day's own difference, and the month's so far (book against count since the month opened from last month's count)">
                                  {Math.abs(dayGap(entry)) < 0.5 ? (
                                    <span className="text-green-600 font-medium flex items-center gap-1"><CheckCircle className="w-3 h-3" />OK</span>
                                  ) : (
                                    <span className={`font-semibold flex items-center gap-1 ${dayGap(entry) > 0 ? 'text-red-600' : 'text-green-700'}`}>
                                      {dayGap(entry) > 0 && <AlertTriangle className="w-3 h-3" />}
                                      {dayGap(entry) > 0 ? '−' : '+'}{formatNum(Math.abs(dayGap(entry)))}
                                    </span>
                                  )}
                                  {entry.month_shortage != null && Math.abs(Number(entry.month_shortage)) >= 0.5 && (
                                    <span className="text-[10px] text-gray-400">month {Number(entry.month_shortage) > 0 ? '−' : '+'}{formatNum(Math.abs(Number(entry.month_shortage)))}</span>
                                  )}
                                </span>
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </TableCell>
                            </>)}
                            <TableCell className="text-right text-sm">{formatCurrency(entry.unit_price)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
                {historyTotalPages > 1 && (
                  <Pagination currentPage={historyPage} totalPages={historyTotalPages} totalCount={historyTotalCount} pageSize={HISTORY_PAGE_SIZE} onPageChange={setHistoryPage} className="mt-4" />
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* ── Close Day Dialog ───────────────────────────────────────────────── */}
        <Dialog open={showCloseDay} onOpenChange={setShowCloseDay}>
          <DialogContent className="max-w-md !p-0 overflow-hidden">
            <div className="px-7 pt-7 pb-5 border-b border-gray-100">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-100 ring-1 ring-amber-200">
                  <ClipboardCheck className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Close Day: {pageTitle}</h2>
                  <p className="text-sm text-gray-400 mt-0.5">Record physical stock count</p>
                </div>
              </div>
            </div>

            <div className="px-7 py-6 space-y-5">
              <div className="p-4 bg-gray-50/80 rounded-2xl border border-gray-100 space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Opening Stock</span>
                  <span className="font-semibold">{formatNum(todayActivity?.opening_stock || 0)} {unit}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Total Sold ({todayCustomers} {pumpSales ? 'pumps' : 'customers'})</span>
                  <span className="font-semibold" style={{ color: accent }}>-{formatNum(todaySold)} {unit}</span>
                </div>
                <div className="border-t border-gray-200 pt-2.5 flex justify-between">
                  <span className="text-sm font-semibold text-gray-700">Expected Closing Stock</span>
                  <span className="font-bold" style={{ color: accent }}>{formatNum(computedClosing)} {unit}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Physical Closing Stock <span className="text-red-400">*</span>
                </label>
                <Input
                  type="number"
                  value={physicalStock}
                  onChange={(e) => setPhysicalStock(e.target.value)}
                  placeholder="Actual stock count"
                />
                <p className="text-xs text-gray-400 mt-1.5">Enter the actual physical count of stock remaining</p>
              </div>

              {physicalStock && (
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  shortageVal > 0.5
                    ? 'bg-red-50/50 border-red-200'
                    : 'bg-green-50/50 border-green-200'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">
                      {shortageVal > 0.5 ? 'Short today' : 'Status'}
                      {carriedGap !== 0 && (
                        <span className="block text-[11px] font-normal text-gray-400">
                          the last count, {openingData?.last_count && formatDate(openingData.last_count.date)}, was already {formatNum(Math.abs(carriedGap))} {unit} {carriedGap > 0 ? 'below' : 'above'} the book
                        </span>
                      )}
                    </span>
                    {shortageVal > 0.5 ? (
                      <span className="font-bold text-red-600 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        -{formatNum(shortageVal)} {unit}
                      </span>
                    ) : (
                      <span className="font-bold text-green-600 flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4" />
                        {shortageVal < -0.5 ? `${formatNum(Math.abs(shortageVal))} ${unit} over` : 'No shortage'}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-7 py-5 bg-gray-50/80 rounded-b-2xl flex justify-end gap-3 border-t border-gray-100">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowCloseDay(false)} disabled={closingDay}>
                Cancel
              </Button>
              <Button className="rounded-xl" onClick={handleCloseDay} loading={closingDay} disabled={!physicalStock}>
                Record Physical Stock
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* ── Bulk Import Dialog ─────────────────────────────────────────── */}
        {showImport && (
          <ImportDialog
            open={showImport}
            onOpenChange={setShowImport}
            title={`Import Sale Entries: ${pageTitle}`}
            description={`CSV columns: date, activity_type, customer_name, customer_code, customer_contact, quantity, unit_price, amount_paid, depot_code, batch_title, vehicle_plate. Each row creates a sale entry; daily activity records are created or matched automatically by (activity_type, date). New customers are auto-created when (name, contact) doesn't match an existing one.`}
            templatePath="sales/daily-activities/import-template/"
            uploadPath="sales/daily-activities/bulk-import/"
            templateFileName={`sales_template_${activityType}`}
            extraFields={{ activity_type: activityType }}
            accent={accent}
            onSuccess={() => { setShowImport(false); fetchToday(); refetchHistory() }}
          />
        )}

        {/* ── Set Opening Stock Dialog ────────────────────────────────────── */}
        <Dialog open={showOpeningStock} onOpenChange={setShowOpeningStock}>
          <DialogContent className="max-w-md !p-0 overflow-hidden">
            <div className="px-7 pt-7 pb-5 border-b border-gray-100">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-green-100 ring-1 ring-green-200">
                  <Warehouse className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Set Opening Stock</h2>
                  <p className="text-sm text-gray-400 mt-0.5">{pageTitle}</p>
                </div>
              </div>
            </div>

            <div className="px-7 py-6 space-y-5">
              <p className="text-sm text-gray-600">
                Set the initial stock quantity for the beginning of the period. This is typically used for the first day of the month or when starting to use the system.
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Date <span className="text-red-400">*</span>
                </label>
                <Input
                  type="date"
                  value={openingStockDate}
                  onChange={(e) => setOpeningStockDate(e.target.value)}
                  placeholder="Select date"
                />
                <p className="text-xs text-gray-400 mt-1.5">Usually the 1st day of the month</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Opening Stock Quantity ({unit}) <span className="text-red-400">*</span>
                </label>
                <Input
                  type="number"
                  value={openingStockQty}
                  onChange={(e) => setOpeningStockQty(e.target.value)}
                  placeholder={`Enter quantity in ${unit}`}
                  onKeyDown={(e) => e.key === 'Enter' && handleSetOpeningStock()}
                />
                <p className="text-xs text-gray-400 mt-1.5">The stock quantity at the beginning of the period</p>
              </div>
            </div>

            <div className="px-7 py-5 bg-gray-50/80 rounded-b-2xl flex justify-end gap-3 border-t border-gray-100">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowOpeningStock(false)} disabled={settingOpeningStock}>
                Cancel
              </Button>
              <Button className="rounded-xl" onClick={handleSetOpeningStock} loading={settingOpeningStock} disabled={!openingStockQty || !openingStockDate}>
                Set Opening Stock
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* ── Opening Stock Popup ─────────────────────────────────────────── */}
        <Dialog open={showOpeningPopup} onOpenChange={setShowOpeningPopup}>
          <DialogContent className="max-w-md !p-0 overflow-hidden">
            {/* Header */}
            <div className={`px-7 pt-8 pb-6 text-center`} style={{ background: `linear-gradient(to bottom right, ${accent}12, ${accent}04)` }}>
              <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-5 shadow-sm"
                style={{ background: `linear-gradient(to bottom right, ${accent}30, ${accent}15)`, boxShadow: `0 0 0 1px ${accent}15` }}>
                <ProductIcon className="w-7 h-7" style={{ color: accent }} />
              </div>
              <h2 className="text-xl font-bold text-gray-900">{pageTitle}</h2>
              <p className="text-gray-500 text-sm mt-1.5">
                {new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>

            <div className="px-7 py-6">
              {openingData ? (
                <div className="space-y-3 mb-7">
                  {/* Yesterday's Closing */}
                  {openingData.yesterday_closing !== null && (
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                      <div>
                        <span className="text-sm font-medium text-gray-600">
                          {openingData.yesterday_date && Math.round((Date.now() - new Date(`${openingData.yesterday_date}T12:00:00`).getTime()) / 86400000) > 1
                            ? 'Last closing' : 'Yesterday\u2019s closing'}
                        </span>
                        {openingData.yesterday_date && (
                          <p className="text-[11px] text-gray-400 mt-0.5">{formatDate(openingData.yesterday_date)}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-lg text-gray-900">{formatNum(openingData.yesterday_closing)} <span className="text-xs font-normal text-gray-400">{unit}</span></span>
                        {openingData.last_count && Math.abs(openingData.last_count.gap) >= 0.5 && (
                          <p className="text-[11px] text-gray-400">counted {formatNum(openingData.last_count.counted)} on {formatDate(openingData.last_count.date)}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Today's New Stock */}
                  {openingData.today_receipts > 0 && (
                    <div className="flex items-center justify-between p-4 bg-[#164E20]/[0.04] border border-[#164E20]/15 rounded-2xl">
                      <div>
                        <span className="text-sm font-medium text-[#164E20]">New Stock Added Today</span>
                        <p className="text-[11px] text-gray-400 mt-0.5">From GRN / Waybill</p>
                      </div>
                      <span className="font-bold text-lg text-[#164E20]">+{formatNum(openingData.today_receipts)} <span className="text-xs font-normal text-gray-400">{unit}</span></span>
                    </div>
                  )}

                  {/* Today's Opening Stock */}
                  <div className="flex items-center justify-between p-5 rounded-2xl border"
                    style={{ backgroundColor: `${accent}06`, borderColor: `${accent}20` }}>
                    <div>
                      <span className="text-sm font-semibold" style={{ color: accent }}>Today&apos;s Opening Stock</span>
                      {openingData.product_name && (
                        <p className="text-[11px] text-gray-400 mt-0.5">{openingData.product_name} in {openingData.business_unit_name}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-2xl tracking-tight" style={{ color: accent }}>
                        {formatNum(openingData.opening_stock)}
                      </span>
                      <span className="text-xs text-gray-400 font-normal ml-1.5">{unit}</span>
                    </div>
                  </div>

                  {/* Breakdown note */}
                  {openingData.yesterday_closing !== null && (
                    <p className="text-[11px] text-gray-400 text-center">
                      {formatNum(openingData.yesterday_closing)} (prev closing)
                      {openingData.today_receipts > 0 && ` + ${formatNum(openingData.today_receipts)} (new stock)`}
                      {' = '}{formatNum(openingData.opening_stock)} opening
                    </p>
                  )}
                </div>
              ) : (
                <div className="py-10">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-300" />
                </div>
              )}

              <Button className="w-full h-11 rounded-xl" onClick={() => setShowOpeningPopup(false)}>
                {pumpSales ? 'Continue' : 'Start Recording Sales'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
