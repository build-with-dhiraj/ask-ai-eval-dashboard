export function cn(...args: Array<string | undefined | null | false>): string {
  return args.filter(Boolean).join(' ')
}

export function fmtNumber(n: number, opts: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2, ...opts }).format(n)
}

export function fmtPct(n: number, digits = 2): string {
  return `${n.toFixed(digits)}%`
}

export function fmtCurrency(rupees: number): string {
  return `₹${rupees.toFixed(2)}`
}

export function fmtSeconds(s: number): string {
  return `${s.toFixed(2)}s`
}

export function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toString()
}
