import type { LeadFields, Task } from '@raylinea/contracts';
import type {
  Coordinate,
  DealStanding,
  DeviceClass,
  ProposalAnswer,
  Rights,
  ShareChannel,
} from '@raylinea/domain';
import type { Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import type { TenantMoney } from '@raylinea/server/wire-parts';
import type { DealTables, Tx } from './deal.rows.repository';

/*
 * The one door between the studio side (designs, proposals, the customer's link) and the product
 * around it, its host. The studio side reads, holds and changes a deal through it and tells what
 * happened in facts; the host alone keeps the deal, and writes its own tasks, history and notices.
 *
 * Each call with a `tx` runs in the caller's transaction: what the host writes commits with the act
 * that caused it, or not at all.
 */

/** A deal as a write names it. */
export interface DealRef {
  readonly tenantId: string;
  readonly id: string;
  readonly customerId: string;
}

/** A deal held until the transaction ends: the FIRST lock a write takes, before its own rows. */
export interface HeldDeal extends DealRef, DealStanding {
  readonly ownerUserId: string | null;
  /** The IANA zone that the company's calling hours read. */
  readonly timeZone: string;
}

/** What a person may change of a deal from the studio side; the bill in the currency's own digits. */
export type DealEdit = Partial<
  Pick<
    LeadFields,
    | 'segment'
    | 'monthlyBill'
    | 'siteAddress'
    | 'area'
    | 'sanctionedLoadKw'
    | 'supplyPhase'
    | 'siteName'
    | 'sitePin'
    | 'utilityOperator'
  >
>;

/** A proposal's version as the host names it. */
export interface VersionRef {
  readonly proposalId: string;
  readonly number: string;
  readonly version: number;
}

/** The link an act of the customer came by, and who it was made for. */
export interface LinkVia {
  readonly linkLabel: string;
  readonly contactName: string | null;
}

/** A customer's act on their link, with the person of the company that it goes to. */
export interface CustomerNews {
  readonly via: LinkVia;
  /** `null` where the company has no active member left to name. */
  readonly toUserId: string | null;
  readonly notice: ReadyNotice;
  readonly at: Date;
}

/** An act as the device sent it: who, when the server applied it, and when they did it. */
export interface PersonsAct extends Act {
  readonly capturedAt: Date;
  /** The moved place that the person was shown and answered: a host that asks about one asks no more. */
  readonly answersMove?: Coordinate | undefined;
}

/** What a notice says, in facts: the host has the words. */
export type NoticeFacts =
  | { readonly of: 'opened' | 'declined'; readonly customer: string; readonly number: string }
  | {
      readonly of: 'accepted';
      readonly customer: string;
      readonly number: string;
      readonly via: LinkVia;
    }
  | {
      readonly of: 'change_asked';
      readonly customer: string;
      readonly number: string;
      readonly words: string;
    }
  | { readonly of: 'question'; readonly customer: string; readonly text: string }
  | { readonly of: 'call'; readonly customer: string }
  | {
      readonly of: 'sign_asked';
      readonly design: NamedDesign;
      readonly asker: string;
      readonly note: string | null;
    }
  | {
      readonly of: 'design_returned';
      readonly design: NamedDesign;
      readonly engineer: string;
      readonly note: string;
    }
  | { readonly of: 'paper_failed'; readonly number: string; readonly version: number };

export interface NamedDesign {
  readonly customer: string | null;
  readonly number: number;
}

/**
 * A notice made ready before its act takes a lock, so that nothing is loaded while rows are held.
 * Only the host that made it reads what is in it.
 */
export interface ReadyNotice {
  readonly ready: true;
}

/** What the host still sends once the act is saved (`sendAfterSave`). */
export type ToSend = readonly string[];

/** A won deal as a proposal reads it. */
export interface WonDeal {
  /** The version it was won with, where the host was told. */
  readonly proposalVersionId: string | null;
  /** The project it became; `null` where the host keeps no projects. */
  readonly project: { readonly id: string; readonly number: number } | null;
}

/** An act that the host keeps open until somebody answers it. */
export interface AskTaken {
  /** What the host calls it, for `openAsks`; `null` where nobody is there to take it. */
  readonly askId: string | null;
  readonly send: ToSend;
}

export interface DealHost {
  /** Where its deals and contacts are, for the queries that join them. */
  readonly tables: DealTables;

  /** Whether *New proposal* on the list is for this person: where it makes a deal first, they must be able to. */
  startsFromList(rights: Rights): boolean;

  /** The deal, held, where the reader may see it; `null` answers 404. */
  hold(tx: Tx, reader: Reader, dealId: string): Promise<HeldDeal | null>;
  /** The deal of this company, held, whoever may see it: the act's right is not the reader's reach. */
  holdOfCompany(tx: Tx, tenantId: string, dealId: string): Promise<HeldDeal | null>;
  /** What the deal was won with; `null` until it is won. */
  wonOf(tx: Tx, tenantId: string, dealId: string): Promise<WonDeal | null>;
  /** What somebody has to do next about the deal's proposal. */
  followUpOf(tx: Tx, tenantId: string, dealId: string): Promise<Task | null>;
  /** Which of these asks of a customer nobody has answered yet. */
  openAsks(tx: Tx, tenantId: string, askIds: readonly string[]): Promise<ReadonlySet<string>>;

  /** Saves what changed of a deal that the caller holds. */
  save(
    tx: Tx,
    reader: Reader,
    dealId: string,
    edit: DealEdit,
    money: TenantMoney,
    by: PersonsAct,
  ): Promise<void>;

  /** Work on the deal that has no news of its own: a draft or a design was made or changed. */
  workedOn(tx: Tx, deal: DealRef): Promise<void>;
  /** A version was made; `payable` in the currency's own digits. */
  generated(
    tx: Tx,
    deal: DealRef,
    made: VersionRef & { readonly payable: string },
    by: PersonsAct,
  ): Promise<void>;
  /** A version went out to the customer; `followUpAt` is `null` where nobody waits for an answer. */
  sent(
    tx: Tx,
    deal: DealRef,
    version: Omit<VersionRef, 'number'> & {
      readonly number: string | null;
      readonly channel: ShareChannel;
      readonly followUpAt: Date | null;
    },
    by: PersonsAct,
  ): Promise<void>;
  /** A person took a proposal back; `lastOne`: the customer now holds none of this deal. */
  takenBack(
    tx: Tx,
    deal: DealRef,
    proposal: {
      readonly proposalId: string;
      readonly number: string | null;
      readonly lastOne: boolean;
    },
    by: PersonsAct,
  ): Promise<void>;
  linkChanged(
    tx: Tx,
    deal: DealRef,
    link: {
      readonly linkId: string;
      readonly label: string;
      readonly change: 'minted' | 'reminted' | 'relabelled' | 'revoked';
    },
    by: { readonly userId: string; readonly at: Date },
  ): Promise<void>;
  /** The customer opened a version for the first time. */
  opened(
    tx: Tx,
    deal: DealRef,
    version: VersionRef & { readonly deviceClass: DeviceClass },
    by: CustomerNews,
  ): Promise<ToSend>;
  answered(
    tx: Tx,
    deal: DealRef,
    version: VersionRef & { readonly answer: ProposalAnswer; readonly words: string | null },
    by: CustomerNews,
  ): Promise<ToSend>;
  /** The customer asked something; somebody calls them by `dueAt`. */
  asked(
    tx: Tx,
    deal: DealRef,
    question: { readonly text: string; readonly dueAt: Date },
    by: CustomerNews,
  ): Promise<AskTaken>;
  /** The customer wants a call, at `namedAt` where they said when. A deal holds one such ask. */
  callAsked(
    tx: Tx,
    deal: DealRef,
    call: { readonly namedAt: Date | null; readonly dueAt: Date },
    by: CustomerNews,
  ): Promise<AskTaken>;
  /** A design waits for this person: they were asked to sign it, or it was sent back to them. */
  designWaits(
    tx: Tx,
    design: {
      readonly tenantId: string;
      readonly designId: string;
      readonly why: 'sign_asked' | 'returned';
    },
    toUserId: string,
    notice: ReadyNotice,
    at: Date,
  ): Promise<ToSend>;
  /** The paper of a version could not be made, and the holder of its deal has to know. */
  paperFailed(
    tx: Tx,
    deal: { readonly tenantId: string; readonly ownerUserId: string | null },
    proposalId: string,
    notice: ReadyNotice,
    at: Date,
  ): Promise<void>;

  readyNotice(tenantId: string, facts: NoticeFacts): Promise<ReadyNotice>;
  /** Sends what an act left to send, after its transaction was saved. */
  sendAfterSave(tenantId: string, send: ToSend, at: Date): Promise<void>;
}

let host: DealHost | null = null;

/** The host puts itself here when the server starts. */
export function attachDealHost(given: DealHost): void {
  host = given;
}

/** The product that keeps the deals. */
export function dealHost(): DealHost {
  if (host === null) throw new Error('no product stands behind the studio: attach a deal host');
  return host;
}
