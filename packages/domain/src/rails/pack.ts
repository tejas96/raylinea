import type { PackLabel } from '../format/languages';
import type { MinorUnits } from '../money/minor-units';
import { minorUnits } from '../money/minor-units';
import type { RequestChat } from '../payments/request';

/**
 * `pack.payment-rails` — how money reaches the platform, and how money reaches a tenant.
 * Two flows in one key, in the row's own order: (a) platform billing, the mandate
 * ladder and the caps that shape it; (b) tenant collections, the payment-mode vocabulary;
 * (c) the market's reference adapters; (d) what the market's law demands of payment data.
 *
 * This is DATA. Rail policy lives here and in the market's adapter layer, never in generic
 * product behavior — no requirement, no screen and no branch anywhere names a payment provider,
 * so swapping a vendor is an adapter change. Every market's own word here
 * (`UPI AutoPay`, `Razorpay`, `RBI`) is a VALUE, never a field name and never a line of copy.
 *
 * The folder is `rails/` and not `payments/`: this is the market's RAILS. A tenant's payment
 * ledger is payments' and holds none of this.
 */

/**
 * How a market's platform-billing ladder is banded. Self-serve is BOUGHT through the
 * product; enterprise is SOLD. A band groups tiers by how they are bought, which is what decides
 * the rail — so this is market-neutral, and no market's own tier name appears on it.
 *
 * Two bands, not the four tier names: a tier is a capacity rung and a band is a
 * purchase route. The map between them needed the tier names, so it lands with them —
 * `tierBand` in `commerce/tiers.ts`.
 */
export const TIER_BANDS = ['self_serve', 'enterprise'] as const;

export type TierBand = (typeof TIER_BANDS)[number];

/**
 * How often a subscription is collected. Declared here because the rule keys the ladder
 * on it and this is the first slice that reads one (Law 9); `pack.price-book` prices these same
 * two cycles and imports this vocabulary rather than spelling it a second time.
 */
export const BILLING_CYCLES = ['monthly', 'yearly'] as const;

export type BillingCycle = (typeof BILLING_CYCLES)[number];

/**
 * One standing authority the gateway debits on a schedule. The market's own value,
 * validated as an open set — never a closed enumeration baked into the product.
 *
 * The cap sits ON the type because it is the rail's own constraint: two places for one number
 * would let a cap and the rail it binds drift apart the first time a regulator moves one.
 */
export interface MandateType {
  /** The market's own identifier — `upi_autopay`. A value, never a field name. */
  readonly type: string;
  /** The largest single debit this rail carries. `null` where the rail caps nothing. */
  readonly perDebitCap: MinorUnits | null;
  /**
   * What an Owner reads for the rail their mandate rides — `UPI AutoPay`.
   * Absent on a pack revision published before it, which a reader shows by its collection alone.
   */
  readonly label?: PackLabel;
}

/**
 * A period collected by standing authority: the rail tried first, and the rails tried in order
 * when it cannot be established.
 */
export interface MandateRoute {
  readonly collection: 'mandate';
  readonly primary: string;
  /** Tried in order after the primary. Empty where the market declares no fallback. */
  readonly fallbacks: readonly string[];
}

/**
 * A period collected by one payment link raised per period, with no standing authority. Carries
 * no rail names: an invoice is settled by whatever the market's aggregator accepts, which is an
 * adapter concern. Giving it an empty fallback list would invite a caller to read one.
 */
export interface InvoiceRoute {
  readonly collection: 'invoice';
}

export type CollectionRoute = MandateRoute | InvoiceRoute;

/** The two ways a period is collected, as a tuple a stored checkout row is checked against. */
export const COLLECTION_KINDS = [
  'mandate',
  'invoice',
] as const satisfies readonly CollectionRoute['collection'][];

export type CollectionKind = (typeof COLLECTION_KINDS)[number];

/**
 * One way a tenant's own customer pays that tenant. The market's own value, an open
 * set like the mandate types; the name a user READS is `pack.formats`' label,
 * never this.
 *
 * `manual` is the behaviour-bearing half: a manual mode records money that moved outside this
 * product, so it stands whatever the rail's state, while a rail mode needs a working adapter and
 * can be unavailable.
 */
export interface PaymentMode {
  readonly mode: string;
  readonly manual: boolean;
}

/**
 * What the product needs a rail to DO. Vendor-neutral by construction: a capability
 * is the requirement, and a market names who serves it in v1. The port each capability is
 * expressed as belongs to sales; this is the market's half — who, not how.
 *
 * The four the rule enumerates, and no fifth invented here.
 */
export const RAIL_CAPABILITIES = [
  'subscription_billing',
  'payment_links',
  'otp_delivery',
  'telephony',
] as const;

export type RailCapability = (typeof RAIL_CAPABILITIES)[number];

/** A market whose law imposes nothing on where payment data lives. Declared, never absent. */
export interface NoLocalisationConstraint {
  readonly imposed: false;
}

