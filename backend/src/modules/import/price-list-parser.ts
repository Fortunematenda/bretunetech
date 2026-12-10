/**
 * Supplier price-list workbooks (e.g. Sensor "VASP" lists).
 *
 * These are laid out for printing, not importing:
 *  - an Index / Notes / Quote tab first, products on later tabs
 *  - a logo banner above the real header row (Supplier Code | Description | Retail | VASP …)
 *  - section heading rows between products ("Analogue/Turbo Cameras", "1080p Long Range Bullet Cameras")
 *  - stock as text codes ("Availability A", "Call for availability")
 *  - product photos embedded in the sheet
 *
 * This turns every product tab into flat rows with standard column names so the normal
 * import (mapping UI, preview, markup, VAT) works unchanged.
 */
import crypto from 'crypto';
import * as xlsx from 'xlsx';

export const EMBEDDED_IMAGE_SCHEME = 'xlsx-embedded://';

type EmbeddedImage = { buffer: Buffer; ext: string };
const MAX_CACHED_IMAGES = 3000;
/** Images pulled out of the last price lists, keyed by content hash, until the import uploads them. */
const embeddedImages = new Map<string, EmbeddedImage>();

function cacheImage(buffer: Buffer, ext: string): string {
  const hash = crypto.createHash('sha1').update(buffer).digest('hex');
  if (!embeddedImages.has(hash)) {
    if (embeddedImages.size >= MAX_CACHED_IMAGES) {
      const oldest = embeddedImages.keys().next().value;
      if (oldest) embeddedImages.delete(oldest);
    }
    embeddedImages.set(hash, { buffer, ext });
  }
  return `${EMBEDDED_IMAGE_SCHEME}${hash}.${ext}`;
}

export function getEmbeddedImage(url: string): EmbeddedImage | null {
  if (!url.startsWith(EMBEDDED_IMAGE_SCHEME)) return null;
  const hash = url.slice(EMBEDDED_IMAGE_SCHEME.length).split('.')[0];
  return embeddedImages.get(hash) ?? null;
}

// ─── Sheet / column detection ─────────────────────────────────

const SKIP_SHEETS = /^(index|services|notes|co\.?\s*details|quote|contents|terms|cover)$/i;
const DESC_RE = /descr/i;
const COST_RE = /vasp|dealer|cost|trade|net price|excl/i;
const RETAIL_RE = /retail|rrp|recommended/i;
const MODEL_RE = /sensor product code|model|part\s*(no|number)|\bsku\b/i;
const SUPPLIER_CODE_RE = /supplier code|product code|item code|code/i;
const IMAGE_RE = /^image|picture|photo/i;
const LENS_RE = /lens/i;
const STATUS_VALUE_RE = /availab|on request|call for|stock/i;

/** Friendly store categories for each supplier tab. Unknown tabs keep their own name. */
const SHEET_CATEGORY: Record<string, string> = {
  surveillance: 'CCTV & Surveillance',
  networking: 'Networking',
  audio: 'Audio',
  alarm: 'Alarm Systems',
  'intercom & ac': 'Intercom & Access Control',
  accessories: 'Security Accessories',
  'conduit& trunking': 'Conduit & Trunking',
  'conduit & trunking': 'Conduit & Trunking',
  'turnstile&boom': 'Turnstiles & Boom Gates',
  allbro: 'Cable & Accessories',
  virdi: 'Biometric Access Control',
};

const KNOWN_BRANDS = [
  'Hikvision', 'HiLook', 'Hiksemi', 'Ezviz', 'Virdi', 'Flow Systems', 'Allbro', 'Dahua', 'Uniview', 'Seagate',
  'Western Digital', 'WD', 'Ubiquiti', 'MikroTik', 'Dell', 'Intel', 'Paradox', 'IDS', 'DSC', 'Nemtek', 'Centurion',
  'Ajax', 'Optex', 'Bosch', 'Honeywell', 'Ruijie', 'Reyee', 'TP-Link', 'Cudy', 'Mecer', 'RCT', 'Ellies',
];

function norm(v: unknown): string {
  return v == null ? '' : String(v).replace(/\s+/g, ' ').trim();
}

