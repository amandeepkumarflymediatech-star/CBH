'use client';

import React from 'react';
import Link from 'next/link';
import { ShoppingCart, Flame, Zap } from 'lucide-react';
import { Product } from '@/lib/types';

interface ProductActionButtonsProps {
  product?: Product;
  onAddToCart: () => void;
  surplusHref?: string;
  variant?: 'card' | 'pdp';
  addToCartLabel?: string;
  disabled?: boolean;
}

export default function ProductActionButtons({
  onAddToCart,
  surplusHref = '/surplus',
  variant = 'card',
  addToCartLabel,
  disabled = false,
}: ProductActionButtonsProps) {
  if (variant === 'pdp') {
    return (
      <div className="flex flex-col sm:flex-row gap-2 flex-1">
        <button
          type="button"
          disabled={disabled}
          className="btn-primary flex-1 py-3 px-5 text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 rounded-xl shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={onAddToCart}
        >
          <Zap size={18} />
          <span>{addToCartLabel || 'Add to Cart'}</span>
        </button>

        <Link
          href={surplusHref}
          className="flex items-center justify-center gap-1.5 py-2.5 sm:py-3 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs sm:text-sm transition-all shrink-0 no-underline"
          title="Go to Factory Surplus Clearance Section"
        >
          <Flame size={15} className="text-amber-600 shrink-0" />
          <span>Surplus</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 pt-0.5">
      {/* Primary Button: Add to Cart */}
      <button
        type="button"
        disabled={disabled}
        onClick={onAddToCart}
        className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs flex items-center justify-center gap-1 sm:gap-1.5 transition-all shadow-sm active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <ShoppingCart size={13} className="shrink-0" />
        <span>{addToCartLabel || 'Add to Cart'}</span>
      </button>

      {/* Secondary Action: Redirect to Surplus Section */}
      <Link
        href={surplusHref}
        className="w-full flex items-center justify-center gap-1 py-1 sm:py-1.5 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/90 font-bold text-[10px] sm:text-[11px] transition-all active:scale-[0.98] no-underline"
        title="Go to Surplus Clearance Section"
      >
        <Flame size={11} className="text-amber-600 shrink-0" />
        <span>Surplus</span>
      </Link>
    </div>
  );
}