export interface LocalisationConstraint {
  readonly imposed: true;
  /** The regime's own name — `RBI` in India. A value, never a field name. */
  readonly regime: string;
  /**
   * How the market meets it. `aggregator_holds_instruments` is satisfaction BY CONSTRUCTION: a
   * licensed aggregator in the market holds every payment instrument and every tenant rupee, so
   * this product stores nothing the rule governs and no residency choice reaches it. A market
   * satisfying it another way adds a member here, and every consumer's switch stops compiling.
   */
  readonly satisfiedBy: 'aggregator_holds_instruments';
}

export interface PaymentRailsPack {
  /** The mandate vocabulary, and the per-debit cap each rail carries. */
  readonly mandateTypes: readonly MandateType[];
  /**
   * How each band × cycle is collected. Every combination is written out: a third
   * band or a third cycle is then a compile error rather than a quiet `undefined` that reads as
   * "no route", the same law `pack.calling-rules` holds `requiredByClass` to.
   */
  readonly ladder: Record<TierBand, Record<BillingCycle, CollectionRoute>>;
  /** What a tenant may record a collection as. Manual modes always among them. */
  readonly paymentModes: readonly PaymentMode[];
  /**
   * The largest amount one UPI request is offered for, where the market has UPI; absent or null,
   * the pay sheet offers no UPI request and leads with bank transfer.
   */
  readonly upiRequestLimit?: MinorUnits | null;
  /**
   * The chat app the market's customers are asked to pay in — the pay sheet opens the request
   * there, to the customer's number. Absent or null, the person shares or copies it.
   */
  readonly requestChat?: RequestChat | null;
  /** The market's reference implementation per capability. Empty where it has none. */
  readonly adapters: Record<RailCapability, readonly string[]>;
  /** The market's payment-data constraint and how the market satisfies it. */
  readonly localisation: LocalisationConstraint | NoLocalisationConstraint;
}

/**
 * The UPI AutoPay per-debit ceiling, ₹15,000 in paise. The number that SHAPES the IN
 * ladder: every monthly tier price sits under it and every yearly total, tax included, runs past
 * it, which is why yearly is an invoice and not a mandate. It is authored as the rail's cap
 * rather than restated as a rule, so a regulator raising it is a pack-data update taking the
 * next pack version and nothing else.
 */
const UPI_AUTOPAY_PER_DEBIT_CAP = minorUnits(1_500_000);

/**
 * The most one ordinary UPI payment carries, ₹1,00,000 in paise: above it the pay sheet opens on
 * bank transfer and says why. Many banks hold this cap; a regulator change is a pack update.
 */
const UPI_REQUEST_LIMIT = minorUnits(10_000_000);

/**
 * India. Every value is a fixed ruling.
 */
export const IN_PAYMENT_RAILS: PaymentRailsPack = {
  /**
   * The two validated types. e-NACH is NOT among them: the row places it on the
   * Enterprise/invoice route, and the rule bands Enterprise onto an invoice, so e-NACH is a rail
   * an Enterprise invoice is settled on — the aggregator's business — and never a standing
   * authority this product establishes. Authoring it as a mandate type would build a route no
   * row asks for.
   */
  mandateTypes: [
    { type: 'upi_autopay', perDebitCap: UPI_AUTOPAY_PER_DEBIT_CAP, label: { en: 'UPI AutoPay' } },
    /** The fallback carries no cap of its own; the card's own limit is the issuer's. */
    { type: 'card_emandate', perDebitCap: null, label: { en: 'Card e-mandate' } },
  ],
  ladder: {
    self_serve: {
      /** UPI AutoPay primary, card e-mandate fallback. Collected at conversion, never at signup. */
      monthly: { collection: 'mandate', primary: 'upi_autopay', fallbacks: ['card_emandate'] },
      /**
       * Every yearly total, 18% GST included (and the rate is read there,
       * never restated), runs past the cap: the entry tier alone is ₹19,990 + GST = ₹23,588. So
       * a year is one payment link, and renewal is a fresh one.
       */
      yearly: { collection: 'invoice' },
    },
    /** Enterprise is invoiced in either cycle; the rule sells it on an annual contract. */
    enterprise: { monthly: { collection: 'invoice' }, yearly: { collection: 'invoice' } },
  },
  /**
   * The four modes a person records by hand. There is no link rail: the customer pays
   * the company's own UPI ID or bank account, and a person records it (owner ruling 2026-11-11).
   */
  paymentModes: [
    { mode: 'upi', manual: true },
    { mode: 'neft', manual: true },
    { mode: 'cheque', manual: true },
    { mode: 'cash', manual: true },
  ],
  upiRequestLimit: UPI_REQUEST_LIMIT,
  requestChat: 'whatsapp',
  /**
   * The v1 reference implementations. Telephony carries two because the IN voice stack
   * is two vendors on one lane: Exotel carries the call and Sarvam the speech. Sales splits the
   * lane into ports when it defines them; this names who serves it here.
   */
  adapters: {
    subscription_billing: ['Razorpay'],
    payment_links: ['Razorpay'],
    otp_delivery: ['MSG91'],
    telephony: ['Exotel', 'Sarvam'],
  },
  /**
   * RBI payment-data localisation, satisfied by construction. A licensed Indian
   * aggregator holds every instrument and every tenant rupee; this platform touches neither, so
   * there is no store to localise and no residency decision to make.
   */
  localisation: { imposed: true, regime: 'RBI', satisfiedBy: 'aggregator_holds_instruments' },
};
