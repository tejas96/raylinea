import type { ConnectionChange, Pin } from '@raylinea/contracts';
import type { lead } from '@raylinea/db';
import {
  boardFor,
  type CustomerType,
  giveTo,
  keepsTyped,
  outcomeOf,
  type RoofType,
  stageLike,
  UNKNOWN_SOURCE,
  workMomentAfter,
} from '@raylinea/domain';
import type { EventActor } from '../../common/auth/actor';
import type { CreationKey } from '../../common/creation-key';
import type { CompanyTx } from '../../common/db/company-db';
import { firstVersion } from '../../common/db/versions';
import { sightsOf } from '../../common/deal/lead-sight.repository';
import {
  addConnection,
  addCustomer,
  addSite,
  type CustomerRow,
  connectionsOf,
  sitesOf,
} from './customer.repository';
import { connectionColumns, siteColumns } from './customer.rules';
import type { LeadCompany } from './lead.company';
import { addLead, type LeadRow } from './lead.repository';
import {
  boardsOf,
  changeRules,
  lockRules,
  type StageRow,
  stagesOf,
} from './lead-set-up.repository';
import { areasOfCompany } from './territory.repository';

/** Somebody who wants a plant, as a form, a list or a message brings them. Only the name is sure. */
export interface LeadSeed {
  /** Somebody who is here already. */
  readonly customer?: CustomerRow;
  readonly name: string;
  readonly phone?: string | null;
  readonly phone2?: string | null;
  readonly email?: string | null;
  readonly type?: CustomerType | null;
  readonly language?: string | null;
  readonly address?: Readonly<Record<string, string>>;
  readonly pin?: Pin | null;
  readonly roofType?: RoofType | null;
  readonly connection?: ConnectionChange;
  readonly source?: string;
  /** `undefined`: by the rules of the company. */
  readonly ownerId?: string | null;
  /** Somebody of the company typed it: it is theirs, unless the rules give it to who sells. */
  readonly writerId?: string;
  readonly partnerId?: string | null;
  readonly stage?: StageRow;
  /** What else a list knows of it. */
  readonly more?: Partial<
    Pick<
      typeof lead.$inferInsert,
      | 'arrivedAt'
      | 'closedAt'
      | 'valueAmount'
      | 'sizeKwp'
      | 'pays'
      | 'lender'
      | 'lostReason'
      | 'own'
      | 'importId'
      | 'triedAt'
    >
  >;
  readonly key?: CreationKey | null;
}

export interface MadeLead {
  readonly lead: LeadRow;
  readonly customer: CustomerRow;
  /** The rules gave it to somebody. */
  readonly isGiven: boolean;
}

/** The one way by which a lead comes into being. The caller writes its event. */
export async function makeLead(
  tx: CompanyTx,
  actor: EventActor,
  company: LeadCompany,
  seed: LeadSeed,
): Promise<MadeLead> {
  const { companyId } = actor;
  const stamp = firstVersion(actor);
  const { person, place } = await placed(tx, company, seed, stamp);
  const stage = seed.stage ?? (await firstStage(tx, companyId, person.type));
  const owner = await ownerFor(tx, company, seed, place.address);
  const arrivedAt = seed.more?.arrivedAt ?? stamp.createdAt;
  const outcome = outcomeOf(stage);
  // Nobody waits for the first call of a lead that came closed or from an old list.
  const waits = outcome === 'open' && seed.more?.importId == null;
  const row = await addLead(tx, {
    tenantId: companyId,
    customerId: person.id,
    siteId: place.id,
    boardId: stage.boardId,
    stageId: stage.id,
    outcome,
    stageSince: arrivedAt,
    movesDone: [],
    ownerId: owner.id,
    partnerId: seed.partnerId ?? null,
    source: seed.source ?? UNKNOWN_SOURCE,
    own: {},
    ...seed.more,
    arrivedAt,
    answerDueAt: waits ? answerDue(company, +arrivedAt) : null,
    creationKey: seed.key?.key,
    creationFingerprint: seed.key?.fingerprint,
    ...stamp,
  });
  return { lead: row, customer: person, isGiven: owner.isGiven };
}

type Stamp = ReturnType<typeof firstVersion>;

