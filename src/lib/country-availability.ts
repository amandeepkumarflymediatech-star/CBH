// ============================================================================
// CBH FASTENERS - PRODUCT COUNTRY AVAILABILITY & EXCEL NORMALIZER
// Supports "ALL" (global visibility) or specific comma-separated countries
// (e.g. "Australia", "AU, IN, AE", "United Arab Emirates").
// ============================================================================

import { COUNTRY_TO_CURRENCY, getAllCountryCurrencyOptions } from './currency';

const COUNTRY_NAME_ALIASES: Record<string, string> = {
  uae: 'AE',
  'united arab emirates': 'AE',
  dubai: 'AE',
  'abu dhabi': 'AE',
  usa: 'US',
  'united states': 'US',
  'united states of america': 'US',
  america: 'US',
  uk: 'GB',
  'united kingdom': 'GB',
  britain: 'GB',
  'great britain': 'GB',
  england: 'GB',
  ksa: 'SA',
  'saudi arabia': 'SA',
  aus: 'AU',
  australia: 'AU',
  nz: 'NZ',
  'new zealand': 'NZ',
  ind: 'IN',
  india: 'IN',
  bharat: 'IN',
  germany: 'DE',
  deutschland: 'DE',
  france: 'FR',
  italy: 'IT',
  spain: 'ES',
  netherlands: 'NL',
  holland: 'NL',
  singapore: 'SG',
  malaysia: 'MY',
  qatar: 'QA',
  kuwait: 'KW',
  oman: 'OM',
  bahrain: 'BH',
  canada: 'CA',
  japan: 'JP',
  china: 'CN',
  'south korea': 'KR',
  korea: 'KR',
  switzerland: 'CH',
  'south africa': 'ZA',
  nigeria: 'NG',
  kenya: 'KE',
  egypt: 'EG',
  brazil: 'BR',
  mexico: 'MX',
  thailand: 'TH',
  indonesia: 'ID',
  vietnam: 'VN',
  philippines: 'PH',
  bangladesh: 'BD',
  'sri lanka': 'LK',
  nepal: 'NP',
  pakistan: 'PK',
  turkey: 'TR',
  turkiye: 'TR',
  poland: 'PL',
  sweden: 'SE',
  norway: 'NO',
  denmark: 'DK',
  israel: 'IL',
  'hong kong': 'HK',
  taiwan: 'TW',
};

let nameToIsoCache: Map<string, string> | null = null;
let isoToNameCache: Map<string, string> | null = null;

function ensureCountryMaps() {
  if (nameToIsoCache && isoToNameCache) return;
  nameToIsoCache = new Map<string, string>();
  isoToNameCache = new Map<string, string>();

  for (const [alias, iso] of Object.entries(COUNTRY_NAME_ALIASES)) {
    nameToIsoCache.set(alias, iso);
  }

  for (const meta of getAllCountryCurrencyOptions()) {
    const iso = meta.countryCode.toUpperCase();
    const nameLower = meta.countryName.toLowerCase().trim();
    if (!isoToNameCache.has(iso)) {
      isoToNameCache.set(iso, meta.countryName);
    }
    if (nameLower && !nameToIsoCache.has(nameLower)) {
      nameToIsoCache.set(nameLower, iso);
    }
  }
}

export function resolveCountryCodeFromToken(token?: string | null): string | null {
  const raw = (token || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase().replace(/\s+/g, ' ');

  if (
    lower === 'all' ||
    lower === 'all countries' ||
    lower === 'worldwide' ||
    lower === 'global' ||
    lower === 'any' ||
    lower === '*'
  ) {
    return 'ALL';
  }

  ensureCountryMaps();

  const upper = raw.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper)) {
    if (upper === 'UK') return 'GB';
    if (COUNTRY_TO_CURRENCY[upper]) return upper;
  }

  const byName = nameToIsoCache?.get(lower);
  if (byName) return byName;

  // Partial prefix / word match for longer official names (e.g. "Australia (All States)")
  if (nameToIsoCache) {
    for (const [name, iso] of Array.from(nameToIsoCache.entries())) {
      if (lower === name || lower.startsWith(`${name} (`) || lower.startsWith(`${name}-`)) {
        return iso;
      }
    }
  }

  return null;
}

/**
 * Normalizes any Excel / Form country value into canonical comma-separated ISO-2 codes
 * or `'ALL'` (e.g., "Australia" -> "AU", "Australia, UAE" -> "AU,AE", "" -> "ALL").
 */
