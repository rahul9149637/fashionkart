/**
 * Real-Time Flipkart Data API Service
 * Host: real-time-flipkart-data2.p.rapidapi.com
 *
 * Confirmed working endpoints:
 *   GET /sub-categories?categoryId=clo
 *   GET /products-by-category?categoryId=clo%2Fash&page=1
 *   GET /product-details?url=<flipkart_product_url>
 *
 * Cache TTL: 30 minutes (in-memory)
 */

import { Product, ProductVariant } from '../../src/data/fashionData.ts';

const RAPIDAPI_KEY  = process.env.RAPIDAPI_KEY  || '';
const RAPIDAPI_HOST = process.env.RAPIDAPI_FLIPKART_HOST || 'real-time-flipkart-data2.p.rapidapi.com';
const BASE_URL      = `https://${RAPIDAPI_HOST}`;
const CACHE_TTL_MS  = 30 * 60 * 1000; // 30 min

// ─── In-memory response cache ───────────────────────────────────────────────
interface CacheEntry { data: any; cachedAt: number }
const cache = new Map<string, CacheEntry>();

function getCached(key: string): any | null {
  const e = cache.get(key);
  if (!e) return null;
  if (Date.now() - e.cachedAt > CACHE_TTL_MS) { cache.delete(key); return null; }
  return e.data;
}
function setCache(key: string, data: any) {
  cache.set(key, { data, cachedAt: Date.now() });
}

