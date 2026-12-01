'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import MainHeader from '@/components/header/MainHeader';
import CartDrawer from '@/components/cart/CartDrawer';
import CustomProductRequestModal from '@/components/common/CustomProductRequestModal';
import { GlobalUnit, Product, RfqLineItem } from '@/lib/types';
import {
  Flame,
  MapPin,
  Plus,
  ShoppingCart,
  Search,
  Building2,
  RotateCcw,
  X,
  Package,
  ChevronRight,
  CheckCircle2,
  Clock
} from 'lucide-react';
import {
  formatINR,
  clampQty,
  MIN_QTY_PCS,
  MIN_QTY_KGS,
  getDefaultQty,
  getQtyStep,
} from '@/lib/rfq-calculator';
import { showSuccessAlert } from '@/lib/swal';
import { getStoredCart, setStoredCart } from '@/lib/cart';
import { useCurrency } from '@/components/common/CurrencyProvider';

interface FormattedSurplusLot {
  id: string;
  productId?: number;
  sku: string;
  title: string;
  category: string;
  standard: string;
  grade: string;
  spec: string;
  location: string;
  weight: string;
  totalWeightKg: number;
  stockPcs: number;
  weightPerPcKg: number;
  marketRate: number;
  clearanceRate: number;
  clearancePieceRate: number;
  discount: number;
  status: string;
  imageUrl: string;
  isDynamic?: boolean;
  product?: Product;
}

