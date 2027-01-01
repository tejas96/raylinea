import type { INestApplicationContext } from '@nestjs/common';
import { IN_PACK } from '@raylinea/domain';
import { MarketPackService, type PublishOutcome } from '@raylinea/server/market';
import type { PlatformPublishOutcome } from './catalog.admin.repository';
import { CatalogPlatformService } from './catalog.platform.service';
import indiaPlatformItems from './internal/in-platform-items.json';

/**
 * Publishes the typed India pack as its market's next revision: revision 1 on an empty market, the
 * next number when the literal differs from the stored row, nothing when it does not. A rate change is
 * this, not a deploy. Then the India platform catalog, idempotently: an item is written where new or
 * changed and left alone otherwise. Answers what it did, in lines for the one who ran it.
 */
export async function publishCountryRules(
  app: INestApplicationContext,
  now: Date,
): Promise<readonly string[]> {
  const pack = await app.get(MarketPackService).publish(IN_PACK, now.toISOString());
  const book = await app.get(CatalogPlatformService).publish(indiaPlatformItems, now.getTime());
  return [describe(pack), describeCatalog(book)];
}

function describe({ current, written }: PublishOutcome): string {
  if (written === null) {
    const revision = current === null ? 'none' : String(current.revision);
    return `IN_PACK: no difference from revision ${revision}; nothing written`;
  }
  const seeded = current === null ? ' (the seed)' : '';
  return `IN_PACK: published revision ${written.revision}${seeded} at ${written.publishedAt}`;
}

function describeCatalog({
  items,
  availabilities,
  certifications,
}: PlatformPublishOutcome): string {
  if (items + availabilities + certifications === 0) {
    return 'IN platform catalog: no difference; nothing written';
  }
  return `IN platform catalog: ${items} items, ${availabilities} market rows, ${certifications} certifications written`;
}