/** "R1 308,43" → 1308.43; numbers pass through; "POA" → null. */
export function parseRand(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : null;
  let s = norm(v).replace(/^r\s*/i, '').replace(/\s/g, '');
  if (!s || /poa|tba|call/i.test(s)) return null;
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export type SupplierAvailability = 'A' | 'B' | 'C' | 'D';

/** Sensor-style stock code: A stock item, B limited, C low (confirm), D order on request. */
export function availabilityCode(status: string): SupplierAvailability | null {
  const s = status.toLowerCase().trim();
  if (!s) return null;
  if (/availability\s*a\b|^a\b|stock item/.test(s)) return 'A';
  if (/availability\s*b\b|^b\b|limited/.test(s)) return 'B';
  if (/availability\s*c\b|^c\b|low stock|account manager/.test(s)) return 'C';
  if (/availability\s*d\b|^d\b|on request|call for/.test(s)) return 'D';
  return null;
}

/** Reads the "Supplier stock: …" line the price-list import writes into Additional Info. */
export function supplierAvailabilityFromInfo(info: string | null | undefined): SupplierAvailability | null {
  const m = /^\s*supplier stock:\s*(.+)$/im.exec(info || '');
  return m ? availabilityCode(m[1]) : null;
}

/**
 * Stock codes → a sellable quantity. The number only lets the item be added to cart; the store shows
 * the availability label instead of a count for supplier items.
 */
export function stockFromStatus(status: string): number {
  switch (availabilityCode(status)) {
    case 'A': return 20;
    case 'B': return 10;
    case 'C': return 2;
    default: return 0; // D / call for availability: order on request
  }
}

function detectBrand(...texts: string[]): string {
  for (const text of texts) {
    const t = ` ${text.toLowerCase()} `;
    for (const b of KNOWN_BRANDS) {
      if (t.includes(` ${b.toLowerCase()} `) || t.startsWith(` ${b.toLowerCase()}`)) return b === 'WD' ? 'Western Digital' : b;
    }
  }
  return '';
}

type Columns = {
  headerRow: number;
  desc: number;
  cost: number;
  retail: number;
  model: number;
  supplierCode: number;
  image: number;
  lens: number;
  status: number;
};

function findColumns(rows: unknown[][]): Columns | null {
  for (let r = 0; r < Math.min(rows.length, 30); r++) {
    const cells = (rows[r] || []).map(norm);
    const desc = cells.findIndex((c) => DESC_RE.test(c));
    const cost = cells.findIndex((c) => COST_RE.test(c) && !RETAIL_RE.test(c));
    const retail = cells.findIndex((c) => RETAIL_RE.test(c));
    if (desc < 0 || (cost < 0 && retail < 0)) continue;
    const model = cells.findIndex((c) => MODEL_RE.test(c));
    const supplierCode = cells.findIndex((c, i) => i !== model && SUPPLIER_CODE_RE.test(c));
    const image = cells.findIndex((c) => IMAGE_RE.test(c));
    const lens = cells.findIndex((c) => LENS_RE.test(c));
    // The stock column has an odd header ("D: Order on request"); find it from the data.
    const priceCols = [desc, cost, retail].filter((i) => i >= 0);
    let status = -1;
    for (let rr = r + 1; rr < Math.min(rows.length, r + 60) && status < 0; rr++) {
      const row = rows[rr] || [];
      for (let c = Math.max(...priceCols) + 1; c < row.length; c++) {
        if (STATUS_VALUE_RE.test(norm(row[c]))) {
          status = c;
          break;
        }
      }
    }
    return { headerRow: r, desc, cost, retail, model, supplierCode, image, lens, status };
  }
  return null;
}

// ─── Embedded pictures (xlsx drawings) ────────────────────────

function zipText(cfb: any, path: string): string | null {
  const entry = xlsx.CFB.find(cfb, path.startsWith('/') ? path : `/${path}`) as any;
  if (!entry?.content) return null;
  return Buffer.from(entry.content).toString('utf8');
}

function zipBytes(cfb: any, path: string): Buffer | null {
  const entry = xlsx.CFB.find(cfb, path.startsWith('/') ? path : `/${path}`) as any;
  return entry?.content ? Buffer.from(entry.content) : null;
}

function resolvePath(baseDir: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const parts = baseDir.split('/').filter(Boolean);
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

function relsMap(xml: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!xml) return map;
  for (const m of xml.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = /Id="([^"]+)"/.exec(m[0])?.[1];
    const target = /Target="([^"]+)"/.exec(m[0])?.[1];
    if (id && target) map.set(id, target);
  }
  return map;
}

