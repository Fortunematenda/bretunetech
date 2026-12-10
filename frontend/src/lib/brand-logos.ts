/**
 * Resolve a brand logo URL.
 * Prefer DB `logoUrl`; fall back to local `/assets/brands/*` by slug.
 */
const LOCAL_BY_SLUG: Record<string, string> = {
  hikvision: '/assets/brands/hikvision_logo.png',
  hiksemi: '/assets/brands/hikvision_logo.png',
  linkbasic: '/assets/brands/linkbasic.png',
  mikrotik: '/assets/brands/mikrotik.svg',
  scoop: '/assets/brands/scoop_logo.jfif',
  'tp-link': '/assets/brands/TPLINK_Logo_2.svg.png',
  tplink: '/assets/brands/TPLINK_Logo_2.svg.png',
  ubiquiti: '/assets/brands/ubiquiti.png',
  unifi: '/assets/brands/ubiquiti.png',
  reyee: '/assets/brands/rujie.svg',
  ruijie: '/assets/brands/rujie.svg',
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

/**
 * These local files are plain text "name in a box" placeholders, not real logos.
 * Only use them when the brand has no uploaded logo in the database.
 */
const TEXT_PLACEHOLDERS = new Set([
  'adata', 'aten', 'bixolon', 'cable', 'd-link', 'datalogic', 'desktop', 'evolis', 'ezviz',
  'fsp', 'hisense', 'lacie', 'mercusys', 'microsoft', 'multi', 'pinnpos', 'port', 'procet',
  'proline', 'sandisk', 'wd', 'zebex', 'zebra', 'zone',
]);

export function resolveBrandLogo(brand: {
  slug?: string | null;
  logoUrl?: string | null;
  name?: string | null;
}): string | null {
  const slug = (brand.slug || '').toLowerCase().trim();
  const local = slug ? LOCAL_BY_SLUG[slug] : undefined;
  const fromDb = brand.logoUrl?.trim();

  // 1. A real local logo file (avoids broken remote hotlinks).
  if (local && !TEXT_PLACEHOLDERS.has(slug)) return local;
  // 2. The logo uploaded in admin.
  if (fromDb) return fromDb;
  // 3. Text placeholder as a last resort.
  return local ?? null;
}

/** True when the brand has a real logo (not just a text-in-a-box placeholder). */
export function hasRealBrandLogo(brand: { slug?: string | null; logoUrl?: string | null }): boolean {
  const slug = (brand.slug || '').toLowerCase().trim();
  if (slug && LOCAL_BY_SLUG[slug] && !TEXT_PLACEHOLDERS.has(slug)) return true;
  return Boolean(brand.logoUrl?.trim());
}
