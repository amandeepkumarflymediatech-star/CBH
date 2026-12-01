import fs from 'fs';
import path from 'path';
import { Product, SurplusLot } from './types';
import { query } from './db';
import { getProductsDb, setProductsDb } from './products-db';
import { getWatermarkedProductImageUrl } from './product-image-resolver';
import { ensureProductsCountryColumn, normalizeAvailableCountries } from './country-availability';

const SURPLUS_DATA_FILE = path.join(process.cwd(), 'src', 'data', 'surplus-lots.json');

let schemaEnsured = false;

function inferGradeFromSpec(spec: string, explicitGrade?: string | null): string {
  if (explicitGrade && explicitGrade.trim()) return explicitGrade.trim();
  const s = (spec || '').toUpperCase();
  if (s.includes('12.9')) return '12.9 Alloy';
  if (s.includes('10.9')) return '10.9 HT';
  if (s.includes('8.8')) return '8.8 HT';
  if (s.includes('SS316') || s.includes('SS 316') || s.includes('A4')) return 'SS 316';
  if (s.includes('SS304') || s.includes('SS 304') || s.includes('A2')) return 'SS 304';
  if (s.includes('B7')) return 'B7 Alloy';
  return 'High Tensile';
}

function inferCategoryFromText(standard: string, name: string, explicitCategory?: string | null): string {
  if (explicitCategory && explicitCategory.trim()) return explicitCategory.trim();
  const stdLower = (standard || '').toLowerCase();
  const nameLower = (name || '').toLowerCase();
  if (stdLower.includes('934') || nameLower.includes('nut')) return 'Hex Nuts';
  if (stdLower.includes('933') || nameLower.includes('screw')) return 'Hex Screws';
  if (stdLower.includes('931') || nameLower.includes('bolt')) return 'Hex Bolts';
  if (stdLower.includes('b7') || nameLower.includes('stud') || nameLower.includes('rod')) return 'Studs & Rods';
  if (stdLower.includes('912') || nameLower.includes('socket')) return 'Socket Caps';
  if (stdLower.includes('125') || stdLower.includes('127') || nameLower.includes('washer')) return 'Washers';
  return 'Industrial Fasteners';
}

function mapSurplusRowToLot(r: any): SurplusLot {
  const std = String(r.spec_standard || r.standard || 'DIN 933');
  const name = String(r.title || r.name || '');
  const weightTonnes = parseFloat(r.total_weight_tonnes);
  const excessKg =
    Number.isFinite(weightTonnes) && weightTonnes > 0
      ? +(weightTonnes * 1000).toFixed(2)
      : Number(r.excess_qty_kg || r.excessQtyKg) || 0;

  const storedPcs = Number(r.excess_qty_pcs ?? r.excessQtyPcs);
  const excessPcs =
    Number.isFinite(storedPcs) && storedPcs > 0
      ? Math.round(storedPcs)
      : Math.round(excessKg / 0.08);

  const regularPriceKg = parseFloat(r.market_price_per_kg ?? r.regularPriceKg) || 0;
  const clearanceDiscountPct = parseFloat(r.discount_pct ?? r.clearanceDiscountPct) || 0;
  const clearancePriceKg =
    parseFloat(r.clearance_price_per_kg ?? r.clearancePriceKg) ||
    +(regularPriceKg * (1 - clearanceDiscountPct / 100)).toFixed(2);

  const statusRaw = String(r.status || 'AVAILABLE').toUpperCase();
  const isActive =
    typeof r.isActive === 'boolean' ? r.isActive : statusRaw === 'AVAILABLE' || statusRaw === 'ACTIVE';

  const estWeightPerPc = excessPcs > 0 ? excessKg / excessPcs : 0.05;

  return {
    id: Number(r.id),
    sku: String(r.lot_number || r.sku),
    name,
    standard: std,
    grade: inferGradeFromSpec(std, r.grade),
    excessQtyPcs: excessPcs,
    excessQtyKg: excessKg,
    regularPriceKg,
    clearanceDiscountPct,
    clearancePriceKg,
    pricePerPiece: +(clearancePriceKg * estWeightPerPc).toFixed(4),
    locationHub: String(r.depot_location || r.locationHub || 'Central Clearance Yard'),
    isActive,
    imageUrl: getWatermarkedProductImageUrl(
      r.image_url || r.imageUrl,
      inferCategoryFromText(std, name, r.category),
      name
    ),
    category: inferCategoryFromText(std, name, r.category),
    description: r.description || '',
    availableCountries: normalizeAvailableCountries(r.available_countries ?? r.availableCountries),
    sourceType: 'lot',
    updatedAt: r.updated_at || r.created_at || new Date().toISOString(),
  };
}