/** The person and the house. Of somebody who is here already, the first house, unless another one is named. */
async function placed(tx: CompanyTx, company: LeadCompany, seed: LeadSeed, stamp: Stamp) {
  const { companyId } = company.self;
  const columns = siteColumns(company.pack, {
    address: seed.address ?? {},
    pin: seed.pin ?? null,
    roofType: seed.roofType ?? null,
  });
  const person = seed.customer ?? (await addPerson(tx, company, seed, columns.address, stamp));
  const isNamed = Object.keys(columns.address ?? {}).length > 0 || seed.pin != null;
  const [house] = seed.customer === undefined ? [] : await sitesOf(tx, companyId, [person.id]);
  const place =
    house !== undefined && !isNamed
      ? house
      : await addSite(tx, {
          tenantId: companyId,
          customerId: person.id,
          address: {},
          ...columns,
          ...stamp,
        });
  await addMeter(tx, companyId, place.id, { ...seed.connection }, stamp);
  return { person, place };
}

function addPerson(
  tx: CompanyTx,
  company: LeadCompany,
  { name, type = null, phone = null, phone2 = null, email = null, language }: LeadSeed,
  address: Readonly<Record<string, string>> | undefined,
  stamp: Stamp,
): Promise<CustomerRow> {
  return addCustomer(tx, {
    tenantId: company.self.companyId,
    name,
    type,
    phone,
    phone2,
    email,
    language: language ?? usualLanguage(company, address?.region),
    paperNames: {},
    ...stamp,
  });
}

/** The language that the company chose for new customers, or the one that people of the region write. */
const usualLanguage = ({ rules, pack }: LeadCompany, region: string | undefined): string | null =>
  rules.language ?? pack.address.languageByRegion[region ?? ''] ?? null;

/** When somebody must have tried to reach them, in the hours in which the company works. */
export const answerDue = ({ rules, hours, self }: LeadCompany, from: number): Date =>
  new Date(workMomentAfter(hours, self, from, rules.answerMinutes));

async function addMeter(
  tx: CompanyTx,
  companyId: string,
  siteId: string,
  sent: ConnectionChange,
  stamp: Stamp,
): Promise<void> {
  const columns = connectionColumns(sent);
  const isMain = (await connectionsOf(tx, companyId, [siteId])).length === 0;
  const isKnown = Object.values(columns).some((value) => value !== null && value !== undefined);
  // Each house has one from its first day, to write the use and the bill to.
  if (isMain || isKnown) {
    await addConnection(tx, { ...columns, tenantId: companyId, siteId, isMain, ...stamp });
  }
}

/** Where a lead of this type begins. */
export async function firstStage(
  tx: CompanyTx,
  companyId: string,
  type: CustomerType | null,
): Promise<StageRow> {
  const board = boardFor(await boardsOf(tx, companyId), type);
  const stages = board === undefined ? [] : await stagesOf(tx, companyId, board.id);
  const first = stageLike(stages, { meaning: 'new', phase: 'enquiry' });
  if (first === undefined) throw new Error('a company has no stage for a new lead');
  return first;
}

async function ownerFor(
  tx: CompanyTx,
  company: LeadCompany,
  { ownerId, writerId }: Pick<LeadSeed, 'ownerId' | 'writerId'>,
  address: Readonly<Record<string, string>>,
): Promise<{ readonly id: string | null; readonly isGiven: boolean }> {
  if (ownerId !== undefined) return { id: ownerId, isGiven: false };
  const { self } = company;
  const writer = { id: writerId ?? null, isGiven: false };
  if (!company.rules.givesOut) return writer;
  // Held, or two leads at one moment go to the same person.
  const rules = await lockRules(tx, self.companyId);
  const able = (await sightsOf(tx, self.companyId)).filter(({ isFromOutside }) => !isFromOutside);
  const areas = await areasOfCompany(tx, self.companyId);
  const typist = able.find(({ memberId }) => memberId === writerId);
  const isOn = company.rules.givesOut;
  if (typist !== undefined && keepsTyped(typist, { isOn, memberIds: rules.memberIds }, areas)) {
    return writer;
  }
  const given = giveTo(
    { isOn, memberIds: rules.memberIds, lastGivenTo: rules.lastGivenTo },
    areas,
    address,
    new Set(able.map(({ memberId }) => memberId)),
  );
  if (given === null) return writer;
  await changeRules(tx, self.companyId, { lastGivenTo: given.memberId });
  return { id: given.memberId, isGiven: true };
}
