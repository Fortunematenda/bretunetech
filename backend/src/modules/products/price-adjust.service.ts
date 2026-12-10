/**
 * Bulk retail price % adjust for admin UI + CLI.
 * Moves sellingPrice and originalPrice together (rounded rand). Never touches costPrice.
 */
import fs from 'fs';
import path from 'path';
import prisma from '../../lib/prisma';
import { BadRequestError } from '../../lib/errors';

export type PriceRow = {
  id: string;
  sku: string | null;
  name: string;
  sellingPrice: number;
  originalPrice: number | null;
};

export type PriceChange = PriceRow & {
  newSelling: number;
  newOriginal: number | null;
};

const BACKUP_DIR = path.join(process.cwd(), 'backups');

function assertPercent(percent: number) {
  if (!Number.isFinite(percent) || percent <= -50 || percent > 100) {
    throw new BadRequestError('Percent must be between -50 and 100 (not including -50)');
  }
  if (percent === 0) {
    throw new BadRequestError('Percent cannot be 0');
  }
}

function buildChanges(products: PriceRow[], percent: number): PriceChange[] {
  const factor = 1 + percent / 100;
  return products
    .map((p) => ({
      ...p,
      newSelling: Math.round(p.sellingPrice * factor),
      newOriginal: p.originalPrice == null ? null : Math.round(p.originalPrice * factor),
    }))
    .filter((p) => p.sellingPrice > 0);
}

export const priceAdjustService = {
  async preview(percent: number) {
    assertPercent(percent);
    const products = await prisma.product.findMany({
      select: { id: true, sku: true, name: true, sellingPrice: true, originalPrice: true },
    });
    const changes = buildChanges(products, percent);
    const sample = changes.slice(0, 15).map((c) => ({
      id: c.id,
      sku: c.sku,
      name: c.name,
      sellingPrice: c.sellingPrice,
      newSelling: c.newSelling,
      originalPrice: c.originalPrice,
      newOriginal: c.newOriginal,
    }));
    return {
      percent,
      total: changes.length,
      sample,
      direction: percent > 0 ? 'increase' : 'decrease',
    };
  },

  async apply(percent: number, adminUserId?: string) {
    assertPercent(percent);
    const products = await prisma.product.findMany({
      select: { id: true, sku: true, name: true, sellingPrice: true, originalPrice: true },
    });
    const changes = buildChanges(products, percent);

    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const fileName = `prices-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    const filePath = path.join(BACKUP_DIR, fileName);
    fs.writeFileSync(
      filePath,
      JSON.stringify(
        {
          createdAt: new Date().toISOString(),
          percent,
          adminUserId: adminUserId || null,
          products,
        },
        null,
        2,
      ),
    );

    let updated = 0;
    for (const c of changes) {
      await prisma.product.update({
        where: { id: c.id },
        data: { sellingPrice: c.newSelling, originalPrice: c.newOriginal },
      });
      updated++;
    }

    return {
      percent,
      updated,
      backupFile: fileName,
      backupPath: filePath,
      direction: percent > 0 ? 'increase' : 'decrease',
    };
  },

  listBackups(limit = 20) {
    if (!fs.existsSync(BACKUP_DIR)) return [];
    return fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.startsWith('prices-') && f.endsWith('.json'))
      .map((f) => {
        const full = path.join(BACKUP_DIR, f);
        const st = fs.statSync(full);
        let percent: number | null = null;
        let productCount: number | null = null;
        try {
          const raw = JSON.parse(fs.readFileSync(full, 'utf8'));
          if (Array.isArray(raw)) {
            productCount = raw.length;
          } else {
            percent = typeof raw.percent === 'number' ? raw.percent : null;
            productCount = Array.isArray(raw.products) ? raw.products.length : null;
          }
        } catch {
          /* ignore unreadable */
        }
        return {
          fileName: f,
          size: st.size,
          modifiedAt: st.mtime.toISOString(),
          percent,
          productCount,
        };
      })
      .sort((a, b) => (a.modifiedAt < b.modifiedAt ? 1 : -1))
      .slice(0, limit);
  },

  async restore(fileName: string) {
    if (!fileName || fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
      throw new BadRequestError('Invalid backup file name');
    }
    if (!fileName.startsWith('prices-') || !fileName.endsWith('.json')) {
      throw new BadRequestError('Backup must be a prices-*.json file');
    }
    const filePath = path.join(BACKUP_DIR, fileName);
    if (!fs.existsSync(filePath)) throw new BadRequestError('Backup file not found');

    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const rows: PriceRow[] = Array.isArray(raw) ? raw : raw.products;
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new BadRequestError('Backup file has no products');
    }

    let restored = 0;
    for (const r of rows) {
      if (!r?.id) continue;
      await prisma.product.update({
        where: { id: r.id },
        data: { sellingPrice: r.sellingPrice, originalPrice: r.originalPrice ?? null },
      });
      restored++;
    }
    return { restored, backupFile: fileName };
  },
};
