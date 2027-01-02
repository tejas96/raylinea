import { customer, lead, membership, role, site, territory, territoryMember } from '@raylinea/db';
import { isFromOutside, type LeadSight, type Place, permissionsOf } from '@raylinea/domain';
import { and, eq, exists, inArray, isNull, or, type SQL, sql } from 'drizzle-orm';
import type { Actor } from '../auth/actor';
import type { CompanyTx } from '../db/company-db';

/** Whose leads the actor sees, with the places of their areas. Read it once for each request. */
export interface Sight extends LeadSight {
  readonly companyId: string;
  /** `null` when no area narrows it. */
  readonly places: readonly Place[] | null;
}

const ADMIN = 'admin';

/** The places of each member who has an area. */
async function placesOfMembers(
  tx: CompanyTx,
  companyId: string,
  memberIds: readonly string[],
): Promise<ReadonlyMap<string, readonly Place[]>> {
  const rows = await tx
    .select({ memberId: territoryMember.memberId, places: territory.places })
    .from(territoryMember)
    .innerJoin(
      territory,
      and(
        eq(territory.tenantId, territoryMember.tenantId),
        eq(territory.id, territoryMember.territoryId),
      ),
    )
    .where(
      and(
        eq(territoryMember.tenantId, companyId),
        inArray(territoryMember.memberId, [...memberIds]),
      ),
    );
  const found = new Map<string, Place[]>();
  for (const { memberId, places } of rows) {
    found.set(memberId, [...(found.get(memberId) ?? []), ...places]);
  }
  return found;
}

export async function sightOf(tx: CompanyTx, actor: Actor): Promise<Sight> {
  const { companyId, memberId, rights, isOwner } = actor;
  const seesCompany = isOwner || actor.role.preset === ADMIN;
  const areas = seesCompany ? null : await placesOfMembers(tx, companyId, [memberId]);
  const places = areas?.get(memberId) ?? null;
  return {
    companyId,
    memberId,
    rights,
    seesCompany,
    isFromOutside: isFromOutside(actor.role.preset),
    hasArea: places !== null,
    places,
  };
}

/** The same for people of the team who are not here now: whom a note may name, whom a bell may tell. */
export async function sightsOf(
  tx: CompanyTx,
  companyId: string,
  memberIds?: readonly string[],
): Promise<readonly Sight[]> {
  const rows = await tx
    .select({
      id: membership.id,
      isOwner: membership.isOwner,
      rights: role.rights,
      hiddenPages: role.hiddenPages,
      preset: role.preset,
    })
    .from(membership)
    .innerJoin(role, and(eq(role.tenantId, membership.tenantId), eq(role.id, membership.roleId)))
    .where(
      and(
        eq(membership.tenantId, companyId),
        isNull(membership.offAt),
        memberIds === undefined ? undefined : inArray(membership.id, [...memberIds]),
      ),
    );
  const areas = await placesOfMembers(
    tx,
    companyId,
    rows.map(({ id }) => id),
  );
  return rows.flatMap(({ id, isOwner, preset, ...stored }) => {
    const { rights, hiddenPages } = permissionsOf(stored, isOwner);
    if (hiddenPages.has('leads')) return [];
    const seesCompany = isOwner || preset === ADMIN;
    const places = seesCompany ? null : (areas.get(id) ?? null);
    return [
      {
        companyId,
        memberId: id,
        rights,
        seesCompany,
        isFromOutside: isFromOutside(preset),
        hasArea: places !== null,
        places,
      },
    ];
  });
}

const part = (name: string) => sql`lower(${site.address} ->> ${name})`;
/** A list as the array that `any` takes: a plain one would be many parameters. */
const anyOf = (values: readonly string[]) =>
  sql`any(array[${sql.join(
    values.map((value) => sql`${value}`),
    sql`, `,
  )}]::text[])`;
const signs = (code: string) => code.replaceAll(/[\s-]/gu, '').toLowerCase();
const escaped = (text: string) => text.replaceAll(/[\\%_]/g, '\\$&');

/** The houses that stand in one of the places: the same rule as `areasOf`. */
export function isInPlaces(places: readonly Place[]): SQL {
  const of = (kind: Place['kind']) =>
    places.filter((place) => place.kind === kind).map(({ value }) => value.toLowerCase());
  const named = (['region', 'district', 'city'] as const)
    .filter((kind) => of(kind).length > 0)
    .map((kind) => sql`${part(kind)} = ${anyOf(of(kind))}`);
  const codes = of('postCode').map((code) => `${escaped(signs(code))}%`);
  const coded =
    codes.length === 0
      ? []
      : [sql`regexp_replace(${part('postCode')}, '[[:space:]-]', '', 'g') like ${anyOf(codes)}`];
  return or(...named, ...coded) ?? sql`false`;
}

const isInArea = (tx: CompanyTx, places: readonly Place[]) =>
  exists(
    tx
      .select({ one: sql`1` })
      .from(site)
      .where(and(eq(site.tenantId, lead.tenantId), eq(site.id, lead.siteId), isInPlaces(places))),
  );

/** The leads that somebody sees, the deleted among them: the same rule as `maySeeLead`. */
export function seenLeads(tx: CompanyTx, sight: Sight): SQL | undefined {
  const { companyId, memberId, rights, seesCompany, places } = sight;
  const own = or(
    eq(lead.ownerId, memberId),
    eq(lead.designerId, memberId),
    eq(lead.partnerId, memberId),
  );
  const isHere = eq(lead.tenantId, companyId);
  if (seesCompany) return isHere;
  const near = places === null ? undefined : isInArea(tx, places);
  if (rights.has('lead.seeAll')) return and(isHere, near === undefined ? undefined : or(own, near));
  return and(isHere, sight.isFromOutside ? own : or(own, and(isNull(lead.ownerId), near)));
}

/** A customer is seen by whoever sees one of their leads. */
export function seenCustomers(tx: CompanyTx, sight: Sight): SQL | undefined {
  const isHere = eq(customer.tenantId, sight.companyId);
  if (sight.seesCompany || (sight.rights.has('lead.seeAll') && sight.places === null))
    return isHere;
  const ofTheirs = tx
    .select({ one: sql`1` })
    .from(lead)
    .where(and(eq(lead.customerId, customer.id), seenLeads(tx, sight)));
  return and(isHere, exists(ofTheirs));
}