// ─── Core HTTP helper ────────────────────────────────────────────────────────
async function flipkartGet(path: string): Promise<any> {
  if (!RAPIDAPI_KEY) throw new Error('RAPIDAPI_KEY is not set in .env.local');
  const cached = getCached(path);
  if (cached) return cached;

  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'x-rapidapi-key':  RAPIDAPI_KEY,
      'x-rapidapi-host': RAPIDAPI_HOST,
    },
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Flipkart API ${res.status}: ${txt.slice(0, 200)}`);
  }
  const data = await res.json();
  setCache(path, data);
  return data;
}

// ─── Public API methods ──────────────────────────────────────────────────────

/** All sub-categories for a top-level category like "clo" */
export async function getSubCategories(categoryId: string) {
  return flipkartGet(`/sub-categories?categoryId=${encodeURIComponent(categoryId)}`);
}

/**
 * Products for a category/sub-category.
 * categoryId examples (from sub-categories response):
 *   "clo/ash"  = Topwear
 *   "clo/vua"  = Bottomwear
 *   "clo/cfv"  = Kurtas / Ethnic Sets
 *   "clo/8on"  = Sarees
 *   "clo/qvw"  = Winter Wear
 *   "clo/odx"  = Dresses & Gowns
 */
export async function getProductsByCategory(categoryId: string, page = 1) {
  return flipkartGet(`/products-by-category?categoryId=${encodeURIComponent(categoryId)}&page=${page}`);
}

/** Full product details by Flipkart product URL */
export async function getProductDetails(productUrl: string) {
  return flipkartGet(`/product-details?url=${encodeURIComponent(productUrl)}`);
}

// ─── Category map: sub-category IDs → FashionKart schema ────────────────────
export const FLIPKART_CATEGORIES: {
  id: string;
  label: string;
  gender: Product['gender'];
  fashionCategory: Product['category'];
}[] = [
  { id: 'clo/ash',  label: 'Topwear (All)',          gender: 'Unisex',  fashionCategory: 'Casual Wear'  },
  { id: 'clo/cfv',  label: 'Kurtas & Ethnic Sets',   gender: 'Women',   fashionCategory: 'Ethnic Wear'  },
  { id: 'clo/8on',  label: 'Sarees',                 gender: 'Women',   fashionCategory: 'Ethnic Wear'  },
  { id: 'clo/qvw',  label: 'Winter Wear',            gender: 'Unisex',  fashionCategory: 'Casual Wear'  },
  { id: 'clo/vua',  label: 'Bottomwear',             gender: 'Unisex',  fashionCategory: 'Men'          },
  { id: 'clo/odx',  label: 'Dresses & Gowns',        gender: 'Women',   fashionCategory: 'Women'        },
  { id: 'clo/h4p',  label: 'Jumpsuits & Dungarees',  gender: 'Women',   fashionCategory: 'Women'        },
  { id: 'flw/wshoe',label: 'Footwear',               gender: 'Unisex',  fashionCategory: 'Footwear'     },
];

// ─── Normalizer: raw Flipkart product → FashionKart Product ─────────────────
export function normalizeFlipkartProduct(
  raw: any,
  catMeta: (typeof FLIPKART_CATEGORIES)[number]
): Product {
  // IDs
  const pid    = raw.pid || raw.itemId || raw.listingId || `fk-${Date.now()}`;
  const id     = `fk-${pid.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 20)}`;

  // Basic text
  const title  = (raw.title   || raw.name        || 'Flipkart Product').trim();
  const brand  = (raw.brand   || raw.brandName   || inferBrand(title)).trim();
  const desc   = buildDescription(raw, title, brand);

  // Prices
  const mrp    = parsePrice(raw.mrp          || raw.originalPrice || raw.maxRetailPrice || raw.price || 0);
  const sell   = parsePrice(raw.price        || raw.sellingPrice  || raw.discountedPrice || mrp);
  const baseMrp = mrp > 0 ? mrp : sell;
  const disc   = baseMrp > 0 && sell < baseMrp
    ? Math.min(90, Math.round(((baseMrp - sell) / baseMrp) * 100))
    : (raw.discountPercentage ? parseInt(raw.discountPercentage, 10) : 0);

  // Rating
  const ratingObj = raw.rating || {};
  const rating    = parseFloat(ratingObj.average ?? ratingObj.value ?? raw.rating ?? '4.2') || 4.2;
  const ratingCount = parseInt(ratingObj.count ?? ratingObj.numberOfRatings ?? raw.ratingCount ?? '100', 10) || 100;

  // Images — Flipkart CDN URLs work fine in <img src>
  const images  = extractImages(raw);

  // Size type & variants
  const sizeType: Product['sizeType'] =
    catMeta.fashionCategory === 'Footwear' || catMeta.fashionCategory === 'Sneakers'
      ? 'footwear' : 'apparel';
  const variants = buildVariants(raw, id, sizeType);

  // Specs from highlights array
  const specs = buildSpecs(raw);

  return {
    id,
    title,
    slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 64),
    brand,
    category: catMeta.fashionCategory,
    gender: inferGender(raw, catMeta),
    description: desc,
    basePrice: baseMrp > 0 ? baseMrp : sell,
    discountPercent: disc,
    images: images.length ? images : ['https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80'],
    variants,
    specifications: specs,
    rating: Math.min(5, Math.max(1, Math.round(rating * 10) / 10)),
    ratingCount,
    sizeType,
    isDealOfTheDay: disc >= 40,
    isNewArrival:   raw.isNewArrival || false,
    isFeatured:     rating >= 4.4 && ratingCount >= 300,
  };
}

// ─── Normaliser helpers ──────────────────────────────────────────────────────

function parsePrice(val: any): number {
  if (typeof val === 'number') return Math.round(val);
  const n = parseFloat(String(val).replace(/[₹,\s]/g, ''));
  return isNaN(n) ? 0 : Math.round(n);
}

const KNOWN_BRANDS = [
  'Puma','Nike','Adidas',"Levi's",'Levis','H&M','Zara','FabIndia',
  'Woodland','Bata','Manyavar','W for Woman','Global Desi','Aurelia',
  'Van Heusen','Louis Philippe','Peter England','Allen Solly','Arrow',
  'UCB','United Colors','Reebok','ASICS','New Balance','Campus',
  'Red Tape','Liberty','Khadim','Metro','Roadster','HRX','Wrangler',
  'Lee','Pepe Jeans','Jack & Jones','Mango','AND','Vero Moda','Only',
  'Biba','Jaipur Kurti','Libas','Anouk','Nykaa Fashion','AJIO',
];

function inferBrand(title: string): string {
  const found = KNOWN_BRANDS.find(b => title.toLowerCase().includes(b.toLowerCase()));
  if (found) return found;
  // First 1-2 ALL-CAPS words are often brand name in Flipkart titles
  const match = title.match(/^([A-Z][A-Z\s&.]{1,24}?)(?:\s+[A-Z][a-z]|\s+Men|\s+Women|\s+Boy|\s+Girl)/);
  if (match) return match[1].trim();
  return title.split(' ').slice(0, 2).join(' ');
}

function buildDescription(raw: any, title: string, brand: string): string {
  if (raw.description && raw.description.length > 20) return raw.description;
  if (Array.isArray(raw.highlights) && raw.highlights.length > 0) {
    return `${title} by ${brand}. ${raw.highlights.slice(0, 3).join('. ')}.`;
  }
  if (raw.productDetails && typeof raw.productDetails === 'string') return raw.productDetails;
  return `${title} by ${brand} — available exclusively on FashionKart with fast delivery across India.`;
}

function inferGender(raw: any, catMeta: (typeof FLIPKART_CATEGORIES)[number]): Product['gender'] {
  const g = (raw.gender || raw.targetGender || '').toLowerCase();
  if (g.includes('women') || g.includes('girl') || g.includes('female')) return 'Women';
  if (g.includes('men')   || g.includes('boy')  || g.includes('male'))   return 'Men';
  const t = (raw.title || '').toLowerCase();
  if (t.includes(' women') || t.includes(' girl') || t.includes(' ladies')) return 'Women';
  if (t.includes(' men')   || t.includes(' boy')  || t.includes(' gents')) return 'Men';
  return catMeta.gender;
}

function extractImages(raw: any): string[] {
  const imgs: string[] = [];
  const push = (v: any) => {
    if (typeof v === 'string' && v.startsWith('http') && !imgs.includes(v)) imgs.push(v);
  };
  (raw.images      || []).forEach(push);
  (raw.imageUrls   || []).forEach(push);
  if (raw.image)     push(raw.image);
  if (raw.thumbnail) push(raw.thumbnail);
  if (raw.imageUrl)  push(raw.imageUrl);
  return imgs.slice(0, 5);
}

function buildVariants(raw: any, productId: string, sizeType: Product['sizeType']): ProductVariant[] {
  const colorName = raw.color || raw.colorName || 'Multicolor';
  const colorHex  = raw.colorHex || '#1E293B';

  const fromApi: string[] = [];
  [...(raw.sizes || []), ...(raw.availableSizes || [])].forEach((s: any) => {
    const v = (typeof s === 'string' ? s : s.size || s.value || s.label || '').toUpperCase().trim();
    if (v && !fromApi.includes(v)) fromApi.push(v);
  });

  const sizeList = fromApi.length > 0
    ? fromApi
    : sizeType === 'footwear'
      ? ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10']
      : ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

  return sizeList.map((size, i) => ({
    id:             `${productId}-v${i}`,
    sku:            `FK-${productId.slice(-6).toUpperCase()}-${size.replace(/\s/g, '')}`,
    size,
    colorHex,
    colorName,
    additionalPrice: 0,
    stockQuantity:  raw.stock === 'OUT_OF_STOCK' ? 0 : Math.floor(Math.random() * 28) + 4,
  }));
}

function buildSpecs(raw: any): Record<string, string> {
  const s: Record<string, string> = {};
  if (raw.brand)   s['Brand']    = raw.brand;
  if (raw.fabric)  s['Fabric']   = raw.fabric;
  if (raw.fit)     s['Fit']      = raw.fit;
  if (raw.pattern) s['Pattern']  = raw.pattern;
  if (raw.sleeve)  s['Sleeve']   = raw.sleeve;
  if (raw.occasion)s['Occasion'] = raw.occasion;

  // Parse "Key:Value" from highlights array
  if (Array.isArray(raw.highlights)) {
    raw.highlights.forEach((h: any) => {
      if (typeof h !== 'string') return;
      const sep = h.indexOf(':');
      if (sep > 0) {
        const k = h.slice(0, sep).trim();
        const v = h.slice(sep + 1).trim();
        if (k && v && !s[k]) s[k] = v;
      }
    });
  }

  if (raw.productDetails && typeof raw.productDetails === 'object') {
    Object.entries(raw.productDetails).forEach(([k, v]) => {
      if ((typeof v === 'string' || typeof v === 'number') && !s[k]) s[k] = String(v);
    });
  }

  if (!s['Country of Origin']) s['Country of Origin'] = 'India';
  return s;
}

// ─── Cache utilities ─────────────────────────────────────────────────────────
export function clearFlipkartCache() { cache.clear(); }
export function getCacheStats() {
  return { entries: cache.size, keys: Array.from(cache.keys()) };
}