export function normalizeAvailableCountries(raw?: string | null): string {
  const input = String(raw ?? '').trim();
  if (!input) return 'ALL';

  const parts = input
    .split(/[,;|/\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) return 'ALL';

  const resolved: string[] = [];
  const seen = new Set<string>();

  for (const part of parts) {
    const code = resolveCountryCodeFromToken(part);
    if (code === 'ALL') {
      return 'ALL';
    }
    const token = code || part.toUpperCase();
    if (!seen.has(token)) {
      seen.add(token);
      resolved.push(token);
    }
  }

  return resolved.length > 0 ? resolved.join(',') : 'ALL';
}

/**
 * Checks whether a product is available for customers in a specific visitor country.
 * Products marked "ALL" (or blank/unset) are automatically available across ALL countries.
 */
export function isProductAvailableInCountry(
  availableCountries?: string | null,
  visitorCountryCode?: string | null
): boolean {
  const normalizedList = normalizeAvailableCountries(availableCountries);
  if (normalizedList === 'ALL') return true;

  const visitor = (visitorCountryCode || '').trim().toUpperCase();
  if (!visitor || visitor === 'ALL') return true;

  const canonicalVisitor = visitor === 'UK' ? 'GB' : visitor;
  const tokens = normalizedList.split(',').map((t) => t.trim().toUpperCase());

  if (tokens.includes('ALL') || tokens.includes(canonicalVisitor)) {
    return true;
  }

  // Also check full country name just in case a raw unnormalized string was saved
  const fullName = getCountryDisplayName(canonicalVisitor).toUpperCase();
  return Boolean(fullName && tokens.some((t) => t === fullName || t.includes(fullName)));
}

export function getCountryDisplayName(countryCode?: string | null): string {
  const cc = (countryCode || '').trim().toUpperCase();
  if (!cc || cc === 'ALL') return 'All Countries (Worldwide)';
  ensureCountryMaps();
  return isoToNameCache?.get(cc === 'UK' ? 'GB' : cc) || cc;
}

/**
 * Formats normalized `availableCountries` into human-readable names for Admin tables & Excel export.
 */
export function formatAvailableCountriesDisplay(availableCountries?: string | null): string {
  const norm = normalizeAvailableCountries(availableCountries);
  if (norm === 'ALL') return 'ALL';

  ensureCountryMaps();
  return norm
    .split(',')
    .map((code) => isoToNameCache?.get(code.trim().toUpperCase()) || code.trim())
    .join(', ');
}

/**
 * Builds a MySQL WHERE clause checking whether `available_countries` permits `countryCode`.
 */
export function buildCountrySqlFilter(countryCode?: string | null): {
  clause: string | null;
  params: string[];
} {
  const raw = (countryCode || '').trim().toUpperCase();
  if (!raw || raw === 'ALL') {
    return { clause: null, params: [] };
  }

  const canonical = resolveCountryCodeFromToken(raw) || (raw === 'UK' ? 'GB' : raw);
  if (canonical === 'ALL') {
    return { clause: null, params: [] };
  }

  const fullName = getCountryDisplayName(canonical).toLowerCase();
  return {
    clause:
      "(available_countries IS NULL OR available_countries = '' OR UPPER(available_countries) = 'ALL' OR FIND_IN_SET(?, REPLACE(UPPER(available_countries), ' ', '')) > 0 OR LOWER(available_countries) LIKE ?)",
    params: [canonical, `%${fullName}%`],
  };
}

/**
 * Extracts active visitor country code from query param, `cbh_country` cookie, or CDN geo headers.
 */
export function extractCountryFromApiRequest(request: Request): string | null {
  try {
    const url = new URL(request.url);
    const param = url.searchParams.get('country');
    if (param && param.trim().toUpperCase() !== 'ALL') {
      return resolveCountryCodeFromToken(param) || param.trim().toUpperCase();
    }

    const cookieHeader = request.headers.get('cookie') || '';
    const cookieMatch = cookieHeader.match(/(?:^|;\s*)cbh_country=([^;]+)/);
    if (cookieMatch && cookieMatch[1]) {
      const val = decodeURIComponent(cookieMatch[1]).trim().toUpperCase();
      if (val && val !== 'ALL') return val;
    }

    const headerCandidates = [
      request.headers.get('cf-ipcountry'),
      request.headers.get('x-vercel-ip-country'),
      request.headers.get('cloudfront-viewer-country'),
      request.headers.get('x-country-code'),
    ];
    for (const cand of headerCandidates) {
      const cc = (cand || '').trim().toUpperCase();
      if (cc && cc !== 'XX' && cc !== 'T1' && COUNTRY_TO_CURRENCY[cc]) {
        return cc;
      }
    }
  } catch {}
  return null;
}

let countryColEnsured = false;

export async function ensureProductsCountryColumn(
  queryFn: <T = any>(sql: string, values?: any[]) => Promise<T[]>
): Promise<void> {
  if (countryColEnsured) return;
  try {
    await queryFn(
      "ALTER TABLE products ADD COLUMN available_countries VARCHAR(500) NOT NULL DEFAULT 'ALL'"
    );
  } catch {
    // Column already exists or insufficient DDL permission
  } finally {
    countryColEnsured = true;
  }
}
