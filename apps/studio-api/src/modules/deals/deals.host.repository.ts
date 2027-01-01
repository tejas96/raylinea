import { randomUUID } from 'node:crypto';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { callbackRequest, type DbTransaction, dealCard, tenant } from '@raylinea/db/studio';
import { minorUnitsOfDecimal, roundPin } from '@raylinea/domain';
import type { Reader } from '@raylinea/server/auth/reader';
import type { TenantMoney } from '@raylinea/server/wire-parts';
import {
  attachDealHost,
  type DealEdit,
  type DealHost,
  type HeldDeal,
  type ReadyNotice,
} from '@raylinea/studio-server/deal';
import { and, desc, eq, gt, inArray, isNotNull } from 'drizzle-orm';
import { dealTables, namedOn } from './deals.rows.repository';

/** The product hears what happened once its news is built; until then nobody is told. */
const NOTHING_TO_SEND = async () => [];
const NOTHING_TO_WRITE = async () => {};

/**
 * The product's deal cards behind the studio's door. A deal is a row that the product sent and a person
 * may have changed here; there are no tasks, no history and no notices, as those are the product's.
 */
@Injectable()
export class CardDealHost implements DealHost, OnModuleInit {
  readonly tables = dealTables;
  readonly workedOn = NOTHING_TO_WRITE;
  readonly generated = NOTHING_TO_WRITE;
  readonly sent = NOTHING_TO_WRITE;
  readonly takenBack = NOTHING_TO_WRITE;
  readonly linkChanged = NOTHING_TO_WRITE;
  readonly paperFailed = NOTHING_TO_WRITE;
  readonly sendAfterSave = NOTHING_TO_WRITE;
  readonly opened = NOTHING_TO_SEND;
  readonly answered = NOTHING_TO_SEND;
  readonly designWaits = NOTHING_TO_SEND;

  onModuleInit(): void {
    attachDealHost(this);
  }

  /** A new customer is made in the product: the list starts a proposal on a deal that is here. */
  startsFromList: DealHost['startsFromList'] = () => true;

  hold: DealHost['hold'] = (tx, reader, dealId) => held(tx, reader.tenantId, dealId, reader);

  holdOfCompany: DealHost['holdOfCompany'] = (tx, tenantId, dealId) =>
    held(tx, tenantId, dealId, null);

  /** The product keeps the project. The studio knows the day and, where it was told, the version. */
  wonOf: DealHost['wonOf'] = async (tx, tenantId, dealId) => {
    const [row] = await tx
      .select({ proposalVersionId: dealCard.wonProposalVersionId })
      .from(dealCard)
      .where(and(itsCard(tenantId, dealId), eq(dealCard.state, 'won')));
    return row === undefined ? null : { ...row, project: null };
  };

  /** What to do next about a proposal is a task of the product's. */
  followUpOf: DealHost['followUpOf'] = async () => null;

  /** The studio cannot know that somebody called, so a call stays open until the moment it was due. */
  openAsks: DealHost['openAsks'] = async (tx, tenantId, askIds) => {
    if (askIds.length === 0) return new Set();
    const open = await tx
      .select({ askId: callbackRequest.taskId })
      .from(callbackRequest)
      .where(
        and(
          eq(callbackRequest.tenantId, tenantId),
          inArray(callbackRequest.taskId, [...askIds]),
          gt(callbackRequest.dueAt, new Date()),
        ),
      );
    return new Set(open.flatMap(({ askId }) => askId ?? []));
  };

  asked: DealHost['asked'] = async () => ({ askId: randomUUID(), send: [] });

  /** A second ask moves the open call, so it keeps that call's name. */
  callAsked: DealHost['callAsked'] = async (tx, { tenantId, id }, _call, { at }) => {
    const [open] = await tx
      .select({ askId: callbackRequest.taskId })
      .from(callbackRequest)
      .where(
        and(
          eq(callbackRequest.tenantId, tenantId),
          eq(callbackRequest.dealId, id),
          isNotNull(callbackRequest.taskId),
          gt(callbackRequest.dueAt, at),
        ),
      )
      .orderBy(desc(callbackRequest.requestedAt))
      .limit(1);
    return { askId: open?.askId ?? randomUUID(), send: [] };
  };

  save: DealHost['save'] = async (tx, { tenantId }, dealId, edit, money, { answersMove }) => {
    const set = columnsOfEdit(edit, money);
    if (Object.keys(set).length === 0) return;
    await tx.update(dealCard).set(set).where(itsCard(tenantId, dealId));
    // A moved place is answered by who was shown it, or by who puts the site on it. One that came while
    // the form was open still waits: the product tells it once.
    const answers = [answersMove, edit.sitePin].filter((place) => place != null).map(roundPin);
    for (const { latitude, longitude } of answers) {
      const waits = and(
        eq(dealCard.movedLatitude, latitude),
        eq(dealCard.movedLongitude, longitude),
      );
      await tx
        .update(dealCard)
        .set({ movedLatitude: null, movedLongitude: null })
        .where(and(itsCard(tenantId, dealId), waits));
    }
  };

  readyNotice: DealHost['readyNotice'] = async (): Promise<ReadyNotice> => ({ ready: true });
}

const itsCard = (tenantId: string, dealId: string) =>
  and(eq(dealCard.tenantId, tenantId), eq(dealCard.dealId, dealId));

/** The deal's card, locked. With a reader, only a deal that they may see. */
async function held(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
  reader: Reader | null,
): Promise<HeldDeal | null> {
  const narrow = reader !== null && reader.scope.kind !== 'all';
  const [row] = await tx
    .select({
      customerId: dealCard.customerId,
      ownerUserId: dealCard.ownerUserId,
      state: dealCard.state,
      timeZone: tenant.timezone,
    })
    .from(dealCard)
    .innerJoin(tenant, eq(tenant.id, dealCard.tenantId))
    .where(and(itsCard(tenantId, dealId), narrow ? namedOn(reader.actorId) : undefined))
    .for('no key update', { of: dealCard });
  if (row === undefined) return null;
  const { state, ...deal } = row;
  return { ...deal, tenantId, id: dealId, closed: state === 'closed', won: state === 'won' };
}

/** A fact that the edit leaves out is left as it stands; `null` clears it. */
function columnsOfEdit(edit: DealEdit, { minorUnitDigits }: TenantMoney) {
  const { segment, siteName, siteAddress, supplyPhase, sanctionedLoadKw, monthlyBill } = edit;
  const { utilityOperator, area, sitePin } = edit;
  const pin = sitePin == null ? null : roundPin(sitePin);
  const plain = { segment, siteName, siteAddress, supplyPhase, sanctionedLoadKw };
  return {
    ...Object.fromEntries(Object.entries(plain).filter(([, value]) => value !== undefined)),
    ...(utilityOperator !== undefined && { siteUtility: utilityOperator }),
    ...(monthlyBill !== undefined && {
      monthlyBillMinor:
        monthlyBill === null ? null : minorUnitsOfDecimal(monthlyBill, minorUnitDigits),
    }),
    ...(area !== undefined && {
      siteArea: area?.area ?? null,
      siteDistrict: area?.district ?? null,
    }),
    ...(sitePin !== undefined && {
      siteLatitude: pin?.latitude ?? null,
      siteLongitude: pin?.longitude ?? null,
    }),
  };
}
