export interface SanitizeDecimalOptions {
  maxIntDigits?: number;
  maxDecimals?: number;
  allowNegative?: boolean;
}

export interface SanitizeDecimalResult {
  value: string;
  clamped: boolean;
}

/**
 * Sanitizes free-typed decimal strings to prevent zero-spamming ("000000"),
 * scientific notation quirks, and layout-breaking multi-dozen-digit integers.
 */
export function sanitizeDecimalInput(
  raw: string,
  options: SanitizeDecimalOptions = {}
): SanitizeDecimalResult {
  const { maxIntDigits = 12, maxDecimals = 4, allowNegative = false } = options;

  let cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned) return { value: '', clamped: false };

  let sign = '';
  if (allowNegative && cleaned.startsWith('-')) {
    sign = '-';
    cleaned = cleaned.slice(1);
  }

  // Keep only digits and first dot
  let seenDot = false;
  let normalized = '';
  for (const ch of cleaned) {
    if (ch >= '0' && ch <= '9') {
      normalized += ch;
    } else if (ch === '.' && !seenDot && maxDecimals > 0) {
      seenDot = true;
      normalized += '.';
    }
  }

  if (!normalized) {
    return { value: sign, clamped: false };
  }

  const hasDot = normalized.includes('.');
  const [rawInt = '', rawDec = ''] = normalized.split('.');

  // Collapse redundant leading zeros: "0000" -> "0", "0012" -> "12", "" with dot -> "0"
  let intPart = rawInt.replace(/^0+(?=\d)/, '');
  if (intPart === '' && hasDot) {
    intPart = '0';
  }
  if (/^0+$/.test(intPart)) {
    intPart = '0';
  }

  let clamped = false;
  if (intPart.length > maxIntDigits) {
    intPart = intPart.slice(0, maxIntDigits);
    clamped = true;
  }

  let decPart = rawDec;
  if (decPart.length > maxDecimals) {
    decPart = decPart.slice(0, maxDecimals);
    clamped = true;
  }

  const finalStr = hasDot ? `${sign}${intPart}.${decPart}` : `${sign}${intPart}`;
  return { value: finalStr, clamped };
}

export function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function formatBoundedNumber(
  val: number,
  options: {
    locale?: string;
    minFractionDigits?: number;
    maxFractionDigits?: number;
    compactThreshold?: number;
  } = {}
): string {
  const {
    locale = 'en-US',
    minFractionDigits = 0,
    maxFractionDigits = 2,
    compactThreshold = 1_000_000_000_000,
  } = options;

  if (!Number.isFinite(val)) return '0';
  if (Math.abs(val) >= compactThreshold) {
    return new Intl.NumberFormat(locale, {
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(val);
  }
  return val.toLocaleString(locale, {
    minimumFractionDigits: minFractionDigits,
    maximumFractionDigits: maxFractionDigits,
  });
}
