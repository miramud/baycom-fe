'use client'

import { useState } from 'react'
import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { PublicPageHeader } from '@/components/layout/PublicPageHeader'
import { Clock, ExternalLink, Mail, MapPin, Phone, Send } from 'lucide-react'

const EMAIL = 'info@bayscomenergy.com'
const ADDRESS = 'No. 45, T.O.S. Benson Crescent, Utako District, Abuja'
const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ADDRESS}, Nigeria`)}`
const PRODUCTS = ['PMS (petrol)', 'AGO (diesel)', 'DPK (kerosene)', 'LPG (cooking gas)', 'CNG', 'Something else']

const field = 'w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-[#8B1A1A] focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/20'

/** Contact details, and a supply request that opens the visitor's email with everything filled in. */
export default function ContactPage() {
  const [f, setF] = useState({ name: '', company: '', phone: '', product: PRODUCTS[1], quantity: '', where: '', note: '' })
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })

  const send = (e: React.FormEvent) => {
    e.preventDefault()
    const subject = `Supply request: ${f.product}${f.quantity ? `, ${f.quantity}` : ''}`
    const body = [
      `Name: ${f.name}`, f.company && `Company: ${f.company}`, `Phone: ${f.phone}`,
      `Product: ${f.product}`, f.quantity && `Quantity: ${f.quantity}`, f.where && `Deliver to: ${f.where}`,
      f.note && `\n${f.note}`,
    ].filter(Boolean).join('\n')
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />
      <PublicPageHeader eyebrow="Contact" title="Talk to us"
        intro="Customers, partners and neighbours alike: tell us what you need and our team will come back to you."
        image="/reception-area-2.png" />

      <section className="py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-5 lg:px-8">
          {/* Supply request */}
          <form onSubmit={send} className="rounded-2xl border border-gray-200 p-7 lg:col-span-3">
            <h2 className="text-2xl font-bold tracking-tight">Request a supply</h2>
            <p className="mt-1 text-sm text-gray-500">Fill this in and your email app opens with the request ready to send to {EMAIL}.</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-gray-700">Your name
                <input required value={f.name} onChange={set('name')} className={`mt-1.5 ${field}`} autoComplete="name" /></label>
              <label className="block text-sm font-medium text-gray-700">Company <span className="font-normal text-gray-400">(optional)</span>
                <input value={f.company} onChange={set('company')} className={`mt-1.5 ${field}`} autoComplete="organization" /></label>
              <label className="block text-sm font-medium text-gray-700">Phone
                <input required type="tel" value={f.phone} onChange={set('phone')} className={`mt-1.5 ${field}`} autoComplete="tel" placeholder="0803 000 0000" /></label>
              <label className="block text-sm font-medium text-gray-700">Product
                <select value={f.product} onChange={set('product')} className={`mt-1.5 bg-white ${field}`}>
                  {PRODUCTS.map(p => <option key={p}>{p}</option>)}
                </select></label>
              <label className="block text-sm font-medium text-gray-700">Quantity
                <input value={f.quantity} onChange={set('quantity')} className={`mt-1.5 ${field}`} placeholder="e.g. 33,000 litres or 10 tonnes" /></label>
              <label className="block text-sm font-medium text-gray-700">Deliver to
                <input value={f.where} onChange={set('where')} className={`mt-1.5 ${field}`} placeholder="Town or site" /></label>
              <label className="block text-sm font-medium text-gray-700 sm:col-span-2">Anything else <span className="font-normal text-gray-400">(optional)</span>
                <textarea rows={3} value={f.note} onChange={set('note')} className={`mt-1.5 ${field}`} placeholder="Dates, how often, payment terms…" /></label>
            </div>

            <button type="submit" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#8B1A1A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6b1414]">
              <Send className="h-4 w-4" /> Write the email
            </button>
          </form>

          {/* Details */}
          <aside className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl bg-gray-50 p-7">
              <h2 className="text-lg font-semibold">Head office</h2>
              <ul className="mt-5 space-y-4 text-sm text-gray-700">
                <li className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#F08C2E]" />
                  <span>{ADDRESS}, Nigeria<br />
                    <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 font-medium text-[#8B1A1A] hover:underline">
                      Open in Google Maps <ExternalLink className="h-3.5 w-3.5" /></a></span></li>
                <li className="flex gap-3"><Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#F08C2E]" />
                  <span><a href="tel:+2348037867867" className="hover:underline">+234 803 786 7867</a><br />
                    <a href="tel:+2348137900018" className="hover:underline">+234 813 790 0018</a></span></li>
                <li className="flex gap-3"><Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#F08C2E]" />
                  <a href={`mailto:${EMAIL}`} className="hover:underline">{EMAIL}</a></li>
              </ul>
            </div>

            <div className="rounded-2xl bg-gray-50 p-7">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><Clock className="h-5 w-5 text-[#F08C2E]" />Opening hours</h2>
              <dl className="mt-4 space-y-2 text-sm">
                {[['Monday to Friday', '8:00 AM to 5:00 PM'], ['Saturday', '9:00 AM to 2:00 PM'], ['Sunday', 'Closed']].map(([d, h]) => (
                  <div key={d} className="flex justify-between"><dt className="text-gray-600">{d}</dt><dd className="font-medium">{h}</dd></div>
                ))}
              </dl>
              <p className="mt-5 border-t border-gray-200 pt-4 text-sm text-gray-600">
                Urgent operational matters, any time: <a href="tel:+2348037867867" className="font-semibold text-[#8B1A1A] hover:underline">+234 803 786 7867</a>
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 p-7">
              <h2 className="text-lg font-semibold">Partnerships</h2>
              <p className="mt-2 text-sm text-gray-600">
                Our partnerships work because of open, honest communication and professionalism on all sides. To
                explore working together, write to <a href={`mailto:${EMAIL}`} className="font-medium text-[#8B1A1A] hover:underline">{EMAIL}</a>.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
