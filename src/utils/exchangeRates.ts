export interface CurrencyMeta {
  code: string;
  name: string;
  symbol: string;
}

export const POPULAR_CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: '﷼' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM' },
  { code: 'THB', name: 'Thai Baht', symbol: '฿' },
  { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp' },
  { code: 'PKR', name: 'Pakistani Rupee', symbol: '₨' },
  { code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳' },
  { code: 'PHP', name: 'Philippine Peso', symbol: '₱' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'Mex$' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R' },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr' },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr' },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł' },
];

// Up-to-date reference baseline relative to 1 USD (used only when 100% offline with no cache)
export const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  INR: 93.0982,
  EUR: 0.9239,
  GBP: 0.7708,
  AED: 3.6725,
  JPY: 160.7399,
  AUD: 1.5193,
  CAD: 1.4229,
  SGD: 1.2953,
  CHF: 0.8524,
  CNY: 6.6859,
  SAR: 3.75,
  HKD: 7.8341,
  NZD: 1.8587,
  KRW: 1318.8537,
  MYR: 4.1846,
  THB: 33.9911,
  IDR: 18413.0939,
  PKR: 276.1604,
  BDT: 124.7406,
  PHP: 64.099,
  BRL: 5.6783,
  MXN: 19.7685,
  ZAR: 17.4085,
  TRY: 50.9694,
  SEK: 10.3769,
  NOK: 9.9264,
  PLN: 4.1078,
};

export interface LiveRateBundle {
  rates: Record<string, number>;
  provider: string;
  marketDate: string;
  fetchedAt: number;
}

function getValidIsoSet(): Set<string> {
  const valid = new Set<string>(Object.keys(FALLBACK_USD_RATES));
  try {
    const intlObj = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
    if (typeof intlObj.supportedValuesOf === 'function') {
      for (const code of intlObj.supportedValuesOf('currency')) {
        if (/^[A-Z]{3}$/.test(code)) valid.add(code);
      }
    }
  } catch {
    // ignore if Intl.supportedValuesOf is unavailable
  }
  return valid;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeRateMap(
  rawRates: Record<string, unknown>,
  allowedCodes?: Set<string>
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [rawCode, rawVal] of Object.entries(rawRates)) {
    const code = rawCode.toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) continue;
    if (allowedCodes && !allowedCodes.has(code)) continue;
    const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
    if (Number.isFinite(num) && num > 0) {
      out[code] = num;
    }
  }
  out.USD = 1;
  return out;
}

interface ProviderResult {
  rates: Record<string, number>;
  provider: string;
  marketDate: string;
}

async function fetchCoinbaseSpot(): Promise<ProviderResult> {
  const data = await fetchJsonWithTimeout<{ data?: { rates?: Record<string, string> } }>(
    'https://api.coinbase.com/v2/exchange-rates?currency=USD'
  );
  if (!data?.data?.rates) throw new Error('Invalid Coinbase response');
  const allowed = getValidIsoSet();
  const rates = normalizeRateMap(data.data.rates, allowed);
  if (Object.keys(rates).length < 40) throw new Error('Insufficient Coinbase currency coverage');
  return {
    rates,
    provider: 'Coinbase Live Spot',
    marketDate: new Date().toISOString().slice(0, 10),
  };
}

async function fetchOpenErRates(): Promise<ProviderResult> {
  const data = await fetchJsonWithTimeout<{
    result?: string;
    time_last_update_utc?: string;
    rates?: Record<string, number>;
  }>('https://open.er-api.com/v6/latest/USD');
  if (data?.result !== 'success' || !data?.rates) throw new Error('Invalid Open ER response');
  const rates = normalizeRateMap(data.rates);
  if (Object.keys(rates).length < 40) throw new Error('Insufficient Open ER coverage');
  const parsedDate = data.time_last_update_utc
    ? new Date(data.time_last_update_utc).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  return {
    rates,
    provider: 'Open Exchange Rates',
    marketDate: parsedDate,
  };
}

