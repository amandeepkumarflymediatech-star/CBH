import { NextResponse } from 'next/server';
import {
  COUNTRY_TO_CURRENCY,
  FALLBACK_INR_RATES,
  getCurrencyForCountry,
} from '@/lib/currency';

export const dynamic = 'force-dynamic';

interface CachedFxRates {
  rates: Record<string, number>;
  fetchedAt: number;
}

const FX_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
let cachedFx: CachedFxRates | null = null;

async function getLiveInrRates(): Promise<Record<string, number>> {
  if (cachedFx && Date.now() - cachedFx.fetchedAt < FX_CACHE_TTL_MS) {
    return cachedFx.rates;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://open.er-api.com/v6/latest/INR', {
      signal: controller.signal,
      next: { revalidate: 43200 },
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      if (json?.rates && typeof json.rates === 'object') {
        const merged = { ...FALLBACK_INR_RATES, ...json.rates, INR: 1 };
        cachedFx = { rates: merged, fetchedAt: Date.now() };
        return merged;
      }
    }
  } catch {
    // Fall back silently to built-in FX table
  }

  return FALLBACK_INR_RATES;
}

function isPrivateOrLocalIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/i, '').trim();
  if (!clean || clean === '::1' || clean === '127.0.0.1' || clean === 'localhost') {
    return true;
  }
  if (
    clean.startsWith('10.') ||
    clean.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)
  ) {
    return true;
  }
  return false;
}

async function lookupCountryByIp(ip: string): Promise<string | null> {
  const encodedIp = encodeURIComponent(ip);

  // Provider 1: api.country.is
  try {
    const c1 = new AbortController();
    const t1 = setTimeout(() => c1.abort(), 1400);
    const r1 = await fetch(`https://api.country.is/${encodedIp}`, { signal: c1.signal });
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
    const t2 = setTimeout(() => c2.abort(), 1400);
    const r2 = await fetch(`https://ipwho.is/${encodedIp}?fields=country_code`, { signal: c2.signal });
    clearTimeout(t2);
    if (r2.ok) {
      const j2 = await r2.json();
      const cc = String(j2?.country_code || '').trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(cc) && COUNTRY_TO_CURRENCY[cc]) return cc;
    }
  } catch {}

  // Provider 3: ipapi.co
  try {
    const c3 = new AbortController();
    const t3 = setTimeout(() => c3.abort(), 1400);
    const r3 = await fetch(`https://ipapi.co/${encodedIp}/country/`, { signal: c3.signal });
    clearTimeout(t3);
    if (r3.ok) {
      const cc = (await r3.text()).trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(cc) && COUNTRY_TO_CURRENCY[cc]) return cc;
    }
  } catch {}

  return null;
}

async function detectCountryFromRequest(req: Request): Promise<{ countryCode: string | null; source: string }> {
  const h = req.headers;

  // 1. Standard CDN / Reverse-Proxy Geo Headers (Cloudflare, Vercel, AWS CloudFront, Nginx)
  const headerCandidates = [
    h.get('cf-ipcountry'),
    h.get('x-vercel-ip-country'),
    h.get('cloudfront-viewer-country'),
    h.get('x-country-code'),
    h.get('x-geo-country'),
  ];

  for (const cand of headerCandidates) {
    const cc = (cand || '').trim().toUpperCase();
    if (cc && cc !== 'XX' && cc !== 'T1' && COUNTRY_TO_CURRENCY[cc]) {
      return { countryCode: cc, source: 'edge-header' };
    }
  }

  // 2. Public client IP Geo lookup (Nginx x-forwarded-for / x-real-ip)
  const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip')?.trim() || '';
  if (forwarded && !isPrivateOrLocalIp(forwarded)) {
    const cc = await lookupCountryByIp(forwarded);
    if (cc) {
      return { countryCode: cc, source: 'geo-ip' };
    }
  }

  // Never override with generic Accept-Language (en-US would wrongly force USD worldwide)
  return { countryCode: null, source: 'needs-client-geo' };
}

export async function GET(request: Request) {
  const [{ countryCode, source }, rates] = await Promise.all([
    detectCountryFromRequest(request),
    getLiveInrRates(),
  ]);

  const currencyCode = countryCode ? getCurrencyForCountry(countryCode) : null;

  return NextResponse.json({
    success: true,
    countryCode,
    currencyCode,
    detectedSource: source,
    rates,
  });
}
