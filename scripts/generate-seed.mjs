/**
 * Reads all products from local SQLite and generates a production-safe
 * TypeScript seed file. Flipkart CDN URLs (rukminim*.flixcart.com) are
 * replaced with reliable Unsplash images matched by category + index.
 */
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';

// ── Category-matched Unsplash image pools ────────────────────────────────────
const POOLS = {
  Sneakers: [
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&q=80',
    'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800&q=80',
    'https://images.unsplash.com/photo-1584735175315-9d5df23f7c94?w=800&q=80',
    'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800&q=80',
    'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&q=80',
    'https://images.unsplash.com/photo-1539185441755-769473a23570?w=800&q=80',
    'https://images.unsplash.com/photo-1562183241-b937e95585b6?w=800&q=80',
  ],
  Footwear: [
    'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=800&q=80',
    'https://images.unsplash.com/photo-1510771463146-e89e6e86560e?w=800&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80',
    'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=800&q=80',
    'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800&q=80',
    'https://images.unsplash.com/photo-1494496195158-c3becb4f2475?w=800&q=80',
  ],
  'Ethnic Wear': [
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
    'https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=800&q=80',
    'https://images.unsplash.com/photo-1622219970926-23f98ab9e26e?w=800&q=80',
    'https://images.unsplash.com/photo-1621184455862-c163dfb30e0f?w=800&q=80',
    'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=800&q=80',
    'https://images.unsplash.com/photo-1596993100471-c3905dafa78e?w=800&q=80',
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
    'https://images.unsplash.com/photo-1583156596827-01a9dd2fcba1?w=800&q=80',
  ],
  'Casual Wear': [
    'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=800&q=80',
    'https://images.unsplash.com/photo-1548126032-079a0fb0099d?w=800&q=80',
    'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?w=800&q=80',
    'https://images.unsplash.com/photo-1594938298603-c8148c4b4f3e?w=800&q=80',
    'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&q=80',
    'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800&q=80',
    'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=800&q=80',
    'https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?w=800&q=80',
  ],
  Men: [
    'https://images.unsplash.com/photo-1529391759892-0499dc5e24f7?w=800&q=80',
    'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=800&q=80',
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&q=80',
    'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=800&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80',
    'https://images.unsplash.com/photo-1516826957135-700dedea698c?w=800&q=80',
    'https://images.unsplash.com/photo-1618517048289-4cb8e9a2e2a5?w=800&q=80',
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=80',
    'https://images.unsplash.com/photo-1511556820780-d912e42b4980?w=800&q=80',
    'https://images.unsplash.com/photo-1578932750294-f5075e85f44a?w=800&q=80',
  ],
  Women: [
    'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&q=80',
    'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80',
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80',
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&q=80',
    'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=800&q=80',
    'https://images.unsplash.com/photo-1504703395950-b89145a5425b?w=800&q=80',
    'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=800&q=80',
    'https://images.unsplash.com/photo-1519235806593-9f7b66d37855?w=800&q=80',
    'https://images.unsplash.com/photo-1589465885857-44edb59bbff2?w=800&q=80',
    'https://images.unsplash.com/photo-1537832816519-689ad163238b?w=800&q=80',
  ],
  Accessories: [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
    'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80',
    'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=800&q=80',
  ],
};
const FALLBACK_POOL = POOLS.Men;

function isReliableUrl(url) {
  if (!url || typeof url !== 'string') return false;
  if (url.startsWith('/')) return false;
  if (url.includes('rukminim') || url.includes('flixcart.com')) return false;
  if (url.includes('dl.flipkart')) return false;
  return url.startsWith('https://') || url.startsWith('http://');
}

function getImages(product, index) {
  // Keep any already-reliable URLs (Unsplash, etc.)
  const good = (product.images || []).filter(isReliableUrl);
  if (good.length >= 2) return good.slice(0, 3);
  if (good.length === 1) {
    const pool = POOLS[product.category] || FALLBACK_POOL;
    return [good[0], pool[(index + 1) % pool.length]];
  }
  // No reliable image — assign from category pool using index for variety
  const pool = POOLS[product.category] || FALLBACK_POOL;
  const i1 = index % pool.length;
  const i2 = (index + 1) % pool.length;
  return [pool[i1], pool[i2]];
}

// ── Read from SQLite ──────────────────────────────────────────────────────────
const db = new DatabaseSync('./data/fashionkart.sqlite');
const row = db.prepare("SELECT value FROM fashionkart_state WHERE collection = 'products'").get();
const rawProducts = JSON.parse(row.value);
db.close();

console.log(`Processing ${rawProducts.length} products...`);

// ── Sanitize ──────────────────────────────────────────────────────────────────
const cleanProducts = rawProducts.map((p, i) => ({
  ...p,
  images: getImages(p, i),
  // Remove any keys that could cause issues
  slug: p.slug || p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 64),
  sizeType: p.sizeType || 'apparel',
}));

// Sanity check
const withImages = cleanProducts.filter(p => p.images?.length > 0 && p.images[0].startsWith('https://images.unsplash'));
const withFlipkart = cleanProducts.filter(p => p.images?.some(img => img?.includes('flixcart')));
console.log(`  ✅ Products with Unsplash images: ${withImages.length}`);
console.log(`  ❌ Products still with Flipkart CDN: ${withFlipkart.length}`);
console.log(`  Total: ${cleanProducts.length}`);

// ── Write TypeScript seed file ────────────────────────────────────────────────
const ts = `/**
 * AUTO-GENERATED PRODUCTION SEED DATA
 * Source: local SQLite fashionkart.sqlite
 * Generated: ${new Date().toISOString()}
 * Products: ${cleanProducts.length}
 *
 * All images use permanent Unsplash CDN URLs — work on all environments.
 * DO NOT EDIT MANUALLY — regenerate with: node scripts/generate-seed.mjs
 */
import type { Product } from './fashionData';

export const ALL_PRODUCTS: Product[] = ${JSON.stringify(cleanProducts, null, 2)};
`;

writeFileSync('./src/data/allProducts.ts', ts);
console.log(`\n✅ Written to src/data/allProducts.ts (${cleanProducts.length} products)`);
