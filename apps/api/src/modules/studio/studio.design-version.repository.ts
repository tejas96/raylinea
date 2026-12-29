import { createHash } from 'node:crypto';
import {
  DESIGN_VERSION_SHAPE,
  type DesignCount,
  type DesignVersionFacts,
  designVersionFactsSchema,
  type SiteWeatherWire,
  studioDocumentSchema,
} from '@raylinea/contracts';
import { type DbTransaction, design, designDocument, designVersion } from '@raylinea/db';
import { canonicalJson, type RoofFacts, type SiteSeen, sameSiteSeen } from '@raylinea/domain';
import { type DrawnDesign, designJobOf, drawnOf, drawnText } from '@raylinea/domain/server';
import { and, eq, max } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import { nextNumber } from '../../common/db/tenant-counter.repository';
import { lockLeadOfCompany } from '../crm/crm.public';
import { leadIdOfDesign } from './studio.design-read.repository';
import { documentRowOf } from './studio.document.repository';
import { siteSeenNowOf } from './studio.repository';

/** The design a version is asked of, and what is known of it before its rows are locked. */
export interface VersionAsk {
  readonly designId: string;
  /** The save the count is of. */
  readonly saved: number;
  /** The site the count is for, as its reader saw it; `undefined`: an older page did not say. */
  readonly seenSite: SiteSeen | undefined;
  readonly count: DesignCount;
  readonly weather: SiteWeatherWire;
  readonly packVersion: string;
  readonly roofs: RoofFacts;
}

export interface FrozenVersion {
  readonly id: string;
  readonly number: number;
  /** The company's number for the design, as it is read. */
  readonly job: string;
}

/**
 * The version of a design as it stands, inside the write that needs it: the one it has already where nothing of
 * it changed, else its next. `null`: the design or its site was saved since it was counted, so the count is not
 * its own.
 *
 * It asks nobody's right: its caller did. It locks the design's lead, then its drawing, as every write of a
 * design does, so two papers at once get one version, and the drawing, the site and the number are of one moment.
 */
export async function versionIn(
  tx: DbTransaction,
  tenantId: string,
  { designId, saved, seenSite, roofs, ...known }: VersionAsk,
  act: Act,
): Promise<FrozenVersion | null> {
  const leadId = await leadIdOfDesign(tx, tenantId, designId);
  if (leadId === null || (await lockLeadOfCompany(tx, tenantId, leadId)) === null) return null;
  const row = await documentRowOf(tx, tenantId, designId, true);
  const site = await siteSeenNowOf(tx, tenantId, designId);
  if (row === null || site === null || saved < 1 || row.version !== saved) return null;
  if (seenSite !== undefined && !sameSiteSeen(seenSite, site)) return null;
  const drawn = drawnOf(studioDocumentSchema.parse(row.body), roofs);
  const contentHash = hashOf(drawn, site, known.count);
  const kept = await versionOf(tx, tenantId, designId, contentHash);
  if (kept !== null) return kept;
  const number = (await lastNumber(tx, tenantId, designId)) + 1;
  const facts: DesignVersionFacts = { shape: DESIGN_VERSION_SHAPE, site, ...known };
  const [made] = await tx
    .insert(designVersion)
    .values({
      ...{ tenantId, designId, number, savedVersion: saved, body: row.body, facts, contentHash },
      ...{ createdAt: new Date(act.now), createdBy: act.actorUserId },
    })
    .returning({ id: designVersion.id });
  if (made === undefined) throw new Error('the design version insert returned no row');
  return { id: made.id, number, job: designJobOf(await jobOf(tx, tenantId, designId)) };
}

/**
 * What makes a version another one: what is built, where, what it takes, its year in kWh and its yearly fall.
 * What a person said of the BOM and of the losses is part of what is built. Not the split of that year into
 * months, nor how it came to be, though a copy kept before either was known is not the whole one. Not the
 * weather: outside sources answer late and are asked again, while the code's wind and earthquake zone come from
 * our own tables with the first copy.
 */
