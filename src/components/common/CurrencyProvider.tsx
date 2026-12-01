'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  CURRENCY_STORAGE_KEY,
  COUNTRY_STORAGE_KEY,
  COUNTRY_TO_CURRENCY,
  FALLBACK_INR_RATES,
  POPULAR_CURRENCY_COUNTRIES,
  CurrencyMeta,
  countryCodeToFlagEmoji,
  convertInrAmount,
  detectBrowserCountryCode,
  formatCurrencyAmount,
  getAllCountryCurrencyOptions,
  getCurrencyForCountry,
  getCurrencySymbol,
  setActiveCurrency,
  setActiveCurrencyRates,
} from '@/lib/currency';

interface CurrencyContextValue {
  currency: string;
  countryCode: string;
  currencySymbol: string;
  flag: string;
  rates: Record<string, number>;
  isAutoDetected: boolean;
  setCurrency: (currencyCode: string, countryCode?: string) => void;
  resetToAutoDetect: () => void;
  formatPrice: (inrAmount: number, options?: { isAlreadyConverted?: boolean }) => string;
  convertPrice: (inrAmount: number) => number;
  allCurrencies: CurrencyMeta[];
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: 'INR',
  countryCode: 'IN',
  currencySymbol: '₹',
  flag: '🇮🇳',
  rates: FALLBACK_INR_RATES,
  isAutoDetected: true,
  setCurrency: () => {},
  resetToAutoDetect: () => {},
  formatPrice: (val: number) => formatCurrencyAmount(val, 'INR'),
  convertPrice: (val: number) => val,
  allCurrencies: POPULAR_CURRENCY_COUNTRIES,
});