async function fetchCurrencyApiPrimary(): Promise<ProviderResult> {
  const data = await fetchJsonWithTimeout<{ date?: string; usd?: Record<string, number> }>(
    'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json'
  );
  if (!data?.usd) throw new Error('Invalid Currency API response');
  const allowed = getValidIsoSet();
  const rates = normalizeRateMap(data.usd, allowed);
  if (Object.keys(rates).length < 40) throw new Error('Insufficient Currency API coverage');
  return {
    rates,
    provider: 'Global FX CDN',
    marketDate: data.date || new Date().toISOString().slice(0, 10),
  };
}

async function fetchCurrencyApiJsDelivr(): Promise<ProviderResult> {
  const data = await fetchJsonWithTimeout<{ date?: string; usd?: Record<string, number> }>(
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json'
  );
  if (!data?.usd) throw new Error('Invalid jsDelivr FX response');
  const allowed = getValidIsoSet();
  const rates = normalizeRateMap(data.usd, allowed);
  if (Object.keys(rates).length < 40) throw new Error('Insufficient jsDelivr FX coverage');
  return {
    rates,
    provider: 'jsDelivr FX Mirror',
    marketDate: data.date || new Date().toISOString().slice(0, 10),
  };
}

async function fetchExchangeRateV4(): Promise<ProviderResult> {
  const data = await fetchJsonWithTimeout<{ date?: string; rates?: Record<string, number> }>(
    'https://api.exchangerate-api.com/v4/latest/USD'
  );
  if (!data?.rates) throw new Error('Invalid ExchangeRate-API v4 response');
  const rates = normalizeRateMap(data.rates);
  if (Object.keys(rates).length < 40) throw new Error('Insufficient v4 coverage');
  return {
    rates,
    provider: 'ExchangeRate API',
    marketDate: data.date || new Date().toISOString().slice(0, 10),
  };
}

/**
 * Fetches live USD-relative exchange rates across multiple redundant CORS-enabled
 * live feeds, combining broad 160+ ISO currency coverage with real-time spot rates.
 */
export async function fetchLiveExchangeRates(): Promise<LiveRateBundle> {
  const [spotRes, broadPrimaryRes, broadSecondaryRes] = await Promise.allSettled([
    fetchCoinbaseSpot(),
    Promise.any([fetchOpenErRates(), fetchExchangeRateV4()]),
    Promise.any([fetchCurrencyApiPrimary(), fetchCurrencyApiJsDelivr()]),
  ]);

  const spot = spotRes.status === 'fulfilled' ? spotRes.value : null;
  const broadPrimary = broadPrimaryRes.status === 'fulfilled' ? broadPrimaryRes.value : null;
  const broadSecondary = broadSecondaryRes.status === 'fulfilled' ? broadSecondaryRes.value : null;

  if (!spot && !broadPrimary && !broadSecondary) {
    throw new Error('All live FX providers are unreachable');
  }

  // Layer: baseline -> secondary CDN -> broad 166-ISO -> real-time spot prices on top
  const merged: Record<string, number> = {
    ...FALLBACK_USD_RATES,
    ...(broadSecondary?.rates || {}),
    ...(broadPrimary?.rates || {}),
    ...(spot?.rates || {}),
    USD: 1,
  };

  const chosen = spot || broadPrimary || broadSecondary!;
  return {
    rates: merged,
    provider: chosen.provider,
    marketDate: chosen.marketDate,
    fetchedAt: Date.now(),
  };
}

export function formatUnitRate(rate: number): string {
  if (!Number.isFinite(rate) || rate <= 0) return '0';
  if (rate < 0.0001) return rate.toFixed(7);
  if (rate < 0.01) return rate.toFixed(6);
  if (rate < 1) return rate.toFixed(5);
  return rate.toFixed(4);
}

export function formatCompactRatio(rate: number): string {
  if (!Number.isFinite(rate) || rate <= 0) return '0';
  if (rate < 0.01) return rate.toFixed(5);
  if (rate < 1) return rate.toFixed(4);
  return rate.toFixed(2);
}
