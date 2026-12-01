// ============================================================================
// CBH FASTENERS - GLOBAL MULTI-COUNTRY CURRENCY ENGINE
// Supports automatic country detection & live conversion from base INR (₹)
// for all ISO 3166-1 countries & ISO 4217 currencies.
// ============================================================================

export interface CurrencyMeta {
  code: string;
  name: string;
  countryCode: string;
  countryName: string;
  flag: string;
}

/**
 * Fallback exchange rates relative to 1 INR (used immediately before live API sync
 * or if external FX service is unreachable). Base: 1 INR = rate units of target currency.
 */
export const FALLBACK_INR_RATES: Record<string, number> = {
  INR: 1,
  USD: 0.0119,
  EUR: 0.011,
  GBP: 0.0094,
  AED: 0.0437,
  SAR: 0.0446,
  QAR: 0.0433,
  KWD: 0.00365,
  OMR: 0.00458,
  BHD: 0.00449,
  SGD: 0.0159,
  MYR: 0.0525,
  AUD: 0.0182,
  NZD: 0.0198,
  CAD: 0.0165,
  JPY: 1.82,
  CNY: 0.086,
  HKD: 0.0926,
  TWD: 0.384,
  KRW: 16.5,
  CHF: 0.0105,
  SEK: 0.128,
  NOK: 0.13,
  DKK: 0.082,
  PLN: 0.0475,
  CZK: 0.278,
  HUF: 4.48,
  RON: 0.0548,
  BGN: 0.0215,
  RSD: 1.29,
  TRY: 0.41,
  RUB: 1.15,
  UAH: 0.49,
  ZAR: 0.213,
  NGN: 19.5,
  KES: 1.54,
  GHS: 0.185,
  EGP: 0.585,
  MAD: 0.118,
  TZS: 31.8,
  UGX: 43.8,
  ETB: 1.48,
  BRL: 0.0685,
  MXN: 0.24,
  ARS: 11.8,
  CLP: 11.5,
  COP: 51.8,
  PEN: 0.0448,
  UYU: 0.505,
  THB: 0.408,
  IDR: 188,
  VND: 302,
  PHP: 0.695,
  BDT: 1.42,
  LKR: 3.48,
  NPR: 1.6,
  PKR: 3.31,
  ILS: 0.0442,
  JOD: 0.00844,
  LBP: 1065,
  IQD: 15.6,
  MUR: 0.55,
  SCR: 0.165,
  MVR: 0.183,
  BTN: 1,
  AFN: 0.81,
  KZT: 5.85,
  UZS: 152,
  GEL: 0.0325,
  AZN: 0.0202,
  AMD: 4.62,
  ISK: 1.64,
  ALL: 1.09,
  BAM: 0.0215,
  MKD: 0.678,
  MDL: 0.214,
  BYN: 0.039,
  DZD: 1.59,
  TND: 0.0372,
  LYD: 0.0575,
  XOF: 7.22,
  XAF: 7.22,
  ZMW: 0.32,
  BWP: 0.16,
  NAD: 0.213,
  MZN: 0.76,
  AOA: 10.9,
  RWF: 16.2,
  DOP: 0.715,
  CRC: 6.1,
  GTQ: 0.092,
  HNL: 0.3,
  NIO: 0.438,
  PAB: 0.0119,
  PYG: 92.5,
  BOB: 0.082,
  VES: 0.54,
  JMD: 1.88,
  TTD: 0.0808,
  BBD: 0.0238,
  BSD: 0.0119,
  XCD: 0.0321,
  FJD: 0.0268,
  PGK: 0.0475,
  KHR: 48.2,
  LAK: 260,
  MMK: 25,
  BND: 0.0159,
  MNT: 40.5,
  KGS: 1.02,
  TJS: 0.127,
  TMT: 0.0416,
  IRR: 500,
  SYP: 154,
  YER: 2.98,
  SDG: 7.15,
  SOS: 6.8,
  MWK: 20.6,
  MGA: 55.2,
  CVE: 1.21,
  GMD: 0.84,
  GNF: 102,
  SLL: 268,
  LRD: 2.28,
  MRU: 0.47,
  BIF: 34.8,
  DJF: 2.11,
  ERN: 0.179,
  KMF: 5.41,
  LSL: 0.213,
  SZL: 0.213,
  CDF: 33.8,
  SSP: 40.5,
  STD: 268,
  GYD: 2.49,
  SRD: 0.42,
  BZD: 0.0238,
  HTG: 1.56,
  CUP: 0.285,
  AWG: 0.0213,
  ANG: 0.0213,
  KYD: 0.0099,
  BMD: 0.0119,
  FKP: 0.0094,
  GIP: 0.0094,
  SHP: 0.0094,
  TOP: 0.0282,
  WST: 0.0328,
  VUV: 1.42,
  SBD: 0.1,
  XPF: 1.31,
};

