import { Inject, Injectable } from '@nestjs/common';
import type { DesignProposalWrite } from '@raylinea/contracts';
import { type DbTransaction, proposal, type TenantPool } from '@raylinea/db/studio';
import {
  type FormatPack,
  type HouseWanted,
  type MinorUnits,
  NOTHING_WANTED,
  type ProposalDealFacts,
  type ProposalDesign,
  type ProposalFieldSet,
  sameContent,
} from '@raylinea/domain';
import {
  type DesignFill,
  type DesignTaken,
  designTaken,
  fieldSetEnvelopeOf,
  filledFromDesign,
  minorUnitsToDecimal,
  proposalDesignEnvelopeOf,
  replacesAnything,
  type Stands,
  type TypedStays,
  typedStays,
} from '@raylinea/domain/server';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq } from 'drizzle-orm';
import { type DealRef, dealHost, dealOfReader } from '../deal/deal.public';
import { type DraftSeedFacts, insertDraft, seedFactsOf } from './proposals.draft-writes.repository';
import { dealOf, type ProposalRecord } from './proposals.facts.repository';
import { houseWantedOf } from './proposals.house.repository';
import { askedFor, type DesignsStand, standOfDesign } from './proposals.of-design.repository';

/** A version of a design as its proposal names it. */
export interface MadeVersion {
  readonly id: string;
  readonly number: number;
}

export interface FromDesignAsk {
  readonly dealId: string;
  readonly designId: string;
  readonly act: DesignProposalWrite['act'];
  /** The design's version, frozen inside this write; `null`: it was saved since it was counted. */
  readonly version: (tx: DbTransaction) => Promise<MadeVersion | null>;
}

/** What the write needs worked out: the company's own seed, the design's fill, and the server's figures. */
export interface FromDesignFill {
  readonly seed: ProposalFieldSet;
  readonly formats: FormatPack;
  readonly fillOf: (version: number) => DesignFill;
  readonly payableOf: (stands: Stands, deal: ProposalDealFacts) => MinorUnits | null;
}

export type FromDesignOutcome =
  | {
      readonly outcome: 'opened' | 'taken';
      readonly proposalId: string;
      /** What no device gave yet to the version it stands on. */
      readonly wanted: HouseWanted;
    }
  | {
      readonly outcome: 'asks';
      readonly proposalId: string;
      readonly revision: number;
      /** What it stood on; `null` for no design. */
      readonly from: { readonly ordinal: number; readonly same: boolean } | null;
      readonly before: DesignTaken;
      readonly after: DesignTaken;
      readonly stays: TypedStays;
      readonly design: ProposalDesign;
    }
  /** `design-moved`: saved since it was counted. `stale`: the proposal was changed since it was compared. */
  | { readonly outcome: 'not-found' | 'closed' | 'design-moved' | 'stale' };

/**
 * A proposal made from a design, opened, or filled again from it. One transaction holds the deal, then the
 * proposal, then the drawing, and every write of the two holds the deal first: pressed twice, or by two people at
 * once, it is one proposal, and it stands on the design as it is saved at that moment.
 */
@Injectable()
export class ProposalsFromDesignRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** What a new draft of a deal is seeded for; `null` when the deal is not the reader's to see. */
  seedFacts(reader: Reader, dealId: string): Promise<DraftSeedFacts | null> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) =>
      (await dealOfReader(tx, reader, dealId)) === null ? null : seedFactsOf(tx, tenantId, dealId),
    );
  }

  /** The proposal a design has, for its own screen; `null` when the deal is not the reader's to see. */
  standOf(reader: Reader, dealId: string, designId: string): Promise<DesignsStand | null> {
    return this.db.withTenantTransaction(reader.tenantId, (tx) =>
      standOfDesign(tx, reader, dealId, designId),
    );
  }

  make(
    reader: Reader,
    ask: FromDesignAsk,
    fill: FromDesignFill,
    act: Act,
  ): Promise<FromDesignOutcome> {
    return this.db.withTenantTransaction(reader.tenantId, (tx) =>
      makeIn(tx, reader, ask, fill, act),
    );
  }
}

async function makeIn(
  tx: DbTransaction,
  reader: Reader,
  { dealId, designId, act: ask, version: versionOf }: FromDesignAsk,
  fill: FromDesignFill,
  act: Act,
): Promise<FromDesignOutcome> {
  const { tenantId } = reader;
  const held = await dealHost().hold(tx, reader, dealId);
  if (held === null) return { outcome: 'not-found' };
  if (held.closed) return { outcome: 'closed' };
  const asked = await askedFor(tx, reader, { dealId, designId, ask });
  if (asked.is === 'none') return { outcome: 'not-found' };
  if (asked.is === 'open') {
    return { outcome: 'opened', proposalId: asked.proposalId, wanted: NOTHING_WANTED };
  }
  const stored = asked.is === 'fill' ? asked.stored : null;
  if (ask.do === 'take' && stored?.revision !== ask.revision) return { outcome: 'stale' };
  const version = await versionOf(tx);
  if (version === null) return { outcome: 'design-moved' };
  const writing = { held, stored, version, filling: fill.fillOf(version.number) };
  const answer = stored && answeredFirst({ ...writing, stored }, ask);
  if (answer?.outcome === 'asks') return answer;
  const proposalId = answer?.proposalId ?? (await write(tx, writing, fill, act));
  const wanted = await houseWantedOf(tx, tenantId, version.id);
  return { outcome: ask.do === 'open' ? 'opened' : 'taken', proposalId, wanted };
}