export default function SurplusPage() {
  const { formatPrice, countryCode } = useCurrency();
  const [globalUnit, setGlobalUnit] = useState<GlobalUnit>('PCS');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<RfqLineItem[]>([]);
  const [isCustomRequestOpen, setIsCustomRequestOpen] = useState(false);
  const [modalContext, setModalContext] = useState<'SURPLUS' | 'SURPLUS_VENDOR'>('SURPLUS');

  // Hydrate cart from storage and sync across tabs/pages
  useEffect(() => {
    setCartItems(getStoredCart());
    const onCartChange = (e: any) => {
      if (e.detail?.items) setCartItems(e.detail.items);
    };
    window.addEventListener('cbh_cart_change', onCartChange);
    return () => window.removeEventListener('cbh_cart_change', onCartChange);
  }, []);

  // Dynamic Data State (100% Live Database Lots)
  const [lots, setLots] = useState<FormattedSurplusLot[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Fetch Live Dynamic Surplus Products & Lots
  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      fetch(`/api/products?surplus=true&country=${encodeURIComponent(countryCode)}`).then((res) => res.json()).catch(() => ({ data: [] })),
      fetch(`/api/surplus?country=${encodeURIComponent(countryCode)}`).then((res) => res.json()).catch(() => ({ data: [] }))
    ])
      .then(([prodRes, surplusRes]) => {
        const dynamicLots: FormattedSurplusLot[] = [];

        // 1. Process Live Dynamic Products marked with isSurplus = 1
        if (prodRes && prodRes.success && Array.isArray(prodRes.data)) {
          prodRes.data.forEach((p: Product) => {
            const weightPerPc = p.weightPerPcKg || 0.05;
            const weightKg = p.stockKg || (p.stockPcs * weightPerPc);
            const marketKg = p.originalPricePerKg && p.originalPricePerKg > p.pricePerKg
              ? p.originalPricePerKg
              : Math.round(p.pricePerKg * 1.55);

            dynamicLots.push({
              id: `LOT-${p.sku}`,
              productId: p.id,
              sku: p.sku,
              title: p.name,
              category: p.category || 'Surplus Fasteners',
              standard: p.standard || 'DIN 933',
              grade: p.grade || '8.8',
              spec: `${p.sizeFormatted || `${p.diameter}x${p.lengthMm}mm`} • ${p.finish} • Grade ${p.grade}`,
              location: p.brand === 'Vendor' ? 'Vendor Consignment Depot' : 'Hazira Regional Hub, Gujarat',
              weight: `${(weightKg / 1000).toFixed(2)} MT (${(p.stockPcs || 1000).toLocaleString()} Pcs)`,
              totalWeightKg: weightKg,
              stockPcs: p.stockPcs || 1000,
              weightPerPcKg: weightPerPc,
              marketRate: marketKg,
              clearanceRate: p.pricePerKg,
              clearancePieceRate: p.pricePerPiece || +(p.pricePerKg * weightPerPc).toFixed(4),
              discount: p.surplusDiscountPct || 40,
              status: p.stockPcs > 0 ? 'AVAILABLE' : 'ALLOCATED',
              imageUrl: p.imageUrl || '/assets/bolt_zinc.jpg',
              isDynamic: true,
              product: p,
            });
          });
        }

        // 2. Process Dedicated Surplus Lots Table
        if (surplusRes && surplusRes.success && Array.isArray(surplusRes.data)) {
          surplusRes.data.forEach((sl: any) => {
            if (!dynamicLots.some((d) => d.sku === sl.sku)) {
              let lotCat = sl.category || 'Industrial Fasteners';
              const stdLower = (sl.standard || '').toLowerCase();
              const nameLower = (sl.name || '').toLowerCase();
              if (stdLower.includes('934') || nameLower.includes('nut')) {
                lotCat = 'Hex Nuts';
              } else if (stdLower.includes('933') || nameLower.includes('screw')) {
                lotCat = 'Hex Screws';
              } else if (stdLower.includes('931') || nameLower.includes('bolt')) {
                lotCat = 'Hex Bolts';
              } else if (stdLower.includes('b7') || nameLower.includes('stud') || nameLower.includes('rod')) {
                lotCat = 'Studs & Rods';
              } else if (stdLower.includes('912') || nameLower.includes('socket')) {
                lotCat = 'Socket Caps';
              }

              const totalKg = Number(sl.excessQtyKg) || 1000;
              const totalPcs = Number(sl.excessQtyPcs) || 10000;
              const estWeightPerPc = totalKg / Math.max(1, totalPcs);
              const clRateKg = Number(sl.clearancePriceKg) || 110;
              const clPieceRate = Number(sl.pricePerPiece) > 0
                ? Number(sl.pricePerPiece)
                : +(clRateKg * estWeightPerPc).toFixed(4);

              dynamicLots.push({
                id: sl.sku || `LOT-${sl.id}`,
                productId: sl.sourceProductId,
                sku: sl.sku || `LOT-${sl.id}`,
                title: sl.name,
                category: lotCat,
                standard: sl.standard || 'DIN 933',
                grade: sl.grade || 'High Tensile',
                spec: sl.grade ? `${sl.standard} • Grade ${sl.grade}` : sl.standard,
                location: sl.locationHub || 'Central Clearance Yard',
                weight: `${(totalKg / 1000).toFixed(2)} MT (${totalPcs.toLocaleString()} Pcs)`,
                totalWeightKg: totalKg,
                stockPcs: totalPcs,
                weightPerPcKg: estWeightPerPc,
                marketRate: Number(sl.regularPriceKg) || Math.round(clRateKg * 1.5),
                clearanceRate: clRateKg,
                clearancePieceRate: clPieceRate,
                discount: Number(sl.clearanceDiscountPct) || 35,
                status: sl.isActive ? 'AVAILABLE' : 'ALLOCATED',
                imageUrl: sl.imageUrl || '/assets/bolt_zinc.jpg',
                isDynamic: true,
              });
            }
          });
        }

        setLots(dynamicLots);
      })
      .catch((err) => {
        console.error('Failed to load dynamic surplus lots:', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [countryCode]);

  // Filtered Lots
  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          lot.id.toLowerCase().includes(q) ||
          lot.sku.toLowerCase().includes(q) ||
          lot.title.toLowerCase().includes(q) ||
          lot.spec.toLowerCase().includes(q) ||
          lot.location.toLowerCase().includes(q);
        if (!matches) return false;
      }

      // Category Filter
      if (selectedCategory !== 'all') {
        const cat = selectedCategory.toLowerCase();
        const titleAndSpec = `${lot.title} ${lot.spec} ${lot.category}`.toLowerCase();
        if (cat === 'nuts') {
          return titleAndSpec.includes('nut') || titleAndSpec.includes('din 934');
        } else if (cat === 'screws') {
          return titleAndSpec.includes('screw') || titleAndSpec.includes('din 933');
        } else if (cat === 'bolts') {
          return titleAndSpec.includes('bolt') || titleAndSpec.includes('din 931');
        } else if (cat === 'studs') {
          return titleAndSpec.includes('stud') || titleAndSpec.includes('rod') || titleAndSpec.includes('b7');
        } else if (cat === 'socket') {
          return titleAndSpec.includes('socket') || titleAndSpec.includes('din 912');
        }
      }

      return true;
    });
  }, [lots, searchQuery, selectedCategory]);

  const [cardUnits, setCardUnits] = useState<Record<string, GlobalUnit>>({});
  const [cardQtys, setCardQtys] = useState<Record<string, number>>({});

  const getLotUnit = (lotId: string): GlobalUnit => cardUnits[lotId] || globalUnit;

  const getLotQty = (lotId: string): number => {
    const unit = getLotUnit(lotId);
    const q = cardQtys[lotId];
    return q !== undefined ? q : getDefaultQty(unit);
  };

  const handleLotUnitToggle = (lotId: string, nextUnit: GlobalUnit) => {
    setCardUnits((prev) => ({ ...prev, [lotId]: nextUnit }));
    setCardQtys((prev) => ({ ...prev, [lotId]: getDefaultQty(nextUnit) }));
  };

  const handleLotQtyAdjust = (lotId: string, delta: number) => {
    const unit = getLotUnit(lotId);
    const cur = getLotQty(lotId);
    const step = getQtyStep(unit, cur);
    const next = clampQty(cur + delta * step, unit);
    setCardQtys((prev) => ({ ...prev, [lotId]: next }));
  };

  // Claim Lot Allocation & Add Directly to RFQ Cart Drawer
  const handleClaimLot = async (lot: FormattedSurplusLot) => {
    const activeUnit = getLotUnit(lot.id);
    const isPcs = activeUnit === 'PCS';
    const unitRate = isPcs
      ? (lot.clearancePieceRate || +(lot.clearanceRate * lot.weightPerPcKg).toFixed(4))
      : lot.clearanceRate;

    const qty = clampQty(getLotQty(lot.id), activeUnit);
    const weightPerPc = lot.weightPerPcKg || 0.05;
    const totalWeight = isPcs ? qty * weightPerPc : qty;

    const newItem: RfqLineItem = {
      id: Date.now(),
      productId: lot.productId || Date.now(),
      sku: lot.sku || lot.id,
      name: `${lot.title} [SURPLUS LOT -${lot.discount}%]`,
      standard: lot.spec,
      unit: activeUnit,
      unitRate: unitRate,
      quantity: qty,
      weightPerPcKg: weightPerPc,
      totalWeightKg: totalWeight,
      rowTotal: qty * unitRate,
    };

    setCartItems((prev) => {
      let updated: RfqLineItem[];
      const existingIdx = prev.findIndex((item) => item.sku === newItem.sku && item.unit === newItem.unit);
      if (existingIdx > -1) {
        updated = [...prev];
        const nextQty = updated[existingIdx].quantity + qty;
        const nextWeight = isPcs ? nextQty * weightPerPc : nextQty;
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: nextQty,
          totalWeightKg: nextWeight,
          rowTotal: nextQty * unitRate,
        };
      } else {
        updated = [newItem, ...prev];
      }
      setStoredCart(updated);
      return updated;
    });

    setIsCartOpen(true);
    showSuccessAlert(
      'Surplus Lot Added to Quote!',
      `${lot.title} allocated at factory clearance tariff (${formatINR(unitRate)} / ${activeUnit}). Proforma quote ready in cart.`,
      2500
    );
  };

  const handleGlobalUnitChange = (u: GlobalUnit) => {
    setGlobalUnit(u);
    setCardUnits({});
    setCardQtys({});
  };

  return (
    <main className="bg-slate-50 min-h-screen flex flex-col antialiased">
      <MainHeader
        unit={globalUnit}
        onUnitToggle={handleGlobalUnitChange}
        cartCount={cartItems.length}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {/* ============================================================== */}
      {/* COMPACT CLEAN TOP BAR (Hero & Actions Merged)                  */}
      {/* ============================================================== */}
      <section className="bg-[#0B132B] text-white pt-4 pb-5 px-4 sm:px-6 lg:px-8 border-b-2 border-[#FF6B00]">
        <div className="max-w-7xl mx-auto space-y-3.5">
          {/* Breadcrumb & Action Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Link href="/" className="hover:text-white transition-colors">Home</Link>
              <ChevronRight size={12} className="text-slate-500 shrink-0" />
              <Link href="/products" className="hover:text-white transition-colors">Catalog</Link>
              <ChevronRight size={12} className="text-slate-500 shrink-0" />
              <span className="text-[#FF6B00] font-bold">Surplus Clearance</span>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => {
                  setModalContext('SURPLUS_VENDOR');
                  setIsCustomRequestOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#e05e00] text-white font-bold text-xs shadow-xs transition-colors"
              >
                <Building2 size={13} />
                <span>Sell Excess Stock</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setModalContext('SURPLUS');
                  setIsCustomRequestOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-colors"
              >
                <Plus size={13} />
                <span>Custom Inquiry</span>
              </button>
            </div>
          </div>

          {/* Title & Description */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Surplus Fastener Liquidation
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-[#FF6B00]/20 text-[#FF6B00] border border-[#FF6B00]/40 text-[10px] font-bold flex items-center gap-1">
                  <Flame size={11} /> Up to 60% Off
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Factory overruns, dead stock &amp; project clearance lots. Fully certified with Mill Test Certificates.
              </p>
            </div>

            {/* Pricing Unit Switcher */}
            <div className="flex bg-black/40 p-0.5 rounded-lg border border-white/10 self-start md:self-auto shrink-0">
              <button
                type="button"
                onClick={() => handleGlobalUnitChange('PCS')}
                className={`py-1 px-2.5 rounded-md text-xs font-bold transition-all ${
                  globalUnit === 'PCS' ? 'bg-[#FF6B00] text-white shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                Pcs
              </button>
              <button
                type="button"
                onClick={() => handleGlobalUnitChange('KGS')}
                className={`py-1 px-2.5 rounded-md text-xs font-bold transition-all ${
                  globalUnit === 'KGS' ? 'bg-[#FF6B00] text-white shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                Kg
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative w-full max-w-xl">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by SKU, Standard (DIN 933, B7), size (M12, M24), or depot..."
              className="w-full pl-9 pr-8 py-2 rounded-lg bg-white/95 text-slate-900 text-xs placeholder-slate-400 border border-white/20 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* MAIN CATALOG BODY & LOTS GRID                                  */}
      {/* ============================================================== */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex-1 flex flex-col gap-4">
        {/* Category Pills Strip */}
        <div className="flex items-center justify-between gap-3 bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {[
              { id: 'all', label: `All Lots (${filteredLots.length})` },
              { id: 'nuts', label: 'Hex Nuts' },
              { id: 'screws', label: 'Hex Screws' },
              { id: 'bolts', label: 'Hex Bolts' },
              { id: 'studs', label: 'Stud Rods' },
              { id: 'socket', label: 'Socket Caps' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="text-rose-600 font-semibold hover:underline text-xs flex items-center gap-1 shrink-0"
            >
              <RotateCcw size={11} />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Lots Grid (Product-Card Layout matching /products) */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 h-80 animate-pulse" />
            ))}
          </div>
        ) : filteredLots.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center space-y-2.5">
            <Package size={32} className="mx-auto text-slate-400" />
            <h3 className="text-sm font-bold text-slate-800">No surplus lots matched your search</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Looking for a custom size or need to liquidate dead stock? We inspect and list lots within 24 hours.
            </p>
            <button
              type="button"
              onClick={() => {
                setModalContext('SURPLUS_VENDOR');
                setIsCustomRequestOpen(true);
              }}
              className="px-3.5 py-1.5 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded-lg font-bold text-xs shadow-xs"
            >
              Submit Surplus Request
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5">
            {filteredLots.map((lot) => {
              const currentUnit = getLotUnit(lot.id);
              const currentQty = getLotQty(lot.id);
              const isPcs = currentUnit === 'PCS';
              const minQty = isPcs ? MIN_QTY_PCS : MIN_QTY_KGS;

              const pieceRate =
                lot.clearancePieceRate || +(lot.clearanceRate * lot.weightPerPcKg).toFixed(4);
              const displayRate = isPcs ? pieceRate : lot.clearanceRate;
              const altRate = isPcs ? lot.clearanceRate : pieceRate;
              const marketPieceRate = +(lot.marketRate * lot.weightPerPcKg).toFixed(4);
              const marketDisplayRate = isPcs ? marketPieceRate : lot.marketRate;
              const isAvailable = lot.status === 'AVAILABLE';

              const imageBlock = (
                <div className="relative w-full h-32 sm:h-36 md:h-40 bg-white rounded-xl p-1 sm:p-1.5 transition-transform group-hover:scale-102 duration-200 overflow-hidden flex items-center justify-center">
                  <Image
                    src={lot.imageUrl || '/assets/bolt_zinc.jpg'}
                    alt={lot.title}
                    fill
                    unoptimized={Boolean(lot.imageUrl && lot.imageUrl.startsWith('http'))}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-contain p-0.5"
                    onError={(e) => {
                      try {
                        (e.target as HTMLImageElement).src = '/assets/bolt_zinc.jpg';
                      } catch {}
                    }}
                  />
                  {/* CBH Brand Watermark - Transparent & Center */}
                  <div
                    className="absolute inset-0 pointer-events-none flex items-center justify-center z-10 select-none"
                    style={{ opacity: 0.28 }}
                  >
                    <img
                      src="/assets/cbh-watermark.png"
                      alt=""
                      className="w-12 sm:w-18 max-w-[50%] h-auto object-contain"
                      style={{ filter: 'drop-shadow(0 1px 3px rgba(0, 0, 0, 0.12))' }}
                    />
                  </div>
                </div>
              );

              return (
                <div
                  key={lot.id}
                  className="bg-white rounded-2xl border border-amber-300/90 ring-1 ring-amber-100 p-2.5 sm:p-4 md:p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all duration-200 relative h-full"
                >
                  <div className="flex flex-col flex-1">
                    {/* Top Badges (Standard + Surplus Discount + Stock Pill) */}
                    <div className="flex justify-between items-center mb-1.5 gap-1 flex-wrap">
                      <div className="flex items-center gap-1 min-w-0">
                        <span
                          className="bg-slate-900 text-white px-1.5 py-0.5 rounded text-[9px] sm:text-[11px] font-extrabold font-mono tracking-wider truncate max-w-[110px] sm:max-w-[130px]"
                          title={lot.standard}
                        >
                          {lot.standard}
                        </span>
                        <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[10px] font-extrabold tracking-wide inline-flex items-center gap-0.5 shrink-0">
                          <Flame size={9} /> -{lot.discount}%
                        </span>
                      </div>

                      {isAvailable ? (
                        <span className="inline-flex items-center gap-0.5 text-emerald-600 text-[8.5px] sm:text-[10px] font-bold whitespace-nowrap">
                          <CheckCircle2 size={10} />
                          <span className="hidden xs:inline">Ready Lot</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-[8px] sm:text-[10px] font-bold whitespace-nowrap">
                          <Clock size={9} />
                          <span>Reserved</span>
                        </span>
                      )}
                    </div>

                    {/* Product Image on Pure White Background */}
                    {lot.productId ? (
                      <Link href={`/product/${lot.productId}`} className="block text-center my-1 group">
                        {imageBlock}
                      </Link>
                    ) : (
                      <div className="block text-center my-1 group">{imageBlock}</div>
                    )}

                    {/* Specs Matrix Strip */}
                    <div className="grid grid-cols-3 text-center bg-slate-50/90 rounded-lg p-1 sm:p-1.5 text-[8.5px] sm:text-[10px] font-mono border border-slate-100 mb-1.5">
                      <div className="truncate px-0.5">
                        <span className="text-slate-400 block text-[7.5px] sm:text-[9px] font-sans font-medium">Grade</span>
                        <strong className="text-slate-900 truncate block" title={lot.grade}>
                          {lot.grade}
                        </strong>
                      </div>
                      <div className="truncate px-0.5">
                        <span className="text-slate-400 block text-[7.5px] sm:text-[9px] font-sans font-medium">Stock Mt</span>
                        <strong className="text-slate-900 truncate block" title={lot.weight}>
                          {(lot.totalWeightKg / 1000).toFixed(2)} MT
                        </strong>
                      </div>
                      <div className="truncate px-0.5">
                        <span className="text-slate-400 block text-[7.5px] sm:text-[9px] font-sans font-medium">Qty Pcs</span>
                        <strong className="text-slate-900 truncate block">
                          {lot.stockPcs > 999 ? `${(lot.stockPcs / 1000).toFixed(1)}k` : lot.stockPcs}
                        </strong>
                      </div>
                    </div>

                    {/* Title (exact 2-line height) */}
                    <h3 className="text-[11px] sm:text-[13px] font-bold text-slate-900 line-clamp-2 h-[30px] sm:h-[34px] leading-[15px] sm:leading-[17px] mb-1.5 overflow-hidden">
                      {lot.productId ? (
                        <Link href={`/product/${lot.productId}`} className="hover:text-blue-700 transition-colors" title={lot.title}>
                          {lot.title}
                        </Link>
                      ) : (
                        <span title={lot.title}>{lot.title}</span>
                      )}
                    </h3>

                    {/* SKU & Depot Micro Strip */}
                    <div className="grid grid-cols-2 gap-1 text-[8.5px] sm:text-[10px] font-mono text-slate-600 mb-1.5">
                      <div className="bg-slate-100/90 rounded py-0.5 px-1.5 truncate" title={lot.sku}>
                        <strong>{lot.sku}</strong>
                      </div>
                      <div className="bg-slate-100/90 rounded py-0.5 px-1.5 truncate flex items-center gap-1" title={lot.location}>
                        <MapPin size={10} className="text-slate-400 shrink-0" />
                        <span className="truncate">{lot.location}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Commercial Section */}
                  <div className="mt-auto pt-2 border-t border-slate-100 space-y-1.5">
                    {/* Dual Pricing Box */}
                    <div className="bg-slate-50/90 rounded-lg p-1.5 sm:p-2.5 border border-slate-200/80">
                      <div className="flex justify-between items-baseline mb-0.5 sm:mb-1 gap-1">
                        <span className="text-[9px] sm:text-[11px] text-slate-600 font-bold">
                          {isPcs ? 'Rate/Pc:' : 'Rate/Kg:'}
                        </span>
                        <div className="text-right">
                          <span className="text-sm sm:text-lg font-black text-orange-600 font-mono">
                            {formatPrice(displayRate)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[8.5px] sm:text-[10px] text-slate-500 font-mono pt-0.5 sm:pt-1 border-t border-slate-200/60 gap-1">
                        <span className="whitespace-nowrap truncate">
                          Alt: <strong className="text-slate-700">{formatPrice(altRate)}</strong>/{isPcs ? 'kg' : 'pc'}
                        </span>
                        <span className="line-through text-slate-400 whitespace-nowrap shrink-0" title="Standard Tariff">
                          {formatPrice(marketDisplayRate)}
                        </span>
                      </div>
                    </div>

                    {/* Unit Selector + Quantity Stepper */}
                    <div className="space-y-1">
                      <div className="grid grid-cols-2 bg-slate-100 p-0.5 rounded-lg text-xs font-bold border border-slate-200/60">
                        <button
                          type="button"
                          disabled={currentUnit === 'PCS'}
                          onClick={() => handleLotUnitToggle(lot.id, 'PCS')}
                          className={`py-0.5 sm:py-1 rounded text-[9.5px] sm:text-[11px] font-bold transition-all text-center ${
                            currentUnit === 'PCS'
                              ? 'bg-white text-blue-700 shadow-xs font-black cursor-default pointer-events-none'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer'
                          }`}
                        >
                          Pieces
                        </button>
                        <button
                          type="button"
                          disabled={currentUnit === 'KGS'}
                          onClick={() => handleLotUnitToggle(lot.id, 'KGS')}
                          className={`py-0.5 sm:py-1 rounded text-[9.5px] sm:text-[11px] font-bold transition-all text-center ${
                            currentUnit === 'KGS'
                              ? 'bg-white text-blue-700 shadow-xs font-black cursor-default pointer-events-none'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer'
                          }`}
                        >
                          Weight
                        </button>
                      </div>

                      <div className="flex items-center justify-between border border-slate-300 rounded-lg bg-white px-1 sm:px-2 py-0.5 sm:py-1 shadow-2xs">
                        <button
                          type="button"
                          disabled={currentQty <= minQty}
                          onClick={() => handleLotQtyAdjust(lot.id, -1)}
                          className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center font-black text-slate-700 hover:bg-slate-100 rounded disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer text-xs sm:text-sm transition-colors"
                          aria-label="Decrease quantity"
                        >
                          &minus;
                        </button>

                        <div className="flex flex-col items-center justify-center min-w-0 px-1">
                          <span className="font-mono font-bold text-slate-900 text-[11px] sm:text-[13px] leading-tight truncate">
                            {isPcs ? `${currentQty.toLocaleString()} Pcs` : currentQty === 0.25 ? '250g' : `${currentQty}Kg`}
                          </span>
                          <span className="text-[8px] sm:text-[9px] text-blue-600 font-semibold leading-none hidden xs:inline">
                            {isPcs ? 'Min: 100' : 'Min: 250g'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleLotQtyAdjust(lot.id, 1)}
                          className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center font-black text-slate-700 hover:bg-slate-100 rounded cursor-pointer text-xs sm:text-sm transition-colors"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Primary Add / Claim CTA */}
                    <button
                      type="button"
                      onClick={() => handleClaimLot(lot)}
                      className="w-full bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold py-2 px-2.5 rounded-xl text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    >
                      <ShoppingCart size={13} className="shrink-0" />
                      <span className="truncate">Add to Cart</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQty={(id, qty) => {
          setCartItems((prev) => {
            const updated = prev.map((item) => {
              if (item.id === id) {
                const nextQty = clampQty(qty, item.unit);
                const nextWeight = item.unit === 'PCS' ? nextQty * (item.weightPerPcKg || 0.05) : nextQty;
                return {
                  ...item,
                  quantity: nextQty,
                  totalWeightKg: nextWeight,
                  rowTotal: nextQty * item.unitRate,
                };
              }
              return item;
            });
            setStoredCart(updated);
            return updated;
          });
        }}
        onRemoveItem={(id) => {
          setCartItems((prev) => {
            const updated = prev.filter((item) => item.id !== id);
            setStoredCart(updated);
            return updated;
          });
        }}
      />

      {/* Custom & Surplus Request Modal */}
      <CustomProductRequestModal
        isOpen={isCustomRequestOpen}
        onClose={() => setIsCustomRequestOpen(false)}
        sourceContext={modalContext}
        initialCategory={modalContext === 'SURPLUS_VENDOR' ? 'HEX NUTS' : 'Hex Screws'}
        initialStandard={modalContext === 'SURPLUS_VENDOR' ? 'DIN 934' : 'DIN 933'}
        initialDiameter={modalContext === 'SURPLUS_VENDOR' ? 'M12' : undefined}
      />
    </main>
  );
}