function mapProductToSurplusLot(p: Product): SurplusLot {
  const weightKg = p.stockKg > 0 ? p.stockKg : +(p.stockPcs * (p.weightPerPcKg || 0.05)).toFixed(2);
  const discountPct = Number(p.surplusDiscountPct) > 0 ? Number(p.surplusDiscountPct) : 35;
  const clearanceKg = Number(p.pricePerKg) || 0;
  const regularKg =
    Number(p.originalPricePerKg) > clearanceKg
      ? Number(p.originalPricePerKg)
      : +(clearanceKg / Math.max(0.1, 1 - discountPct / 100)).toFixed(2);

  return {
    id: -Math.abs(Number(p.id) || Date.now()),
    sku: p.sku,
    name: p.name,
    standard: p.standard || 'DIN 933',
    grade: p.grade || '8.8',
    excessQtyPcs: Number(p.stockPcs) || 0,
    excessQtyKg: weightKg,
    regularPriceKg: regularKg,
    clearanceDiscountPct: discountPct,
    clearancePriceKg: clearanceKg,
    pricePerPiece: Number(p.pricePerPiece) || 0,
    locationHub: p.brand === 'Vendor' ? 'Vendor Consignment Depot' : 'Central Clearance Hub',
    isActive: p.stockPcs > 0 || p.isInStock,
    imageUrl: getWatermarkedProductImageUrl(p.imageUrl, p.category, p.name),
    category: p.category || inferCategoryFromText(p.standard, p.name),
    description: p.description || `${p.sizeFormatted || `${p.diameter}x${p.lengthMm}mm`} • ${p.finish}`,
    availableCountries: normalizeAvailableCountries(p.availableCountries),
    sourceType: 'catalog',
    sourceProductId: Number(p.id),
    updatedAt: new Date().toISOString(),
  };
}

