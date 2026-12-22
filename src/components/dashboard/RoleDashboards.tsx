'use client'

/**
 * Dashboards that follow the person's job (GET reports/dashboard/my/): unit staff, the fleet
 * manager and HR get their own; accounts get a strip of their work above the company view.
 */
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { formatCurrency } from '@/lib/utils'
import {
  AlertTriangle, ArrowRight, Banknote, Boxes, ClipboardCheck, FileText, Fuel, Package, Route, Truck, Users, Wallet,
  Wrench, Plane, CheckCircle2,
} from 'lucide-react'

export interface MyDashboard {
  kind: 'management' | 'accounts' | 'unit' | 'fleet' | 'hr'
  period: { label?: string }
  mine: { open_memos: number; memos_sent_back: number; open_requests: number }
  accounts?: {
    deposits_to_verify: { count: number; amount: number }
    customers_owing: { count: number; amount: number }
    expenses_to_approve: number
    payroll_to_pay: { count: number; amount: number }
  }
  unit?: {
    units: { id: number; name: string; activity_type: string }[]
    today: { sales: number; quantity: number; lodged: number; to_lodge: number; cash?: number }
    unpaid_loads?: { count: number; customers: number; other_units: number } | null
    month: { sales: number; quantity: number }
    customers_owing: { count: number; amount: number; top: { name: string; current_balance: number | string }[] }
    stock: { product: string; unit: string; available: number }[]
    depot?: {
      name: string; code: string; latest_month: string | null; capacity_kg: number | null
      tank: { kg: number; as_of: string | null }
      month: { received_kg?: number; trucks?: number; loaded_kg?: number; off_sheet_kg?: number; transit_loss_kg?: number }
      trucks: { unit: string; on_board_kg: number; as_of: string | null; capacity_kg: number | null; plates: string[] }[]
      on_order?: { kg: number; orders: { po: string; supplier: string | null; kg: number }[] }
    } | null
    station?: {
      name: string; code: string; product: string; latest_month: string | null; capacity_kg: number | null
      month: { sold_kg: number; sales: number; accessories: number; takings: number; banked: number; to_bank: number
               days_recorded: number; days_unbanked: number }
      tank: { kg: number; as_of: string | null }
      last_drop: { date: string; kg: number } | null
    } | null
  }
  fleet?: {
    trips: { total: number; completed: number; aym_shafa: number; bayscom: number }
    haulage_income: number; income?: number; net?: number; salaries_and_other?: number
    trip_costs: number
    maintenance: { count: number; amount: number }
    aym_shafa_owes: number
    trucks: { total: number; on_the_road: number }
    on_the_road: { id: number; trip_number: string; vehicle__plate_number: string; origin_state: string; destination_state: string; trip_date: string }[]
  }
  hr?: {
    staff: { active: number; on_leave: number; total: number }
    payroll: { id: number; number: string; status: string; gross: number; net: number } | null
    requests_waiting: Record<'travel' | 'fuel' | 'maintenance' | 'stores', number>
    stores_to_issue: number
    assets: { in_use: number; under_maintenance: number; total: number }
  }
}

