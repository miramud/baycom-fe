/**
 * A naira amount in words, as written on vouchers, invoices and receipts:
 * 29580000 → "Twenty-Nine Million, Five Hundred and Eighty Thousand Naira Only"
 * 1500.5   → "One Thousand, Five Hundred Naira and Fifty Kobo Only"
 */
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
const SCALES: [number, string][] = [[1e12, 'Trillion'], [1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']]

/** 0–999 in words ("" for 0). */
function hundreds(n: number): string {
  const h = Math.floor(n / 100), rest = n % 100
  const parts: string[] = []
  if (h) parts.push(`${ONES[h]} Hundred`)
  if (rest) {
    const words = rest < 20 ? ONES[rest] : TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${ONES[rest % 10]}` : '')
    parts.push(h ? `and ${words}` : words)
  }
  return parts.join(' ')
}

/** A whole number in words, grouped by million, thousand… ("Zero" for 0). */
export function numberInWords(value: number): string {
  let n = Math.floor(Math.abs(value))
  if (n === 0) return 'Zero'
  const groups: string[] = []
  for (const [size, name] of SCALES) {
    if (n >= size) {
      groups.push(`${hundreds(Math.floor(n / size))} ${name}`)
      n %= size
    }
  }
  if (n) groups.push(groups.length && n < 100 ? `and ${hundreds(n)}` : hundreds(n))
  return groups.join(', ').replace(', and', ' and')
}

export function amountInWords(amount: number): string {
  const value = Math.round(Math.abs(Number(amount) || 0) * 100) / 100
  const naira = Math.floor(value)
  const kobo = Math.round((value - naira) * 100)
  const nairaWords = `${numberInWords(naira)} Naira`
  return kobo ? `${nairaWords} and ${numberInWords(kobo)} Kobo Only` : `${nairaWords} Only`
}
