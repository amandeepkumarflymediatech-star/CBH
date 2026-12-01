import { NextResponse } from 'next/server';
import {
  extractCountryFromApiRequest,
  isProductAvailableInCountry,
} from '@/lib/country-availability';
import {
  deleteSurplusLot,
  getAllSurplusLots,
  updateSurplusLot,
  upsertSurplusLot,
} from '@/lib/surplus-db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim().toLowerCase() || '';
    const category = searchParams.get('category')?.trim() || '';
    const standard = searchParams.get('standard')?.trim() || '';
    const grade = searchParams.get('grade')?.trim() || '';
    const location = searchParams.get('location')?.trim() || '';
    const active = searchParams.get('active')?.trim() || '';
    const source = searchParams.get('source')?.trim() || 'all';
    const includeCatalog = searchParams.get('includeCatalog') !== 'false';
    const sortBy = searchParams.get('sortBy')?.trim() || '';
    const country = extractCountryFromApiRequest(request);

    const allLots = await getAllSurplusLots({ includeCatalog });
    let results = [...allLots];

    if (country && country !== 'ALL') {
      results = results.filter((lot) =>
        isProductAvailableInCountry(lot.availableCountries, country)
      );
    }

    if (source === 'lot' || source === 'catalog') {
      results = results.filter((lot) => (lot.sourceType || 'lot') === source);
    }

    if (search) {
      const tokens = search.split(/[\s\-/,]+/).filter(Boolean);
      results = results.filter((lot) => {
        const haystack = [
          lot.sku,
          lot.name,
          lot.standard,
          lot.grade,
          lot.category || '',
          lot.locationHub,
          lot.description || '',
        ]
          .join(' ')
          .toLowerCase();
        return tokens.every((tok) => haystack.includes(tok));
      });
    }

    if (category && category.toLowerCase() !== 'all') {
      const catLower = category.toLowerCase();
      results = results.filter((lot) =>
        `${lot.category || ''} ${lot.name} ${lot.standard}`.toLowerCase().includes(catLower)
      );
    }

    if (standard && standard.toLowerCase() !== 'all') {
      const stdLower = standard.toLowerCase();
      results = results.filter((lot) => lot.standard.toLowerCase().includes(stdLower));
    }

    if (grade && grade.toLowerCase() !== 'all') {
      const gradeLower = grade.toLowerCase();
      results = results.filter((lot) => lot.grade.toLowerCase().includes(gradeLower));
    }

    if (location && location.toLowerCase() !== 'all') {
      const locLower = location.toLowerCase();
      results = results.filter((lot) => lot.locationHub.toLowerCase().includes(locLower));
    }

    if (active === 'true') {
      results = results.filter((lot) => lot.isActive);
    } else if (active === 'false') {
      results = results.filter((lot) => !lot.isActive);
    }

    if (sortBy === 'discount_desc') {
      results.sort((a, b) => b.clearanceDiscountPct - a.clearanceDiscountPct);
    } else if (sortBy === 'price_asc') {
      results.sort((a, b) => a.clearancePriceKg - b.clearancePriceKg);
    } else if (sortBy === 'price_desc') {
      results.sort((a, b) => b.clearancePriceKg - a.clearancePriceKg);
    } else if (sortBy === 'qty_desc') {
      results.sort((a, b) => b.excessQtyKg - a.excessQtyKg);
    } else if (sortBy === 'newest') {
      results.sort((a, b) =>
        String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
      );
    }

    const facets = {
      categories: Array.from(new Set(allLots.map((l) => l.category).filter(Boolean))).sort(),
      standards: Array.from(new Set(allLots.map((l) => l.standard).filter(Boolean))).sort(),
      grades: Array.from(new Set(allLots.map((l) => l.grade).filter(Boolean))).sort(),
      locations: Array.from(new Set(allLots.map((l) => l.locationHub).filter(Boolean))).sort(),
    };

    const stats = {
      activeCount: allLots.filter((l) => l.isActive).length,
      pausedCount: allLots.filter((l) => !l.isActive).length,
      dedicatedLotsCount: allLots.filter((l) => (l.sourceType || 'lot') === 'lot').length,
      catalogSurplusCount: allLots.filter((l) => l.sourceType === 'catalog').length,
      totalWeightKg: +allLots.reduce((sum, l) => sum + (Number(l.excessQtyKg) || 0), 0).toFixed(2),
    };

    return NextResponse.json({
      success: true,
      count: results.length,
      total: allLots.length,
      country,
      facets,
      stats,
      data: results,
    });
  } catch (error: any) {
    console.error('[Surplus API] GET error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to load surplus inventory' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const newLot = await upsertSurplusLot(body);

    return NextResponse.json(
      {
        success: true,
        message: `Surplus Lot ${newLot.sku} opened for rapid liquidation (-${newLot.clearanceDiscountPct}%).`,
        data: newLot,
      },
      { status: 201 }
    );
  } catch (error: any) {
    const isValidationError =
      error?.message?.includes('required') || error?.message?.includes('SKU');
    console.error('[Surplus API] POST error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Surplus creation failed' },
      { status: isValidationError ? 400 : 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, sku, ...updates } = body;
    const lookupKey = id ?? sku;

    if (lookupKey === undefined || lookupKey === null || String(lookupKey).trim() === '') {
      return NextResponse.json(
        { success: false, error: 'Surplus lot ID or SKU is required' },
        { status: 400 }
      );
    }

    const updated = await updateSurplusLot(lookupKey, { ...(sku ? { sku } : {}), ...updates });
    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Surplus lot not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Surplus Lot ${updated.sku} updated successfully.`,
      data: updated,
    });
  } catch (error: any) {
    console.error('[Surplus API] PUT error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Surplus update failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idOrSku = searchParams.get('id') || searchParams.get('sku');

    if (!idOrSku) {
      return NextResponse.json(
        { success: false, error: 'Surplus lot ID or SKU is required' },
        { status: 400 }
      );
    }

    const removed = await deleteSurplusLot(idOrSku);
    if (!removed) {
      return NextResponse.json(
        { success: false, error: `Surplus Lot ${idOrSku} not found` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Surplus Lot ${idOrSku} delisted from liquidation pool.`,
    });
  } catch (error: any) {
    console.error('[Surplus API] DELETE error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Surplus delete failed' },
      { status: 500 }
    );
  }
}
