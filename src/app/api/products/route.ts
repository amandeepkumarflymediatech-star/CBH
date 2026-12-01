import { NextResponse } from 'next/server';
import { Product } from '@/lib/types';
import { getProductsDb, setProductsDb, resetProductsToDefault } from '@/lib/products-db';
import { query } from '@/lib/db';
import { syncProductsToMySQL } from '@/lib/sync-products-mysql';
import { resolveProductImageUrl, getWatermarkedProductImageUrl } from '@/lib/product-image-resolver';
import {
  buildCountrySqlFilter,
  ensureProductsCountryColumn,
  extractCountryFromApiRequest,
  isProductAvailableInCountry,
  normalizeAvailableCountries,
} from '@/lib/country-availability';

function mapRowToProduct(r: any): Product {
  return {
    id: Number(r.id),
    sku: r.sku,
    name: r.name,
    category: r.category || 'Hex Screws',
    subGroup: r.sub_group || '',
    subCategory: r.sub_category || '',
    standard: r.standard || 'DIN 933',
    din: r.din || '',
    isoStandard: r.iso_standard || '',
    bsStandard: r.bs_standard || '',
    asmeStandard: r.asme_standard || '',
    grade: r.grade || '8.8',
    finish: r.finish || 'Black Passivated (BP)',
    threadType: r.thread_type || 'Full Thread',
    threadLength: r.thread_length || '',
    diameter: r.diameter || 'M10',
    lengthMm: Number(r.length_mm) || 100,
    pitchMm: parseFloat(r.pitch_mm) || 1.5,
    sizeFormatted: r.size_formatted || `${r.diameter || 'M10'}x${r.length_mm || 100}`,
    weightPerPcKg: parseFloat(r.weight_per_pc_kg) || 0.06,
    weightPer1000PcsKg: parseFloat(r.weight_per_1000_pcs_kg) || +(parseFloat(r.weight_per_pc_kg || 0.06) * 1000).toFixed(3),
    pricePerPiece: parseFloat(r.price_per_piece) || 5.0,
    originalPricePerPiece: parseFloat(r.original_price_per_piece || r.price_per_piece) || 5.0,
    pricePerKg: parseFloat(r.price_per_kg) || 90.0,
    originalPricePerKg: parseFloat(r.original_price_per_kg || r.price_per_kg) || 90.0,
    price100Pcs: parseFloat(r.price_100_pcs) || 0,
    price1000Pcs: parseFloat(r.price_1000_pcs) || 0,
    stockPcs: Number(r.stock_pcs) || 0,
    stockKg: parseFloat(r.stock_kg) || 0,
    stockUom: r.stock_uom || 'Nos',
    isInStock: Boolean(r.is_in_stock),
    isSurplus: Boolean(r.is_surplus),
    surplusDiscountPct: Number(r.surplus_discount_pct) || 0,
    moq: r.moq || '25 KGS',
    leadTimeDays: Number(r.lead_time_days) || 10,
    productionDays: Number(r.production_days) || 7,
    packingDays: Number(r.packing_days) || 3,
    pcsPerBox: r.pcs_per_box ? String(Math.round(Number(r.pcs_per_box)) || 500) : '500',
    smallBoxWeightKg: parseFloat(r.small_box_weight_kg) || 2.5,
    pcsPerMasterCtn: r.pcs_per_master_ctn ? String(Math.round(Number(r.pcs_per_master_ctn)) || 4000) : '4000',
    masterCtnWeightKg: parseFloat(r.master_ctn_weight_kg) || 20.0,
    brand: r.brand || 'CBH',
    hsnCode: r.hsn_code || '73181500',
    availableCountries: r.available_countries || 'ALL',
    imageUrl: getWatermarkedProductImageUrl(r.image_url || r.gdrive_image_url, r.category, r.name),
    drawingUrl: r.drawing_url || '',
    gdriveImageUrl: r.gdrive_image_url || '',
    descriptionHtml: r.description_html || '',
    description: r.description || r.name,
  };
}

// Fast In-Memory Cache for Telemetry and Filter Options
let filterOptionsCache: {
  categories?: string[];
  subGroups: string[];
  standards: string[];
  grades: string[];
  diameters?: string[];
  lengths?: number[];
  finishes?: string[];
  timestamp: number;
} | null = null;

let statsCache: {
  data: {
    total: number;
    inStock: number;
    surplusCount: number;
    erpSynced: number;
    screwsCount: number;
    boltsCount: number;
  };
  timestamp: number;
} | null = null;

function invalidateProductsCache() {
  statsCache = null;
  filterOptionsCache = null;
}