export async function ensureSurplusTable(): Promise<void> {
  if (schemaEnsured) return;
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS surplus_lots (
        id INT AUTO_INCREMENT PRIMARY KEY,
        lot_number VARCHAR(80) UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(120) DEFAULT 'Industrial Fasteners',
        spec_standard VARCHAR(120) NOT NULL,
        grade VARCHAR(80) DEFAULT 'High Tensile',
        excess_qty_pcs INT DEFAULT 0,
        total_weight_tonnes DECIMAL(10, 3) NOT NULL DEFAULT 0,
        market_price_per_kg DECIMAL(10, 2) NOT NULL DEFAULT 0,
        clearance_price_per_kg DECIMAL(10, 2) NOT NULL DEFAULT 0,
        discount_pct DECIMAL(5, 2) NOT NULL DEFAULT 0,
        depot_location VARCHAR(150) NOT NULL DEFAULT 'Central Clearance Yard',
        status VARCHAR(30) DEFAULT 'AVAILABLE',
        image_url TEXT,
        available_countries TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const alterCols = [
      `ALTER TABLE surplus_lots ADD COLUMN category VARCHAR(120) DEFAULT 'Industrial Fasteners'`,
      `ALTER TABLE surplus_lots ADD COLUMN grade VARCHAR(80) DEFAULT 'High Tensile'`,
      `ALTER TABLE surplus_lots ADD COLUMN excess_qty_pcs INT DEFAULT 0`,
      `ALTER TABLE surplus_lots ADD COLUMN available_countries TEXT`,
      `ALTER TABLE surplus_lots ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    ];
    for (const stmt of alterCols) {
      try {
        await query(stmt);
      } catch {
        // Column already exists
      }
    }

    schemaEnsured = true;
  } catch (err) {
    console.warn('[Surplus DB] ensureSurplusTable fallback:', err);
  }
}

function readSurplusFile(): SurplusLot[] {
  try {
    if (fs.existsSync(SURPLUS_DATA_FILE)) {
      const raw = fs.readFileSync(SURPLUS_DATA_FILE, 'utf-8').trim();
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => mapSurplusRowToLot(item));
        }
      }
    }
  } catch (err) {
    console.warn('[Surplus DB] Failed reading surplus JSON file:', err);
  }
  return [];
}

function writeSurplusFile(lots: SurplusLot[]): void {
  try {
    const dir = path.dirname(SURPLUS_DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(SURPLUS_DATA_FILE, JSON.stringify(lots, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Surplus DB] Failed writing surplus JSON file:', err);
  }
}

async function fetchDedicatedSurplusLots(): Promise<SurplusLot[]> {
  try {
    await ensureSurplusTable();
    const rows = await query<any>(`SELECT * FROM surplus_lots ORDER BY updated_at DESC, id DESC`);
    if (Array.isArray(rows)) {
      const lots = rows.map(mapSurplusRowToLot);
      writeSurplusFile(lots);
      return lots;
    }
  } catch (err) {
    console.warn('[Surplus DB] MySQL surplus_lots read fallback to JSON store:', err);
  }
  return readSurplusFile();
}

const CATALOG_SURPLUS_SELECT = `
  id, sku, name, category, standard, grade, finish, diameter, length_mm, size_formatted,
  weight_per_pc_kg, price_per_piece, original_price_per_piece, price_per_kg, original_price_per_kg,
  stock_pcs, stock_kg, is_in_stock, is_surplus, surplus_discount_pct, brand,
  image_url, gdrive_image_url, available_countries, description
`;

function mapCatalogRowToProduct(r: any): Product {
  const weightPerPcKg = parseFloat(r.weight_per_pc_kg) || 0.05;
  return {
    id: Number(r.id),
    sku: r.sku,
    name: r.name,
    category: r.category || 'Hex Screws',
    standard: r.standard || 'DIN 933',
    grade: r.grade || '8.8',
    finish: r.finish || 'Standard',
    threadType: 'Full Thread',
    diameter: r.diameter || 'M10',
    lengthMm: Number(r.length_mm) || 0,
    pitchMm: 1.5,
    sizeFormatted: r.size_formatted || '',
    weightPerPcKg,
    weightPer1000PcsKg: +(weightPerPcKg * 1000).toFixed(3),
    pricePerPiece: parseFloat(r.price_per_piece) || 0,
    originalPricePerPiece: parseFloat(r.original_price_per_piece || r.price_per_piece) || 0,
    pricePerKg: parseFloat(r.price_per_kg) || 0,
    originalPricePerKg: parseFloat(r.original_price_per_kg || r.price_per_kg) || 0,
    stockPcs: Number(r.stock_pcs) || 0,
    stockKg: parseFloat(r.stock_kg) || 0,
    stockUom: 'Nos',
    isInStock: Boolean(r.is_in_stock),
    isSurplus: Boolean(r.is_surplus),
    surplusDiscountPct: Number(r.surplus_discount_pct) || 0,
    moq: '25 KGS',
    leadTimeDays: 3,
    pcsPerBox: '500',
    smallBoxWeightKg: 2.5,
    pcsPerMasterCtn: '4000',
    masterCtnWeightKg: 20,
    brand: r.brand || 'CBH',
    hsnCode: '73181500',
    availableCountries: r.available_countries || 'ALL',
    imageUrl: r.image_url || r.gdrive_image_url || '',
    description: r.description || r.name,
  };
}

async function fetchCatalogSurplusLots(): Promise<SurplusLot[]> {
  try {
    await ensureProductsCountryColumn(query);
    const rows = await query<any>(
      `SELECT ${CATALOG_SURPLUS_SELECT}
       FROM products
       WHERE is_surplus = 1
       ORDER BY id DESC`
    );

    if (Array.isArray(rows)) {
      return rows.map((r: any) => mapProductToSurplusLot(mapCatalogRowToProduct(r)));
    }
  } catch (err) {
    console.warn('[Surplus DB] MySQL catalog surplus fallback to products cache:', err);
  }

  // Fallback to live products-cache.json
  return getProductsDb()
    .filter((p) => Boolean(p.isSurplus))
    .map(mapProductToSurplusLot);
}

export async function getAllSurplusLots(options?: {
  includeCatalog?: boolean;
}): Promise<SurplusLot[]> {
  const includeCatalog = options?.includeCatalog !== false;

  const [dedicatedLots, catalogLots] = await Promise.all([
    fetchDedicatedSurplusLots(),
    includeCatalog ? fetchCatalogSurplusLots() : Promise.resolve([]),
  ]);

  if (!includeCatalog || catalogLots.length === 0) {
    return dedicatedLots;
  }

  const seenSkus = new Set(dedicatedLots.map((l) => l.sku.trim().toUpperCase()));
  const merged = [...dedicatedLots];
  for (const catLot of catalogLots) {
    const key = catLot.sku.trim().toUpperCase();
    if (!seenSkus.has(key)) {
      seenSkus.add(key);
      merged.push(catLot);
    }
  }

  return merged;
}

export async function findCatalogProductBySkuOrId(
  skuOrId: string | number
): Promise<Product | null> {
  const raw = String(skuOrId).trim();
  const upperSku = raw.toUpperCase();
  const numId = Number(raw);

  try {
    const rows = await query<any>(
      `SELECT ${CATALOG_SURPLUS_SELECT}
       FROM products
       WHERE sku = ? ${Number.isFinite(numId) ? 'OR id = ?' : ''}
       LIMIT 1`,
      Number.isFinite(numId) ? [upperSku, Math.abs(numId)] : [upperSku]
    );
    if (Array.isArray(rows) && rows.length > 0) {
      return mapCatalogRowToProduct(rows[0]);
    }
  } catch {
    // fallback below
  }

  const cache = getProductsDb();
  return (
    cache.find(
      (p) =>
        p.sku.toUpperCase() === upperSku ||
        (Number.isFinite(numId) && p.id === Math.abs(numId))
    ) || null
  );
}

export async function upsertSurplusLot(body: Record<string, any>): Promise<SurplusLot> {
  // Support referencing an existing catalog product by productId or SKU
  const matchedCatalog =
    body.productId || (!body.name && body.sku)
      ? await findCatalogProductBySkuOrId(body.productId || body.sku)
      : null;

  const sku = String(body.sku || matchedCatalog?.sku || '').trim().toUpperCase();
  const name = String(body.name || matchedCatalog?.name || '').trim();
  const regPrice =
    parseFloat(body.regularPriceKg) ||
    matchedCatalog?.originalPricePerKg ||
    matchedCatalog?.pricePerKg ||
    0;

  if (!sku || !name || regPrice <= 0) {
    throw new Error('SKU, Name, and Regular Price/Kg are required');
  }

  const standard = String(body.standard || matchedCatalog?.standard || 'DIN 933').trim();
  const grade = String(body.grade || matchedCatalog?.grade || '8.8 HT').trim();
  const category = inferCategoryFromText(standard, name, body.category || matchedCatalog?.category);
  const discountPct =
    body.clearanceDiscountPct !== undefined ? parseFloat(body.clearanceDiscountPct) || 0 : 35;
  const clearancePrice =
    body.clearancePriceKg !== undefined
      ? parseFloat(body.clearancePriceKg)
      : +(regPrice * (1 - discountPct / 100)).toFixed(2);
  const qtyKg =
    parseFloat(body.excessQtyKg) ||
    matchedCatalog?.stockKg ||
    +(Math.max(1, Number(body.excessQtyPcs || matchedCatalog?.stockPcs || 0)) * (matchedCatalog?.weightPerPcKg || 0.05)).toFixed(2) ||
    500;
  const qtyPcs =
    parseInt(body.excessQtyPcs, 10) ||
    matchedCatalog?.stockPcs ||
    Math.round(qtyKg / (matchedCatalog?.weightPerPcKg || 0.05));
  const weightTonnes = +(qtyKg / 1000).toFixed(3);
  const locationHub = String(body.locationHub || 'Central Clearance Yard').trim();
  const statusVal = body.isActive !== false ? 'AVAILABLE' : 'RESERVED';
  const imageUrl = String(body.imageUrl || matchedCatalog?.imageUrl || '/assets/bolt_zinc.jpg').trim();
  const availableCountries = normalizeAvailableCountries(
    body.availableCountries ?? matchedCatalog?.availableCountries
  );
  const description = String(
    body.description || matchedCatalog?.description || `${name} - Verified surplus inventory lot.`
  ).trim();

  let savedId = Date.now();
  try {
    await ensureSurplusTable();
    const insertRes: any = await query(
      `INSERT INTO surplus_lots (
        lot_number, title, description, category, spec_standard, grade,
        excess_qty_pcs, total_weight_tonnes, market_price_per_kg, clearance_price_per_kg,
        discount_pct, depot_location, status, image_url, available_countries
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        title = VALUES(title),
        description = VALUES(description),
        category = VALUES(category),
        spec_standard = VALUES(spec_standard),
        grade = VALUES(grade),
        excess_qty_pcs = VALUES(excess_qty_pcs),
        total_weight_tonnes = VALUES(total_weight_tonnes),
        market_price_per_kg = VALUES(market_price_per_kg),
        clearance_price_per_kg = VALUES(clearance_price_per_kg),
        discount_pct = VALUES(discount_pct),
        depot_location = VALUES(depot_location),
        status = VALUES(status),
        image_url = VALUES(image_url),
        available_countries = VALUES(available_countries)`,
      [
        sku,
        name,
        description,
        category,
        standard,
        grade,
        qtyPcs,
        weightTonnes,
        regPrice,
        clearancePrice,
        discountPct,
        locationHub,
        statusVal,
        imageUrl,
        availableCountries,
      ]
    );

    const fetched = await query<any>(`SELECT * FROM surplus_lots WHERE lot_number = ? LIMIT 1`, [sku]);
    if (Array.isArray(fetched) && fetched.length > 0) {
      const lot = mapSurplusRowToLot(fetched[0]);
      const current = readSurplusFile().filter((l) => l.sku.toUpperCase() !== sku);
      writeSurplusFile([lot, ...current]);
      return lot;
    }
    if (insertRes?.insertId) savedId = Number(insertRes.insertId);
  } catch (err) {
    console.warn('[Surplus DB] upsert MySQL fallback to JSON store:', err);
  }

  // JSON store persistence fallback
  const existingFileLots = readSurplusFile();
  const existingIdx = existingFileLots.findIndex((l) => l.sku.toUpperCase() === sku);
  const resolvedId = existingIdx !== -1 ? existingFileLots[existingIdx].id : savedId;

  const newLot = mapSurplusRowToLot({
    id: resolvedId,
    lot_number: sku,
    title: name,
    description,
    category,
    spec_standard: standard,
    grade,
    excess_qty_pcs: qtyPcs,
    total_weight_tonnes: weightTonnes,
    market_price_per_kg: regPrice,
    clearance_price_per_kg: clearancePrice,
    discount_pct: discountPct,
    depot_location: locationHub,
    status: statusVal,
    image_url: imageUrl,
    available_countries: availableCountries,
  });

  if (existingIdx !== -1) {
    existingFileLots[existingIdx] = newLot;
  } else {
    existingFileLots.unshift(newLot);
  }
  writeSurplusFile(existingFileLots);
  return newLot;
}

export async function updateSurplusLot(
  idOrSku: string | number,
  updates: Record<string, any>
): Promise<SurplusLot | null> {
  const numId = Number(idOrSku);
  const strKey = String(idOrSku).trim();

  // Handle dynamically surfaced catalog surplus products (negative IDs or matching catalog SKU)
  if (Number.isFinite(numId) && numId < 0) {
    const productId = Math.abs(numId);
    const cache = getProductsDb();
    const targetProduct = cache.find((p) => p.id === productId || p.sku === updates.sku);
    const regPrice =
      updates.regularPriceKg !== undefined ? parseFloat(updates.regularPriceKg) : targetProduct?.originalPricePerKg;
    const discPct =
      updates.clearanceDiscountPct !== undefined ? parseFloat(updates.clearanceDiscountPct) : targetProduct?.surplusDiscountPct;
    const clearanceKg =
      updates.clearancePriceKg !== undefined
        ? parseFloat(updates.clearancePriceKg)
        : regPrice !== undefined && discPct !== undefined
        ? +(regPrice * (1 - discPct / 100)).toFixed(2)
        : targetProduct?.pricePerKg;

    try {
      await query(
        `UPDATE products SET
          name = COALESCE(?, name),
          standard = COALESCE(?, standard),
          grade = COALESCE(?, grade),
          original_price_per_kg = COALESCE(?, original_price_per_kg),
          price_per_kg = COALESCE(?, price_per_kg),
          surplus_discount_pct = COALESCE(?, surplus_discount_pct),
          stock_pcs = COALESCE(?, stock_pcs),
          stock_kg = COALESCE(?, stock_kg),
          is_surplus = COALESCE(?, is_surplus)
         WHERE id = ?`,
        [
          updates.name ?? null,
          updates.standard ?? null,
          updates.grade ?? null,
          regPrice ?? null,
          clearanceKg ?? null,
          discPct ?? null,
          updates.excessQtyPcs !== undefined ? parseInt(updates.excessQtyPcs, 10) : null,
          updates.excessQtyKg !== undefined ? parseFloat(updates.excessQtyKg) : null,
          updates.isActive !== undefined ? (updates.isActive ? 1 : 0) : null,
          productId,
        ]
      );
    } catch (err) {
      console.warn('[Surplus DB] Catalog product MySQL update fallback:', err);
    }

    if (targetProduct) {
      const nextProduct: Product = {
        ...targetProduct,
        name: updates.name ?? targetProduct.name,
        standard: updates.standard ?? targetProduct.standard,
        grade: updates.grade ?? targetProduct.grade,
        originalPricePerKg: regPrice ?? targetProduct.originalPricePerKg,
        pricePerKg: clearanceKg ?? targetProduct.pricePerKg,
        surplusDiscountPct: discPct ?? targetProduct.surplusDiscountPct,
        stockPcs: updates.excessQtyPcs !== undefined ? parseInt(updates.excessQtyPcs, 10) : targetProduct.stockPcs,
        stockKg: updates.excessQtyKg !== undefined ? parseFloat(updates.excessQtyKg) : targetProduct.stockKg,
        isSurplus: updates.isActive !== undefined ? Boolean(updates.isActive) : targetProduct.isSurplus,
      };
      setProductsDb(cache.map((p) => (p.id === productId ? nextProduct : p)));
      return mapProductToSurplusLot(nextProduct);
    }
    return null;
  }

  // Dedicated surplus_lots table update
  const regPrice = updates.regularPriceKg !== undefined ? parseFloat(updates.regularPriceKg) : undefined;
  const discountPct =
    updates.clearanceDiscountPct !== undefined ? parseFloat(updates.clearanceDiscountPct) : undefined;
  let clearancePrice = updates.clearancePriceKg !== undefined ? parseFloat(updates.clearancePriceKg) : undefined;
  if (clearancePrice === undefined && regPrice !== undefined && discountPct !== undefined) {
    clearancePrice = +(regPrice * (1 - discountPct / 100)).toFixed(2);
  }
  const weightTonnes =
    updates.excessQtyKg !== undefined ? +(parseFloat(updates.excessQtyKg) / 1000).toFixed(3) : undefined;
  const statusVal =
    updates.isActive !== undefined ? (updates.isActive ? 'AVAILABLE' : 'RESERVED') : undefined;

  try {
    await ensureSurplusTable();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.sku !== undefined) {
      fields.push('lot_number = ?');
      values.push(String(updates.sku).trim().toUpperCase());
    }
    if (updates.name !== undefined) {
      fields.push('title = ?');
      values.push(String(updates.name).trim());
    }
    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(String(updates.description));
    }
    if (updates.category !== undefined) {
      fields.push('category = ?');
      values.push(String(updates.category));
    }
    if (updates.standard !== undefined) {
      fields.push('spec_standard = ?');
      values.push(String(updates.standard).trim());
    }
    if (updates.grade !== undefined) {
      fields.push('grade = ?');
      values.push(String(updates.grade).trim());
    }
    if (updates.excessQtyPcs !== undefined) {
      fields.push('excess_qty_pcs = ?');
      values.push(parseInt(updates.excessQtyPcs, 10) || 0);
    }
    if (weightTonnes !== undefined) {
      fields.push('total_weight_tonnes = ?');
      values.push(weightTonnes);
    }
    if (regPrice !== undefined) {
      fields.push('market_price_per_kg = ?');
      values.push(regPrice);
    }
    if (clearancePrice !== undefined) {
      fields.push('clearance_price_per_kg = ?');
      values.push(clearancePrice);
    }
    if (discountPct !== undefined) {
      fields.push('discount_pct = ?');
      values.push(discountPct);
    }
    if (updates.locationHub !== undefined) {
      fields.push('depot_location = ?');
      values.push(String(updates.locationHub).trim());
    }
    if (statusVal !== undefined) {
      fields.push('status = ?');
      values.push(statusVal);
    }
    if (updates.imageUrl !== undefined) {
      fields.push('image_url = ?');
      values.push(String(updates.imageUrl || '/assets/bolt_zinc.jpg'));
    }
    if (updates.availableCountries !== undefined) {
      fields.push('available_countries = ?');
      values.push(normalizeAvailableCountries(updates.availableCountries));
    }

    if (fields.length > 0) {
      await query(`UPDATE surplus_lots SET ${fields.join(', ')} WHERE id = ? OR lot_number = ?`, [
        ...values,
        idOrSku,
        strKey.toUpperCase(),
      ]);
    }

    const updatedRows = await query<any>(
      `SELECT * FROM surplus_lots WHERE id = ? OR lot_number = ? LIMIT 1`,
      [idOrSku, strKey.toUpperCase()]
    );
    if (Array.isArray(updatedRows) && updatedRows.length > 0) {
      const updatedLot = mapSurplusRowToLot(updatedRows[0]);
      const fileLots = readSurplusFile();
      const nextLots = fileLots.some((l) => l.id === updatedLot.id)
        ? fileLots.map((l) => (l.id === updatedLot.id ? updatedLot : l))
        : [updatedLot, ...fileLots];
      writeSurplusFile(nextLots);
      return updatedLot;
    }
  } catch (err) {
    console.warn('[Surplus DB] update MySQL fallback to JSON store:', err);
  }

  // Update JSON store directly when MySQL is unreachable
  const fileLots = readSurplusFile();
  const idx = fileLots.findIndex(
    (l) => l.id === numId || l.sku.toUpperCase() === strKey.toUpperCase()
  );
  if (idx === -1) return null;

  const current = fileLots[idx];
  const merged: SurplusLot = {
    ...current,
    ...updates,
    id: current.id,
    regularPriceKg: regPrice ?? current.regularPriceKg,
    clearanceDiscountPct: discountPct ?? current.clearanceDiscountPct,
    clearancePriceKg: clearancePrice ?? current.clearancePriceKg,
    excessQtyKg:
      updates.excessQtyKg !== undefined ? parseFloat(updates.excessQtyKg) : current.excessQtyKg,
    excessQtyPcs:
      updates.excessQtyPcs !== undefined ? parseInt(updates.excessQtyPcs, 10) : current.excessQtyPcs,
    isActive: updates.isActive !== undefined ? Boolean(updates.isActive) : current.isActive,
    availableCountries:
      updates.availableCountries !== undefined
        ? normalizeAvailableCountries(updates.availableCountries)
        : current.availableCountries,
    updatedAt: new Date().toISOString(),
  };
  fileLots[idx] = merged;
  writeSurplusFile(fileLots);
  return merged;
}

export async function deleteSurplusLot(idOrSku: string | number): Promise<boolean> {
  const numId = Number(idOrSku);
  const strKey = String(idOrSku).trim();

  // Negative ID corresponds to a catalog product marked isSurplus -> delist from surplus pool
  if (Number.isFinite(numId) && numId < 0) {
    const productId = Math.abs(numId);
    try {
      await query(`UPDATE products SET is_surplus = 0, surplus_discount_pct = 0 WHERE id = ?`, [productId]);
    } catch (err) {
      console.warn('[Surplus DB] Catalog surplus delist MySQL fallback:', err);
    }
    const cache = getProductsDb();
    if (cache.some((p) => p.id === productId)) {
      setProductsDb(
        cache.map((p) =>
          p.id === productId ? { ...p, isSurplus: false, surplusDiscountPct: 0 } : p
        )
      );
      return true;
    }
    return false;
  }

  let deleted = false;
  try {
    await ensureSurplusTable();
    const res: any = await query(`DELETE FROM surplus_lots WHERE id = ? OR lot_number = ?`, [
      idOrSku,
      strKey.toUpperCase(),
    ]);
    if (res && Number(res.affectedRows) > 0) {
      deleted = true;
    }
  } catch (err) {
    console.warn('[Surplus DB] delete MySQL fallback to JSON store:', err);
  }

  const fileLots = readSurplusFile();
  const filtered = fileLots.filter(
    (l) => l.id !== numId && l.sku.toUpperCase() !== strKey.toUpperCase()
  );
  if (filtered.length !== fileLots.length) {
    writeSurplusFile(filtered);
    deleted = true;
  }

  return deleted;
}