function Tile({ label, value, sub, icon: Icon, tone = 'text-gray-900', href }: {
  label: string; value: string | number; sub?: string; icon: any; tone?: string; href?: string
}) {
  const body = (
    <Card className={`h-full ${href ? 'hover:shadow-md transition-shadow' : ''}`}>
      <CardContent className="p-5 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className={`text-2xl font-bold mt-1 ${tone}`}>{value}</p>
          {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
        </div>
        <div className="w-10 h-10 rounded-xl bg-[#780E20]/10 text-[#780E20] flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5" />
        </div>
      </CardContent>
    </Card>
  )
  return href ? <Link href={href} className="block">{body}</Link> : body
}

function Actions({ items }: { items: { label: string; href: string }[] }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Quick actions</CardTitle></CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {items.map(a => (
          <Link key={a.href} href={a.href}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:border-[#780E20] hover:text-[#780E20]">
            {a.label} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}

/** What the person raised and is still waiting on — on every dashboard. */
export function MyItems({ mine }: { mine: MyDashboard['mine'] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <Tile label="My open memos" value={mine.open_memos} icon={FileText} href="/procurement/memos"
            sub={mine.memos_sent_back ? `${mine.memos_sent_back} sent back to you for changes` : 'Drafts and memos in review'}
            tone={mine.memos_sent_back ? 'text-red-600' : 'text-gray-900'} />
      <Tile label="My requests waiting" value={mine.open_requests} icon={ClipboardCheck} href="/hr/requests/travel"
            sub="Travel, fuel, maintenance and stores" />
      <Tile label="Raise something" value="Memo or request" icon={ArrowRight} href="/procurement/memos/create"
            sub="Needs money or approval? Write a memo" />
    </div>
  )
}

export function AccountsStrip({ a }: { a: NonNullable<MyDashboard['accounts']> }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Tile label="Deposits to verify" value={a.deposits_to_verify.count} icon={Banknote}
            sub={formatCurrency(a.deposits_to_verify.amount)} href="/finance/cash-bank/receipt-verification"
            tone={a.deposits_to_verify.count ? 'text-[#D6892E]' : 'text-gray-900'} />
      <Tile label="Customers owing" value={formatCurrency(a.customers_owing.amount)} icon={AlertTriangle}
            sub={`${a.customers_owing.count} customer${a.customers_owing.count === 1 ? '' : 's'}`}
            href="/finance/receivables/debtors" tone="text-red-600" />
      <Tile label="Expenses awaiting approval" value={a.expenses_to_approve} icon={Wallet} sub="Approved by management" />
      <Tile label="Payroll to pay" value={formatCurrency(a.payroll_to_pay.amount)} icon={Users}
            sub={`${a.payroll_to_pay.count} approved payroll${a.payroll_to_pay.count === 1 ? '' : 's'}`} href="/hr/payroll" />
    </div>
  )
}

const kg = (n: number | undefined) => `${Math.round(n ?? 0).toLocaleString()} kg`
const day = (iso: string | null) => iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

/** The bulk depot (Kuchikau): it buys, holds and loads the peddling truck at cost. No sales, cash or customers. */
function DepotDashboard({ dep, mine }: { dep: NonNullable<NonNullable<MyDashboard['unit']>['depot']>; mine: MyDashboard['mine'] }) {
  const base = `/station/${dep.code}/lpg`
  const m = dep.month
  const fill = dep.capacity_kg ? Math.round(dep.tank.kg / dep.capacity_kg * 100) : null
  const secondary = 'inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm hover:border-[#780E20] hover:text-[#780E20]'
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={base} className="inline-flex items-center gap-2 rounded-lg bg-[#780E20] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5f0b19]">
          <Truck className="w-4 h-4" /> Depot Day: receive or load a truck
        </Link>
        <Link href={`${base}/supplier-trucks`} className={secondary}>Supplier trucks</Link>
        <Link href={`${base}/monthly`} className={secondary}>Monthly report</Link>
      </div>
      {(dep.on_order?.orders.length ?? 0) > 0 && (
        <Link href={`${base}/supplier-trucks`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-[#164E20]/5 ring-1 ring-[#164E20]/20 px-4 py-3 text-sm hover:ring-[#164E20]/40">
          <Package className="w-4 h-4 text-[#164E20]" />
          <span className="font-semibold text-[#164E20]">On order: {kg(dep.on_order!.kg)} to receive</span>
          <span className="text-gray-600">
            {dep.on_order!.orders.map(o => `${o.po}${o.supplier ? ` (${o.supplier})` : ''} ${kg(o.kg)}`).join(' · ')}
          </span>
          <span className="ml-auto inline-flex items-center gap-1 font-medium text-[#164E20]">Receive the truck <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile label="Gas in the tank" value={kg(dep.tank.kg)} icon={Fuel} href={base}
              sub={`${fill !== null ? `${fill}% of ${kg(dep.capacity_kg ?? 0)}` : ''}${dep.tank.as_of ? ` · ${day(dep.tank.as_of)}` : ''}`} />
        <Tile label="Supplier trucks in" value={kg(m.received_kg)} icon={Package} href={`${base}/supplier-trucks`}
              sub={`${m.trucks ?? 0} truck${m.trucks === 1 ? '' : 's'}${m.transit_loss_kg ? ` · ${kg(m.transit_loss_kg)} lost on the road` : ''}`} />
        <Tile label="Loaded out" value={kg(m.loaded_kg)} icon={Truck} href={`${base}/monthly`} sub="Onto the peddling truck, at cost" />
        <Tile label="Not on the sheet" value={kg(m.off_sheet_kg)} icon={AlertTriangle} href={base}
              sub="Left on the truck with no pickup recorded" tone={(m.off_sheet_kg ?? 0) > 0 ? 'text-[#D6892E]' : 'text-green-700'} />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Truck className="w-4 h-4" /> Trucks this depot fills</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {dep.trucks.map(t => {
            const pct = t.capacity_kg ? Math.min(100, Math.round(t.on_board_kg / t.capacity_kg * 100)) : null
            return (
              <div key={t.unit}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{t.unit}{t.plates.length ? <span className="text-gray-400 font-normal"> · {t.plates.join(', ')}</span> : null}</span>
                  <span className="font-semibold">{kg(t.on_board_kg)} on board{t.capacity_kg ? ` of ${kg(t.capacity_kg)}` : ''}</span>
                </div>
                {pct !== null && (
                  <div className="mt-1.5 h-2 rounded-full bg-gray-100 overflow-hidden">
                    <div className={`h-full ${pct < 25 ? 'bg-[#D6892E]' : 'bg-[#780E20]'}`} style={{ width: `${pct}%` }} />
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  {t.as_of ? `As at the close of ${day(t.as_of)}. ` : ''}
                  {pct === null ? 'Set the truck’s capacity in the asset register to see how full it is.'
                    : pct < 25 ? 'Running low: due back to load.' : 'The truck comes back to load when this runs low.'}
                </p>
              </div>
            )
          })}
        </CardContent>
      </Card>
      <MyItems mine={mine} />
    </div>
  )
}

/** A filling station (Garki): the attendant's pumps, takings to bank, tank and the truck's drops. */
function StationDashboard({ st, mine }: { st: NonNullable<NonNullable<MyDashboard['unit']>['station']>; mine: MyDashboard['mine'] }) {
  const base = `/station/${st.code}/${st.product || 'lpg'}`
  const m = st.month
  const fill = st.capacity_kg ? Math.round(st.tank.kg / st.capacity_kg * 100) : null
  const secondary = 'inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm hover:border-[#780E20] hover:text-[#780E20]'
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`${base}/pump-readings`} className="inline-flex items-center gap-2 rounded-lg bg-[#780E20] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5f0b19]">
          <Fuel className="w-4 h-4" /> Record pump readings
        </Link>
        <Link href={`${base}/lodgements`} className={secondary}>Lodge the day&apos;s cash</Link>
        <Link href={base} className={secondary}>Station day</Link>
        <Link href={`${base}/accessories`} className={secondary}>Sell an accessory</Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile label="Gas sold this month" value={kg(m.sold_kg)} icon={Fuel} href={`${base}/pump-readings`}
              sub={`${formatCurrency(m.sales)} · ${m.days_recorded} day${m.days_recorded === 1 ? '' : 's'} recorded`} />
        <Tile label="Still to bank" value={formatCurrency(m.to_bank)} icon={Wallet} href={`${base}/lodgements`}
              sub={`Takings ${formatCurrency(m.takings)} · banked ${formatCurrency(m.banked)}`}
              tone={m.to_bank > 0 ? 'text-[#D6892E]' : 'text-green-700'} />
        <Tile label="Gas in the tank" value={kg(st.tank.kg)} icon={Boxes} href={base}
              sub={`${fill !== null ? `${fill}% of ${kg(st.capacity_kg ?? 0)}` : ''}${st.tank.as_of ? ` · ${day(st.tank.as_of)}` : ''}`} />
        <Tile label="Last drop from the truck" value={st.last_drop ? kg(st.last_drop.kg) : 'None yet'} icon={Truck} href={`${base}/drops`}
              sub={st.last_drop ? day(st.last_drop.date) : 'The peddler’s truck tops the tank up'} />
      </div>
      {m.days_unbanked > 0 && (
        <Link href={`${base}/lodgements`} className="flex items-center gap-2 rounded-xl bg-[#D6892E]/10 ring-1 ring-[#D6892E]/30 px-4 py-3 text-sm text-[#8a5517] hover:ring-[#D6892E]/60">
          <AlertTriangle className="w-4 h-4" /> {m.days_unbanked} day{m.days_unbanked === 1 ? '' : 's'} this month with takings not fully banked
          <span className="ml-auto inline-flex items-center gap-1 font-medium">Cash &amp; lodgements <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
      )}
      <MyItems mine={mine} />
    </div>
  )
}

function UnitDashboard({ d, mine }: { d: NonNullable<MyDashboard['unit']>; mine: MyDashboard['mine'] }) {
  const lpg = d.units.some(u => u.activity_type?.startsWith('lpg'))
  const qtyUnit = lpg ? 'kg' : 'L'
  // The officer's own unit pages (peddling / trading): /operations/<type>/<product>
  const unitBase = (() => {
    const t = d.units.find(u => /_(peddling|trading)$/.test(u.activity_type || ''))?.activity_type
    if (!t) return null
    const [product, kind] = t.split('_')
    return `/operations/${kind}/${product}`
  })()
  // A trading unit's customers pay later by transfer: no day's cash to lodge, loads to chase instead
  const trading = !!unitBase?.startsWith('/operations/trading/')
  const secondary = 'inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm hover:border-[#780E20] hover:text-[#780E20]'
  return (
    <div className="space-y-6">
      {unitBase && (
        <div className="flex flex-wrap items-center gap-2">
          <Link href={unitBase} className="inline-flex items-center gap-2 rounded-lg bg-[#780E20] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5f0b19]">
            <Banknote className="w-4 h-4" /> {trading ? 'Record a load' : <>Record today&apos;s sales</>}
          </Link>
          {trading
            ? <Link href={`${unitBase}/batch-report`} className={secondary}>Batch report</Link>
            : <Link href={`${unitBase}/lodgements`} className={secondary}>Lodge the day&apos;s cash</Link>}
          <Link href={`${unitBase}/payments`} className={secondary}>Customer paid</Link>
          <Link href={`${unitBase}/expenses`} className={secondary}>Expense</Link>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile label="Sales today" value={formatCurrency(d.today.sales)} icon={Banknote}
              sub={`${d.today.quantity.toLocaleString()} ${qtyUnit} sold`} href={unitBase ?? undefined} />
        {trading && d.unpaid_loads ? (
          <Tile label="Unpaid loads" value={d.unpaid_loads.count} icon={Wallet}
                sub={`Customers ${formatCurrency(d.unpaid_loads.customers)} · peddling ${formatCurrency(d.unpaid_loads.other_units)}`}
                tone={d.unpaid_loads.count ? 'text-[#D6892E]' : 'text-green-700'}
                href={`${unitBase}/batch-report`} />
        ) : (
          <Tile label="Still to lodge today" value={formatCurrency(d.today.to_lodge)} icon={Wallet}
                sub={`Cash taken ${formatCurrency(d.today.cash ?? d.today.sales)} · lodged ${formatCurrency(d.today.lodged)}`}
                tone={d.today.to_lodge > 0 ? 'text-[#D6892E]' : 'text-green-700'}
                href={unitBase ? `${unitBase}/lodgements` : undefined} />
        )}
        <Tile label="Sales this month" value={formatCurrency(d.month.sales)} icon={Banknote}
              sub={`${d.month.quantity.toLocaleString()} ${qtyUnit}`} href={unitBase ? `${unitBase}/monthly` : undefined} />
        <Tile label="Customers owing" value={formatCurrency(d.customers_owing.amount)} icon={AlertTriangle}
              href={unitBase ? `${unitBase}/customer-sales` : undefined}
              sub={`${d.customers_owing.count} customer${d.customers_owing.count === 1 ? '' : 's'}`}
              tone={d.customers_owing.amount > 0 ? 'text-red-600' : 'text-gray-900'} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Boxes className="w-4 h-4" /> Stock</CardTitle></CardHeader>
          <CardContent>
            {d.stock.length ? (
              <table className="w-full text-sm">
                <tbody>
                  {d.stock.map((s, i) => (
                    <tr key={i} className="border-t first:border-0">
                      <td className="py-2 font-medium">{s.product}</td>
                      <td className="py-2 text-gray-500">{s.unit}</td>
                      <td className="py-2 text-right font-semibold">{s.available.toLocaleString()} {qtyUnit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-sm text-gray-500">No stock recorded.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-red-500" /> Who owes us</CardTitle></CardHeader>
          <CardContent>
            {d.customers_owing.top.length ? (
              <table className="w-full text-sm">
                <tbody>
                  {d.customers_owing.top.map((c, i) => (
                    <tr key={i} className="border-t first:border-0">
                      <td className="py-2">{c.name}</td>
                      <td className="py-2 text-right font-semibold text-red-600">{formatCurrency(Number(c.current_balance))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-sm text-gray-500">Nobody owes this unit.</p>}
          </CardContent>
        </Card>
      </div>
      <MyItems mine={mine} />
    </div>
  )
}

function FleetDashboard({ d, mine }: { d: NonNullable<MyDashboard['fleet']>; mine: MyDashboard['mine'] }) {
  // Same sum as the Logistics P&L: all trip income less trip costs, repairs, salaries and other expenses
  const net = d.net ?? d.haulage_income - d.trip_costs - d.maintenance.amount
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile label="Trips this month" value={d.trips.total} icon={Route} href="/logistics/trips"
              sub={`${d.trips.completed} delivered · AYM-SHAFA ${d.trips.aym_shafa} · Bayscom ${d.trips.bayscom}`} />
        <Tile label="Haulage income" value={formatCurrency(d.income ?? d.haulage_income)} icon={Banknote}
              sub={`AYM-SHAFA ${formatCurrency(d.haulage_income)} · Trip costs ${formatCurrency(d.trip_costs)} · Repairs ${formatCurrency(d.maintenance.amount)} · Salaries & other ${formatCurrency(d.salaries_and_other ?? 0)}`} />
        <Tile label="Net after costs" value={formatCurrency(net)} icon={Wallet}
              tone={net >= 0 ? 'text-green-700' : 'text-red-600'} href="/logistics/reports" />
        <Tile label="AYM-SHAFA owes" value={formatCurrency(d.aym_shafa_owes)} icon={AlertTriangle}
              tone={d.aym_shafa_owes > 0 ? 'text-red-600' : 'text-green-700'} href="/logistics/trips" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Truck className="w-4 h-4" /> On the road ({d.trucks.on_the_road} of {d.trucks.total} trucks)</CardTitle></CardHeader>
          <CardContent>
            {d.on_the_road.length ? (
              <table className="w-full text-sm">
                <tbody>
                  {d.on_the_road.map(t => (
                    <tr key={t.id} className="border-t first:border-0">
                      <td className="py-2"><Link href={`/logistics/trips/${t.id}`} className="font-medium text-[#780E20] hover:underline">{t.trip_number}</Link></td>
                      <td className="py-2">{t.vehicle__plate_number}</td>
                      <td className="py-2 text-gray-600">{t.origin_state} → {t.destination_state}</td>
                      <td className="py-2 text-right text-gray-500">{t.trip_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-sm text-gray-500">No truck is on a trip right now.</p>}
          </CardContent>
        </Card>
        <Actions items={[
          { label: 'New trip', href: '/logistics/trips' },
          { label: 'Trip expense', href: '/logistics/trip-expenses' },
          { label: 'Maintenance', href: '/logistics/maintenance' },
          { label: 'Fleet', href: '/logistics/fleet' },
        ]} />
      </div>
      <MyItems mine={mine} />
    </div>
  )
}

function HRDashboard({ d, mine }: { d: NonNullable<MyDashboard['hr']>; mine: MyDashboard['mine'] }) {
  const waiting = Object.values(d.requests_waiting).reduce((a, b) => a + b, 0)
  const payrollStatus: Record<string, string> = { draft: 'Draft: awaiting approval', pending_approval: 'Awaiting approval',
    approved: 'Approved', paid: 'Paid', cancelled: 'Cancelled' }
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile label="Staff" value={d.staff.total} icon={Users} href="/hr/employees"
              sub={`${d.staff.active} active · ${d.staff.on_leave} on leave`} />
        <Tile label="This month's payroll" value={d.payroll ? formatCurrency(d.payroll.net) : 'Not prepared'}
              icon={Wallet} href={d.payroll ? `/hr/payroll/${d.payroll.id}` : '/hr/payroll/create'}
              sub={d.payroll ? `${payrollStatus[d.payroll.status] ?? d.payroll.status} · gross ${formatCurrency(d.payroll.gross)}` : 'Create the payroll for this month'}
              tone={d.payroll ? 'text-gray-900' : 'text-[#D6892E]'} />
        <Tile label="Requests to review" value={waiting} icon={ClipboardCheck}
              tone={waiting ? 'text-[#D6892E]' : 'text-gray-900'}
              sub={d.stores_to_issue ? `${d.stores_to_issue} store request(s) to issue` : 'Raised by staff'} />
        <Tile label="Assets" value={d.assets.total} icon={Package} href="/hr/assets"
              sub={`${d.assets.in_use} in use · ${d.assets.under_maintenance} under maintenance`} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Requests waiting for review</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {([
              ['Travel', d.requests_waiting.travel, Plane, '/hr/requests/travel'],
              ['Fuel', d.requests_waiting.fuel, Fuel, '/hr/requests/fuel'],
              ['Maintenance', d.requests_waiting.maintenance, Wrench, '/hr/requests/maintenance'],
              ['Stores', d.requests_waiting.stores, Boxes, '/hr/requests/consumables'],
            ] as const).map(([label, n, Icon, href]) => (
              <Link key={label} href={href} className="rounded-xl border border-gray-200 p-4 hover:border-[#780E20]">
                <Icon className="w-4 h-4 text-[#780E20]" />
                <p className="text-2xl font-bold mt-2">{n}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </Link>
            ))}
          </CardContent>
        </Card>
        <Actions items={[
          { label: 'Add employee', href: '/hr/employees/create' },
          { label: 'Payroll', href: '/hr/payroll' },
          { label: 'Compensation', href: '/hr/compensation' },
          { label: 'Assets', href: '/hr/assets' },
        ]} />
      </div>
      <MyItems mine={mine} />
    </div>
  )
}

export function RoleDashboard({ data }: { data: MyDashboard }) {
  // An officer of the depot alone gets the depot's own dashboard
  if (data.kind === 'unit' && data.unit?.depot && data.unit.units.every(u => u.activity_type === 'lpg_mega'))
    return <DepotDashboard dep={data.unit.depot} mine={data.mine} />
  // An attendant of a filling station alone gets the station's dashboard
  if (data.kind === 'unit' && data.unit?.station && data.unit.units.every(u => u.activity_type?.endsWith('_retail')))
    return <StationDashboard st={data.unit.station} mine={data.mine} />
  if (data.kind === 'unit' && data.unit) return <UnitDashboard d={data.unit} mine={data.mine} />
  if (data.kind === 'fleet' && data.fleet) return <FleetDashboard d={data.fleet} mine={data.mine} />
  if (data.kind === 'hr' && data.hr) return <HRDashboard d={data.hr} mine={data.mine} />
  return (
    <Card><CardContent className="py-10 text-center text-gray-500 flex flex-col items-center gap-2">
      <CheckCircle2 className="w-6 h-6" /> Nothing to show yet.
    </CardContent></Card>
  )
}