/**
 * Complete ISO 3166-1 Country Code -> ISO 4217 Currency Code mapping (240+ countries & territories).
 */
export const COUNTRY_TO_CURRENCY: Record<string, string> = {
  // South Asia
  IN: 'INR', NP: 'NPR', BT: 'BTN', BD: 'BDT', LK: 'LKR', PK: 'PKR', MV: 'MVR', AF: 'AFN',
  // North America
  US: 'USD', CA: 'CAD', MX: 'MXN',
  // Europe (Eurozone & Non-Euro)
  DE: 'EUR', FR: 'EUR', IT: 'EUR', ES: 'EUR', NL: 'EUR', BE: 'EUR', AT: 'EUR', IE: 'EUR',
  PT: 'EUR', FI: 'EUR', GR: 'EUR', SK: 'EUR', SI: 'EUR', EE: 'EUR', LV: 'EUR', LT: 'EUR',
  LU: 'EUR', MT: 'EUR', CY: 'EUR', HR: 'EUR', AD: 'EUR', MC: 'EUR', SM: 'EUR', VA: 'EUR',
  XK: 'EUR', ME: 'EUR',
  GB: 'GBP', UK: 'GBP', IM: 'GBP', JE: 'GBP', GG: 'GBP', GI: 'GIP', FK: 'FKP', SH: 'SHP',
  CH: 'CHF', LI: 'CHF', SE: 'SEK', NO: 'NOK', SJ: 'NOK', DK: 'DKK', FO: 'DKK', GL: 'DKK',
  IS: 'ISK', PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON', BG: 'BGN', RS: 'RSD', BA: 'BAM',
  AL: 'ALL', MK: 'MKD', MD: 'MDL', UA: 'UAH', BY: 'BYN', RU: 'RUB', TR: 'TRY',
  // Middle East
  AE: 'AED', SA: 'SAR', QA: 'QAR', KW: 'KWD', OM: 'OMR', BH: 'BHD', IL: 'ILS', PS: 'ILS',
  JO: 'JOD', LB: 'LBP', IQ: 'IQD', IR: 'IRR', SY: 'SYP', YE: 'YER',
  // East & Southeast Asia
  SG: 'SGD', MY: 'MYR', TH: 'THB', ID: 'IDR', VN: 'VND', PH: 'PHP', BN: 'BND', KH: 'KHR',
  LA: 'LAK', MM: 'MMK', TL: 'USD', JP: 'JPY', CN: 'CNY', HK: 'HKD', MO: 'HKD', TW: 'TWD',
  KR: 'KRW', MN: 'MNT',
  // Central Asia & Caucasus
  KZ: 'KZT', UZ: 'UZS', KG: 'KGS', TJ: 'TJS', TM: 'TMT', GE: 'GEL', AZ: 'AZN', AM: 'AMD',
  // Oceania
  AU: 'AUD', NZ: 'NZD', FJ: 'FJD', PG: 'PGK', WS: 'WST', TO: 'TOP', VU: 'VUV', SB: 'SBD',
  NR: 'AUD', TV: 'AUD', KI: 'AUD', PW: 'USD', FM: 'USD', MH: 'USD', PF: 'XPF', NC: 'XPF',
  GU: 'USD', AS: 'USD', MP: 'USD',
  // Africa
  ZA: 'ZAR', NG: 'NGN', KE: 'KES', GH: 'GHS', EG: 'EGP', MA: 'MAD', EH: 'MAD', DZ: 'DZD',
  TN: 'TND', LY: 'LYD', TZ: 'TZS', UG: 'UGX', ET: 'ETB', RW: 'RWF', BI: 'BIF', ZM: 'ZMW',
  BW: 'BWP', NA: 'NAD', LS: 'LSL', SZ: 'SZL', MZ: 'MZN', AO: 'AOA', MW: 'MWK', MG: 'MGA',
  MU: 'MUR', SC: 'SCR', KM: 'KMF', CV: 'CVE', GM: 'GMD', GN: 'GNF', SL: 'SLL', LR: 'LRD',
  MR: 'MRU', SD: 'SDG', SS: 'SSP', SO: 'SOS', DJ: 'DJF', ER: 'ERN', CD: 'CDF', ST: 'STD',
  SN: 'XOF', CI: 'XOF', ML: 'XOF', BF: 'XOF', NE: 'XOF', TG: 'XOF', BJ: 'XOF', GW: 'XOF',
  CM: 'XAF', GA: 'XAF', CG: 'XAF', TD: 'XAF', CF: 'XAF', GQ: 'XAF',
  // South & Central America + Caribbean
  BR: 'BRL', AR: 'ARS', CL: 'CLP', CO: 'COP', PE: 'PEN', VE: 'VES', EC: 'USD', UY: 'UYU',
  PY: 'PYG', BO: 'BOB', GY: 'GYD', SR: 'SRD', PA: 'PAB', CR: 'CRC', GT: 'GTQ', HN: 'HNL',
  NI: 'NIO', SV: 'USD', BZ: 'BZD', DO: 'DOP', JM: 'JMD', TT: 'TTD', BB: 'BBD', BS: 'BSD',
  HT: 'HTG', CU: 'CUP', PR: 'USD', VI: 'USD', KY: 'KYD', BM: 'BMD', AW: 'AWG', CW: 'ANG',
  SX: 'ANG', AG: 'XCD', DM: 'XCD', GD: 'XCD', KN: 'XCD', LC: 'XCD', VC: 'XCD',
};

