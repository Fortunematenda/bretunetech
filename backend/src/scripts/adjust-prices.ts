/**
 * Raise (or lower) every product's retail price by a percentage.
 *
 * Dry run (default, changes nothing):
 *   npx ts-node --transpile-only src/scripts/adjust-prices.ts --percent 5
 * Apply:
 *   npx ts-node --transpile-only src/scripts/adjust-prices.ts --percent 5 --apply
 * Undo from a backup file:
 *   npx ts-node --transpile-only src/scripts/adjust-prices.ts --restore backups/prices-<stamp>.json --apply
 */
import 'dotenv/config';
import path from 'path';
import prisma from '../lib/prisma';
import { priceAdjustService } from '../modules/products/price-adjust.service';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const apply = process.argv.includes('--apply');

(async () => {
  try {
    const restoreArg = arg('restore');
    if (restoreArg) {
      const fileName = path.basename(restoreArg);
      if (!apply) {
        console.log(`Would restore from ${fileName} (pass --apply to write)`);
        return;
      }
      const result = await priceAdjustService.restore(fileName);
      console.log(`Restored ${result.restored} products from ${result.backupFile}`);
      return;
    }

    const percent = Number(arg('percent'));
    const preview = await priceAdjustService.preview(percent);
    console.log(
      `${preview.total} products, ${percent}% ${apply ? '(APPLYING)' : '(dry run, nothing changed)'}`,
    );
    for (const c of preview.sample.slice(0, 10)) {
      console.log(
        `  ${c.sku ?? ''} ${c.name.slice(0, 50)}: R${c.sellingPrice} -> R${c.newSelling}${
          c.originalPrice != null ? ` (was R${c.originalPrice} -> R${c.newOriginal})` : ''
        }`,
      );
    }
    if (preview.total > 10) console.log(`  ... and ${preview.total - 10} more`);
    if (!apply) return;

    const result = await priceAdjustService.apply(percent);
    console.log(`Backup written: ${result.backupPath}`);
    console.log(`Updated ${result.updated} products.`);
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
})();
