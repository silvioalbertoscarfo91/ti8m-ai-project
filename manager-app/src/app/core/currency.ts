/**
 * Format integer cents (CHF, VAT-inclusive gross) as `CHF X.YY`.
 * All money in this app is integer cents — never floats.
 */
export function formatChf(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(cents));
  const whole = Math.trunc(abs / 100);
  const fraction = (abs % 100).toString().padStart(2, '0');
  return `${sign}CHF ${whole}.${fraction}`;
}