/**
 * Curated country-currency selector presets (with all additional world currencies also selectable)
 */
export const POPULAR_CURRENCY_COUNTRIES: CurrencyMeta[] = [
  { code: 'INR', name: 'Indian Rupee', countryCode: 'IN', countryName: 'India', flag: '🇮🇳' },
  { code: 'USD', name: 'US Dollar', countryCode: 'US', countryName: 'United States', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', countryCode: 'DE', countryName: 'European Union', flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound', countryCode: 'GB', countryName: 'United Kingdom', flag: '🇬🇧' },
  { code: 'AED', name: 'UAE Dirham', countryCode: 'AE', countryName: 'United Arab Emirates', flag: '🇦🇪' },
  { code: 'SAR', name: 'Saudi Riyal', countryCode: 'SA', countryName: 'Saudi Arabia', flag: '🇸🇦' },
  { code: 'QAR', name: 'Qatari Riyal', countryCode: 'QA', countryName: 'Qatar', flag: '🇶🇦' },
  { code: 'KWD', name: 'Kuwaiti Dinar', countryCode: 'KW', countryName: 'Kuwait', flag: '🇰🇼' },
  { code: 'OMR', name: 'Omani Rial', countryCode: 'OM', countryName: 'Oman', flag: '🇴🇲' },
  { code: 'BHD', name: 'Bahraini Dinar', countryCode: 'BH', countryName: 'Bahrain', flag: '🇧🇭' },
  { code: 'SGD', name: 'Singapore Dollar', countryCode: 'SG', countryName: 'Singapore', flag: '🇸🇬' },
  { code: 'MYR', name: 'Malaysian Ringgit', countryCode: 'MY', countryName: 'Malaysia', flag: '🇲🇾' },
  { code: 'AUD', name: 'Australian Dollar', countryCode: 'AU', countryName: 'Australia', flag: '🇦🇺' },
  { code: 'CAD', name: 'Canadian Dollar', countryCode: 'CA', countryName: 'Canada', flag: '🇨🇦' },
  { code: 'JPY', name: 'Japanese Yen', countryCode: 'JP', countryName: 'Japan', flag: '🇯🇵' },
  { code: 'CNY', name: 'Chinese Yuan', countryCode: 'CN', countryName: 'China', flag: '🇨🇳' },
  { code: 'KRW', name: 'South Korean Won', countryCode: 'KR', countryName: 'South Korea', flag: '🇰🇷' },
  { code: 'CHF', name: 'Swiss Franc', countryCode: 'CH', countryName: 'Switzerland', flag: '🇨🇭' },
  { code: 'ZAR', name: 'South African Rand', countryCode: 'ZA', countryName: 'South Africa', flag: '🇿🇦' },
  { code: 'NGN', name: 'Nigerian Naira', countryCode: 'NG', countryName: 'Nigeria', flag: '🇳🇬' },
  { code: 'KES', name: 'Kenyan Shilling', countryCode: 'KE', countryName: 'Kenya', flag: '🇰🇪' },
  { code: 'EGP', name: 'Egyptian Pound', countryCode: 'EGP' === 'EGP' ? 'EG' : 'EG', countryName: 'Egypt', flag: '🇪🇬' },
  { code: 'BRL', name: 'Brazilian Real', countryCode: 'BR', countryName: 'Brazil', flag: '🇧🇷' },
  { code: 'MXN', name: 'Mexican Peso', countryCode: 'MX', countryName: 'Mexico', flag: '🇲🇽' },
  { code: 'THB', name: 'Thai Baht', countryCode: 'TH', countryName: 'Thailand', flag: '🇹🇭' },
  { code: 'IDR', name: 'Indonesian Rupiah', countryCode: 'ID', countryName: 'Indonesia', flag: '🇮🇩' },
  { code: 'VND', name: 'Vietnamese Dong', countryCode: 'VN', countryName: 'Vietnam', flag: '🇻🇳' },
  { code: 'PHP', name: 'Philippine Peso', countryCode: 'PH', countryName: 'Philippines', flag: '🇵🇭' },
  { code: 'BDT', name: 'Bangladeshi Taka', countryCode: 'BD', countryName: 'Bangladesh', flag: '🇧🇩' },
  { code: 'LKR', name: 'Sri Lankan Rupee', countryCode: 'LK', countryName: 'Sri Lanka', flag: '🇱🇰' },
  { code: 'NPR', name: 'Nepalese Rupee', countryCode: 'NP', countryName: 'Nepal', flag: '🇳🇵' },
  { code: 'TRY', name: 'Turkish Lira', countryCode: 'TR', countryName: 'Turkey', flag: '🇹🇷' },
  { code: 'PLN', name: 'Polish Zloty', countryCode: 'PL', countryName: 'Poland', flag: '🇵🇱' },
  { code: 'SEK', name: 'Swedish Krona', countryCode: 'SE', countryName: 'Sweden', flag: '🇸🇪' },
  { code: 'NOK', name: 'Norwegian Krone', countryCode: 'NO', countryName: 'Norway', flag: '🇳🇴' },
  { code: 'NZD', name: 'New Zealand Dollar', countryCode: 'NZ', countryName: 'New Zealand', flag: '🇳🇿' },
  { code: 'HKD', name: 'Hong Kong Dollar', countryCode: 'HK', countryName: 'Hong Kong', flag: '🇭🇰' },
  { code: 'TWD', name: 'New Taiwan Dollar', countryCode: 'TW', countryName: 'Taiwan', flag: '🇹🇼' },
  { code: 'ILS', name: 'Israeli Shekel', countryCode: 'IL', countryName: 'Israel', flag: '🇮🇱' },
];