async function detectClientPublicIpCountry(): Promise<string | null> {
  // Provider 1: api.country.is (fast CORS-enabled Geo-IP)
  try {
    const c1 = new AbortController();
    const t1 = setTimeout(() => c1.abort(), 2200);
    const r1 = await fetch('https://api.country.is/', { signal: c1.signal });
    clearTimeout(t1);
    if (r1.ok) {
      const j1 = await r1.json();
      const cc = String(j1?.country || '').trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(cc) && COUNTRY_TO_CURRENCY[cc]) return cc;
    }
  } catch {}

  // Provider 2: ipwho.is
  try {
    const c2 = new AbortController();
    const t2 = setTimeout(() => c2.abort(), 2200);
    const r2 = await fetch('https://ipwho.is/?fields=country_code', { signal: c2.signal });
    clearTimeout(t2);
    if (r2.ok) {
      const j2 = await r2.json();
      const cc = String(j2?.country_code || '').trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(cc) && COUNTRY_TO_CURRENCY[cc]) return cc;
    }
  } catch {}

  return null;
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  // Start on INR during SSR / initial client paint so hydration is 100% deterministic
  const [currency, setCurrencyState] = useState<string>('INR');
  const [countryCode, setCountryCodeState] = useState<string>('IN');
  const [rates, setRatesState] = useState<Record<string, number>>(FALLBACK_INR_RATES);
  const [isAutoDetected, setIsAutoDetected] = useState<boolean>(true);

  const applySelection = useCallback(
    (nextCurrency: string, nextCountry: string, persist: boolean) => {
      const cleanCurr = (nextCurrency || 'INR').toUpperCase();
      const cleanCountry = (nextCountry || 'IN').toUpperCase();
      setActiveCurrency(cleanCurr, cleanCountry, persist);
      if (typeof document !== 'undefined') {
        document.cookie = `cbh_country=${encodeURIComponent(cleanCountry)}; path=/; max-age=2592000; SameSite=Lax`;
      }
      setCurrencyState(cleanCurr);
      setCountryCodeState(cleanCountry);
      setIsAutoDetected(!persist);
    },
    []
  );

  const runAutoDetection = useCallback(async () => {
    // Immediate browser timezone estimate while async Geo-IP resolves
    const browserCountry = detectBrowserCountryCode();
    applySelection(getCurrencyForCountry(browserCountry), browserCountry, false);

    let serverCountry: string | null = null;
    try {
      const res = await fetch('/api/currency');
      const data = await res.json();
      if (data?.success) {
        if (data.rates) {
          setActiveCurrencyRates(data.rates);
          setRatesState({ ...FALLBACK_INR_RATES, ...data.rates, INR: 1 });
        }
        if (data.countryCode) {
          serverCountry = String(data.countryCode).toUpperCase();
        }
      }
    } catch {}

    // If user manually chose a currency while async call was in flight, do not overwrite
    try {
      if (localStorage.getItem(CURRENCY_STORAGE_KEY)) return;
    } catch {}

    if (serverCountry) {
      applySelection(getCurrencyForCountry(serverCountry), serverCountry, false);
      return;
    }

    // Client-side public IP / VPN lookup when server couldn't infer public IP (e.g. localhost or private proxy)
    const clientIpCountry = await detectClientPublicIpCountry();
    try {
      if (localStorage.getItem(CURRENCY_STORAGE_KEY)) return;
    } catch {}

    if (clientIpCountry) {
      applySelection(getCurrencyForCountry(clientIpCountry), clientIpCountry, false);
    }
  }, [applySelection]);

  useEffect(() => {
    let savedCurrency: string | null = null;
    let savedCountry: string | null = null;
    try {
      savedCurrency = localStorage.getItem(CURRENCY_STORAGE_KEY);
      savedCountry = localStorage.getItem(COUNTRY_STORAGE_KEY);
    } catch {}

    if (savedCurrency) {
      const matchedPopular = POPULAR_CURRENCY_COUNTRIES.find((c) => c.code === savedCurrency);
      applySelection(
        savedCurrency,
        savedCountry || matchedPopular?.countryCode || detectBrowserCountryCode(),
        true
      );
      // Still hydrate latest FX rates silently in background
      fetch('/api/currency')
        .then((res) => res.json())
        .then((data) => {
          if (data?.rates) {
            setActiveCurrencyRates(data.rates);
            setRatesState({ ...FALLBACK_INR_RATES, ...data.rates, INR: 1 });
          }
        })
        .catch(() => {});
    } else {
      runAutoDetection();
    }

    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.currency) {
        setCurrencyState(detail.currency);
        if (detail.countryCode) setCountryCodeState(detail.countryCode);
      }
    };

    window.addEventListener('cbh_currency_change', handleSync);
    return () => {
      window.removeEventListener('cbh_currency_change', handleSync);
    };
  }, [applySelection, runAutoDetection]);

  const setCurrency = useCallback(
    (nextCurrency: string, nextCountry?: string) => {
      const cleanCurr = (nextCurrency || 'INR').toUpperCase();
      const matched = POPULAR_CURRENCY_COUNTRIES.find((c) => c.code === cleanCurr);
      const resolvedCountry = nextCountry || matched?.countryCode || countryCode;
      applySelection(cleanCurr, resolvedCountry, true);
    },
    [applySelection, countryCode]
  );

  const resetToAutoDetect = useCallback(() => {
    try {
      localStorage.removeItem(CURRENCY_STORAGE_KEY);
      localStorage.removeItem(COUNTRY_STORAGE_KEY);
    } catch {}
    runAutoDetection();
  }, [runAutoDetection]);

  const formatPrice = useCallback(
    (inrAmount: number, options?: { isAlreadyConverted?: boolean }) => {
      const isAdminRoute =
        typeof window !== 'undefined' &&
        window.location?.pathname?.startsWith('/admin');
      return formatCurrencyAmount(inrAmount, currency, {
        ...options,
        forceBaseInr: isAdminRoute,
      });
    },
    // Re-create when rates or currency change so consumers refresh numbers cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currency, rates]
  );

  const convertPrice = useCallback(
    (inrAmount: number) => {
      return convertInrAmount(inrAmount, currency);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currency, rates]
  );

  // Full list covering ALL 240+ countries worldwide + any additional live FX currencies
  const allCurrencies = useMemo(() => {
    const allCountries = getAllCountryCurrencyOptions();
    const seenCurrencyCodes = new Set(allCountries.map((c) => c.code));
    const rateKeys = Object.keys(rates || getActiveRatesSafe());

    let currencyNames: Intl.DisplayNames | null = null;
    try {
      currencyNames = new Intl.DisplayNames(['en'], { type: 'currency' });
    } catch {}

    const extras: CurrencyMeta[] = [];
    for (const code of rateKeys) {
      if (!seenCurrencyCodes.has(code) && /^[A-Z]{3}$/.test(code)) {
        seenCurrencyCodes.add(code);
        let name = code;
        try {
          name = currencyNames?.of(code) || code;
        } catch {}
        extras.push({
          code,
          name,
          countryCode: code.slice(0, 2),
          countryName: name,
          flag: '🌐',
        });
      }
    }
    return [...allCountries, ...extras];
  }, [rates]);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      countryCode,
      currencySymbol: getCurrencySymbol(currency),
      flag: countryCodeToFlagEmoji(countryCode),
      rates,
      isAutoDetected,
      setCurrency,
      resetToAutoDetect,
      formatPrice,
      convertPrice,
      allCurrencies,
    }),
    [
      currency,
      countryCode,
      rates,
      isAutoDetected,
      setCurrency,
      resetToAutoDetect,
      formatPrice,
      convertPrice,
      allCurrencies,
    ]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

function getActiveRatesSafe(): Record<string, number> {
  return FALLBACK_INR_RATES;
}

export function useCurrency(): CurrencyContextValue {
  return useContext(CurrencyContext);
}