async function getCachedFilterOptions() {
  const now = Date.now();
  if (filterOptionsCache && now - filterOptionsCache.timestamp < 30000) {
    return filterOptionsCache;
  }
  try {
    const [catRows, sgRows, stdRows, grdRows, diaRows, lenRows, finRows] = await Promise.all([
      query<any>('SELECT DISTINCT category FROM products WHERE category IS NOT NULL AND category != "" ORDER BY category ASC LIMIT 50'),
      query<any>('SELECT DISTINCT sub_group FROM products WHERE sub_group IS NOT NULL AND sub_group != "" ORDER BY sub_group ASC LIMIT 50'),
      query<any>('SELECT DISTINCT standard FROM products WHERE standard IS NOT NULL AND standard != "" ORDER BY standard ASC LIMIT 100'),
      query<any>('SELECT DISTINCT grade FROM products WHERE grade IS NOT NULL AND grade != "" ORDER BY grade ASC LIMIT 50'),
      query<any>('SELECT DISTINCT diameter FROM products WHERE diameter IS NOT NULL AND diameter != "" ORDER BY diameter ASC LIMIT 50'),
      query<any>('SELECT DISTINCT length_mm FROM products WHERE length_mm IS NOT NULL AND length_mm > 0 ORDER BY length_mm ASC LIMIT 100'),
      query<any>('SELECT DISTINCT finish FROM products WHERE finish IS NOT NULL AND finish != "" ORDER BY finish ASC LIMIT 50'),
    ]);

    const categories = (catRows || []).map((r: any) => r.category).filter(Boolean);
    const subGroups = (sgRows || []).map((r: any) => r.sub_group).filter(Boolean);
    const standards = (stdRows || []).map((r: any) => r.standard).filter(Boolean);
    const grades = (grdRows || []).map((r: any) => r.grade).filter(Boolean);
    const diameters = (diaRows || []).map((r: any) => r.diameter).filter(Boolean);
    const lengths = (lenRows || []).map((r: any) => Number(r.length_mm)).filter(Boolean);
    const finishes = (finRows || []).map((r: any) => r.finish).filter(Boolean);

    filterOptionsCache = {
      categories,
      subGroups,
      standards,
      grades,
      diameters,
      lengths,
      finishes,
      timestamp: now,
    };
    return filterOptionsCache;
  } catch {
    const db = getProductsDb();
    const categories = Array.from(new Set(db.map((p) => p.category).filter(Boolean))).sort();
    const subGroups = Array.from(new Set(db.map((p) => p.subGroup).filter(Boolean))).sort();
    const standards = Array.from(new Set(db.map((p) => p.standard).filter(Boolean))).sort();
    const grades = Array.from(new Set(db.map((p) => p.grade).filter(Boolean))).sort();
    const diameters = Array.from(new Set(db.map((p) => p.diameter).filter(Boolean))).sort();
    const lengths = Array.from(new Set(db.map((p) => p.lengthMm).filter(Boolean))).map(Number).sort((a, b) => a - b);
    const finishes = Array.from(new Set(db.map((p) => p.finish).filter(Boolean))).sort();

    filterOptionsCache = {
      categories,
      subGroups,
      standards,
      grades,
      diameters,
      lengths,
      finishes,
      timestamp: now,
    };
    return filterOptionsCache;
  }
}

