/**
 * Backfill Brand.logoUrl from local frontend `/assets/brands/*`.
 * Run: npx ts-node --transpile-only -r dotenv/config src/scripts/sync-brand-logos.ts
 */
import 'dotenv/config';
import prisma from '../lib/prisma';

const LOGO_BY_SLUG: Record<string, string> = {
  hikvision: '/assets/brands/hikvision_logo.png',
  hiksemi: '/assets/brands/hikvision_logo.png',
  linkbasic: '/assets/brands/linkbasic.png',
  mikrotik: '/assets/brands/mikrotik.svg',
  scoop: '/assets/brands/scoop_logo.jfif',
  'tp-link': '/assets/brands/TPLINK_Logo_2.svg.png',
  ubiquiti: '/assets/brands/ubiquiti.png',
  unifi: '/assets/brands/ubiquiti.png',
  reyee: '/assets/brands/rujie.svg',
  must: '/assets/brands/must.svg',
  dahua: '/assets/brands/Dahua_Technology_logo.svg',
  acer: '/assets/brands/acer.svg',
  asus: '/assets/brands/asus.svg',
  dell: '/assets/brands/dell.svg',
  hp: '/assets/brands/hp.svg',
  huawei: '/assets/brands/huawei.svg',
  intel: '/assets/brands/intel.svg',
  kingston: '/assets/brands/kingston.svg',
  lenovo: '/assets/brands/lenovo.svg',
  lg: '/assets/brands/lg.svg',
  logitech: '/assets/brands/logitech.svg',
  microsoft: '/assets/brands/microsoft.svg',
  sandisk: '/assets/brands/sandisk.svg',
  seagate: '/assets/brands/seagate.svg',
  wd: '/assets/brands/wd.svg',
  'd-link': '/assets/brands/d-link.svg',
  qnap: '/assets/brands/qnap.svg',
  zebra: '/assets/brands/zebra.svg',
  hyperx: '/assets/brands/hyperx.svg',
  hisense: '/assets/brands/hisense.svg',
  adata: '/assets/brands/adata.svg',
  lacie: '/assets/brands/lacie.svg',
  poly: '/assets/brands/poly.svg',
  ezviz: '/assets/brands/ezviz.svg',
  aten: '/assets/brands/aten.svg',
  bixolon: '/assets/brands/bixolon.svg',
  cable: '/assets/brands/cable.svg',
  datalogic: '/assets/brands/datalogic.svg',
  desktop: '/assets/brands/desktop.svg',
  evolis: '/assets/brands/evolis.svg',
  fsp: '/assets/brands/fsp.svg',
  mercusys: '/assets/brands/mercusys.svg',
  multi: '/assets/brands/multi.svg',
  pinnpos: '/assets/brands/pinnpos.svg',
  port: '/assets/brands/port.svg',
  procet: '/assets/brands/procet.svg',
  proline: '/assets/brands/proline.svg',
  zebex: '/assets/brands/zebex.svg',
  zone: '/assets/brands/zone.svg',
};

async function main() {
  const brands = await prisma.brand.findMany({
    select: { id: true, name: true, slug: true, logoUrl: true },
  });
  let updated = 0;
  let skipped = 0;

  for (const brand of brands) {
    const mapped = LOGO_BY_SLUG[brand.slug.toLowerCase()];
    if (!mapped || brand.logoUrl === mapped) {
      skipped++;
      continue;
    }
    await prisma.brand.update({
      where: { id: brand.id },
      data: { logoUrl: mapped },
    });
    updated++;
    console.log(`✓ ${brand.name} → ${mapped}`);
  }

  console.log(`Done. updated=${updated} skipped_or_unmapped=${skipped} total=${brands.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