function hashOf(
  drawn: DrawnDesign,
  site: DesignVersionFacts['site'],
  { energy, ...count }: DesignCount,
): string {
  // Said only where it is known: the versions of before it keep what they are told apart by.
  const fall = energy?.yearlyFallPercent ?? null;
  const year = energy && {
    ...{ kwh: energy.kwh, byMonth: energy.months !== null },
    ...(fall === null ? {} : { fall }),
    ...(energy.losses === undefined ? {} : { byLoss: true }),
  };
  const built = drawnText({ drawn, count: { ...count, year } });
  return createHash('sha256')
    .update(`${DESIGN_VERSION_SHAPE}\n${placeText(site)}\n${built}`)
    .digest('hex');
}

/**
 * Where a design is built, as text: a name or an address put right builds nothing else. The pin is told apart to
 * the last digit it is kept with, where a drawing is told by the centimetre.
 */
export const placeText = ({
  name: _name,
  address: _address,
  ...builtAt
}: DesignVersionFacts['site']): string => canonicalJson(builtAt);

/** The save and the site of a version, beside those of its design now. */
export interface VersionAndNow {
  readonly designId: string;
  /** The save the version is of, and the last one. */
  readonly saved: number;
  readonly savedNow: number;
  readonly site: DesignVersionFacts['site'];
  readonly siteNow: DesignVersionFacts['site'];
}

/** `null`: the company has no such version. */
export async function versionAndNow(
  tx: DbTransaction,
  tenantId: string,
  versionId: string,
): Promise<VersionAndNow | null> {
  const [kept] = await tx
    .select({
      designId: designVersion.designId,
      saved: designVersion.savedVersion,
      facts: designVersion.facts,
      savedNow: designDocument.version,
    })
    .from(designVersion)
    .innerJoin(
      designDocument,
      and(
        eq(designDocument.designId, designVersion.designId),
        eq(designDocument.tenantId, designVersion.tenantId),
      ),
    )
    .where(and(eq(designVersion.tenantId, tenantId), eq(designVersion.id, versionId)));
  const siteNow = kept && (await siteSeenNowOf(tx, tenantId, kept.designId));
  if (kept === undefined || siteNow == null) return null;
  const { facts, ...saves } = kept;
  return { ...saves, site: designVersionFactsSchema.parse(facts).site, siteNow };
}

/** Whether a version has the drawing that is saved now: put back by hand or by an undo, it is the same again. */
export async function drawnSame(
  tx: DbTransaction,
  tenantId: string,
  versionId: string,
  roofs: RoofFacts,
): Promise<boolean> {
  const [both] = await tx
    .select({ kept: designVersion.body, now: designDocument.body })
    .from(designVersion)
    .innerJoin(
      designDocument,
      and(
        eq(designDocument.designId, designVersion.designId),
        eq(designDocument.tenantId, designVersion.tenantId),
      ),
    )
    .where(and(eq(designVersion.tenantId, tenantId), eq(designVersion.id, versionId)));
  if (both === undefined) return false;
  const textOf = (body: unknown) => drawnText(drawnOf(studioDocumentSchema.parse(body), roofs));
  return textOf(both.kept) === textOf(both.now);
}

/** The version of a design that holds this very content. */
async function versionOf(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
  contentHash: string,
): Promise<FrozenVersion | null> {
  const [kept] = await tx
    .select({ id: designVersion.id, number: designVersion.number })
    .from(designVersion)
    .where(
      and(
        eq(designVersion.tenantId, tenantId),
        eq(designVersion.designId, designId),
        eq(designVersion.contentHash, contentHash),
      ),
    );
  if (kept === undefined) return null;
  return { ...kept, job: designJobOf(await jobOf(tx, tenantId, designId)) };
}

async function lastNumber(tx: DbTransaction, tenantId: string, designId: string): Promise<number> {
  const [last] = await tx
    .select({ number: max(designVersion.number) })
    .from(designVersion)
    .where(and(eq(designVersion.tenantId, tenantId), eq(designVersion.designId, designId)));
  return last?.number ?? 0;
}

/** The design's place in the company's series: the one it has, else the next, which it then keeps. */
async function jobOf(tx: DbTransaction, tenantId: string, designId: string): Promise<number> {
  const mine = and(eq(design.tenantId, tenantId), eq(design.id, designId));
  const [row] = await tx.select({ job: design.jobNumber }).from(design).where(mine);
  if (row === undefined) throw new Error('a design with a version is not there');
  if (row.job !== null) return row.job;
  const job = await nextNumber(tx, tenantId, 'design');
  await tx.update(design).set({ jobNumber: job }).where(mine);
  return job;
}