async function getCachedStats() {
  const now = Date.now();
  if (statsCache && now - statsCache.timestamp < 30000) {
    return statsCache.data;
  }
  try {
    const statsRes = await query<any>(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN stock_pcs > 0 THEN 1 ELSE 0 END) as in_stock,
        SUM(CASE WHEN is_surplus = 1 THEN 1 ELSE 0 END) as surplus_count,
        0 as erp_synced,
        SUM(CASE WHEN UPPER(sub_group) LIKE '%SCREW%' OR UPPER(name) LIKE '%SCREW%' THEN 1 ELSE 0 END) as screws_count,
        SUM(CASE WHEN UPPER(sub_group) LIKE '%BOLT%' OR UPPER(name) LIKE '%BOLT%' THEN 1 ELSE 0 END) as bolts_count
      FROM products
    `);
    if (statsRes && statsRes[0]) {
      const s = statsRes[0];
      const data = {
        total: Number(s.total || 0),
        inStock: Number(s.in_stock || 0),
        surplusCount: Number(s.surplus_count || 0),
        erpSynced: Number(s.erp_synced || 0),
        screwsCount: Number(s.screws_count || 0),
        boltsCount: Number(s.bolts_count || 0),
      };
      statsCache = { data, timestamp: now };
      return data;
    }
  } catch {}
  return {
    total: 0,
    inStock: 0,
    surplusCount: 0,
    erpSynced: 0,
    screwsCount: 0,
    boltsCount: 0,
  };
}

async function getProducts(): Promise<Product[]> {
  try {
    const rows = await query<any[]>(`
      SELECT * FROM products ORDER BY id ASC
    `);
    if (Array.isArray(rows)) {
      if (rows.length === 0) {
        setProductsDb([]);
        return [];
      }
      const mysqlItems: Product[] = rows.map(mapRowToProduct);
      setProductsDb(mysqlItems);
      return mysqlItems;
    }
  } catch (err) {
    console.warn('[Products API] MySQL fetch fallback to cache:', err);
  }

  return getProductsDb();
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search')?.trim() || '';
  const standard = searchParams.get('standard') || '';
  const grade = searchParams.get('grade') || '';
  const subGroup = searchParams.get('subGroup') || '';
  const category = searchParams.get('category') || '';
  const surplus = searchParams.get('surplus');
  const stockStatus = searchParams.get('stockStatus');
  const sortBy = searchParams.get('sortBy');
  const idParam = searchParams.get('id');
  const skuParam = searchParams.get('sku');
  const includeAllCountries =
    searchParams.get('includeAllCountries') === 'true' ||
    searchParams.get('includeAllCountries') === '1' ||
    searchParams.get('country')?.toUpperCase() === 'ALL';
  const activeCountry =
    !includeAllCountries && !idParam && !skuParam
      ? extractCountryFromApiRequest(request)
      : null;

  const pageParam = searchParams.get('page');
  const limitParam = searchParams.get('limit');
  const isAll = limitParam === 'all';
  
  // Default to 50 items if neither limit nor page is specified (prevents dumping 27,000 items unless explicitly limit=all)
  const page = Math.max(1, parseInt(pageParam || '1') || 1);
  const limit = isAll ? 0 : (limitParam ? Math.max(1, Math.min(500, parseInt(limitParam) || 50)) : (pageParam ? 10 : 50));

  // 1. FAST MYSQL DIRECT PAGINATION
  try {
    await ensureProductsCountryColumn(query);
    const whereClauses: string[] = [];
    const params: any[] = [];

    if (activeCountry) {
      const cf = buildCountrySqlFilter(activeCountry);
      if (cf.clause) {
        whereClauses.push(cf.clause);
        params.push(...cf.params);
      }
    }

    if (idParam) {
      whereClauses.push('id = ?');
      params.push(Number(idParam));
    }

    if (skuParam) {
      whereClauses.push('sku = ?');
      params.push(skuParam);
    }

    if (search) {
      // Multi-token flexible search for fastener attributes and keywords
      const searchTokens = search
        .toLowerCase()
        .replace(/[(),]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length > 0);

      if (searchTokens.length > 0) {
        const tokenClauses = searchTokens.map(
          () =>
            '(LOWER(sku) LIKE ? OR LOWER(name) LIKE ? OR LOWER(diameter) LIKE ? OR LOWER(category) LIKE ? OR LOWER(sub_group) LIKE ? OR LOWER(standard) LIKE ? OR LOWER(din) LIKE ? OR LOWER(iso_standard) LIKE ? OR LOWER(grade) LIKE ? OR LOWER(finish) LIKE ? OR LOWER(size_formatted) LIKE ? OR LOWER(hsn_code) LIKE ?)'
        );
        whereClauses.push(`(${tokenClauses.join(' AND ')})`);
        for (const token of searchTokens) {
          const q = `%${token}%`;
          params.push(q, q, q, q, q, q, q, q, q, q, q, q);
        }
      }
    }

    if (subGroup && subGroup !== 'all') {
      const cleanSg = subGroup.toLowerCase().replace(/s$/, '');
      whereClauses.push('(LOWER(sub_group) LIKE ? OR LOWER(category) LIKE ? OR LOWER(name) LIKE ?)');
      const sgParam = `%${cleanSg}%`;
      params.push(sgParam, sgParam, sgParam);
    }

    if (category && category !== 'all') {
      whereClauses.push('LOWER(category) LIKE ?');
      params.push(`%${category.toLowerCase()}%`);
    }

    if (standard && standard !== 'all') {
      whereClauses.push('(LOWER(standard) LIKE ? OR LOWER(din) LIKE ? OR LOWER(iso_standard) LIKE ?)');
      const s = `%${standard.toLowerCase()}%`;
      params.push(s, s, s);
    }

    if (grade && grade !== 'all') {
      whereClauses.push('LOWER(grade) LIKE ?');
      params.push(`%${grade.toLowerCase()}%`);
    }

    if (surplus === 'true' || surplus === 'surplus') {
      whereClauses.push('is_surplus = 1');
    } else if (surplus === 'false' || surplus === 'standard') {
      whereClauses.push('is_surplus = 0');
    }

    if (stockStatus === 'in_stock') {
      whereClauses.push('stock_pcs > 5000');
    } else if (stockStatus === 'low_stock') {
      whereClauses.push('stock_pcs > 0 AND stock_pcs <= 5000');
    } else if (stockStatus === 'out_of_stock') {
      whereClauses.push('stock_pcs = 0');
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    let orderSql = 'id ASC';
    if (sortBy === 'price_asc') orderSql = 'price_per_piece ASC';
    else if (sortBy === 'price_desc') orderSql = 'price_per_piece DESC';
    else if (sortBy === 'stock_desc') orderSql = 'stock_pcs DESC';
    else if (sortBy === 'stock_asc') orderSql = 'stock_pcs ASC';
    else if (sortBy === 'sku_asc') orderSql = 'sku ASC';

    // Total count for current filter
    const countRes = await query<any>(`SELECT COUNT(*) AS total FROM products ${whereSql}`, params);
    const totalMatching = Number(countRes?.[0]?.total || 0);

    let rowsQuery = `SELECT * FROM products ${whereSql} ORDER BY ${orderSql}`;
    const queryParams = [...params];

    if (limit > 0) {
      rowsQuery += ` LIMIT ? OFFSET ?`;
      queryParams.push(limit, (page - 1) * limit);
    }

    const [rows, stats, filterOptions] = await Promise.all([
      query<any>(rowsQuery, queryParams),
      getCachedStats(),
      getCachedFilterOptions(),
    ]);

    const products = rows.map(mapRowToProduct);
    const totalPages = limit > 0 ? Math.ceil(totalMatching / limit) : 1;

    return NextResponse.json({
      success: true,
      count: products.length,
      total: totalMatching,
      pagination: {
        page,
        limit: limit > 0 ? limit : totalMatching,
        total: totalMatching,
        totalPages,
        hasMore: limit > 0 ? page < totalPages : false,
      },
      stats,
      filterOptions,
      data: products,
    });
  } catch (err) {
    console.warn('[Products API] MySQL paginated query fallback to memory cache:', err);
  }

  // 2. FALLBACK IN-MEMORY (JSON CACHE)
  const productsDb = await getProducts();
  let results = [...productsDb];

  if (activeCountry) {
    results = results.filter((p) => isProductAvailableInCountry(p.availableCountries, activeCountry));
  }

  if (search) {
    const searchTokens = search
      .toLowerCase()
      .replace(/[(),]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 0);

    if (searchTokens.length > 0) {
      results = results.filter((p) => {
        const pSearchable = `${p.sku} ${p.name} ${p.diameter || ''} ${p.category || ''} ${p.subGroup || ''} ${p.standard || ''} ${p.din || ''} ${p.isoStandard || ''} ${p.grade || ''} ${p.finish || ''} ${p.sizeFormatted || ''} ${p.hsnCode || ''}`.toLowerCase();
        return searchTokens.every((token) => pSearchable.includes(token));
      });
    }
  }

  if (subGroup && subGroup !== 'all') {
    results = results.filter((p) => (p.subGroup || '').toLowerCase() === subGroup.toLowerCase());
  }

  if (category && category !== 'all') {
    results = results.filter((p) => (p.category || '').toLowerCase().includes(category.toLowerCase()));
  }

  if (standard && standard !== 'all') {
    const s = standard.toLowerCase();
    results = results.filter(
      (p) =>
        p.standard.toLowerCase().includes(s) ||
        (p.din && p.din.toLowerCase().includes(s)) ||
        (p.isoStandard && p.isoStandard.toLowerCase().includes(s))
    );
  }

  if (grade && grade !== 'all') {
    results = results.filter((p) => p.grade.toLowerCase().includes(grade.toLowerCase()));
  }

  if (surplus === 'true') {
    results = results.filter((p) => p.isSurplus);
  } else if (surplus === 'false') {
    results = results.filter((p) => !p.isSurplus);
  }

  if (stockStatus === 'in_stock') {
    results = results.filter((p) => p.stockPcs > 5000);
  } else if (stockStatus === 'low_stock') {
    results = results.filter((p) => p.stockPcs > 0 && p.stockPcs <= 5000);
  } else if (stockStatus === 'out_of_stock') {
    results = results.filter((p) => p.stockPcs === 0);
  }

  if (sortBy === 'price_asc') {
    results.sort((a, b) => a.pricePerPiece - b.pricePerPiece);
  } else if (sortBy === 'price_desc') {
    results.sort((a, b) => b.pricePerPiece - a.pricePerPiece);
  } else if (sortBy === 'stock_desc') {
    results.sort((a, b) => b.stockPcs - a.stockPcs);
  } else if (sortBy === 'stock_asc') {
    results.sort((a, b) => a.stockPcs - b.stockPcs);
  } else if (sortBy === 'sku_asc') {
    results.sort((a, b) => a.sku.localeCompare(b.sku));
  }

  const totalMatching = results.length;
  let pagedResults = results;
  if (limit > 0) {
    pagedResults = results.slice((page - 1) * limit, page * limit);
  }

  const totalPages = limit > 0 ? Math.ceil(totalMatching / limit) : 1;

  return NextResponse.json({
    success: true,
    count: pagedResults.length,
    total: totalMatching,
    pagination: {
      page,
      limit: limit > 0 ? limit : totalMatching,
      total: totalMatching,
      totalPages,
      hasMore: limit > 0 ? page < totalPages : false,
    },
    stats: {
      total: productsDb.length,
      inStock: productsDb.filter((p) => p.stockPcs > 0).length,
      surplusCount: productsDb.filter((p) => p.isSurplus).length,
      erpSynced: 0,
      screwsCount: productsDb.filter((p) => (p.subGroup || '').toUpperCase().includes('SCREW')).length,
      boltsCount: productsDb.filter((p) => (p.subGroup || '').toUpperCase().includes('BOLT')).length,
    },
    data: pagedResults,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.action === 'reset_defaults') {
      const restored = resetProductsToDefault();
      return NextResponse.json({
        success: true,
        message: `Catalog reset to factory default (${restored.length} products).`,
        count: restored.length,
        data: restored,
      });
    }

    if (!body.sku || !body.name || body.pricePerPiece === undefined || body.pricePerKg === undefined) {
      return NextResponse.json(
        { success: false, error: 'Missing required fastener fields: SKU, Name, PricePerPiece, PricePerKg' },
        { status: 400 }
      );
    }

    const weight = parseFloat(body.weightPerPcKg) || 0.06;
    const stockPcs = parseInt(body.stockPcs) || 10000;
    const prodDays = parseInt(body.productionDays) || 7;
    const packDays = parseInt(body.packingDays) || 3;
    const leadTime = body.leadTimeDays ? parseInt(body.leadTimeDays) : prodDays + packDays;

    const newProduct: Product = {
      id: Date.now(),
      sku: body.sku.trim().toUpperCase(),
      name: body.name.trim(),
      category: body.category || 'Hex Screws',
      subGroup: body.subGroup || '',
      subCategory: body.subCategory || '',
      standard: body.standard || 'DIN 933',
      din: body.din || '',
      isoStandard: body.isoStandard || '',
      bsStandard: body.bsStandard || '',
      asmeStandard: body.asmeStandard || '',
      grade: body.grade || '8.8',
      finish: body.finish || 'Black Passivated (BP)',
      threadType: body.threadType || 'Full Thread',
      threadLength: body.threadLength || '',
      diameter: body.diameter || 'M10',
      lengthMm: parseInt(body.lengthMm) || 100,
      pitchMm: parseFloat(body.pitchMm) || 1.5,
      sizeFormatted: body.sizeFormatted || `${body.diameter || 'M10'}x${body.lengthMm || 100}`,
      weightPerPcKg: weight,
      weightPer1000PcsKg: body.weightPer1000PcsKg ? parseFloat(body.weightPer1000PcsKg) : +(weight * 1000).toFixed(3),
      pricePerPiece: parseFloat(body.pricePerPiece),
      originalPricePerPiece: body.originalPricePerPiece ? parseFloat(body.originalPricePerPiece) : parseFloat(body.pricePerPiece),
      pricePerKg: parseFloat(body.pricePerKg),
      originalPricePerKg: body.originalPricePerKg ? parseFloat(body.originalPricePerKg) : parseFloat(body.pricePerKg),
      price100Pcs: body.price100Pcs ? parseFloat(body.price100Pcs) : +(parseFloat(body.pricePerPiece) * 100).toFixed(2),
      price1000Pcs: body.price1000Pcs ? parseFloat(body.price1000Pcs) : +(parseFloat(body.pricePerPiece) * 1000).toFixed(2),
      stockPcs: stockPcs,
      stockKg: parseFloat((stockPcs * weight).toFixed(2)),
      stockUom: body.stockUom || 'Nos',
      isInStock: stockPcs > 0,
      isSurplus: Boolean(body.isSurplus),
      surplusDiscountPct: body.isSurplus ? (parseInt(body.surplusDiscountPct) || 35) : 0,
      moq: body.moq || '25 KGS',
      leadTimeDays: leadTime,
      productionDays: prodDays,
      packingDays: packDays,
      pcsPerBox: body.pcsPerBox || '',
      smallBoxWeightKg: body.smallBoxWeightKg ? parseFloat(body.smallBoxWeightKg) : 2.5,
      pcsPerMasterCtn: body.pcsPerMasterCtn || '',
      masterCtnWeightKg: body.masterCtnWeightKg ? parseFloat(body.masterCtnWeightKg) : 20,
      brand: body.brand || 'CBH',
      hsnCode: body.hsnCode || '73181500',
      availableCountries: normalizeAvailableCountries(body.availableCountries),
      imageUrl: body.imageUrl || '/assets/bolt_zinc.jpg',
      drawingUrl: body.drawingUrl || '',
      gdriveImageUrl: body.gdriveImageUrl || '',
      descriptionHtml: body.descriptionHtml || '',
      description: body.description || body.name.trim(),
    };

    const productsDb = getProductsDb();
    productsDb.unshift(newProduct);
    setProductsDb(productsDb);

    // Also persist newly created product into MySQL so edit/search/pagination find it immediately
    try {
      await syncProductsToMySQL([newProduct], 'merge');
    } catch {}

    invalidateProductsCache();
    return NextResponse.json(
      {
        success: true,
        message: `Fastener SKU ${newProduct.sku} created successfully.`,
        data: newProduct,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id && !updates.sku) {
      return NextResponse.json({ success: false, error: 'Product ID or SKU is required for update' }, { status: 400 });
    }

    const numericId = id !== undefined && id !== null && !isNaN(Number(id)) ? Number(id) : null;
    const skuKey = updates.sku ? String(updates.sku).trim().toUpperCase() : null;

    // 1. Locate existing product in JSON cache and/or MySQL
    const productsDb = getProductsDb();
    let index = productsDb.findIndex(
      (p) =>
        (numericId !== null && Number(p.id) === numericId) ||
        (skuKey !== null && (p.sku || '').toUpperCase() === skuKey)
    );

    let mysqlCurrent: Product | null = null;
    try {
      await ensureProductsCountryColumn(query);
      let rows: any[] = [];
      if (numericId !== null && skuKey) {
        rows = await query<any>('SELECT * FROM products WHERE id = ? OR UPPER(sku) = ? LIMIT 1', [numericId, skuKey]);
      } else if (numericId !== null) {
        rows = await query<any>('SELECT * FROM products WHERE id = ? LIMIT 1', [numericId]);
      } else if (skuKey) {
        rows = await query<any>('SELECT * FROM products WHERE UPPER(sku) = ? LIMIT 1', [skuKey]);
      }
      if (Array.isArray(rows) && rows.length > 0) {
        mysqlCurrent = mapRowToProduct(rows[0]);
      }
    } catch (mysqlErr) {
      console.warn('[Products PUT] MySQL lookup warning:', mysqlErr);
    }

    if (index === -1 && !mysqlCurrent) {
      return NextResponse.json({ success: false, error: 'Product SKU not found' }, { status: 404 });
    }

    const current = (index !== -1 ? productsDb[index] : mysqlCurrent)!;
    const weight = updates.weightPerPcKg !== undefined ? parseFloat(updates.weightPerPcKg) : current.weightPerPcKg;
    const stockPcs = updates.stockPcs !== undefined ? parseInt(updates.stockPcs) : current.stockPcs;
    const pricePerPiece = updates.pricePerPiece !== undefined ? parseFloat(updates.pricePerPiece) : current.pricePerPiece;
    const pricePerKg = updates.pricePerKg !== undefined ? parseFloat(updates.pricePerKg) : current.pricePerKg;

    const updatedProduct: Product = {
      ...current,
      ...updates,
      id: mysqlCurrent?.id || current.id,
      sku: (updates.sku ? String(updates.sku).trim().toUpperCase() : current.sku),
      availableCountries:
        updates.availableCountries !== undefined
          ? normalizeAvailableCountries(updates.availableCountries)
          : current.availableCountries || 'ALL',
      weightPerPcKg: weight,
      weightPer1000PcsKg: updates.weightPer1000PcsKg !== undefined ? parseFloat(updates.weightPer1000PcsKg) : +(weight * 1000).toFixed(3),
      stockPcs: stockPcs,
      stockKg: parseFloat((stockPcs * weight).toFixed(2)),
      isInStock: stockPcs > 0,
      pricePerPiece: pricePerPiece,
      pricePerKg: pricePerKg,
      price100Pcs: updates.price100Pcs !== undefined ? parseFloat(updates.price100Pcs) : +(pricePerPiece * 100).toFixed(2),
      price1000Pcs: updates.price1000Pcs !== undefined ? parseFloat(updates.price1000Pcs) : +(pricePerPiece * 1000).toFixed(2),
    };

    // 2. Persist full update to MySQL if record exists (or upsert)
    try {
      await ensureProductsCountryColumn(query);
      if (mysqlCurrent) {
        await query(
          `UPDATE products SET
            sku = ?, name = ?, category = ?, sub_group = ?, sub_category = ?,
            standard = ?, din = ?, iso_standard = ?, bs_standard = ?, asme_standard = ?,
            grade = ?, finish = ?, thread_type = ?, thread_length = ?,
            diameter = ?, length_mm = ?, pitch_mm = ?, size_formatted = ?,
            weight_per_pc_kg = ?, weight_per_1000_pcs_kg = ?,
            price_per_piece = ?, original_price_per_piece = ?,
            price_per_kg = ?, original_price_per_kg = ?,
            price_100_pcs = ?, price_1000_pcs = ?,
            pcs_per_box = ?, small_box_weight_kg = ?,
            pcs_per_master_ctn = ?, master_ctn_weight_kg = ?,
            moq = ?, lead_time_days = ?, production_days = ?, packing_days = ?,
            stock_pcs = ?, stock_kg = ?, stock_uom = ?, is_in_stock = ?,
            is_surplus = ?, surplus_discount_pct = ?,
            brand = ?, hsn_code = ?, available_countries = ?,
            image_url = ?, drawing_url = ?, gdrive_image_url = ?,
            description_html = ?, description = ?
          WHERE id = ?`,
          [
            updatedProduct.sku,
            updatedProduct.name,
            updatedProduct.category || 'Hex Screws',
            updatedProduct.subGroup || '',
            updatedProduct.subCategory || '',
            updatedProduct.standard || 'DIN 933',
            updatedProduct.din || '',
            updatedProduct.isoStandard || '',
            updatedProduct.bsStandard || '',
            updatedProduct.asmeStandard || '',
            updatedProduct.grade || '8.8',
            updatedProduct.finish || 'Black Passivated (BP)',
            updatedProduct.threadType || 'Full Thread',
            updatedProduct.threadLength || '',
            updatedProduct.diameter || 'M10',
            Number(updatedProduct.lengthMm) || 100,
            Number(updatedProduct.pitchMm) || 1.5,
            updatedProduct.sizeFormatted || `${updatedProduct.diameter || 'M10'}x${updatedProduct.lengthMm || 100}`,
            weight,
            updatedProduct.weightPer1000PcsKg || +(weight * 1000).toFixed(3),
            pricePerPiece,
            Number(updatedProduct.originalPricePerPiece) || pricePerPiece,
            pricePerKg,
            Number(updatedProduct.originalPricePerKg) || pricePerKg,
            updatedProduct.price100Pcs || +(pricePerPiece * 100).toFixed(2),
            updatedProduct.price1000Pcs || +(pricePerPiece * 1000).toFixed(2),
            updatedProduct.pcsPerBox || '',
            Number(updatedProduct.smallBoxWeightKg) || 2.5,
            updatedProduct.pcsPerMasterCtn || '',
            Number(updatedProduct.masterCtnWeightKg) || 20.0,
            updatedProduct.moq || '25 KGS',
            Number(updatedProduct.leadTimeDays) || 10,
            Number(updatedProduct.productionDays) || 7,
            Number(updatedProduct.packingDays) || 3,
            stockPcs,
            updatedProduct.stockKg,
            updatedProduct.stockUom || 'Nos',
            stockPcs > 0 ? 1 : 0,
            updatedProduct.isSurplus ? 1 : 0,
            Number(updatedProduct.surplusDiscountPct) || 0,
            updatedProduct.brand || 'CBH',
            updatedProduct.hsnCode || '73181500',
            updatedProduct.availableCountries || 'ALL',
            updatedProduct.imageUrl || '/assets/bolt_zinc.jpg',
            updatedProduct.drawingUrl || '',
            updatedProduct.gdriveImageUrl || '',
            updatedProduct.descriptionHtml || '',
            updatedProduct.description || updatedProduct.name || '',
            mysqlCurrent.id,
          ]
        );
      } else {
        await syncProductsToMySQL([updatedProduct], 'merge');
      }
    } catch (mysqlUpdateErr) {
      console.warn('[Products PUT] MySQL update warning:', mysqlUpdateErr);
    }

    // 3. Synchronize JSON cache
    if (index !== -1) {
      productsDb[index] = updatedProduct;
    } else {
      productsDb.unshift(updatedProduct);
    }
    setProductsDb(productsDb);

    invalidateProductsCache();
    return NextResponse.json({
      success: true,
      message: `Fastener SKU ${updatedProduct.sku} updated successfully.`,
      data: updatedProduct,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || 'Update failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const singleId = searchParams.get('id');
    const singleSku = searchParams.get('sku');
    const idsParam = searchParams.get('ids');
    const skusParam = searchParams.get('skus');
    const allParam = searchParams.get('all');

    let deleteAll = allParam === 'true' || idsParam === 'all' || singleId === 'all';
    let deleteMatching = false;
    let filterParams: any = {};
    const idsToDelete: number[] = [];
    const skusToDelete: string[] = [];

    // Parse query params
    if (!deleteAll) {
      if (singleId && singleId !== 'all') {
        const num = Number(singleId);
        if (!isNaN(num) && num > 0) idsToDelete.push(num);
        else skusToDelete.push(singleId.trim().toUpperCase());
      }
      if (singleSku) {
        skusToDelete.push(singleSku.trim().toUpperCase());
      }
      if (idsParam && idsParam !== 'all') {
        idsParam.split(',').forEach((s) => {
          const trimmed = s.trim();
          const num = Number(trimmed);
          if (!isNaN(num) && num > 0) idsToDelete.push(num);
          else if (trimmed) skusToDelete.push(trimmed.toUpperCase());
        });
      }
      if (skusParam) {
        skusParam.split(',').forEach((s) => {
          const trimmed = s.trim();
          if (trimmed) skusToDelete.push(trimmed.toUpperCase());
        });
      }

      // Check request JSON body if available
      try {
        const body = await request.json();
        if (body.all === true || body.ids === 'all' || body.id === 'all') {
          deleteAll = true;
        } else if (body.allMatching === true) {
          deleteMatching = true;
          filterParams = {
            search: body.search || searchParams.get('search') || '',
            subGroup: body.subGroup || searchParams.get('subGroup') || '',
            category: body.category || searchParams.get('category') || '',
            standard: body.standard || searchParams.get('standard') || '',
            grade: body.grade || searchParams.get('grade') || '',
            surplus: body.surplus || searchParams.get('surplus') || '',
            stockStatus: body.stockStatus || searchParams.get('stockStatus') || '',
          };
          const hasAnyFilter = Object.values(filterParams).some((v) => v && v !== 'all');
          if (!hasAnyFilter) {
            deleteAll = true;
            deleteMatching = false;
          }
        } else {
          if (body.id !== undefined && body.id !== 'all') {
            const num = Number(body.id);
            if (!isNaN(num) && num > 0) idsToDelete.push(num);
            else skusToDelete.push(String(body.id).trim().toUpperCase());
          }
          if (body.sku) {
            skusToDelete.push(String(body.sku).trim().toUpperCase());
          }
          if (Array.isArray(body.ids)) {
            body.ids.forEach((i: any) => {
              const num = Number(i);
              if (!isNaN(num) && num > 0) idsToDelete.push(num);
              else if (i) skusToDelete.push(String(i).trim().toUpperCase());
            });
          }
          if (Array.isArray(body.skus)) {
            body.skus.forEach((s: any) => {
              if (s) skusToDelete.push(String(s).trim().toUpperCase());
            });
          }
        }
      } catch {
        // Body was empty or non-JSON
      }
    }

    const productsDb = getProductsDb();

    // ACTION A: DIRECT WIPE OF ALL PRODUCTS
    if (deleteAll) {
      let mysqlDeleted = 0;
      try {
        await query('UPDATE order_items SET product_id = NULL');
        await query('UPDATE rfq_items SET product_id = NULL');
        const res: any = await query('DELETE FROM products');
        mysqlDeleted = res?.affectedRows || 0;
      } catch (dbErr) {
        console.warn('MySQL products wipe error:', dbErr);
      }

      const prevCount = productsDb.length;
      setProductsDb([]);

      const totalDeleted = Math.max(mysqlDeleted, prevCount);
      invalidateProductsCache();
      return NextResponse.json({
        success: true,
        message: `Successfully deleted all ${totalDeleted} products from database and active inventory. Catalog is now empty.`,
        count: totalDeleted,
        remainingCount: 0,
      });
    }

    // ACTION B: DELETE ALL PRODUCTS MATCHING CURRENT FILTERS
    if (deleteMatching) {
      const whereClauses: string[] = [];
      const params: any[] = [];

      if (filterParams.search) {
        whereClauses.push(
          '(LOWER(sku) LIKE ? OR LOWER(name) LIKE ? OR LOWER(diameter) LIKE ? OR LOWER(category) LIKE ? OR LOWER(sub_group) LIKE ? OR LOWER(standard) LIKE ? OR LOWER(din) LIKE ? OR LOWER(iso_standard) LIKE ? OR LOWER(grade) LIKE ? OR LOWER(finish) LIKE ? OR LOWER(size_formatted) LIKE ? OR LOWER(hsn_code) LIKE ?)'
        );
        const q = `%${filterParams.search.toLowerCase()}%`;
        params.push(q, q, q, q, q, q, q, q, q, q, q, q);
      }
      if (filterParams.subGroup && filterParams.subGroup !== 'all') {
        whereClauses.push('LOWER(sub_group) = ?');
        params.push(filterParams.subGroup.toLowerCase());
      }
      if (filterParams.category && filterParams.category !== 'all') {
        whereClauses.push('LOWER(category) LIKE ?');
        params.push(`%${filterParams.category.toLowerCase()}%`);
      }
      if (filterParams.standard && filterParams.standard !== 'all') {
        whereClauses.push('(LOWER(standard) LIKE ? OR LOWER(din) LIKE ? OR LOWER(iso_standard) LIKE ?)');
        const s = `%${filterParams.standard.toLowerCase()}%`;
        params.push(s, s, s);
      }
      if (filterParams.grade && filterParams.grade !== 'all') {
        whereClauses.push('LOWER(grade) LIKE ?');
        params.push(`%${filterParams.grade.toLowerCase()}%`);
      }
      if (filterParams.surplus === 'true' || filterParams.surplus === 'surplus') {
        whereClauses.push('is_surplus = 1');
      } else if (filterParams.surplus === 'false' || filterParams.surplus === 'standard') {
        whereClauses.push('is_surplus = 0');
      }
      if (filterParams.stockStatus === 'in_stock') {
        whereClauses.push('stock_pcs > 5000');
      } else if (filterParams.stockStatus === 'low_stock') {
        whereClauses.push('stock_pcs > 0 AND stock_pcs <= 5000');
      } else if (filterParams.stockStatus === 'out_of_stock') {
        whereClauses.push('stock_pcs = 0');
      }

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
      let mysqlDeleted = 0;
      try {
        await query(`UPDATE order_items SET product_id = NULL WHERE product_id IN (SELECT id FROM products ${whereSql})`, params);
        await query(`UPDATE rfq_items SET product_id = NULL WHERE product_id IN (SELECT id FROM products ${whereSql})`, params);
        const res: any = await query(`DELETE FROM products ${whereSql}`, params);
        mysqlDeleted = res?.affectedRows || 0;
      } catch (dbErr) {
        console.warn('MySQL delete matching error:', dbErr);
      }

      invalidateProductsCache();
      return NextResponse.json({
        success: true,
        message: `Successfully deleted ${mysqlDeleted} matching products from database.`,
        count: mysqlDeleted,
      });
    }

    if (idsToDelete.length === 0 && skusToDelete.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Product ID or SKU (or all=true) is required for deletion' },
        { status: 400 }
      );
    }

    // Correlate IDs and SKUs using in-memory store
    productsDb.forEach((p) => {
      if (idsToDelete.includes(Number(p.id)) && p.sku) {
        skusToDelete.push(p.sku.toUpperCase());
      }
      if (p.sku && skusToDelete.includes(p.sku.toUpperCase()) && Number(p.id)) {
        idsToDelete.push(Number(p.id));
      }
    });

    const uniqueIds = Array.from(new Set(idsToDelete));
    const uniqueSkus = Array.from(new Set(skusToDelete.map((s) => s.toUpperCase())));

    // 1. Delete from MySQL database
    let mysqlDeleted = 0;
    try {
      if (uniqueIds.length > 0) {
        try {
          await query('UPDATE order_items SET product_id = NULL WHERE product_id IN (?)', [uniqueIds]);
          await query('UPDATE rfq_items SET product_id = NULL WHERE product_id IN (?)', [uniqueIds]);
        } catch {}
        const res: any = await query('DELETE FROM products WHERE id IN (?)', [uniqueIds]);
        mysqlDeleted += res?.affectedRows || 0;
      }
      if (uniqueSkus.length > 0) {
        const res: any = await query('DELETE FROM products WHERE UPPER(sku) IN (?)', [uniqueSkus]);
        mysqlDeleted += res?.affectedRows || 0;
      }
    } catch (dbErr) {
      console.warn('MySQL deletion error:', dbErr);
    }

    // 2. Remove from local cache and memory
    const idSet = new Set(uniqueIds);
    const skuSet = new Set(uniqueSkus);
    const remainingProducts = productsDb.filter(
      (p) => !idSet.has(Number(p.id)) && !skuSet.has(p.sku.toUpperCase())
    );
    const cacheDeleted = productsDb.length - remainingProducts.length;
    setProductsDb(remainingProducts);

    const totalDeleted = Math.max(mysqlDeleted, cacheDeleted, uniqueIds.length, uniqueSkus.length);

    invalidateProductsCache();
    return NextResponse.json({
      success: true,
      message: `Successfully deleted ${totalDeleted} product${totalDeleted > 1 ? 's' : ''} from database.`,
      count: totalDeleted,
      mysqlDeleted,
      remainingCount: remainingProducts.length,
    });
  } catch (error: any) {
    console.error('Delete handler fatal error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Delete failed' }, { status: 500 });
  }
}
