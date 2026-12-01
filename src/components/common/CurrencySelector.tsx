'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Globe, ChevronDown, Search, Check, RotateCcw } from 'lucide-react';
import { useCurrency } from './CurrencyProvider';

interface CurrencySelectorProps {
  variant?: 'topbar' | 'drawer';
}

const COUNTRY_SEARCH_ALIASES: Record<string, string> = {
  AE: 'uae dubai abu dhabi sharjah emirates',
  US: 'usa america united states dollar',
  GB: 'uk britain england great britain pound',
  SA: 'ksa saudi riyadh jeddah',
  IN: 'bharat india rupee',
  DE: 'germany euro',
  FR: 'france euro',
  CN: 'china rmb yuan',
  JP: 'japan yen',
  KR: 'south korea korea won',
  CH: 'switzerland swiss franc',
};

export default function CurrencySelector({ variant = 'topbar' }: CurrencySelectorProps) {
  const {
    currency,
    countryCode,
    currencySymbol,
    flag,
    isAutoDetected,
    setCurrency,
    resetToAutoDetect,
    allCurrencies,
  } = useCurrency();

  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allCurrencies;
    return allCurrencies.filter((c) => {
      const alias = COUNTRY_SEARCH_ALIASES[c.countryCode] || '';
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.countryName.toLowerCase().includes(q) ||
        c.countryCode.toLowerCase().includes(q) ||
        alias.includes(q)
      );
    });
  }, [allCurrencies, search]);

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={
          variant === 'drawer'
            ? 'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold cursor-pointer'
            : 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 text-white text-[11px] font-bold transition-colors cursor-pointer'
        }
        title={`Showing prices in ${currency} (${currencySymbol}) for ${countryCode}${isAutoDetected ? ' - Auto-detected by country' : ''}`}
      >
        <span className="flex items-center gap-1.5">
          <span>{flag}</span>
          <span className="opacity-80">{countryCode}</span>
          <span>·</span>
          <span>{currency}</span>
          <span className={variant === 'drawer' ? 'text-blue-700 font-mono' : 'text-amber-300 font-mono'}>
            ({currencySymbol})
          </span>
        </span>
        <ChevronDown size={12} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          className={`absolute ${
            variant === 'drawer' ? 'left-0 right-0 bottom-full mb-1.5' : 'right-0 top-full mt-1.5 w-80'
          } bg-white rounded-xl border border-slate-200 shadow-2xl z-[1200] overflow-hidden text-slate-900`}
        >
          {/* Header & Search */}
          <div className="p-2.5 border-b border-slate-100 bg-slate-50">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                <Globe size={12} className="text-blue-600" />
                Select Country ({allCurrencies.length} Worldwide)
              </span>
              {!isAutoDetected && (
                <button
                  type="button"
                  onClick={() => {
                    resetToAutoDetect();
                    setIsOpen(false);
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
                  title="Auto-detect my country currency"
                >
                  <RotateCcw size={10} />
                  <span>Auto</span>
                </button>
              )}
            </div>

            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any country or currency (UAE, AED, EUR...)"
                className="w-full pl-7 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 text-slate-800"
              />
            </div>
          </div>

          {/* Country / Currency List */}
          <div className="max-h-64 overflow-y-auto p-1 space-y-0.5">
            {filtered.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">
                No matching country or currency found
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected =
                  item.countryCode === countryCode && item.code === currency;
                const isSameCurrency = item.code === currency && !isSelected;
                return (
                  <button
                    key={`${item.countryCode}-${item.code}`}
                    type="button"
                    onClick={() => {
                      setCurrency(item.code, item.countryCode);
                      setIsOpen(false);
                      setSearch('');
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 text-blue-700 font-bold'
                        : isSameCurrency
                        ? 'bg-slate-50 text-slate-900 font-semibold'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm shrink-0">{item.flag}</span>
                      <div className="min-w-0">
                        <div className="truncate font-semibold leading-tight">
                          {item.countryName} · <span className="font-mono text-blue-700">{item.code}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {item.name}
                        </div>
                      </div>
                    </div>
                    {isSelected && <Check size={13} className="text-blue-600 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
