'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronRight,
  ArrowRight,
  LayoutGrid,
  Hexagon,
  Wrench,
  ShieldCheck,
  Layers,
  Car,
  Anchor,
  Flame,
  CircleDot,
  Disc,
  Home as HomeIcon,
  Lock,
  Package,
} from 'lucide-react';
import {
  NAVIGATION_CATEGORIES,
  getCategoryPageHref,
} from '@/data/navigation-categories';

function renderIcon(iconName: string, className = 'w-4 h-4') {
  switch (iconName) {
    case 'Hexagon':
      return <Hexagon className={className} />;
    case 'Bolt':
      return <Package className={className} />;
    case 'Wrench':
      return <Wrench className={className} />;
    case 'ShieldCheck':
      return <ShieldCheck className={className} />;
    case 'Layers':
      return <Layers className={className} />;
    case 'Car':
      return <Car className={className} />;
    case 'Anchor':
      return <Anchor className={className} />;
    case 'Flame':
      return <Flame className={className} />;
    case 'CircleDot':
      return <CircleDot className={className} />;
    case 'Disc':
      return <Disc className={className} />;
    case 'Home':
      return <HomeIcon className={className} />;
    case 'Lock':
      return <Lock className={className} />;
    default:
      return <Hexagon className={className} />;
  }
}

interface MobileCategoriesAccordionProps {
  onCloseDrawer: () => void;
}

export default function MobileCategoriesAccordion({
  onCloseDrawer,
}: MobileCategoriesAccordionProps) {
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);

  const toggleCategory = (id: string) => {
    setExpandedCategoryId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-1.5 my-1">
      {NAVIGATION_CATEGORIES.map((cat) => {
        const isExpanded = expandedCategoryId === cat.id;

        return (
          <div
            key={cat.id}
            className={`rounded-xl border transition-all overflow-hidden ${
              isExpanded
                ? 'border-blue-400 bg-blue-50/30 shadow-xs'
                : 'border-slate-200/90 bg-white hover:border-slate-300'
            }`}
          >
            {/* Category Header Row: Left side opens category page directly, right chevron toggles subcategories */}
            <div className="w-full flex items-center justify-between gap-1.5 pl-2.5 pr-1.5 py-1.5 transition-colors hover:bg-slate-50">
              <Link
                href={getCategoryPageHref(cat)}
                onClick={onCloseDrawer}
                className="flex-1 flex items-center gap-2.5 min-w-0 py-1 group"
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isExpanded
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white'
                  }`}
                >
                  {renderIcon(cat.iconName, 'w-3.5 h-3.5')}
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-900 group-hover:text-blue-700 leading-tight truncate">
                    {cat.name}
                  </span>
                  <span className="block text-[10px] text-slate-500 truncate mt-0.5">
                    {cat.subcategories.length} subcategories
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => toggleCategory(cat.id)}
                aria-expanded={isExpanded}
                aria-label={`Toggle ${cat.name} subcategories`}
                className="flex items-center gap-1 shrink-0 min-h-[34px] px-2 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
              >
                {cat.badge && (
                  <span className="hidden min-[380px]:inline-block text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 max-w-[92px] truncate">
                    {cat.badge}
                  </span>
                )}
                <ChevronDown
                  size={15}
                  className={`text-slate-400 transition-transform duration-200 shrink-0 ${
                    isExpanded ? 'rotate-180 text-blue-600' : ''
                  }`}
                />
              </button>
            </div>

            {/* Expanded Subcategories Accordion Panel */}
            {isExpanded && (
              <div className="p-2 pt-1.5 bg-slate-50/90 border-t border-blue-100">
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-1.5">
                  {cat.subcategories.map((sub) => (
                    <Link
                      key={sub.id}
                      href={sub.href}
                      onClick={onCloseDrawer}
                      className="flex flex-col justify-between p-2 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-slate-800 hover:text-blue-700 text-xs font-semibold shadow-2xs transition-colors"
                    >
                      <span className="leading-snug line-clamp-2 text-[11px] font-bold">{sub.name}</span>
                      {sub.specBadge && (
                        <span className="text-[9px] text-blue-600 font-mono mt-1 font-bold truncate">
                          {sub.specBadge}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>

                {/* Direct Link to Dedicated Category Page */}
                <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-1.5 mt-2">
                  <Link
                    href={getCategoryPageHref(cat)}
                    onClick={onCloseDrawer}
                    className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shadow-2xs transition-colors"
                  >
                    <span className="truncate">{cat.shortName} Page</span>
                    <ArrowRight size={12} className="shrink-0" />
                  </Link>
                  <Link
                    href={cat.href}
                    onClick={onCloseDrawer}
                    className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold shadow-2xs transition-colors"
                  >
                    <span className="truncate">All SKUs</span>
                    <ArrowRight size={12} className="shrink-0" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
