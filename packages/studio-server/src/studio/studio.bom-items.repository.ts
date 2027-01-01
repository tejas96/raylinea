import { Inject, Injectable } from '@nestjs/common';
import {
  type BomItemsWire,
  type BomItemWrite,
  bomItemsSchema,
  bomOwnSchema,
} from '@raylinea/contracts';
import { bomItem, designDocument, type TenantPool } from '@raylinea/db/studio';
import { BOM_OWN_MAX, type BomOwn, ownItemKeyOf } from '@raylinea/domain';
import { memberAct, recordAuditEntry } from '@raylinea/server/audit';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, asc, count, desc, eq, gt, inArray, sql } from 'drizzle-orm';

/** How many of the designs saved last are asked for the items a person typed in them, and how many are offered. */
const DESIGNS_ASKED = 40;
const USED_MAX = 60;

/** The items of a design's list; one this release cannot read takes none of the others with it. */
const ownIn = (list: unknown): readonly BomOwn[] =>
  (Array.isArray(list) ? list : []).flatMap((own) => bomOwnSchema.safeParse(own).data ?? []);

/** The names a person typed, one of a name and a unit, in the order they come; an empty one is none. */
function usedOf(lists: readonly unknown[]): BomItemsWire['used'] {
  const used = new Map<string, BomItemsWire['used'][number]>();
  for (const own of lists.flatMap(ownIn)) {
    const name = own.name?.trim() ?? '';
    const key = ownItemKeyOf(own);
    if (name !== '' && !used.has(key)) used.set(key, { name, unit: own.unit, group: own.group });
  }
  return [...used.values()].slice(0, USED_MAX);
}

/**
 * The items a company gives every new design, and the ones its people typed before, on the runtime pool.
 * No money: any member reads them, and whoever draws designs changes them.
 */
@Injectable()
export class StudioBomItemsRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** What a new design starts with, the oldest first; its id there is the company's own. */
  every(tenantId: string): Promise<BomOwn[]> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const rows = await tx
        .select({ id: bomItem.id, item: bomItem.item })
        .from(bomItem)
        .where(eq(bomItem.tenantId, tenantId))
        .orderBy(asc(bomItem.id))
        .limit(BOM_OWN_MAX);
      return rows.map(({ id, item }) => bomOwnSchema.parse({ ...item, id }));
    });
  }

  async items(tenantId: string): Promise<BomItemsWire> {
    const every = await this.every(tenantId);
    const lists = await this.db.withTenantTransaction(tenantId, (tx) => {
      const mine = eq(designDocument.tenantId, tenantId);
      // Which ones first, then their lists: a whole drawing is opened for no other design.
      const newest = tx
        .select({ id: designDocument.designId })
        .from(designDocument)
        .where(and(mine, gt(designDocument.version, 0)))
        .orderBy(desc(designDocument.savedAt))
        .limit(DESIGNS_ASKED);
      return tx
        .select({ own: sql<unknown>`${designDocument.body} #> '{bom,own}'` })
        .from(designDocument)
        .where(and(mine, inArray(designDocument.designId, newest)))
        .orderBy(desc(designDocument.savedAt));
    });
    return bomItemsSchema.parse({ every, used: usedOf(lists.map(({ own }) => own)) });
  }

  /**
   * Every new design has the item from now on, or no longer; `full` where a design cannot hold one more. A
   * design that is drawn in keeps its own.
   */
  set(tenantId: string, { item, every }: BomItemWrite, act: Act): Promise<'done' | 'full'> {
    const thing = ownItemKeyOf(item);
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`bom-item:${tenantId}`}))`);
      const own = and(eq(bomItem.tenantId, tenantId), eq(bomItem.thing, thing));
      if (!every) {
        const [gone] = await tx.delete(bomItem).where(own).returning({ id: bomItem.id });
        if (gone === undefined) return 'done';
        const subject = { kind: 'bom_item', ref: gone.id } as const;
        await recordAuditEntry(tx, memberAct('bom.item_removed', tenantId, subject, act));
        return 'done';
      }
      const [{ n, has } = { n: 0, has: false }] = await tx
        .select({
          n: count(),
          has: sql<boolean>`coalesce(bool_or(${bomItem.thing} = ${thing}), false)`,
        })
        .from(bomItem)
        .where(eq(bomItem.tenantId, tenantId));
      if (n >= BOM_OWN_MAX && !has) return 'full';
      const set = { item, updatedAt: new Date(act.now), updatedBy: act.actorUserId };
      const [kept] = await tx
        .insert(bomItem)
        .values({ tenantId, thing, ...set })
        .onConflictDoUpdate({
          target: [bomItem.tenantId, bomItem.thing],
          set,
          // The same item given again changes nothing.
          setWhere: sql`${bomItem.item} is distinct from excluded.item`,
        })
        .returning({ id: bomItem.id });
      if (kept === undefined) return 'done';
      const subject = { kind: 'bom_item', ref: kept.id } as const;
      await recordAuditEntry(tx, memberAct('bom.item_saved', tenantId, subject, act));
      return 'done';
    });
  }
}
