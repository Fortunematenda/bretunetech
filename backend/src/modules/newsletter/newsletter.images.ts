import type { EmailBlock } from './newsletter.types';

/** Public site assets suitable for email templates (frontend/public). */
export const NEWSLETTER_IMAGE = {
  camera: '/assets/hero/camera.png',
  networking: '/assets/hero/networking.png',
  combined: '/assets/hero/combined.png',
  installation: '/assets/hero/installation.png',
  inverter: '/assets/hero/inverter.png',
  logo: '/assets/logo/logo.png',
} as const;

/** Pick a thematic default image from free text. */
export function pickNewsletterImage(...parts: Array<string | undefined | null>): string {
  const hay = parts.filter(Boolean).join(' ').toLowerCase();
  if (/cctv|camera|security|nvr|surveillance/.test(hay)) return NEWSLETTER_IMAGE.camera;
  if (/wifi|wi-fi|wireless|network|router|switch|access.?point|failover|backup.?link/.test(hay)) {
    return NEWSLETTER_IMAGE.networking;
  }
  if (/cabl|cabinet|patch|install|service|on-site|on site/.test(hay)) return NEWSLETTER_IMAGE.installation;
  if (/power|solar|inverter|ups/.test(hay)) return NEWSLETTER_IMAGE.inverter;
  return NEWSLETTER_IMAGE.combined;
}

/**
 * Ensure every visual block has an image URL.
 * Preserves existing imageUrl values; only fills blanks.
 */
export function ensureEmailBlockImages(blocks: EmailBlock[]): { blocks: EmailBlock[]; changed: boolean } {
  let changed = false;
  const next = blocks.map((block) => {
    if (block.type === 'hero') {
      if (block.imageUrl?.trim()) return block;
      changed = true;
      return {
        ...block,
        imageUrl: pickNewsletterImage(block.headline, block.subhead),
      };
    }
    if (block.type === 'features') {
      const items = block.items.map((item) => {
        if (item.imageUrl?.trim()) return item;
        changed = true;
        return {
          ...item,
          imageUrl: pickNewsletterImage(item.title, item.text),
        };
      });
      return { ...block, items };
    }
    if (block.type === 'project') {
      if (block.imageUrl?.trim()) return block;
      changed = true;
      return {
        ...block,
        imageUrl: pickNewsletterImage(block.title, block.summary, 'installation'),
      };
    }
    return block;
  });
  return { blocks: next, changed };
}
