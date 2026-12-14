/**
 * Canonical Currency & Monetary Formatting Utility for The Sniff Co. Admin Dashboard
 *
 * System Contract:
 * All monetary amounts received from the backend API (order totals, variant prices,
 * inventory valuation, collected revenue, coupon caps) are in authoritative INTEGER RUPEES (INR).
 *
 * This utility eliminates the errant "/ 100" divisions and guarantees consistent,
 * professional Indian Rupee formatting across every admin screen.
 */

export interface FormatCurrencyOptions {
  /** Include decimal paise digits (e.g. ₹798.00 instead of ₹798) */
  showDecimals?: boolean;
  /** Fallback string if value is null or undefined */
  fallback?: string;
}

/**
 * Format an authoritative integer rupee amount into Indian standard notation.
 * Examples:
 *   formatCurrency(798) => "₹798"
 *   formatCurrency(12230) => "₹12,230"
 *   formatCurrency(798, { showDecimals: true }) => "₹798.00"
 */
export function formatCurrency(
  amountInr: number | null | undefined,
  options?: FormatCurrencyOptions
): string {
  if (amountInr === null || amountInr === undefined || isNaN(amountInr)) {
    return options?.fallback ?? '₹0';
  }

  const showDecimals = options?.showDecimals ?? false;
  const safeVal = Math.round(Number(amountInr));

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safeVal);
}

/**
 * Backward-compatible alias for formatCurrency
 */
export const formatInr = formatCurrency;
