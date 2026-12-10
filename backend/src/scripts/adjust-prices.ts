/**
 * Raise (or lower) every product's retail price by a percentage.
 *
 * Dry run (default, changes nothing):
 *   npx ts-node --transpile-only src/scripts/adjust-prices.ts --percent 5
 * Apply:
 *   npx ts-node --transpile-only src/scripts/adjust-prices.ts --percent 5 --apply
 * Undo from a backup file:
 *   npx ts-node --transpile-only src/scripts/adjust-prices.ts --restore backups/prices-<stamp>.json --apply
 *
 * sellingPrice and originalPrice (the "was" price) both move, rounded to whole rand,
 * so discounts stay the same percentage. costPrice is never touched.
 * Before applying, every product's current prices are written to backups/.
 */
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import prisma from '../lib/prisma';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const apply = process.argv.includes('--apply');

type Row = { id: string; sku: string | null; name: string; sellingPrice: number; originalPrice: number | null };

async function restore(file: string) {
  const rows: Row[] = JSON.parse(fs.readFileSync(file, 'utf8'));
  console.log(`Restoring ${rows.length} products from ${file}${apply ? '' : ' (dry run)'}`);
  if (!apply) return;
  for (const r of rows) {
    await prisma.product.update({ where: { id: r.id }, data: { sellingPrice: r.sellingPrice, originalPrice: r.originalPrice } });
  }
  console.log('Done.');
}

async function adjust(percent: number) {
  if (!Number.isFinite(percent) || percent <= -50 || percent > 100) throw new Error('--percent must be between -50 and 100');
  const factor = 1 + percent / 100;
  const products: Row[] = await prisma.product.findMany({
    select: { id: true, sku: true, name: true, sellingPrice: true, originalPrice: true },
  });
  const changes = products
    .map((p) => ({
      ...p,
      newSelling: Math.round(p.sellingPrice * factor),
      newOriginal: p.originalPrice == null ? null : Math.round(p.originalPrice * factor),
    }))
    .filter((p) => p.sellingPrice > 0);

  console.log(`${changes.length} products, ${percent}% ${apply ? '(APPLYING)' : '(dry run, nothing changed)'}`);
  for (const c of changes.slice(0, 10)) {
    console.log(`  ${c.sku ?? ''} ${c.name.slice(0, 50)}: R${c.sellingPrice} -> R${c.newSelling}${c.originalPrice != null ? ` (was R${c.originalPrice} -> R${c.newOriginal})` : ''}`);
  }
  if (changes.length > 10) console.log(`  ... and ${changes.length - 10} more`);
  if (!apply) return;

  const dir = path.join(process.cwd(), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `prices-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(file, JSON.stringify(products, null, 2));
  console.log(`Backup written: ${file}`);

  let done = 0;
  for (const c of changes) {
    await prisma.product.update({ where: { id: c.id }, data: { sellingPrice: c.newSelling, originalPrice: c.newOriginal } });
    done++;
  }
  console.log(`Updated ${done} products.`);
}

(async () => {
  try {
    const restoreFile = arg('restore');
    if (restoreFile) await restore(restoreFile);
    else await adjust(Number(arg('percent')));
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
})();
