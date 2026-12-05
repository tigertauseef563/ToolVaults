import React, { useState, useEffect } from 'react';
import { ArrowRightLeft, RefreshCw, Copy, Check, Globe, WifiOff } from 'lucide-react';
import { api } from '../../../services/api';

interface CurrencyMeta {
  code: string;
  name: string;
  symbol: string;
}

const CURRENCIES: CurrencyMeta[] = [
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

// Fallback rates relative to 1 USD so converter remains 100% functional offline
const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  INR: 84.42,
  EUR: 0.946,
  GBP: 0.792,
  AED: 3.6725,
  JPY: 154.6,
  AUD: 1.538,
  CAD: 1.402,
  SGD: 1.341,
  CHF: 0.884,
  CNY: 7.24,
  SAR: 3.75,
  HKD: 7.78,
  NZD: 1.695,
  KRW: 1396,
  MYR: 4.46,
  THB: 34.6,
  IDR: 15850,
  PKR: 277.8,
  BDT: 119.5,
  PHP: 58.7,
  BRL: 5.79,
  MXN: 20.28,
  ZAR: 18.12,
  TRY: 34.45,
  SEK: 10.95,
  NOK: 11.02,
  PLN: 4.09,
};

const STORAGE_KEY = 'toolvault_fx_rates_v1';

export const CurrencyConverterTool: React.FC = () => {
  const [amount, setAmount] = useState<number>(100);
  const [fromCurrency, setFromCurrency] = useState<string>('USD');
  const [toCurrency, setToCurrency] = useState<string>('INR');
  const [rates, setRates] = useState<Record<string, number>>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.rates) return { ...FALLBACK_USD_RATES, ...parsed.rates };
      }
    } catch {
      // ignore
    }
    return FALLBACK_USD_RATES;
  });
  const [rateSource, setRateSource] = useState<'live' | 'cached' | 'reference'>('reference');
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [fetching, setFetching] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const fetchLiveRates = async (silent = false) => {
    if (!silent) setFetching(true);
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
      if (!res.ok) throw new Error('Rate fetch failed');
      const data = await res.json();
      if (data?.result === 'success' && data?.rates) {
        const merged = { ...FALLBACK_USD_RATES, ...data.rates };
        const updatedStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setRates(merged);
        setRateSource('live');
        setLastUpdated(updatedStr);
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ rates: merged, timestamp: Date.now(), label: updatedStr })
        );
        if (!silent) {
          api.logHistory({
            toolId: 'tool-currency-converter',
            toolName: 'Live Currency Converter',
            toolSlug: 'currency-converter',
            status: 'completed',
            details: `Synced live exchange rates (${fromCurrency} → ${toCurrency})`,
          });
        }
        return;
      }
      throw new Error('Unexpected response');
    } catch {
      try {
        const cached = localStorage.getItem(STORAGE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          setRateSource('cached');
          setLastUpdated(parsed.label || 'Cached');
          return;
        }
      } catch {
        // ignore
      }
      setRateSource('reference');
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchLiveRates(true);
  }, []);

  const fromRate = rates[fromCurrency] || 1;
  const toRate = rates[toCurrency] || 1;
  const unitRate = toRate / fromRate;
  const inverseRate = fromRate / toRate;
  const converted = (amount || 0) * unitRate;

  const targetMeta = CURRENCIES.find((c) => c.code === toCurrency);
  const fromMeta = CURRENCIES.find((c) => c.code === fromCurrency);

  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const handleCopy = () => {
    const text = `${amount} ${fromCurrency} = ${converted.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${toCurrency} (1 ${fromCurrency} = ${unitRate.toFixed(4)} ${toCurrency})`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const popularTargets = ['USD', 'EUR', 'GBP', 'INR', 'AED', 'JPY', 'CAD', 'AUD', 'SGD'].filter(
    (c) => c !== fromCurrency
  );

  return (
    <div id="currency-converter-runner" className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
        {/* Status & Refresh bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs">
            {rateSource === 'live' ? (
              <>
                <Globe className="w-4 h-4 text-emerald-500" />
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Live Market Exchange Rates
                </span>
                {lastUpdated && (
                  <span className="text-slate-400">&middot; Updated {lastUpdated}</span>
                )}
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-amber-500" />
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {rateSource === 'cached' ? `Offline Mode (Cached ${lastUpdated})` : 'Offline Reference Rates'}
                </span>
              </>
            )}
          </div>

          <button
            onClick={() => fetchLiveRates(false)}
            disabled={fetching}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${fetching ? 'animate-spin' : ''}`} />
            <span>{fetching ? 'Syncing Rates...' : 'Refresh Live Rates'}</span>
          </button>
        </div>

        {/* Inputs Row */}
        <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-end">
          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="fx-amount-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Amount ({fromMeta?.symbol})
            </label>
            <input
              id="fx-amount-input"
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white tabular-nums focus:outline-indigo-500"
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="fx-from-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              From Currency
            </label>
            <select
              id="fx-from-select"
              value={fromCurrency}
              onChange={(e) => setFromCurrency(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap currencies"
              className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800"
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="fx-to-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              To Currency
            </label>
            <select
              id="fx-to-select"
              value={toCurrency}
              onChange={(e) => setToCurrency(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Amount Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-400">Quick Amounts:</span>
          {[1, 10, 100, 500, 1000, 10000].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setAmount(val)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums border transition-colors ${
                amount === val
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
              }`}
            >
              {fromMeta?.symbol}{val.toLocaleString()}
            </button>
          ))}
        </div>

        {/* Result Box */}
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 tabular-nums">
              {(amount || 0).toLocaleString()} {fromMeta?.name} ({fromCurrency}) =
            </p>
            <p className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
              {targetMeta?.symbol}{' '}
              {converted.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: converted < 1 ? 4 : 2,
              })}{' '}
              <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{toCurrency}</span>
            </p>
            <p className="text-xs text-slate-400 font-mono tabular-nums pt-1">
              1 {fromCurrency} = {unitRate.toFixed(4)} {toCurrency} &nbsp;|&nbsp; 1 {toCurrency} = {inverseRate.toFixed(4)} {fromCurrency}
            </p>
          </div>

          <button
            onClick={handleCopy}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center justify-center gap-1.5 shadow-xs shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Conversion'}</span>
          </button>
        </div>
      </div>

      {/* Cross-rates grid */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Popular Conversions from {(amount || 0).toLocaleString()} {fromCurrency} (Click to select)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {popularTargets.slice(0, 8).map((code) => {
            const meta = CURRENCIES.find((c) => c.code === code);
            const r = (rates[code] || 1) / fromRate;
            const val = (amount || 0) * r;
            return (
              <button
                key={code}
                onClick={() => setToCurrency(code)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  toCurrency === code
                    ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>{code}</span>
                  <span className="font-mono text-[10px]">1:{r.toFixed(2)}</span>
                </div>
                <p className="text-base font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums truncate">
                  {meta?.symbol}
                  {val.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
                <p className="text-[11px] text-slate-400 truncate">{meta?.name}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
