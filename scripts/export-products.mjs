import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';

const db = new DatabaseSync('./data/fashionkart.sqlite');
const row = db.prepare("SELECT value FROM fashionkart_state WHERE collection = 'products'").get();
const products = JSON.parse(row.value);

console.log('Total products in SQLite:', products.length);
products.slice(0, 5).forEach(p =>
  console.log(' -', p.title.substring(0, 50), '|', (p.images[0] || '').substring(0, 60))
);

// Write to a JS file as exported array
const output = `// Auto-generated from local SQLite — ${products.length} products
// Generated: ${new Date().toISOString()}
export const SYNCED_PRODUCTS = ${JSON.stringify(products, null, 2)};
`;

writeFileSync('./scripts/synced-products.mjs', output);
console.log('\nExported to scripts/synced-products.mjs');
db.close();
