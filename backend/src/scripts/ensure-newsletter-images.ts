/**
 * Backfill missing hero / feature / project images on templates and editable campaigns.
 * Does not change SENT/CANCELLED/FAILED campaign content.
 *
 * Run: npx ts-node --transpile-only src/scripts/ensure-newsletter-images.ts
 */
import 'dotenv/config';
import prisma from '../lib/prisma';
import type { EmailBlock } from '../modules/newsletter/newsletter.types';
import { ensureEmailBlockImages } from '../modules/newsletter/newsletter.images';
import { NEWSLETTER_TEMPLATE_DEFAULTS } from '../modules/newsletter/newsletter.templates.defaults';

async function main() {
  let templatesUpdated = 0;
  let campaignsUpdated = 0;

  // Prefer canonical default blocks (already image-complete) for known template slugs.
  for (const seed of NEWSLETTER_TEMPLATE_DEFAULTS) {
    const existing = await prisma.newsletterTemplate.findUnique({ where: { slug: seed.slug } });
    if (!existing) {
      await prisma.newsletterTemplate.create({
        data: {
          slug: seed.slug,
          name: seed.name,
          description: seed.description,
          title: seed.title,
          subject: seed.subject,
          previewText: seed.previewText,
          audience: seed.audience,
          blocks: seed.blocks as object,
        },
      });
      templatesUpdated++;
      console.log(`template_created=${seed.slug}`);
      continue;
    }

    const { blocks, changed } = ensureEmailBlockImages(existing.blocks as EmailBlock[]);
    // Also overlay missing images from seed block-by-block when types align
    const seeded = seed.blocks;
    const merged = blocks.map((block, i) => {
      const seedBlock = seeded[i];
      if (!seedBlock || seedBlock.type !== block.type) return block;
      if (block.type === 'hero' && seedBlock.type === 'hero') {
        return { ...block, imageUrl: block.imageUrl || seedBlock.imageUrl };
      }
      if (block.type === 'features' && seedBlock.type === 'features') {
        return {
          ...block,
          items: block.items.map((item, j) => ({
            ...item,
            imageUrl: item.imageUrl || seedBlock.items[j]?.imageUrl || item.imageUrl,
          })),
        };
      }
      if (block.type === 'project' && seedBlock.type === 'project') {
        return { ...block, imageUrl: block.imageUrl || seedBlock.imageUrl };
      }
      return block;
    });
    const final = ensureEmailBlockImages(merged);
    if (changed || final.changed || JSON.stringify(existing.blocks) !== JSON.stringify(final.blocks)) {
      await prisma.newsletterTemplate.update({
        where: { id: existing.id },
        data: { blocks: final.blocks as object },
      });
      templatesUpdated++;
      console.log(`template_updated=${seed.slug}`);
    } else {
      console.log(`template_ok=${seed.slug}`);
    }
  }

  // Any other templates not in defaults
  const allTemplates = await prisma.newsletterTemplate.findMany();
  for (const t of allTemplates) {
    if (NEWSLETTER_TEMPLATE_DEFAULTS.some((s) => s.slug === t.slug)) continue;
    const { blocks, changed } = ensureEmailBlockImages(t.blocks as EmailBlock[]);
    if (!changed) {
      console.log(`template_ok=${t.slug}`);
      continue;
    }
    await prisma.newsletterTemplate.update({
      where: { id: t.id },
      data: { blocks: blocks as object },
    });
    templatesUpdated++;
    console.log(`template_updated=${t.slug}`);
  }

  const editable = await prisma.newsletterCampaign.findMany({
    where: { status: { in: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SCHEDULED'] } },
    select: { id: true, title: true, status: true, blocks: true },
  });
  for (const c of editable) {
    const { blocks, changed } = ensureEmailBlockImages(c.blocks as EmailBlock[]);
    if (!changed) {
      console.log(`campaign_ok=${c.status}|${c.id}|${c.title}`);
      continue;
    }
    await prisma.newsletterCampaign.update({
      where: { id: c.id },
      data: { blocks: blocks as object },
    });
    campaignsUpdated++;
    console.log(`campaign_updated=${c.status}|${c.id}|${c.title}`);
  }

  console.log(`templates_updated=${templatesUpdated}`);
  console.log(`campaigns_updated=${campaignsUpdated}`);
  console.log('ENSURE_IMAGES_OK');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