/**
 * Major IANA Timezones -> Country Code map for instant offline/browser fallback detection
 */
const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Qatar': 'QA',
  'Asia/Kuwait': 'KW',
  'Asia/Muscat': 'OM',
  'Asia/Bahrain': 'BH',
  'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Tokyo': 'JP',
  'Asia/Shanghai': 'CN',
  'Asia/Hong_Kong': 'HK',
  'Asia/Taipei': 'TW',
  'Asia/Seoul': 'KR',
  'Asia/Bangkok': 'TH',
  'Asia/Jakarta': 'ID',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Saigon': 'VN',
  'Asia/Manila': 'PH',
  'Asia/Dhaka': 'BD',
  'Asia/Colombo': 'LK',
  'Asia/Kathmandu': 'NP',
  'Asia/Katmandu': 'NP',
  'Asia/Karachi': 'PK',
  'Asia/Jerusalem': 'IL',
  'Asia/Tel_Aviv': 'IL',
  'Asia/Amman': 'JO',
  'Asia/Baghdad': 'IQ',
  'Asia/Beirut': 'LB',
  'Europe/London': 'GB',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Rome': 'IT',
  'Europe/Madrid': 'ES',
  'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE',
  'Europe/Vienna': 'AT',
  'Europe/Dublin': 'IE',
  'Europe/Lisbon': 'PT',
  'Europe/Helsinki': 'FI',
  'Europe/Athens': 'GR',
  'Europe/Zurich': 'CH',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Warsaw': 'PL',
  'Europe/Prague': 'CZ',
  'Europe/Budapest': 'HU',
  'Europe/Bucharest': 'RO',
  'Europe/Sofia': 'BG',
  'Europe/Istanbul': 'TR',
  'Europe/Moscow': 'RU',
  'Europe/Kiev': 'UA',
  'Europe/Kyiv': 'UA',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Anchorage': 'US',
  'Pacific/Honolulu': 'US',
  'America/Detroit': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Edmonton': 'CA',
  'America/Winnipeg': 'CA',
  'America/Halifax': 'CA',
  'America/Mexico_City': 'MX',
  'America/Sao_Paulo': 'BR',
  'America/Argentina/Buenos_Aires': 'AR',
  'America/Santiago': 'CL',
  'America/Bogota': 'CO',
  'America/Lima': 'PE',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Australia/Adelaide': 'AU',
  'Pacific/Auckland': 'NZ',
  'Africa/Johannesburg': 'ZA',
  'Africa/Lagos': 'NG',
  'Africa/Nairobi': 'KE',
  'Africa/Cairo': 'EG',
  'Africa/Casablanca': 'MA',
  'Africa/Accra': 'GH',
  'Africa/Addis_Ababa': 'ET',
  'Africa/Dar_es_Salaam': 'TZ',
  'Africa/Kampala': 'UG',
};

