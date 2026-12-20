'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Banknote, FileText, Loader2 } from 'lucide-react'
import { format } from 'date-fns'
import { AppLayout } from '@/components/layout/AppLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import depotSupplyApi, { AGEING_LABELS, type UnitAccount } from '@/lib/depot-supply-api'

const n = (v: string | number | null | undefined) => Number(v ?? 0)
const money = (v: string | number | null | undefined) => `₦${n(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const qty = (v: string | number | null | undefined) => n(v).toLocaleString(undefined, { maximumFractionDigits: 2 })
const today = () => format(new Date(), 'yyyy-MM-dd')
const OLD = new Set(['31-60', '60+'])

export default function UnitAccountsPage() {
  const [asOf, setAsOf] = useState(today())
  const { data, isLoading } = useQuery({
    queryKey: ['depot-statements', asOf],
    queryFn: () => depotSupplyApi.statements(asOf === today() ? undefined : asOf),
  })
  const accounts = data ?? []
  const key = (a: UnitAccount) => `${a.depot_unit}-${a.customer}`
  const total = (field: 'sales' | 'profit' | 'paid' | 'balance') => accounts.reduce((t, a) => t + n(a[field]), 0)

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <Link href="/depot-supply" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-2">
              <ArrowLeft className="w-4 h-4 mr-1" /> Depot Supply
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">Unit Accounts</h1>
            <p className="text-gray-600 mt-1 max-w-3xl">
              Each unit&apos;s customer account with the depot: what it was sold, what it has paid, what it still owes and how old
              that is. Units pay like any customer: record the payment in Finance → Payments, by any method, including internal
              settlement.
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Before Kuchikau&apos;s depot operations began, the workbooks show what it supplied Garki and the dealers:{' '}
              <Link href="/station/kck/lpg/supply-book" className="text-[#780E20] hover:underline">the supply history</Link>.
            </p>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">As of</label>
            <Input type="date" value={asOf} max={today()} onChange={(e) => setAsOf(e.target.value || today())} />
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-10 text-gray-500"><Loader2 className="w-6 h-6 animate-spin text-[#780E20]" /></div>
            ) : accounts.length === 0 ? (
              <p className="px-5 py-10 text-sm text-gray-500 text-center">No sales from a depot yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100 text-sm">
                  <thead className="bg-gray-50">
                    <tr className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                      <th className="px-3 py-2 text-left">Unit</th><th className="px-3 py-2 text-right">Dispatches</th>
                      <th className="px-3 py-2 text-right">Quantity</th><th className="px-3 py-2 text-right">Sales</th>
                      <th className="px-3 py-2 text-right">Depot profit</th><th className="px-3 py-2 text-right">Paid</th>
                      <th className="px-3 py-2 text-right">Balance</th>
                      {AGEING_LABELS.map((b) => <th key={b} className="px-3 py-2 text-right">{b} days</th>)}
                      <th className="px-3 py-2 text-right">Oldest unpaid</th><th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {accounts.map((a) => (
                      <tr key={key(a)}>
                        <td className="px-3 py-2">
                          <div className="font-medium text-gray-900">{a.receiving_unit_name}</div>
                          <div className="text-xs text-gray-500">
                            owes {a.depot_name} · {a.customer_name}{a.customer_code && ` (${a.customer_code})`}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{a.dispatches}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{qty(a.quantity)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{money(a.sales)}</td>
                        <td className={`px-3 py-2 text-right tabular-nums ${n(a.profit) < 0 ? 'text-red-700' : ''}`}>{money(a.profit)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-green-700">{money(a.paid)}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-semibold">{money(a.balance)}</td>
                        {AGEING_LABELS.map((b) => (
                          <td key={b} className={`px-3 py-2 text-right tabular-nums ${OLD.has(b) && n(a.ageing[b]) > 0 ? 'text-red-700 font-medium' : ''}`}>
                            {n(a.ageing[b]) ? money(a.ageing[b]) : '—'}
                          </td>
                        ))}
                        <td className="px-3 py-2 text-right">
                          {a.oldest_unpaid_days !== null ? `${a.oldest_unpaid_days} days` : '—'}
                          {a.oldest_unpaid && <div className="text-xs text-gray-500">{a.oldest_unpaid}</div>}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex justify-end gap-1">
                            <Link href={`/customers/${a.customer}`}>
                              <Button size="sm" variant="outline"><FileText className="w-4 h-4 mr-1" />Account</Button>
                            </Link>
                            {n(a.balance) > 0 && (
                              <Link href="/finance/payments">
                                <Button size="sm" variant="outline"><Banknote className="w-4 h-4 mr-1" />Record payment</Button>
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {accounts.length > 1 && (
                    <tfoot className="bg-gray-50/60 font-medium">
                      <tr>
                        <td className="px-3 py-2" colSpan={3}>Total</td>
                        <td className="px-3 py-2 text-right tabular-nums">{money(total('sales'))}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{money(total('profit'))}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-green-700">{money(total('paid'))}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{money(total('balance'))}</td>
                        <td colSpan={AGEING_LABELS.length + 2} />
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