function decodeXml(s: string): string {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}

/** sheet name → (0-based row → image url) for pictures anchored in `imageCol`. */
function extractSheetImages(buffer: Buffer, wanted: Map<string, number>): Map<string, Map<number, string>> {
  const out = new Map<string, Map<number, string>>();
  let cfb: any;
  try {
    cfb = xlsx.CFB.read(buffer, { type: 'buffer' });
  } catch {
    return out;
  }
  const workbookXml = zipText(cfb, 'xl/workbook.xml');
  if (!workbookXml) return out;
  const wbRels = relsMap(zipText(cfb, 'xl/_rels/workbook.xml.rels'));

  for (const m of workbookXml.matchAll(/<sheet\b[^>]*>/g)) {
    const name = decodeXml(/name="([^"]+)"/.exec(m[0])?.[1] ?? '');
    const rid = /r:id="([^"]+)"/.exec(m[0])?.[1];
    const imageCol = wanted.get(name);
    if (imageCol == null || imageCol < 0 || !rid) continue;
    const sheetTarget = wbRels.get(rid);
    if (!sheetTarget) continue;
    const sheetPath = resolvePath('xl', sheetTarget);
    const sheetDir = sheetPath.slice(0, sheetPath.lastIndexOf('/'));
    const sheetFile = sheetPath.slice(sheetPath.lastIndexOf('/') + 1);
    const sheetRels = relsMap(zipText(cfb, `${sheetDir}/_rels/${sheetFile}.rels`));

    const rowImages = new Map<number, { url: string; area: number }>();
    for (const target of sheetRels.values()) {
      if (!/drawings\/drawing\d+\.xml$/.test(target)) continue;
      const drawingPath = resolvePath(sheetDir, target);
      const drawingDir = drawingPath.slice(0, drawingPath.lastIndexOf('/'));
      const drawingFile = drawingPath.slice(drawingPath.lastIndexOf('/') + 1);
      const drawingXml = zipText(cfb, drawingPath);
      if (!drawingXml) continue;
      const drawingRels = relsMap(zipText(cfb, `${drawingDir}/_rels/${drawingFile}.rels`));

      for (const a of drawingXml.matchAll(/<xdr:(?:twoCellAnchor|oneCellAnchor)\b[\s\S]*?<\/xdr:(?:twoCellAnchor|oneCellAnchor)>/g)) {
        const block = a[0];
        const from = /<xdr:from>\s*<xdr:col>(\d+)<\/xdr:col>[\s\S]*?<xdr:row>(\d+)<\/xdr:row>/.exec(block);
        const embed = /r:embed="([^"]+)"/.exec(block)?.[1];
        if (!from || !embed) continue;
        const col = Number(from[1]);
        const row = Number(from[2]);
        if (col !== imageCol) continue;
        const ext = /<a:ext cx="(\d+)" cy="(\d+)"/.exec(block);
        const area = ext ? Number(ext[1]) * Number(ext[2]) : 0;
        const mediaTarget = drawingRels.get(embed);
        if (!mediaTarget) continue;
        const prev = rowImages.get(row);
        if (prev && prev.area >= area) continue;
        const bytes = zipBytes(cfb, resolvePath(drawingDir, mediaTarget));
        if (!bytes || bytes.length < 200) continue;
        const fileExt = (mediaTarget.split('.').pop() || 'png').toLowerCase().replace('jpeg', 'jpg');
        if (!/^(png|jpg|gif|webp)$/.test(fileExt)) continue;
        rowImages.set(row, { url: cacheImage(bytes, fileExt), area });
      }
    }
    out.set(name, new Map([...rowImages.entries()].map(([r, v]) => [r, v.url])));
  }
  return out;
}

// ─── Public API ───────────────────────────────────────────────

// Kept to names the admin mapping UI auto-detects correctly. The supplier's RRP and stock code go into
// Additional Info so the RRP is never mistaken for our selling price (our markup + uplift applies).
const OUTPUT_KEYS = [
  'Name', 'Description', 'Category', 'Brand', 'Supplier', 'SKU', 'Cost Price', 'Stock', 'Image', 'Additional Info',
] as const;

