// Prices as the sheet at datacircle.dev shows them. Written without Intl, which some Android builds of Hermes lack.

function grouped(whole: string): string {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/**
 * Dollars for 1,000: two decimals, cents kept to two significant digits below $1, like $0.017 or $0.10. "–" when there
 * is none.
 */
export function formatPerThousand(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '–'
  const sign = value < 0 ? '-' : ''
  const size = Math.abs(value)
  if (size > 0 && size < 1) {
    const rounded = Number(size.toPrecision(2))
    // Two significant digits, then the zeros past the second decimal dropped: $0.0005, $0.017, $0.10.
    const written = rounded.toFixed(Math.max(2, 1 - Math.floor(Math.log10(rounded)))).replace(/(\.\d\d\d*?)0+$/, '$1')
    return `${sign}$${written}`
  }
  const [whole, cents] = size.toFixed(2).split('.')
  return `${sign}$${grouped(whole!)}.${cents}`
}