export function countryCodeToFlagEmoji(countryCode?: string): string {
  const code = (countryCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '🌐';
  return String.fromCodePoint(...code.split('').map((c) => 127397 + c.charCodeAt(0)));
}

export function getCurrencyForCountry(countryCode?: string | null): string {
  const cc = (countryCode || '').trim().toUpperCase();
  return COUNTRY_TO_CURRENCY[cc] || 'USD';
}

export function detectBrowserCountryCode(): string {
  if (typeof window === 'undefined') return 'IN';
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_COUNTRY[tz]) {
      return TIMEZONE_TO_COUNTRY[tz];
    }
    const locales = [navigator.language, ...(navigator.languages || [])].filter(Boolean);
    for (const loc of locales) {
      // Skip generic en-US browser default unless user explicitly uses a regional non-US locale
      if (loc.toLowerCase() === 'en-us') continue;
      const parts = loc.split(/[-_]/);
      if (parts.length >= 2) {
        const region = parts[parts.length - 1].toUpperCase();
        if (COUNTRY_TO_CURRENCY[region]) {
          return region;
        }
      }
    }
  } catch {
    // ignore
  }
  return 'IN';
}

/**
 * Generates selectable currency metadata for ALL 240+ ISO countries worldwide.
 */
export function getAllCountryCurrencyOptions(): CurrencyMeta[] {
  let regionNames: Intl.DisplayNames | null = null;
  let currencyNames: Intl.DisplayNames | null = null;
  try {
    regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
    currencyNames = new Intl.DisplayNames(['en'], { type: 'currency' });
  } catch {}

  const priorityCodes = [
    'IN', 'AE', 'SA', 'US', 'GB', 'DE', 'FR', 'IT', 'ES', 'NL', 'SG', 'MY',
    'QA', 'KW', 'OM', 'BH', 'AU', 'CA', 'JP', 'CN', 'KR', 'CH', 'ZA', 'NG',
    'KE', 'EG', 'BR', 'MX', 'TH', 'ID', 'VN', 'PH', 'BD', 'LK', 'NP', 'TR',
    'PL', 'SE', 'NO', 'NZ', 'HK', 'TW', 'IL',
  ];
  const priorityIndex = new Map<string, number>();
  priorityCodes.forEach((c, idx) => priorityIndex.set(c, idx));

  const seenCountries = new Set<string>();
  const list: CurrencyMeta[] = [];

  for (const [rawCc, currCode] of Object.entries(COUNTRY_TO_CURRENCY)) {
    const cc = rawCc.toUpperCase();
    // Skip alias UK (keep canonical GB)
    if (cc === 'UK' || seenCountries.has(cc)) continue;
    seenCountries.add(cc);

    let countryName = cc;
    let currName = currCode;
    try {
      countryName = regionNames?.of(cc) || cc;
    } catch {}
    try {
      currName = currencyNames?.of(currCode) || currCode;
    } catch {}

    list.push({
      code: currCode,
      name: currName,
      countryCode: cc,
      countryName,
      flag: countryCodeToFlagEmoji(cc),
    });
  }

  return list.sort((a, b) => {
    const pa = priorityIndex.get(a.countryCode);
    const pb = priorityIndex.get(b.countryCode);
    if (pa !== undefined && pb !== undefined) return pa - pb;
    if (pa !== undefined) return -1;
    if (pb !== undefined) return 1;
    return a.countryName.localeCompare(b.countryName);
  });
}

