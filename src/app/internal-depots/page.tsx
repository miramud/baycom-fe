'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, History, Loader2, Package, Pencil, Plus, Power, Warehouse } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useApiList } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/lib/errorUtils'
import { useAuthStore } from '@/store/authStore'
import internalDepotApi, { type DepotProduct, type InternalDepot } from '@/lib/internal-depot-api'
import { PolicyDialog } from '@/components/internal-depots/PolicyDialog'
import { PolicyHistoryDialog, PolicyRows } from '@/components/internal-depots/PolicySummary'

const HQ_ROLES = ['admin', 'coo', 'managing_director']

interface Unit { id: number; name: string; code: string; is_active: boolean }
interface ProductOption { id: number; name: string; code: string }

const unitOf = (p: DepotProduct) => (p.unit_of_measure?.toLowerCase().startsWith('k') ? 'kg' : p.unit_of_measure || 'units')

export default function InternalDepotsPage() {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user) as any
  const isHQ = !!user && (user.is_superuser || HQ_ROLES.includes(user.role))

  const { data, isLoading } = useQuery({ queryKey: ['internal-depots'], queryFn: () => internalDepotApi.list() })
  const depots = data?.results ?? []
  const { data: unitData } = useApiList<Unit>('business-units', 'business-units/', { page_size: 200 })
  const units = (unitData?.results ?? []).filter((u) => u.is_active)
  const { data: productData } = useApiList<ProductOption>('products', 'products/', { page_size: 200 })
  const products = productData?.results ?? []

  const [registerOpen, setRegisterOpen] = useState(false)
  const [registerForm, setRegisterForm] = useState({ business_unit: '', product: '', notes: '', operations_start: '' })
  const [addProductFor, setAddProductFor] = useState<InternalDepot | null>(null)
  const [newProduct, setNewProduct] = useState('')
  const [editing, setEditing] = useState<{ depot: InternalDepot; product: DepotProduct } | null>(null)
  const [history, setHistory] = useState<{ depot: InternalDepot; product: DepotProduct } | null>(null)
  const [disabling, setDisabling] = useState<{ depot: InternalDepot; product: DepotProduct } | null>(null)
  const [capacityFor, setCapacityFor] = useState<InternalDepot | null>(null)
  const [capacityValue, setCapacityValue] = useState('')

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['internal-depots'] })
    queryClient.invalidateQueries({ queryKey: ['stations-all'] }) // the sidebar's depot flag
  }
  const fail = (title: string) => (error: any) => addToast({ type: 'error', title, message: extractErrorMessage(error, 'Please try again.') })

  const register = useMutation({
    mutationFn: () => internalDepotApi.register({
      business_unit: Number(registerForm.business_unit),
      product: registerForm.product ? Number(registerForm.product) : null,
      notes: registerForm.notes,
      operations_start: registerForm.operations_start || null,
    }),
    onSuccess: (depot) => {
      refresh()
      addToast({ type: 'success', title: 'Depot registered', message: `${depot.business_unit_name} is now an internal depot with the default policy.` })
      setRegisterOpen(false)
    },
    onError: fail('Could not register depot'),
  })

  const enableProduct = useMutation({
    mutationFn: ({ depot, product }: { depot: InternalDepot; product: number }) => internalDepotApi.enableProduct(depot.id, product),
    onSuccess: () => { refresh(); setAddProductFor(null) },
    onError: fail('Could not add product'),
  })

  const setProductActive = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) => internalDepotApi.setProductActive(id, active),
    onSuccess: () => { refresh(); setDisabling(null) },
    onError: fail('Could not update product'),
  })

  const setDepotActive = useMutation({
    mutationFn: (depot: InternalDepot) => internalDepotApi.update(depot.id, { is_active: !depot.is_active }),
    onSuccess: refresh,
    onError: fail('Could not update depot'),
  })

  const setCapacity = useMutation({
    mutationFn: ({ depot, capacity }: { depot: InternalDepot; capacity: number | null }) =>
      internalDepotApi.update(depot.id, { capacity }),
    onSuccess: () => { refresh(); setCapacityFor(null) },
    onError: fail('Could not set capacity'),
  })

  const depotUnitIds = useMemo(() => new Set(depots.map((d) => d.business_unit)), [depots])
  const candidateUnits = units.filter((u) => !depotUnitIds.has(u.id))

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Internal Depots</h1>
            <p className="text-gray-600 mt-1 max-w-3xl">
              Our own units that hold bulk stock and hand it to the peddler&apos;s truck and the stations at what it cost; the margin is made where it is sold.
              Each product a depot handles has its own policy for order approval, receipt alerts and restocking.
            </p>
          </div>
          {isHQ && (
            <Button onClick={() => { setRegisterForm({ business_unit: '', product: '', notes: '', operations_start: '' }); setRegisterOpen(true) }}>
              <Plus className="w-4 h-4 mr-2" /> Register depot
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-[#780E20]" /><span className="ml-3">Loading depots…</span>
          </div>
        ) : depots.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-16 text-gray-500 text-center">
              <Warehouse className="w-12 h-12 mb-3 text-gray-300" />
              <p className="text-lg font-medium">No internal depots yet</p>
              <p className="text-sm mt-1 max-w-md">
                Register Kuchikau as an internal depot to start managing its policies. It will handle LPG with the
                agreed defaults: no order approval, restock suggestions below 3 days of cover.
              </p>
            </CardContent>
          </Card>
        ) : (
          depots.map((depot) => (
            <Card key={depot.id}>
              <CardContent className="p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-[#780E20]/10"><Warehouse className="w-6 h-6 text-[#780E20]" /></div>
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">{depot.business_unit_name}</h2>
                      <p className="text-xs text-gray-400 font-mono">{depot.business_unit_code}</p>
                      {depot.operations_start && (
                        <p className="text-xs text-gray-500">Depot operations since {depot.operations_start}; earlier months are workbook history</p>
                      )}
                      <p className="text-xs text-gray-500">
                        {depot.capacity
                          ? `Holds up to ${Number(depot.capacity).toLocaleString()} (receipts above this are refused)`
                          : 'Storage capacity not set'}
                      </p>
                    </div>
                    <Badge variant={depot.is_active ? 'default' : 'destructive'} className={depot.is_active ? 'bg-[#164E20]' : ''}>
                      {depot.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  {isHQ && (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => { setCapacityValue(depot.capacity ? String(Number(depot.capacity)) : ''); setCapacityFor(depot) }}>
                        <Pencil className="w-4 h-4 mr-1" /> Capacity
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => { setNewProduct(''); setAddProductFor(depot) }}>
                        <Package className="w-4 h-4 mr-1" /> Add product
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDepotActive.mutate(depot)} disabled={setDepotActive.isPending}>
                        <Power className="w-4 h-4 mr-1" /> {depot.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  )}
                </div>
                {depot.notes && <p className="text-sm text-gray-600">{depot.notes}</p>}

                {depot.products.filter((p) => p.is_active).map((product) => (
                  <div key={product.id} className="rounded-xl border border-gray-200 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">{product.product_name}</h3>
                        {product.current_policy ? (
                          <p className="text-xs text-gray-500">
                            Version {product.current_policy.version}, in force since {product.current_policy.effective_from}
                            {product.current_policy.is_backdated && ' (back-dated)'}
                          </p>
                        ) : (
                          <p className="text-xs text-amber-700">No version in force yet</p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        {isHQ && (
                          <Button size="sm" onClick={() => setEditing({ depot, product })}>
                            <Pencil className="w-4 h-4 mr-1" /> Change policy
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => setHistory({ depot, product })}>
                          <History className="w-4 h-4 mr-1" /> History
                        </Button>
                        {isHQ && depot.products.filter((p) => p.is_active).length > 1 && (
                          <Button variant="ghost" size="sm" onClick={() => setDisabling({ depot, product })}>Stop handling</Button>
                        )}
                      </div>
                    </div>
                    {product.upcoming_policy && (
                      <div className="flex items-center gap-2 rounded-lg bg-blue-50 border border-blue-100 px-3 py-2 text-sm text-blue-800">
                        <CalendarClock className="w-4 h-4" />
                        Version {product.upcoming_policy.version} is scheduled from {product.upcoming_policy.effective_from}: {product.upcoming_policy.change_reason}
                      </div>
                    )}
                    {product.current_policy && <PolicyRows policy={product.current_policy} unit={unitOf(product)} />}
                  </div>
                ))}

                {depot.products.some((p) => !p.is_active) && (
                  <div className="text-sm text-gray-500 flex flex-wrap items-center gap-2">
                    <span>No longer handled:</span>
                    {depot.products.filter((p) => !p.is_active).map((p) => (
                      <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1">
                        {p.product_name}
                        {isHQ && (
                          <button className="text-[#780E20] font-medium ml-1 hover:underline"
                            onClick={() => setProductActive.mutate({ id: p.id, active: true })}>Resume</button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}

        {/* Register a depot */}
        <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Register internal depot</DialogTitle>
              <DialogDescription>The unit starts with one product and the default policy. You can change both afterwards.</DialogDescription>
            </DialogHeader>
            <div className="px-7 pb-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business unit *</label>
                <Select value={registerForm.business_unit} onValueChange={(v) => setRegisterForm({ ...registerForm, business_unit: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose the depot's unit" />
                    <SelectContent>
                      {candidateUnits.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name} ({u.code})</SelectItem>)}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product</label>
                <Select value={registerForm.product} onValueChange={(v) => setRegisterForm({ ...registerForm, product: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="LPG (default)" />
                    <SelectContent>
                      {products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Operations start</label>
                <Input type="date" value={registerForm.operations_start}
                  onChange={(e) => setRegisterForm({ ...registerForm, operations_start: e.target.value })} />
                <p className="text-xs text-gray-500 mt-1">
                  The cut-over from the workbook history (default today). For Kuchikau, prefer the server command
                  start_depot_operations: it picks the day after the imported workbooks.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <Input value={registerForm.notes} onChange={(e) => setRegisterForm({ ...registerForm, notes: e.target.value })} placeholder="Optional" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRegisterOpen(false)} disabled={register.isPending}>Cancel</Button>
              <Button onClick={() => register.mutate()} loading={register.isPending} disabled={!registerForm.business_unit}>Register</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add a product */}
        <Dialog open={!!capacityFor} onOpenChange={(o) => !o && setCapacityFor(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Storage capacity of {capacityFor?.business_unit_name}</DialogTitle>
              <DialogDescription>In the product&apos;s unit (kg for LPG; 50 tonnes = 50,000). Leave blank to stop checking.</DialogDescription>
            </DialogHeader>
            <div className="px-7 pb-4">
              <Input type="number" min="0" value={capacityValue} placeholder="e.g. 50000"
                onChange={(e) => setCapacityValue(e.target.value)} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCapacityFor(null)}>Cancel</Button>
              <Button loading={setCapacity.isPending}
                onClick={() => capacityFor && setCapacity.mutate({ depot: capacityFor, capacity: capacityValue === '' ? null : Number(capacityValue) })}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!addProductFor} onOpenChange={(o) => !o && setAddProductFor(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add product to {addProductFor?.business_unit_name}</DialogTitle>
              <DialogDescription>The product starts with the default policy.</DialogDescription>
            </DialogHeader>
            <div className="px-7 pb-4">
              <Select value={newProduct} onValueChange={setNewProduct}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose product" />
                  <SelectContent>
                    {products.filter((p) => !addProductFor?.products.some((dp) => dp.product === p.id && dp.is_active)).map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </SelectTrigger>
              </Select>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddProductFor(null)}>Cancel</Button>
              <Button disabled={!newProduct} loading={enableProduct.isPending}
                onClick={() => addProductFor && enableProduct.mutate({ depot: addProductFor, product: Number(newProduct) })}>Add</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {editing && (
          <PolicyDialog
            open={!!editing}
            onOpenChange={(o) => !o && setEditing(null)}
            depotName={editing.depot.business_unit_name}
            depotUnitId={editing.depot.business_unit}
            product={editing.product}
            units={units}
          />
        )}
        {history && (
          <PolicyHistoryDialog
            open={!!history}
            onOpenChange={(o) => !o && setHistory(null)}
            product={history.product}
            depotName={history.depot.business_unit_name}
          />
        )}
        <ConfirmDialog
          open={!!disabling}
          onOpenChange={(o) => !o && setDisabling(null)}
          title="Stop handling this product?"
          description={`${disabling?.depot.business_unit_name} will stop handling ${disabling?.product.product_name}. Its policy history is kept, and you can resume it later.`}
          confirmLabel="Stop handling"
          variant="destructive"
          onConfirm={() => disabling && setProductActive.mutate({ id: disabling.product.id, active: false })}
          loading={setProductActive.isPending}
        />
      </div>
    </AppLayout>
  )
}
