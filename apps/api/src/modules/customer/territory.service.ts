import { Inject, Injectable } from '@nestjs/common';
import type { NewTerritory, Territories } from '@raylinea/contracts';
import { AREAS_MAX, changesBetween, type Place } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { firstVersion, memberFaces, nextVersion, refuseStale } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { refuseNoTaker } from '../../common/work/work-taker';
import { refuseSameName } from './lead-set-up.rules';
import { noteSetUp } from './lead-set-up.service';
import {
  addTerritory,
  changeTerritory,
  countOpenIn,
  lockTerritory,
  membersOfTerritories,
  removeTerritory,
  setMembers,
  territoriesOf,
} from './territory.repository';

const placesSaid = (places: readonly Place[]) => places.map(({ value }) => value).join(', ');

/** The areas a company sells in. Each act answers with all of them: a lead leaves one and enters another. */
@Injectable()
export class TerritoryService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(CompanyDb) private readonly db: CompanyDb) {}

  list(actor: Actor): Promise<Territories> {
    return this.db.read(actor.companyId, (tx) => allOf(tx, actor.companyId));
  }

  create(actor: Actor, { name, places, memberIds }: NewTerritory): Promise<Territories> {
    const { companyId } = actor;
    return this.act(actor, async (tx) => {
      const rows = await territoriesOf(tx, companyId);
      if (rows.length >= AREAS_MAX) refuse('TOO_MANY', 'There is no room for one more area.');
      refuseSameName(rows, name);
      for (const id of memberIds) await refuseNoTaker(tx, companyId, id, 'lead');
      const { createdAt: _, ...version } = firstVersion(actor);
      const id = await addTerritory(tx, { tenantId: companyId, name, places, ...version });
      await setMembers(tx, companyId, id, memberIds);
      await noteSetUp(tx, actor, { what: 'territory', name });
    });
  }

  change(
    actor: Actor,
    id: string,
    { version, memberIds, ...sent }: Partial<NewTerritory> & { readonly version: number },
  ): Promise<Territories> {
    const { companyId } = actor;
    return this.act(actor, async (tx) => {
      const row = await lockTerritory(tx, companyId, id);
      await refuseStale(tx, companyId, row, version);
      if (sent.name !== undefined) {
        refuseSameName(await territoriesOf(tx, companyId), sent.name, id);
      }
      if (memberIds !== undefined) {
        const before = await membersOfTerritories(tx, companyId);
        const isNew = (memberId: string) =>
          !before.some((each) => each.territoryId === id && each.memberId === memberId);
        for (const each of memberIds.filter(isNew)) {
          await refuseNoTaker(tx, companyId, each, 'lead');
        }
        await setMembers(tx, companyId, id, memberIds);
      }
      await changeTerritory(tx, companyId, id, { ...sent, ...nextVersion(row, actor) });
      const next = { ...row, ...sent };
      await noteSetUp(tx, actor, {
        what: 'territory',
        name: next.name,
        changes: changesBetween(
          { name: row.name, places: placesSaid(row.places) },
          { name: next.name, places: placesSaid(next.places) },
        ),
      });
    });
  }

  remove(actor: Actor, id: string): Promise<Territories> {
    return this.act(actor, async (tx) => {
      const row = await lockTerritory(tx, actor.companyId, id);
      await removeTerritory(tx, actor.companyId, id);
      await noteSetUp(tx, actor, { what: 'territory', name: row.name, isGone: true });
    });
  }

  private act(actor: Actor, run: (tx: CompanyTx) => Promise<void>): Promise<Territories> {
    return this.db.write(actor.companyId, async (tx) => {
      await run(tx);
      return allOf(tx, actor.companyId);
    });
  }
}

async function allOf(tx: CompanyTx, companyId: string): Promise<Territories> {
  const rows = await territoriesOf(tx, companyId);
  const members = await membersOfTerritories(tx, companyId);
  const faces = await memberFaces(
    tx,
    companyId,
    members.map(({ memberId }) => memberId),
  );
  const items: Territories['items'] = [];
  for (const { id, name, places, version } of rows) {
    items.push({
      id,
      name,
      places: places.map((place) => ({ ...place })),
      members: members.flatMap(({ territoryId, memberId }) => {
        const face = faces.get(memberId);
        return territoryId === id && face !== undefined ? [face] : [];
      }),
      leads: await countOpenIn(tx, companyId, places),
      version,
    });
  }
  const all = await countOpenIn(tx, companyId, null);
  const everywhere = rows.flatMap(({ places }) => places);
  const inside = everywhere.length === 0 ? 0 : await countOpenIn(tx, companyId, everywhere);
  return { items, leadsOutside: all - inside };
}
