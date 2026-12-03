/**
 * Whether a catalogue product is the station fuel `fuel` (LPG, AGO, PMS, DPK).
 * Imported products carry the fuel as their code (LPG is "Liquefied Petroleum
 * Gas", code LPG); products created in the app get a generated code, so the
 * name is accepted too — as the backend resolves it.
 */
export const isFuelProduct = (p: { code?: string | null; name?: string | null }, fuel: string): boolean => {
  const f = fuel.toUpperCase()
  return (p.code || '').toUpperCase() === f || (p.name || '').trim().toUpperCase() === f
}
