import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { ArrowRightLeft, RefreshCw, Copy, Check, Globe, WifiOff, Percent } from 'lucide-react';
import { api } from '../../../services/api';
import { sanitizeDecimalInput, formatBoundedNumber } from '../../../utils/numberInput';
import {
  POPULAR_CURRENCIES,
  FALLBACK_USD_RATES,
  fetchLiveExchangeRates,
  formatUnitRate,
  formatCompactRatio,
} from '../../../utils/exchangeRates';

const QUICK_PAIRS: Array<{ from: string; to: string; label: string }> = [
  { from: 'USD', to: 'INR', label: 'USD → INR' },
  { from: 'EUR', to: 'INR', label: 'EUR → INR' },
  { from: 'GBP', to: 'INR', label: 'GBP → INR' },
  { from: 'AED', to: 'INR', label: 'AED → INR' },
  { from: 'USD', to: 'EUR', label: 'USD → EUR' },
  { from: 'INR', to: 'USD', label: 'INR → USD' },
];

const STORAGE_KEY = 'toolvault_fx_rates_v2';
const AUTO_SYNC_INTERVAL_MS = 60_000;
const MAX_AMOUNT_DIGITS = 12;

interface CachedFxPayload {
  rates: Record<string, number>;
  timestamp: number;
  marketDate?: string;
  label?: string;
}

function formatEditableNumber(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '0';
  const decimals = val < 0.01 ? 6 : val < 1 ? 4 : 2;
  const rounded = Number(val.toFixed(decimals));
  if (!Number.isFinite(rounded)) return '0';
  return rounded.toString();
}

