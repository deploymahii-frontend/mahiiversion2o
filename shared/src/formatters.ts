/**
 * Format integer paise into Indian Rupee display string (e.g., 24900 -> "₹249.00" or "₹249").
 */
export function formatINR(paise: number, showDecimals = false): string {
  if (!Number.isFinite(paise)) {
    throw new RangeError('Monetary amount in paise must be a finite number');
  }
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 2,
  }).format(rupees);
}

/**
 * Format an ISO date or Date instance into DD-MM-YYYY in Asia/Kolkata timezone.
 */
export function formatIndianDate(input: Date | string): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid date provided to formatIndianDate');
  }
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date);

  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  return `${day}-${month}-${year}`;
}

/**
 * Validate and normalize an Indian mobile number to +91XXXXXXXXXX format.
 */
export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  const tenDigits =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
        ? digits.slice(1)
        : digits;

  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return null;
  }
  return `+91${tenDigits}`;
}
