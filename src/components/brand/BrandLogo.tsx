import Image from 'next/image'
import { cn } from '@/lib/utils'

/**
 * The Bayscom Energy logo, cut tight from the original artwork on a transparent background.
 *  - "full": the arcs with BAYSCOM ENERGY under them; it already names the company, so don't
 *    set "Bayscom Energy" in text beside it.
 *  - "mark": the arcs alone, for small places (sidebar, icons).
 * Size it by height; the width follows. Its colours need a light background: on dark or brand
 * colours put it on a white panel (`onDark`).
 */
const ART = {
  full: { src: '/bayscom-logo.png', w: 708, h: 366 },
  mark: { src: '/bayscom-mark.png', w: 532, h: 268 },
}

export function BrandLogo({ variant = 'full', className = 'h-12', onDark = false, priority = false }: {
  variant?: 'full' | 'mark'; className?: string; onDark?: boolean; priority?: boolean
}) {
  const a = ART[variant]
  const img = (
    <Image src={a.src} alt="Bayscom Energy" width={a.w} height={a.h} priority={priority}
           className={cn('w-auto select-none', className)} />
  )
  return onDark ? <span className="inline-flex rounded-xl bg-white px-3 py-2 shadow-sm">{img}</span> : img
}