export const CurrencyConverterTool: React.FC = () => {
  const [activeSide, setActiveSide] = useState<'from' | 'to'>('from');
  const [fromStr, setFromStr] = useState<string>('100');
  const [toStr, setToStr] = useState<string>('');
  const [limitReached, setLimitReached] = useState<boolean>(false);
  const [fromCurrency, setFromCurrency] = useState<string>('USD');
  const [toCurrency, setToCurrency] = useState<string>('INR');
  const [bankFeePct, setBankFeePct] = useState<number>(0);

  const [rates, setRates] = useState<Record<string, number>>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as CachedFxPayload;
        if (parsed?.rates && typeof parsed.rates === 'object') {
          return { ...FALLBACK_USD_RATES, ...parsed.rates, USD: 1 };
        }
      }
    } catch {
      // ignore invalid storage payload
    }
    return FALLBACK_USD_RATES;
  });

  const [rateSource, setRateSource] = useState<'live' | 'cached' | 'reference'>('reference');
  const [marketDate, setMarketDate] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [fetching, setFetching] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const lastSyncRef = useRef<number>(0);

  const syncRates = useCallback(
    async (silent = false) => {
      if (!silent) setFetching(true);
      try {
        const bundle = await fetchLiveExchangeRates();
        const timeStr = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setRates(bundle.rates);
        setRateSource('live');
        setMarketDate(bundle.marketDate);
        setLastUpdated(timeStr);
        lastSyncRef.current = bundle.fetchedAt;

        try {
          const payload: CachedFxPayload = {
            rates: bundle.rates,
            timestamp: bundle.fetchedAt,
            marketDate: bundle.marketDate,
            label: timeStr,
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch {
          // ignore storage quota errors
        }

        if (!silent) {
          api.logHistory({
            toolId: 'tool-currency-converter',
            toolName: 'Currency Converter (Live Rates)',
            toolSlug: 'currency-converter',
            status: 'completed',
            details: `Synced live exchange rates (${fromCurrency} → ${toCurrency})`,
          });
        }
      } catch {
        try {
          const cached = localStorage.getItem(STORAGE_KEY);
          if (cached) {
            const parsed = JSON.parse(cached) as CachedFxPayload;
            if (parsed?.rates) {
              setRates({ ...FALLBACK_USD_RATES, ...parsed.rates, USD: 1 });
              setRateSource('cached');
              setMarketDate(parsed.marketDate || '');
              setLastUpdated(parsed.label || 'Saved cache');
              return;
            }
          }
        } catch {
          // ignore
        }
        setRateSource('reference');
      } finally {
        setFetching(false);
      }
    },
    [fromCurrency, toCurrency]
  );

  useEffect(() => {
    syncRates(true);

    const interval = window.setInterval(() => {
      syncRates(true);
    }, AUTO_SYNC_INTERVAL_MS);

    const handleOnline = () => syncRates(true);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastSyncRef.current > AUTO_SYNC_INTERVAL_MS) {
        syncRates(true);
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [syncRates]);

  // Merge top 28 curated currencies + all additional live ISO currency codes
  const allCurrencies = useMemo(() => {
    const popularMap = new Map(POPULAR_CURRENCIES.map((c) => [c.code, c]));
    let displayNames: Intl.DisplayNames | null = null;
    try {
      if (typeof Intl !== 'undefined' && 'DisplayNames' in Intl) {
        displayNames = new Intl.DisplayNames(['en'], { type: 'currency' });
      }
    } catch {
      displayNames = null;
    }

    const extraCodes = Object.keys(rates)
      .filter((code) => !popularMap.has(code) && /^[A-Z]{3}$/.test(code))
      .sort()
      .map((code) => ({
        code,
        name: displayNames?.of(code) || code,
        symbol: code,
      }));

    return [...POPULAR_CURRENCIES, ...extraCodes];
  }, [rates]);

  const fromRate = rates[fromCurrency] || 1;
  const toRate = rates[toCurrency] || 1;
  const unitRate = toRate / fromRate;
  const inverseRate = fromRate / toRate;
  const feeMultiplier = 1 - Math.max(0, bankFeePct) / 100;

  const { amount, midMarketConverted, effectiveConverted, feeDifference } = useMemo(() => {
    if (activeSide === 'to') {
      const parsedTo = parseFloat(toStr);
      const targetVal = Number.isFinite(parsedTo) && parsedTo >= 0 ? parsedTo : 0;
      const effectiveUnit = unitRate * feeMultiplier;
      const derivedFrom = effectiveUnit > 0 ? targetVal / effectiveUnit : 0;
      const midMarket = derivedFrom * unitRate;
      const feeDiff = Math.max(0, midMarket - targetVal);
      return {
        amount: derivedFrom,
        midMarketConverted: midMarket,
        effectiveConverted: targetVal,
        feeDifference: feeDiff,
      };
    }

    const parsedFrom = parseFloat(fromStr);
    const sourceVal = Number.isFinite(parsedFrom) && parsedFrom >= 0 ? parsedFrom : 0;
    const midMarket = sourceVal * unitRate;
    const effective = midMarket * feeMultiplier;
    const feeDiff = Math.max(0, midMarket - effective);
    return {
      amount: sourceVal,
      midMarketConverted: midMarket,
      effectiveConverted: effective,
      feeDifference: feeDiff,
    };
  }, [activeSide, fromStr, toStr, unitRate, feeMultiplier]);

  const displayedFromValue = activeSide === 'from' ? fromStr : formatEditableNumber(amount);
  const displayedToValue = activeSide === 'to' ? toStr : formatEditableNumber(effectiveConverted);

  const handleFromAmountChange = (raw: string) => {
    const { value, clamped } = sanitizeDecimalInput(raw, {
      maxIntDigits: MAX_AMOUNT_DIGITS,
      maxDecimals: 4,
      allowNegative: false,
    });
    setActiveSide('from');
    setFromStr(value);
    setLimitReached(clamped);
  };

  const handleToAmountChange = (raw: string) => {
    const { value, clamped } = sanitizeDecimalInput(raw, {
      maxIntDigits: MAX_AMOUNT_DIGITS,
      maxDecimals: 4,
      allowNegative: false,
    });
    setActiveSide('to');
    setToStr(value);
    setLimitReached(clamped);
  };

  const targetMeta = allCurrencies.find((c) => c.code === toCurrency);
  const fromMeta = allCurrencies.find((c) => c.code === fromCurrency);

  const handleSwap = () => {
    const currentFromDisplay = displayedFromValue;
    const currentToDisplay = displayedToValue;
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
    if (activeSide === 'from') {
      setFromStr(currentFromDisplay || '100');
    } else {
      setToStr(currentToDisplay || '100');
    }
  };

  const handleCopy = () => {
    const text = `${amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${fromCurrency} = ${effectiveConverted.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${toCurrency}${
      bankFeePct > 0
        ? ` (after ${bankFeePct}% FX fee; mid-market: ${midMarketConverted.toFixed(2)} ${toCurrency})`
        : ''
    } [1 ${fromCurrency} = ${formatUnitRate(unitRate)} ${toCurrency}]`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const popularTargets = ['USD', 'EUR', 'GBP', 'INR', 'AED', 'JPY', 'CAD', 'AUD', 'SGD'].filter(
    (c) => c !== fromCurrency
  );

  const compactInputHeading = formatBoundedNumber(amount, {
    maxFractionDigits: 2,
    compactThreshold: 1_000_000,
  });

  const resultMaxDecimals =
    effectiveConverted > 0 && effectiveConverted < 0.01
      ? 6
      : effectiveConverted > 0 && effectiveConverted < 1
      ? 4
      : 2;

  return (
    <div id="currency-converter-runner" className="space-y-6 min-w-0">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 overflow-hidden">
        {/* Live Rates & Refresh Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {rateSource === 'live' ? (
              <>
                <Globe className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Live Market Rates ({allCurrencies.length} Currencies)
                </span>
                {marketDate && <span className="text-slate-400">&middot; {marketDate}</span>}
                {lastUpdated && <span className="text-slate-400">&middot; Synced {lastUpdated}</span>}
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {rateSource === 'cached'
                    ? `Saved Market Rates (${marketDate || 'Cached'} · ${lastUpdated})`
                    : `Reference Market Rates (${allCurrencies.length} Currencies)`}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => syncRates(false)}
            disabled={fetching}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${fetching ? 'animate-spin' : ''}`} />
            <span>{fetching ? 'Syncing Live Rates...' : 'Refresh Live Rates'}</span>
          </button>
        </div>

        {/* Popular Pair Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-400">Popular Pairs:</span>
          {QUICK_PAIRS.map((pair) => {
            const active = fromCurrency === pair.from && toCurrency === pair.to;
            return (
              <button
                key={pair.label}
                type="button"
                onClick={() => {
                  setFromCurrency(pair.from);
                  setToCurrency(pair.to);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                {pair.label}
              </button>
            );
          })}
        </div>

        {/* Bidirectional Live Currency Evaluators */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-center">
          {/* From Box */}
          <div className="lg:col-span-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="fx-amount-input" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Amount ({fromMeta?.symbol})
              </label>
              {limitReached && (
                <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  Max {MAX_AMOUNT_DIGITS} digits
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                id="fx-amount-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={displayedFromValue}
                onChange={(e) => handleFromAmountChange(e.target.value)}
                onBlur={() => {
                  if (activeSide === 'from' && (fromStr === '' || fromStr === '.')) {
                    setFromStr('0');
                  }
                  setLimitReached(false);
                }}
                className="sm:col-span-6 w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-lg font-bold text-slate-900 dark:text-white tabular-nums focus:outline-indigo-500"
              />
              <select
                id="fx-from-select"
                aria-label="From Currency"
                value={fromCurrency}
                onChange={(e) => setFromCurrency(e.target.value)}
                className="sm:col-span-6 w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white"
              >
                {allCurrencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Swap Button */}
          <div className="lg:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap currencies"
              className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 transition-colors"
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
          </div>

          {/* To Box (Live Bidirectional Editable) */}
          <div className="lg:col-span-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="fx-target-amount-input" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Converted ({targetMeta?.symbol})
              </label>
              <span className="text-[11px] font-medium text-slate-400">Type either side to evaluate</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                id="fx-target-amount-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={displayedToValue}
                onChange={(e) => handleToAmountChange(e.target.value)}
                onBlur={() => {
                  if (activeSide === 'to' && (toStr === '' || toStr === '.')) {
                    setToStr('0');
                  }
                  setLimitReached(false);
                }}
                className="sm:col-span-6 w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-lg font-bold text-indigo-600 dark:text-indigo-400 tabular-nums focus:outline-indigo-500"
              />
              <select
                id="fx-to-select"
                aria-label="To Currency"
                value={toCurrency}
                onChange={(e) => setToCurrency(e.target.value)}
                className="sm:col-span-6 w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white"
              >
                {allCurrencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Quick Amount Chips + Bank FX Fee Estimator */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400">Quick Amounts:</span>
            {[1, 10, 100, 500, 1000, 10000].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setActiveSide('from');
                  setFromStr(String(val));
                  setLimitReached(false);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums border transition-colors ${
                  activeSide === 'from' && Number(fromStr) === val
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                {fromMeta?.symbol !== fromMeta?.code ? fromMeta?.symbol : ''}
                {val.toLocaleString()}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
              <Percent className="w-3 h-3" /> Bank / Card FX Fee:
            </span>
            {[
              { label: '0% Interbank', pct: 0 },
              { label: '1% Forex', pct: 1 },
              { label: '2% Remit', pct: 2 },
              { label: '3.5% Card', pct: 3.5 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setBankFeePct(opt.pct)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  bankFeePct === opt.pct
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Result Summary Box */}
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden">
          <div className="space-y-1 min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-500 tabular-nums break-words">
              {formatBoundedNumber(amount, { maxFractionDigits: 4 })} {fromMeta?.name} ({fromCurrency}) =
            </p>
            <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight break-all">
              {targetMeta?.symbol !== targetMeta?.code ? `${targetMeta?.symbol} ` : ''}
              {formatBoundedNumber(effectiveConverted, {
                minFractionDigits: 2,
                maxFractionDigits: resultMaxDecimals,
                compactThreshold: 1_000_000_000_000_000,
              })}{' '}
              <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{toCurrency}</span>
            </p>
            {bankFeePct > 0 && (
              <p className="text-xs text-amber-600 dark:text-amber-400 font-medium tabular-nums break-words">
                Mid-market: {formatBoundedNumber(midMarketConverted, { maxFractionDigits: resultMaxDecimals })} {toCurrency} &minus; {bankFeePct}% fee ({formatBoundedNumber(feeDifference, { maxFractionDigits: resultMaxDecimals })} {toCurrency})
              </p>
            )}
            <p className="text-xs text-slate-400 font-mono tabular-nums pt-1 break-words">
              1 {fromCurrency} = {formatUnitRate(unitRate)} {toCurrency} &nbsp;|&nbsp; 1 {toCurrency} = {formatUnitRate(inverseRate)} {fromCurrency}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center justify-center gap-1.5 shadow-xs shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Conversion'}</span>
          </button>
        </div>
      </div>

      {/* Cheat-Sheet Conversion Table & Live Cross-Rates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-w-0">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3 min-w-0 overflow-hidden">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Quick {fromCurrency} → {toCurrency} Reference Table
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
            {[1, 5, 10, 50, 100, 500, 1000, 5000].map((qty) => {
              const rowVal = qty * unitRate * feeMultiplier;
              const rowMaxDec = rowVal > 0 && rowVal < 0.01 ? 6 : rowVal > 0 && rowVal < 1 ? 4 : 2;
              return (
                <div key={qty} className="py-2 flex items-center justify-between gap-2 min-w-0">
                  <span className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                    {qty.toLocaleString()} {fromCurrency}
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-right break-all">
                    {formatBoundedNumber(rowVal, {
                      maxFractionDigits: rowMaxDec,
                      compactThreshold: 1_000_000_000,
                    })}{' '}
                    {toCurrency}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 min-w-0 overflow-hidden">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 break-words">
            Popular Conversions from {compactInputHeading} {fromCurrency} (Click to select)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {popularTargets.slice(0, 8).map((code) => {
              const meta = allCurrencies.find((c) => c.code === code);
              const r = (rates[code] || 1) / fromRate;
              const val = amount * r * feeMultiplier;
              const cardMaxDec = val > 0 && val < 0.01 ? 5 : val > 0 && val < 1 ? 4 : 2;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setToCurrency(code)}
                  className={`p-3.5 rounded-xl border text-left transition-all min-w-0 overflow-hidden ${
                    toCurrency === code
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-bold text-slate-500">
                    <span>{code}</span>
                    <span className="font-mono text-[10px] truncate">1:{formatCompactRatio(r)}</span>
                  </div>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums truncate">
                    {meta?.symbol !== meta?.code ? meta?.symbol : ''}
                    {formatBoundedNumber(val, {
                      maxFractionDigits: cardMaxDec,
                      compactThreshold: 1_000_000,
                    })}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">{meta?.name}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
