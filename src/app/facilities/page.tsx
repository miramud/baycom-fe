'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { PublicPageHeader } from '@/components/layout/PublicPageHeader'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

const PHOTOS = [
  { src: '/office-exterior-1.png', caption: 'Head office, front view', area: 'Head office' },
  { src: '/office-exterior-2.png', caption: 'Head office courtyard', area: 'Head office' },
  { src: '/lpg-plant.png', caption: 'LPG plant equipment', area: 'LPG plant' },
  { src: '/reception-area-1.png', caption: 'Main reception desk', area: 'Reception' },
  { src: '/reception-area-2.png', caption: 'Reception and waiting area', area: 'Reception' },
  { src: '/visitor-lounge-1.png', caption: 'Visitor lounge', area: 'Reception' },
  { src: '/visitor-lounge-2.png', caption: 'Visitors\' waiting area', area: 'Reception' },
  { src: '/workstation-1.png', caption: 'Open plan workspace', area: 'Workspaces' },
  { src: '/workstation-2.png', caption: 'Workstations', area: 'Workspaces' },
  { src: '/boardroom-1.png', caption: 'Conference room', area: 'Boardrooms' },
  { src: '/boardroom-2.png', caption: 'Boardroom', area: 'Boardrooms' },
  { src: '/private-office-1.png', caption: 'Executive office', area: 'Private offices' },
  { src: '/private-office-2.png', caption: 'Private office', area: 'Private offices' },
  { src: '/private-office-3.png', caption: 'Office space', area: 'Private offices' },
]
const AREAS = ['All', ...Array.from(new Set(PHOTOS.map(p => p.area)))]

export default function FacilitiesPage() {
  const [area, setArea] = useState('All')
  const shown = useMemo(() => PHOTOS.filter(p => area === 'All' || p.area === area), [area])
  const [open, setOpen] = useState<number | null>(null)

  const step = useCallback((d: number) => setOpen(i => (i === null ? null : (i + d + shown.length) % shown.length)), [shown.length])
  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, step])

  const photo = open === null ? null : shown[open]

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />
      <PublicPageHeader eyebrow="Facilities" title="Where the work happens"
        intro="Our head office in Utako, Abuja and our LPG plant. Alongside our stations, peddler trucks, haulage fleet and storage, they keep our operations efficient and our customers well served."
        image="/office-exterior-2.png" />

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Filter by area */}
          <div role="tablist" aria-label="Show photos of" className="flex flex-wrap gap-2">
            {AREAS.map(a => (
              <button key={a} role="tab" aria-selected={area === a} onClick={() => setArea(a)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${area === a ? 'bg-[#8B1A1A] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                {a}{a !== 'All' && <span className="ml-1.5 opacity-60">{PHOTOS.filter(p => p.area === a).length}</span>}
              </button>
            ))}
          </div>

          {/* Gallery */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p, i) => (
              <button key={p.src} onClick={() => setOpen(i)}
                className={`group relative overflow-hidden rounded-2xl bg-gray-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F08C2E] ${i === 0 && area === 'All' ? 'aspect-[4/3] sm:col-span-2 sm:row-span-2 sm:aspect-auto' : 'aspect-[4/3]'}`}>
                <Image src={p.src} alt={p.caption} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                  className="scale-[1.04] object-cover transition duration-500 group-hover:scale-110" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10">
                  <span className="block text-xs font-medium uppercase tracking-wider text-white/70">{p.area}</span>
                  <span className="block font-semibold text-white">{p.caption}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Viewer */}
      {photo && (
        <div role="dialog" aria-modal="true" aria-label={photo.caption}
          className="fixed inset-0 z-[60] flex flex-col bg-black/95" onClick={() => setOpen(null)}>
          <div className="flex items-center justify-between p-4 text-white">
            <p className="text-sm"><span className="text-white/60">{photo.area} · </span>{photo.caption}
              <span className="ml-3 text-white/40">{(open ?? 0) + 1} of {shown.length}</span></p>
            <button aria-label="Close" onClick={() => setOpen(null)} className="rounded-full p-2 hover:bg-white/10"><X className="h-6 w-6" /></button>
          </div>
          <div className="relative flex-1" onClick={e => e.stopPropagation()}>
            <Image src={photo.src} alt={photo.caption} fill sizes="100vw" className="object-contain" />
            <button aria-label="Previous photo" onClick={() => step(-1)}
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"><ChevronLeft className="h-6 w-6" /></button>
            <button aria-label="Next photo" onClick={() => step(1)}
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"><ChevronRight className="h-6 w-6" /></button>
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  )
}