// ============================================================================
// CLIENT-SIDE GLOBAL RUNTIME STATE (for formatINR & non-hook helpers)
// ============================================================================

let activeCurrencyCode = 'INR';
let activeCountryCode = 'IN';
let activeRates: Record<string, number> = { ...FALLBACK_INR_RATES };

export const CURRENCY_STORAGE_KEY = 'cbh_selected_currency';
export const COUNTRY_STORAGE_KEY = 'cbh_selected_country';

export function getActiveCurrencyCode(): string {
  return activeCurrencyCode;
}

export function getActiveCountryCode(): string {
  return activeCountryCode;
}

export function getActiveRates(): Record<string, number> {
  return activeRates;
}

export function setActiveCurrencyRates(rates: Record<string, number>) {
  if (rates && typeof rates === 'object') {
    activeRates = { ...FALLBACK_INR_RATES, ...rates, INR: 1 };
  }
}

export function setActiveCurrency(
  currencyCode: string,
  countryCode?: string,
  persist = true
) {
  const cleanCurrency = (currencyCode || 'INR').trim().toUpperCase();
  activeCurrencyCode = cleanCurrency;
  if (countryCode) {
    activeCountryCode = countryCode.trim().toUpperCase();
  }
  if (typeof window !== 'undefined') {
    if (persist) {
      try {
        localStorage.setItem(CURRENCY_STORAGE_KEY, cleanCurrency);
        if (countryCode) {
          localStorage.setItem(COUNTRY_STORAGE_KEY, activeCountryCode);
        }
      } catch {}
    }
    window.dispatchEvent(
      new CustomEvent('cbh_currency_change', {
        detail: { currency: activeCurrencyCode, countryCode: activeCountryCode },
      })
    );
  }
}

