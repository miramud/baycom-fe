import Image from 'next/image'

/** The top of every public page: a short title over a dimmed photo, in the landing page's style. */
export function PublicPageHeader({ eyebrow, title, intro, image = '/lpg-plant.png' }: {
  eyebrow: string
  title: string
  intro?: string
  image?: string
}) {
  return (
    <section className="relative isolate overflow-hidden bg-[#2a0b0b] text-white">
      <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-40" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#2a0b0b] via-[#2a0b0b]/85 to-[#2a0b0b]/30" />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-[#F08C2E]">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight md:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg text-white/80">{intro}</p>}
      </div>
    </section>
  )
}
