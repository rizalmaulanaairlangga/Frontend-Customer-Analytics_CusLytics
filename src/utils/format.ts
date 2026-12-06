export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}, locale = 'id-ID'): string {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatCurrency(value: number, currencyCode: string, maximumFractionDigits = 2, locale = 'id-ID'): string {
  try {
    return formatNumber(value, { style: 'currency', currency: currencyCode, maximumFractionDigits }, locale)
  } catch {
    return formatNumber(value, { maximumFractionDigits }, locale)
  }
}