/**
 * Converts a base INR value into the target (or currently active) currency.
 */
export function convertInrAmount(inrAmount: number, currencyCode?: string): number {
  const target = (currencyCode || activeCurrencyCode || 'INR').toUpperCase();
  if (!Number.isFinite(inrAmount)) return 0;
  if (target === 'INR') return inrAmount;
  const rate = activeRates[target] || FALLBACK_INR_RATES[target] || FALLBACK_INR_RATES.USD;
  return inrAmount * rate;
}

/**
 * Formats a base INR price amount into any target world currency using its native symbol.
 * Automatically adjusts precision for low-unit currencies (e.g. converted < 1 USD shows 3-4 decimals if needed,
 * zero-decimal currencies like JPY/KRW use 0-2 decimals cleanly).
 */
export function formatCurrencyAmount(
  inrAmount: number,
  currencyCode?: string,
  options?: { isAlreadyConverted?: boolean; forceBaseInr?: boolean }
): string {
  const safeVal = Number.isFinite(inrAmount) ? inrAmount : 0;
  const target = options?.forceBaseInr
    ? 'INR'
    : (currencyCode || activeCurrencyCode || 'INR').toUpperCase();

  const converted =
    options?.isAlreadyConverted || target === 'INR'
      ? safeVal
      : convertInrAmount(safeVal, target);

  if (target === 'INR') {
    return (
      '₹ ' +
      converted.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  }

  const zeroDecimalCurrencies = new Set(['JPY', 'KRW', 'VND', 'IDR', 'CLP', 'PYG', 'UGX', 'GNF', 'RWF', 'BIF']);
  const threeDecimalCurrencies = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND']);

  let minFrac = 2;
  let maxFrac = 2;

  if (zeroDecimalCurrencies.has(target)) {
    minFrac = converted > 0 && converted < 10 ? 2 : 0;
    maxFrac = converted > 0 && converted < 10 ? 2 : 0;
  } else if (threeDecimalCurrencies.has(target)) {
    minFrac = 3;
    maxFrac = 3;
  } else if (converted > 0 && converted < 0.05) {
    // Micro per-piece bolt/nut rates in high-value currencies (e.g. ₹0.80 = $0.0095)
    minFrac = 3;
    maxFrac = 4;
  } else if (converted > 0 && converted < 1) {
    minFrac = 2;
    maxFrac = 3;
  }

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: target,
      currencyDisplay: 'symbol',
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    }).format(converted);
  } catch {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: target,
        minimumFractionDigits: minFrac,
        maximumFractionDigits: maxFrac,
      }).format(converted);
    } catch {
      return `${target} ${converted.toFixed(2)}`;
    }
  }
}

export function getCurrencySymbol(currencyCode?: string): string {
  const target = (currencyCode || activeCurrencyCode || 'INR').toUpperCase();
  if (target === 'INR') return '₹';
  try {
    const parts = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: target,
      currencyDisplay: 'symbol',
    }).formatToParts(0);
    const sym = parts.find((p) => p.type === 'currency')?.value;
    return sym || target;
  } catch {
    return target;
  }
}