/** What writes nothing: it opens as it is, or the person says first; `null`: it is filled. */
function answeredFirst(
  { stored, version, filling }: Writing & { readonly stored: ProposalRecord },
  ask: FromDesignAsk['act'],
): { readonly outcome: 'opened'; readonly proposalId: string } | ReturnType<typeof askedFirst> {
  if (ask.do === 'take') {
    const now = askedFirst(stored, filling);
    return now === null || sawPricesOf(now.after, ask, filling) ? null : now;
  }
  // Nothing new comes from the design: what a person changed since they took it is their own.
  const opened = { outcome: 'opened', proposalId: stored.id } as const;
  const unmoved = ask.do === 'open' && stored.designVersionId === version.id;
  if (unmoved && sameContent(stored.design, filling.design)) return opened;
  const asks = askedFirst(stored, filling);
  // The same year may be better accounted for since: nobody gives up what they typed for that alone.
  const sameYear = sameContent(unaccounted(stored.design), unaccounted(filling.design));
  return asks !== null && unmoved && sameYear ? opened : asks;
}

const unaccounted = (design: ProposalDesign | null) => design && { ...design, losses: null };

/** Whether the prices are the ones the person took: a rate or the margin may have changed since they looked. */
function sawPricesOf(
  { price, batteryPrice }: DesignTaken,
  seen: Extract<FromDesignAsk['act'], { do: 'take' }>,
  { minorUnitDigits }: DesignFill,
): boolean {
  const text = (amount: MinorUnits | null) =>
    amount === null ? null : minorUnitsToDecimal(amount, minorUnitDigits);
  return text(price) === seen.price && text(batteryPrice) === seen.batteryPrice;
}

/** What a person sees before anything of their proposal gives way; `null`: nothing does. */
function askedFirst(
  { id: proposalId, revision, fieldSet: fields, design: was }: ProposalRecord,
  filling: DesignFill,
): Extract<FromDesignOutcome, { outcome: 'asks' }> | null {
  const stands: Stands = { fields, design: was };
  const { design } = filling;
  const before = designTaken(stands);
  const after = designTaken({ fields: filledFromDesign(stands, filling), design });
  if (!replacesAnything(was, before, after)) return null;
  return {
    ...{ outcome: 'asks', proposalId, revision, before, after, design },
    from: was && { ordinal: was.ordinal, same: was.designId === design.designId },
    stays: typedStays(stands, filling),
  };
}

interface Writing {
  readonly held: DealRef;
  /** `null`: a new one. */
  readonly stored: ProposalRecord | null;
  readonly version: MadeVersion;
  readonly filling: DesignFill;
}

/** The proposal as the design fills it, by its id; one that has all of it already is not written again. */
async function write(
  tx: DbTransaction,
  { held, stored, version, filling }: Writing,
  { seed, formats, payableOf }: Omit<FromDesignFill, 'fillOf'>,
  act: Act,
): Promise<string> {
  const { tenantId, id: dealId } = held;
  const { design } = filling;
  const stands: Stands = {
    fields: stored?.fieldSet ?? seed,
    design: stored?.design ?? null,
  };
  const fields = filledFromDesign(stands, filling);
  const { deal } = await dealOf(tx, tenantId, dealId, formats);
  const payable = payableOf({ fields, design }, deal);
  if (stored === null) {
    const begin = {
      ...{ quickMode: true, fieldSet: fields, duplicatedFrom: null, payable },
      from: { design, versionId: version.id },
    };
    const proposalId = await insertDraft(tx, { tenantId, dealId }, begin, null, act);
    await dealHost().workedOn(tx, held);
    return proposalId;
  }
  const same = sameContent(fields, stored.fieldSet) && sameContent(design, stored.design);
  if (same && stored.designVersionId === version.id) return stored.id;
  await tx
    .update(proposal)
    .set({
      fieldSet: fieldSetEnvelopeOf(fields),
      design: proposalDesignEnvelopeOf(design),
      designVersionId: version.id,
      revision: stored.revision + 1,
      payableMinor: payable,
      updatedAt: new Date(act.now),
      updatedBy: act.actorUserId,
    })
    .where(and(eq(proposal.tenantId, tenantId), eq(proposal.id, stored.id)));
  await dealHost().workedOn(tx, held);
  return stored.id;
}
