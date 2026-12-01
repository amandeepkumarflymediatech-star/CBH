'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Percent,
  ArrowRight,
  MessageCircle,
  FileCheck2,
  Globe2,
  Ruler,
  Flame,
} from 'lucide-react';
import VirtualStoreHeroCard from '@/components/home/VirtualStoreHeroCard';

const HERO_QUICK_CATEGORIES = [
  { label: 'Hex Bolts', href: '/products/hex-bolts' },
  { label: 'Hex Screws', href: '/products/hex-screws' },
  { label: 'Socket Allen', href: '/products/socket-head' },
  { label: 'HSFG Structural', href: '/products/hsfg-bolts' },
  { label: 'Hex Nuts', href: '/products/hex-nuts' },
  { label: 'Threaded Rods', href: '/products/threaded-rods' },
];

export default function HeroSection() {
  return (
    <section className="hero-section">
      <div className="container">
        {/* Status Line */}
        <div className="hero-status-line">
          <div className="hero-status-tags">
            <span style={{ color: 'var(--color-primary)', fontWeight: 800 }}>CBH-OPS // DISPATCH-READY</span>
            <span className="hide-mobile" style={{ color: '#8290A2' }}>/</span>
            <span className="hide-mobile">DIN EN ISO COMPLIANT</span>
            <span style={{ color: '#8290A2' }}>/</span>
            <span style={{ color: '#0B132B', fontWeight: 700 }}>PAN-INDIA &amp; GLOBAL EXPORT</span>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <span className="badge badge-certified">
              <CheckCircle2 size={13} />
              BIS Lab Certified
            </span>
            <span className="badge badge-vip">
              <Percent size={13} />
              OEM Slab Discounts Active
            </span>
          </div>
        </div>

        {/* Main Industrial Split Hero */}
        <div className="hero-grid">
          {/* Left Hero Details */}
          <div className="hero-content">
            <div className="space-y-3 sm:space-y-3.5">
              <div className="hero-pill max-w-full">
                <span className="hero-pulse-dot shrink-0" style={{ background: 'var(--color-accent)' }} />
                <span className="truncate sm:whitespace-normal">Direct Factory Wholesale Depot • 2,00,000+ Fasteners In Ready Stock</span>
              </div>

              <h1 className="hero-title">
                Direct Factory Store for <span>Nuts, Bolts &amp; Screws</span>
              </h1>

              <p className="hero-desc">
                Direct manufacturer &amp; wholesale depot for <strong>Hex Bolts, Heavy Nuts, Washers, Screws &amp; Anchors</strong>. Buy in <strong>Kilograms (Kg) or Pieces (Pcs)</strong> at wholesale mill rates with fast 24–48 hr dispatch.
              </p>

              {/* Industrial Metrics Grid */}
              <div className="hero-stats-grid">
                <div className="stat-box highlight">
                  <span className="stat-number" style={{ color: 'var(--color-primary)' }}>2,00,000+</span>
                  <span className="stat-label">Fasteners In Stock</span>
                </div>
                <div className="stat-box">
                  <span className="stat-number">24-48 HR</span>
                  <span className="stat-label">Rapid Dispatch</span>
                </div>
                <div className="stat-box">
                  <span className="stat-number" style={{ color: '#059669' }}>100% BIS</span>
                  <span className="stat-label">Tested &amp; Certified</span>
                </div>
                <div className="stat-box">
                  <span className="stat-number" style={{ color: 'var(--color-accent)' }}>Kg / Pcs</span>
                  <span className="stat-label">Flexible Buying</span>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1 w-full">
                <Link
                  href="/products"
                  className="btn-primary min-[420px]:col-span-2 sm:w-auto justify-center text-center px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold shadow-xs hover:shadow-md transition-all no-underline"
                >
                  <span>Browse Products</span>
                  <ArrowRight size={16} />
                </Link>
                <a
                  href="https://wa.me/919888021000?text=Hi%20CBH%20Fasteners,%20I%20want%20to%20buy%20nuts%20and%20bolts.%20Please%20share%20wholesale%20rates."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm:w-auto justify-center text-center px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 rounded-md text-white bg-[#25D366] hover:bg-[#20bd5a] transition-all no-underline shadow-md shadow-[#25D366]/20"
                >
                  <MessageCircle size={17} />
                  <span>WhatsApp Order</span>
                </a>
                <Link
                  href="/bulk-order"
                  className="btn-dark sm:w-auto justify-center text-center px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold shadow-xs hover:shadow-md transition-all no-underline"
                >
                  <span>Bulk RFQ</span>
                </Link>
              </div>
            </div>

            {/* Bottom Assurance & Quick Category Jump Strip (fills bottom balance cleanly on all devices) */}
            <div className="space-y-3 pt-3 border-t border-slate-200/80">
              {/* Quick Category Shortcuts */}
              <div className="flex items-center flex-wrap gap-1.5">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                  Quick Browse:
                </span>
                {HERO_QUICK_CATEGORIES.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#0052CC] border border-slate-200/80 hover:border-blue-300 text-[11px] font-bold transition-colors no-underline"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  href="/surplus"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-extrabold transition-colors no-underline"
                >
                  <Flame size={11} className="text-amber-600" />
                  <span>Surplus -60%</span>
                </Link>
              </div>

              {/* Procurement Assurance Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50/90 border border-slate-200/90 rounded-xl p-2.5 sm:p-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#0052CC] flex items-center justify-center shrink-0 border border-blue-100">
                    <FileCheck2 size={14} />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-extrabold text-slate-900 leading-tight truncate">
                      EN 10204 3.1 MTC
                    </span>
                    <span className="block text-[10px] text-slate-500 truncate">
                      Batch Lab Certificates
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                    <Globe2 size={14} />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-extrabold text-slate-900 leading-tight truncate">
                      GST &amp; Export Docs
                    </span>
                    <span className="block text-[10px] text-slate-500 truncate">
                      Domestic &amp; Global Ship
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-100">
                    <Ruler size={14} />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-extrabold text-slate-900 leading-tight truncate">
                      M4–M48 Full Range
                    </span>
                    <span className="block text-[10px] text-slate-500 truncate">
                      DIN, ISO, IS &amp; ASTM
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Technical Virtual Store Card */}
          <div className="w-full h-full">
            <VirtualStoreHeroCard />
          </div>
        </div>
      </div>
    </section>
  );
}
