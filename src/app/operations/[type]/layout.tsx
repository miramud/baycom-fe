import { notFound } from 'next/navigation'

// Only peddling and trading operations are served by the shared [type]/[activity] pages.
const ALLOWED_TYPES = ['peddling', 'trading']

export default async function OperationTypeLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ type: string }>
}) {
  const { type } = await params
  if (!ALLOWED_TYPES.includes(type)) notFound()
  return children
}