/** True when the workbook is a print-style price list rather than a flat table. */
export function isPriceListWorkbook(workbook: xlsx.WorkBook): boolean {
  const first = workbook.Sheets[workbook.SheetNames[0]];
  if (first) {
    const header = (xlsx.utils.sheet_to_json(first, { header: 1, range: 0, defval: '' })[0] as unknown[]) || [];
    const cells = header.map(norm);
    const flat = cells.some((c) => /name|descr|title/i.test(c)) && cells.some((c) => /price|cost|retail|vasp/i.test(c));
    if (flat) return false;
  }
  return workbook.SheetNames.some((n) => {
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[n], { header: 1, defval: '' }) as unknown[][];
    const cols = findColumns(rows);
    return !!cols && cols.headerRow > 0;
  });
}

export function parsePriceListWorkbook(workbook: xlsx.WorkBook, buffer: Buffer): Record<string, string>[] {
  const sheets: { name: string; rows: unknown[][]; cols: Columns }[] = [];
  for (const name of workbook.SheetNames) {
    if (SKIP_SHEETS.test(name.trim())) continue;
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: '', raw: true }) as unknown[][];
    const cols = findColumns(rows);
    if (cols) sheets.push({ name, rows, cols });
  }

  const images = extractSheetImages(buffer, new Map(sheets.map((s) => [s.name, s.cols.image])));
  const isSensor = sheets.some((s) => norm((s.rows[s.cols.headerRow] || [])[s.cols.model]).toLowerCase().includes('sensor'));
  const out: Record<string, string>[] = [];

  for (const { name: sheetName, rows, cols } of sheets) {
    const sheetKey = sheetName.trim().toLowerCase();
    const category = SHEET_CATEGORY[sheetKey] || sheetName.trim();
    const sheetImages = images.get(sheetName);
    let headings: string[] = [];
    let lastWasHeading = false;

    for (let r = cols.headerRow + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const desc = norm(row[cols.desc]);
      const cost = cols.cost >= 0 ? parseRand(row[cols.cost]) : null;
      const retail = cols.retail >= 0 ? parseRand(row[cols.retail]) : null;
      const first = norm(row[0]);

      // Section heading: text in the first column, no description, no price.
      if (!desc && first && cost == null && retail == null) {
        headings = lastWasHeading ? [...headings, first].slice(-3) : [first];
        lastWasHeading = true;
        continue;
      }
      lastWasHeading = false;
      if (!desc) continue;
      const costPrice = cost ?? null;
      if (costPrice == null) continue; // POA / no dealer price: nothing to sell from

      const model = norm(row[cols.model >= 0 ? cols.model : cols.supplierCode]);
      const supplierCode = cols.supplierCode >= 0 ? norm(row[cols.supplierCode]) : '';
      const lens = cols.lens >= 0 ? norm(row[cols.lens]) : '';
      const status = cols.status >= 0 ? norm(row[cols.status]) : '';
      const range = headings.filter((h, i) => i === 0 || h !== headings[i - 1]).join(' › ');
      const name = desc.length > 180 ? `${desc.slice(0, 177).replace(/\s+\S*$/, '')}…` : desc;
      const details = [desc, lens && `Lens: ${lens}`].filter(Boolean).join('\n');
      const info = [
        range && `Range: ${range}`,
        supplierCode && supplierCode !== model && `Supplier code: ${supplierCode}`,
        status && `Supplier stock: ${status}`,
        retail != null && `Supplier RRP: R${retail.toFixed(2)}`,
      ].filter(Boolean).join('\n');

      const rec: Record<string, string> = {
        Name: name,
        Description: details,
        Category: category,
        // DS-/iDS- model codes are Hikvision even when the description doesn't say so.
        Brand: detectBrand(desc, ...headings, sheetName) || (/^i?ds-/i.test(model) ? 'Hikvision' : ''),
        Supplier: isSensor ? 'Sensor' : '',
        SKU: model,
        'Cost Price': costPrice.toFixed(2),
        Stock: String(stockFromStatus(status)),
        Image: sheetImages?.get(r) ?? '',
        'Additional Info': info,
      };
      // Same keys on every row so the mapping UI sees all columns.
      out.push(Object.fromEntries(OUTPUT_KEYS.map((k) => [k, rec[k] ?? ''])));
    }
  }
  return out;
}
