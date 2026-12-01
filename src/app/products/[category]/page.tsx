'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import MainHeader from '@/components/header/MainHeader';
import { CatalogCategory, CatalogSubcategory } from '@/lib/catalog-types';
import { INITIAL_CATEGORIES, INITIAL_SUBCATEGORIES } from '@/lib/catalog-data';
import {
  NAVIGATION_CATEGORIES,
  NavCategoryItem,
  findNavCategoryBySlug,
  toCategorySlug,
  getCategoryPageHref,
  getCategoryImageFallback,
  extractCategoryQueryFromHref,
} from '@/data/navigation-categories';
import { Product } from '@/lib/types';
import { useCurrency } from '@/components/common/CurrencyProvider';
import {
  ChevronRight,
  ArrowRight,
  Layers,
  ArrowLeft,
  PackageCheck,
  ShieldCheck,
  Wrench,
  LayoutGrid,
} from 'lucide-react';

interface UnifiedSubcategoryCard {
  id: string;
  slug: string;
  name: string;
  nameHi?: string;
  specBadge?: string;
  description: string;
  imageUrl: string;
  href: string;
  familiesCount?: number;
}

function formatSlugToTitle(slug: string): string {
  return decodeURIComponent(slug || 'Category')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function pickBestProductImageForSubcategory(
  sub: UnifiedSubcategoryCard,
  sampleProducts: Product[],
  fallbackUrl: string
): string {
  if (!sampleProducts.length) return fallbackUrl;

  const text = `${sub.name} ${sub.specBadge || ''} ${sub.href}`.toLowerCase();
  const tokens = [
    ...(text.match(/din\s*\d+|iso\s*\d+|is\s*\d+|astm\s*[a-z0-9]+/gi) || []),
    ...(text.match(/\b(8\.8|10\.9|12\.9|4\.6|304|316|b7|2h|hdg|zinc|black|nyloc|flange|dome|csk|button|grub|shear|one-way|pin-torx)\b/gi) || []),
  ].map((t) => t.toLowerCase().replace(/\s+/g, ''));

  if (tokens.length > 0) {
    const matched = sampleProducts.find((p) => {
      const hay = `${p.name} ${p.standard} ${p.grade} ${p.finish}`.toLowerCase().replace(/\s+/g, '');
      return tokens.some((tok) => hay.includes(tok));
    });
    if (matched?.imageUrl) {
      return matched.imageUrl;
    }
  }

  return fallbackUrl;
}

export default function CategoryDetailPage() {
  const { countryCode } = useCurrency();
  const params = useParams();
  const rawCategorySlug = (params?.category as string) || '';
  const decodedSlug = decodeURIComponent(rawCategorySlug);

  // Instant deterministic lookup from NAVIGATION_CATEGORIES (works immediately on load)
  const initialNavCategory = useMemo(
    () => findNavCategoryBySlug(decodedSlug),
    [decodedSlug]
  );

  const [apiCategory, setApiCategory] = useState<CatalogCategory | null>(null);
  const [apiSubcategories, setApiSubcategories] = useState<CatalogSubcategory[]>([]);
  const [sampleProducts, setSampleProducts] = useState<Product[]>([]);
  const [liveSkuCount, setLiveSkuCount] = useState<number>(0);

  // Fetch dynamic categories & subcategories from API (supports admin-created categories/subcategories too)
  useEffect(() => {
    let isMounted = true;
    const normalizedSlug = toCategorySlug(decodedSlug);

    fetch('/api/catalog/categories')
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted || !data.success || !Array.isArray(data.data)) return;
        const match = data.data.find(
          (c: CatalogCategory) =>
            toCategorySlug(c.slug) === normalizedSlug ||
            toCategorySlug(c.name) === normalizedSlug ||
            (initialNavCategory && toCategorySlug(c.slug) === toCategorySlug(initialNavCategory.slug))
        );
        if (match) {
          setApiCategory(match);
          if (match.productsCount) {
            setLiveSkuCount(match.productsCount);
          }
        }
      })
      .catch(() => {});

    const targetCatSlug = initialNavCategory?.slug || decodedSlug;
    fetch(`/api/catalog/subcategories?category=${encodeURIComponent(targetCatSlug)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setApiSubcategories(data.data);
        } else {
          const fallback = INITIAL_SUBCATEGORIES.filter(
            (s) =>
              toCategorySlug(s.categorySlug) === normalizedSlug ||
              (initialNavCategory && toCategorySlug(s.categorySlug) === toCategorySlug(initialNavCategory.slug))
          );
          setApiSubcategories(fallback);
        }
      })
      .catch(() => {
        const fallback = INITIAL_SUBCATEGORIES.filter(
          (s) => toCategorySlug(s.categorySlug) === normalizedSlug
        );
        if (isMounted) setApiSubcategories(fallback);
      });

    return () => {
      isMounted = false;
    };
  }, [decodedSlug, initialNavCategory]);

  // Resolve active category metadata (Nav Category -> API Category -> Initial Legacy Category -> Auto Slug Fallback)
  const resolvedCategory = useMemo(() => {
    const legacyMatch = INITIAL_CATEGORIES.find(
      (c) => toCategorySlug(c.slug) === toCategorySlug(decodedSlug)
    );

    if (initialNavCategory) {
      const catQuery = extractCategoryQueryFromHref(initialNavCategory.href);
      return {
        slug: initialNavCategory.slug,
        name: initialNavCategory.name,
        nameHi: apiCategory?.nameHi || initialNavCategory.nameHi,
        tagline: apiCategory?.tagline || initialNavCategory.tagline,
        description: apiCategory?.description || initialNavCategory.tagline,
        badge: initialNavCategory.badge || apiCategory?.tag || 'READY STOCK',
        badgeColor: initialNavCategory.badgeColor || apiCategory?.tagColor || '#0052CC',
        catalogHref: initialNavCategory.href,
        categoryQuery: catQuery || initialNavCategory.name,
        productsCount: liveSkuCount || apiCategory?.productsCount || 0,
      };
    }

    if (apiCategory || legacyMatch) {
      const src = apiCategory || legacyMatch!;
      const catQuery = extractCategoryQueryFromHref(src.link) || src.name;
      return {
        slug: src.slug,
        name: src.name,
        nameHi: src.nameHi || '',
        tagline: src.tagline || '',
        description: src.description || src.tagline || `Explore all industrial grades and sizes in ${src.name}.`,
        badge: src.tag || 'READY STOCK',
        badgeColor: src.tagColor || '#0052CC',
        catalogHref: src.link || `/products?category=${encodeURIComponent(catQuery)}`,
        categoryQuery: catQuery,
        productsCount: liveSkuCount || src.productsCount || 0,
      };
    }

    // Automatic dynamic page creation for any unrecognized slug
    const autoName = formatSlugToTitle(decodedSlug);
    return {
      slug: toCategorySlug(decodedSlug),
      name: autoName,
      nameHi: '',
      tagline: `Industrial wholesale ${autoName} in full metric and imperial specifications`,
      description: `Browse ready-stock ${autoName} across multiple tensile grades, DIN/ISO standards, and corrosion-resistant finishes with factory pricing.`,
      badge: 'FACTORY DIRECT',
      badgeColor: '#0052CC',
      catalogHref: `/products?category=${encodeURIComponent(autoName)}`,
      categoryQuery: autoName,
      productsCount: liveSkuCount || 0,
    };
  }, [decodedSlug, initialNavCategory, apiCategory, liveSkuCount]);

  // Fetch sample live products for this category to enrich subcategory card thumbnails & count
  useEffect(() => {
    let isMounted = true;
    const catQuery = resolvedCategory.categoryQuery;
    if (!catQuery) return;

    const queryUrl =
      resolvedCategory.slug === 'surplus-deals'
        ? `/api/products/paginated?surplus=true&limit=24&country=${encodeURIComponent(countryCode)}`
        : `/api/products/paginated?category=${encodeURIComponent(catQuery)}&limit=24&country=${encodeURIComponent(countryCode)}`;

    fetch(queryUrl)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (Array.isArray(data.data)) {
          setSampleProducts(data.data);
        }
        if (typeof data.total === 'number') {
          setLiveSkuCount(data.total);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [resolvedCategory.categoryQuery, resolvedCategory.slug, countryCode]);

  // Build unified subcategory cards from NAVIGATION_CATEGORIES + API subcategories (or auto-generated cards)
  const subcategoryCards: UnifiedSubcategoryCard[] = useMemo(() => {
    const cards: UnifiedSubcategoryCard[] = [];
    const seenNames = new Set<string>();

    // 1. Subcategories defined in NAVIGATION_CATEGORIES
    if (initialNavCategory?.subcategories?.length) {
      for (const sub of initialNavCategory.subcategories) {
        const key = sub.name.toLowerCase().trim();
        seenNames.add(key);
        const defaultImg = sub.imageUrl || getCategoryImageFallback(`${initialNavCategory.slug} ${sub.name} ${sub.specBadge || ''}`);
        const cardData: UnifiedSubcategoryCard = {
          id: sub.id,
          slug: sub.slug || toCategorySlug(sub.name),
          name: sub.name,
          nameHi: sub.nameHi,
          specBadge: sub.specBadge,
          description: sub.description || `Explore wholesale ${sub.name} with ready stock dispatch.`,
          imageUrl: defaultImg,
          href: sub.href,
        };
        cardData.imageUrl = pickBestProductImageForSubcategory(cardData, sampleProducts, defaultImg);
        cards.push(cardData);
      }
    }

    // 2. Dynamic subcategories from API / catalog-data
    for (const apiSub of apiSubcategories) {
      const key = apiSub.name.toLowerCase().trim();
      if (seenNames.has(key)) continue;
      seenNames.add(key);

      const defaultImg = apiSub.imageUrl || getCategoryImageFallback(`${resolvedCategory.slug} ${apiSub.name}`);
      cards.push({
        id: apiSub.id,
        slug: apiSub.slug,
        name: apiSub.name,
        specBadge: apiSub.familiesCount ? `${apiSub.familiesCount} Product Families` : 'Series Overview',
        description: apiSub.description || apiSub.tagline || `Explore all product families in ${apiSub.name}.`,
        imageUrl: defaultImg,
        href: `/products/${resolvedCategory.slug}/${apiSub.slug}`,
        familiesCount: apiSub.familiesCount,
      });
    }

    // 3. Automatic fallback cards if a newly created category doesn't have subcategories configured yet
    if (cards.length === 0) {
      const catParam = encodeURIComponent(resolvedCategory.categoryQuery);
      const baseFallbackImg = getCategoryImageFallback(resolvedCategory.name);
      const autoVariants: Array<{
        id: string;
        name: string;
        specBadge: string;
        description: string;
        href: string;
      }> = [
        {
          id: `${resolvedCategory.slug}-all`,
          name: `All ${resolvedCategory.name}`,
          specBadge: 'Complete Range',
          description: `Browse every size, diameter, and length available under ${resolvedCategory.name}.`,
          href: resolvedCategory.catalogHref,
        },
        {
          id: `${resolvedCategory.slug}-gr88`,
          name: `Grade 8.8 High-Tensile ${resolvedCategory.name}`,
          specBadge: 'Grade 8.8 (800 MPa)',
          description: 'Quenched & tempered medium carbon steel fasteners for industrial machinery & PEB.',
          href: `/products?category=${catParam}&grade=8.8`,
        },
        {
          id: `${resolvedCategory.slug}-gr109`,
          name: `Grade 10.9 Heavy Load ${resolvedCategory.name}`,
          specBadge: 'Grade 10.9 (1000 MPa)',
          description: 'High-strength alloy steel fasteners engineered for structural & heavy clamping joints.',
          href: `/products?category=${catParam}&grade=10.9`,
        },
        {
          id: `${resolvedCategory.slug}-ss304`,
          name: `Stainless Steel SS 304 ${resolvedCategory.name}`,
          specBadge: 'SS 304 / A2-70',
          description: 'Corrosion-resistant austenitic stainless steel for solar, chemical, and food plants.',
          href: `/products?category=${catParam}&grade=SS%20304%20(A2-70)`,
        },
        {
          id: `${resolvedCategory.slug}-zinc`,
          name: `Zinc Plated (ZP) ${resolvedCategory.name}`,
          specBadge: 'White / Clear Zinc',
          description: 'Bright electro-galvanized trivalent zinc passivated finish for clean indoor assemblies.',
          href: `/products?category=${catParam}&finish=Zinc%20Plated%20(ZP)`,
        },
        {
          id: `${resolvedCategory.slug}-hdg`,
          name: `Hot Dip Galvanized (HDG) ${resolvedCategory.name}`,
          specBadge: 'HDG Zinc Coated',
          description: 'Heavy 50-micron zinc coating built for outdoor towers, bridges, and infrastructure.',
          href: `/products?category=${catParam}&finish=Hot%20Dip%20Galvanized%20(HDG)`,
        },
      ];

      for (const item of autoVariants) {
        const cardData: UnifiedSubcategoryCard = {
          id: item.id,
          slug: toCategorySlug(item.name),
          name: item.name,
          specBadge: item.specBadge,
          description: item.description,
          imageUrl: baseFallbackImg,
          href: item.href,
        };
        cardData.imageUrl = pickBestProductImageForSubcategory(cardData, sampleProducts, baseFallbackImg);
        cards.push(cardData);
      }
    }

    return cards;
  }, [initialNavCategory, apiSubcategories, resolvedCategory, sampleProducts]);

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#14181E] flex flex-col font-sans overflow-x-hidden">
      <MainHeader />

      {/* Category Hero Banner */}
      <section className="relative bg-gradient-to-br from-[#0A192F] via-[#0F2342] to-[#121518] text-white py-6 sm:py-10 lg:py-12 px-3.5 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto">
          {/* Breadcrumb */}
          <nav className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-400 mb-3.5 sm:mb-5 font-medium min-w-0">
            <Link href="/" className="hover:text-white transition-colors shrink-0">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <Link href="/products" className="hover:text-white transition-colors shrink-0">
              Products
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span className="text-[#FF8533] font-bold truncate max-w-[180px] sm:max-w-none">{resolvedCategory.name}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-center">
            <div className="lg:col-span-8 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2.5 sm:mb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-blue-500/15 text-blue-300 text-[10.5px] sm:text-xs font-bold tracking-wide border border-blue-400/30">
                  <Layers className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>{resolvedCategory.badge}</span>
                </span>
                {resolvedCategory.productsCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[10.5px] sm:text-xs font-bold border border-emerald-400/30">
                    <PackageCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{resolvedCategory.productsCount.toLocaleString()}+ Ready SKUs</span>
                  </span>
                )}
              </div>

              <h1 className="text-xl min-[380px]:text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tight text-white mb-2 leading-tight break-words">
                {resolvedCategory.name}
              </h1>

              {resolvedCategory.nameHi && (
                <p className="text-xs sm:text-sm md:text-base font-bold text-amber-400 mb-2">
                  {resolvedCategory.nameHi}
                </p>
              )}

              <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-2xl leading-relaxed">
                {resolvedCategory.description || resolvedCategory.tagline}
              </p>
            </div>

            <div className="lg:col-span-4 w-full min-w-0 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5">
              <Link
                href={resolvedCategory.catalogHref}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-[#0052CC] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition-all shadow-lg shadow-blue-950/50 text-center min-w-0 max-w-full"
              >
                <span className="truncate">Browse All {resolvedCategory.name} SKUs</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>

              <Link
                href="/products"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 sm:py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-semibold transition-all border border-white/15 min-w-0 max-w-full"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Back to Full Catalog</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Category Switcher Strip */}
      <div className="bg-white border-b border-slate-200 sticky top-[68px] sm:top-[72px] z-20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden">
            {NAVIGATION_CATEGORIES.map((cat: NavCategoryItem) => {
              const isCurrent =
                toCategorySlug(cat.slug) === toCategorySlug(resolvedCategory.slug) ||
                toCategorySlug(cat.name) === toCategorySlug(resolvedCategory.name);
              return (
                <Link
                  key={cat.id}
                  href={getCategoryPageHref(cat)}
                  className={`shrink-0 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all border whitespace-nowrap ${
                    isCurrent
                      ? 'bg-[#0052CC] text-white border-[#0052CC] shadow-2xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {cat.shortName}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content: Subcategories in Card Format */}
      <main className="flex-1 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10 w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 sm:pb-5 mb-4 sm:mb-6 border-b border-slate-200 gap-2.5 sm:gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[#0052CC] mb-1">
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>Subcategory Directory</span>
            </div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 tracking-tight break-words">
              Subcategories in {resolvedCategory.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Select a standard, grade, or finish card below to view exact diameters, lengths, box packing, and factory rates.
            </p>
          </div>
          <div className="self-start sm:self-auto text-[11px] sm:text-xs font-bold text-slate-700 bg-white border border-slate-200 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl shadow-2xs shrink-0">
            {subcategoryCards.length} Subcategories
          </div>
        </div>

        {/* Subcategories Card Grid (1-col <360px, 2-col mobile/small tablet, 3-col tablet/desktop) */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 gap-2.5 min-[360px]:gap-3 sm:gap-5 lg:gap-6">
          {subcategoryCards.map((sub) => (
            <Link
              key={sub.id}
              href={sub.href}
              className="group flex flex-col bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-xl hover:border-[#0052CC] transition-all duration-200 hover:-translate-y-0.5 min-w-0"
            >
              {/* Pure White Image Container with CBH Watermark */}
              <div className="relative h-28 min-[420px]:h-32 sm:h-44 lg:h-48 w-full bg-white border-b border-slate-100 flex items-center justify-center p-2 pt-7 sm:p-4 sm:pt-9 overflow-hidden">
                <Image
                  src={sub.imageUrl || '/assets/bolt_zinc.jpg'}
                  alt={sub.name}
                  fill
                  unoptimized={Boolean(sub.imageUrl && sub.imageUrl.startsWith('http'))}
                  sizes="(max-width: 359px) 100vw, (max-width: 767px) 50vw, 33vw"
                  className="object-contain p-2 pt-7 sm:p-4 sm:pt-9 group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => {
                    try {
                      (e.target as HTMLImageElement).src = '/assets/bolt_zinc.jpg';
                    } catch {}
                  }}
                />

                {/* CBH Brand Watermark */}
                <div
                  className="absolute inset-0 pointer-events-none flex items-center justify-center z-10 select-none"
                  style={{ opacity: 0.22 }}
                >
                  <img
                    src="/assets/cbh-watermark.png"
                    alt=""
                    className="w-12 sm:w-20 max-w-[45%] h-auto object-contain"
                  />
                </div>

                {/* Spec Badge */}
                {sub.specBadge && (
                  <span className="absolute top-2 left-2 z-20 inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-md bg-[#0052CC]/95 text-white text-[9px] sm:text-[11px] font-bold font-mono shadow-xs max-w-[calc(100%-16px)] truncate">
                    {sub.specBadge}
                  </span>
                )}
              </div>

              {/* Card Body */}
              <div className="p-2.5 sm:p-4 lg:p-5 flex-1 flex flex-col justify-between min-w-0">
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm lg:text-base font-extrabold text-slate-900 group-hover:text-[#0052CC] transition-colors leading-snug line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem]">
                    {sub.name}
                  </h3>

                  {sub.nameHi && (
                    <span className="block text-[10px] sm:text-xs font-bold text-amber-700 mt-1 truncate">
                      {sub.nameHi}
                    </span>
                  )}

                  <p className="text-[10.5px] sm:text-xs text-slate-500 line-clamp-2 leading-relaxed mt-1 sm:mt-1.5">
                    {sub.description}
                  </p>
                </div>

                {/* Bottom Card Action */}
                <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] sm:text-xs font-bold min-w-0">
                  <span className="text-slate-500 flex items-center gap-1 truncate min-w-0">
                    {sub.familiesCount ? (
                      <>
                        <Wrench className="w-3 h-3 text-[#0052CC] shrink-0" />
                        <span className="truncate">{sub.familiesCount} Families</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="hidden sm:inline truncate">IS / DIN Certified</span>
                        <span className="sm:hidden truncate">Ready Stock</span>
                      </>
                    )}
                  </span>

                  <span className="text-[#0052CC] group-hover:text-[#0747A6] inline-flex items-center gap-1 shrink-0 group-hover:translate-x-0.5 transition-transform">
                    <span className="hidden sm:inline">View Sizes</span>
                    <span className="sm:hidden">Explore</span>
                    <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Bottom Direct Catalog CTA Banner */}
        <div className="mt-7 sm:mt-10 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-xs overflow-hidden">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              Need full technical filter matrix for {resolvedCategory.name}?
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Filter by exact diameter (M4–M48), length, pitch, grade, and finish in our live SKU table with instant Pc / Kg rates.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto min-w-0 shrink-0">
            <Link
              href={resolvedCategory.catalogHref}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs sm:text-sm font-bold transition-colors shadow-xs text-center min-w-0 max-w-full"
            >
              <span className="truncate">Explore All {resolvedCategory.name}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
            <Link
              href="/bulk-order"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-bold transition-colors text-center shrink-0"
            >
              <span>Custom / Bulk RFQ</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
