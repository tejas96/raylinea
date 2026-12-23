import type { PackLabel } from './languages';

/**
 * The display vocabularies half of `pack.formats`: what a user READS for a canonical
 * machine value. The machines themselves keep market-neutral value names everywhere;
 * projects owns the project chain, payments the payment ledger, and neither carries a label.
 *
 * **Every key here is an open-set string, and that is deliberate.** The rule validates market
 * vocabularies against the pack rather than baking one market's set into a `pg` enum or a union,
 * and projects' stage machine is not authored yet (Law 9) — a closed union would either invent it
 * or block this key on it. A reader returns `null` for an undeclared key rather than guessing.
 *
 * A label is per language (`PackLabel`) and lives on the pack, not in `packages/i18n`, so a label
 * change stays a pack revision
 * instead of a catalog release. Names in the never-translated set — `DISCOM` above all
 * — carry `en` alone and read identically everywhere by construction.
 */

/** One canonical stage's label. `stage` is projects' value name, never a market's word. */
export interface StageLabel {
  readonly stage: string;
  readonly label: PackLabel;
}

/** One blocker party's label — who a project is waiting on (projects owns the blocker). */
export interface BlockerPartyLabel {
  readonly party: string;
  readonly label: PackLabel;
}

/**
 * One wait reason's label: the reason CLASS is a closed, market-neutral set
 * (`projects/vocabulary.ts`); the pack supplies only what a user reads for it.
 */
export interface BlockerReasonLabel {
  readonly reason: string;
  readonly label: PackLabel;
}

/**
 * One payment mode's display name. The MODE is `pack.payment-rails` vocabulary (`rails/pack.ts`) and the NAME is this key's, so the two are
 * declared once each and a market renames without touching the ledger.
 */
export interface PaymentModeLabel {
  readonly mode: string;
  readonly label: PackLabel;
}

export interface DisplayVocabulary {
  readonly stages: readonly StageLabel[];
  /**
   * The stages a project may pass without entering. Names stages, never removes them:
   * a skipped stage stays in projects' chain. The INCENTIVE stage's skippability is computed from
   * the deal by `subsidy/path.ts` — this list is the market's static declaration.
   */
  readonly skippableStages: readonly string[];
  readonly blockerParties: readonly BlockerPartyLabel[];
  readonly blockerReasons: readonly BlockerReasonLabel[];
  readonly paymentModes: readonly PaymentModeLabel[];
}

/** The market's label for a stage, or `null` where it declares none. */
export function stageLabel(vocabulary: DisplayVocabulary, stage: string): PackLabel | null {
  return vocabulary.stages.find((declared) => declared.stage === stage)?.label ?? null;
}

/** The market's label for a blocker party, or `null` where it declares none. */
export function blockerPartyLabel(vocabulary: DisplayVocabulary, party: string): PackLabel | null {
  return vocabulary.blockerParties.find((declared) => declared.party === party)?.label ?? null;
}

/** The market's label for a wait reason, or `null` where it declares none. */
export function blockerReasonLabel(
  vocabulary: DisplayVocabulary,
  reason: string,
): PackLabel | null {
  return vocabulary.blockerReasons.find((declared) => declared.reason === reason)?.label ?? null;
}

/** The market's display name for a payment mode, or `null` where it declares none. */
export function paymentModeLabel(vocabulary: DisplayVocabulary, mode: string): PackLabel | null {
  return vocabulary.paymentModes.find((declared) => declared.mode === mode)?.label ?? null;
}

/** Whether the market lets a project pass this stage without entering it. */
export function isSkippableStage(vocabulary: DisplayVocabulary, stage: string): boolean {
  return vocabulary.skippableStages.includes(stage);
}

/**
 * India. Every stage of projects' chain is labelled, because a payment tranche falls due on
 * one and the Payment terms page names it; the rule fixes two of the nine, and the
 * other seven take neutral words. The blocker party is a fixed name.
 *
 * `DISCOM` is an operator-class name in the never-translated set, so its stage and its
 * party carry `en` alone: "DISCOM inspection" reads the same in Marathi, and three identical
 * strings would be three places to get it wrong.
 */
export const IN_VOCABULARY: DisplayVocabulary = {
  stages: [
    { stage: 'won', label: { en: 'Won', hi: 'सौदा पक्का', mr: 'सौदा पक्का' } },
    {
      stage: 'material_ordered',
      label: { en: 'Material ordered', hi: 'सामान का ऑर्डर', mr: 'साहित्याची ऑर्डर' },
    },
    { stage: 'dispatched', label: { en: 'Dispatched', hi: 'रवाना', mr: 'रवाना' } },
    { stage: 'installation', label: { en: 'Installation', hi: 'इंस्टॉलेशन', mr: 'इन्स्टॉलेशन' } },
    {
      stage: 'electrical_metering',
      label: { en: 'Electrical metering', hi: 'बिजली मीटरिंग', mr: 'वीज मीटरिंग' },
    },
    {
      stage: 'utility_inspection',
      label: { en: 'DISCOM inspection', hi: 'DISCOM निरीक्षण', mr: 'DISCOM तपासणी' },
    },
    { stage: 'commissioned', label: { en: 'Commissioned', hi: 'चालू किया गया', mr: 'कार्यान्वित' } },
    {
      stage: 'incentive_claimed',
      label: { en: 'Subsidy claimed', hi: 'सब्सिडी का दावा', mr: 'अनुदानाचा दावा' },
    },
    { stage: 'handed_over', label: { en: 'Handed over', hi: 'सौंप दिया', mr: 'सुपूर्द' } },
  ],
  /** The stages a project may skip. */
  skippableStages: ['incentive_claimed'],
  /**
   * `company` is the tenant itself, read in the first person; `utility` is the
   * DISCOM, never translated.
   */
  blockerParties: [
    { party: 'company', label: { en: 'Us', hi: 'हम', mr: 'आम्ही' } },
    { party: 'customer', label: { en: 'Customer', hi: 'ग्राहक', mr: 'ग्राहक' } },
    { party: 'utility', label: { en: 'DISCOM' } },
    { party: 'material', label: { en: 'Material', hi: 'सामान', mr: 'साहित्य' } },
  ],
  blockerReasons: [
    {
      reason: 'crew_availability',
      label: { en: 'Crew not free', hi: 'टीम खाली नहीं', mr: 'टीम उपलब्ध नाही' },
    },
    {
      reason: 'internal_paperwork',
      label: { en: 'Our paperwork', hi: 'हमारे काग़ज़ात', mr: 'आमची कागदपत्रे' },
    },
    { reason: 'site_access', label: { en: 'Site access', hi: 'साइट तक पहुँच', mr: 'साइटवर प्रवेश' } },
    { reason: 'customer_documents', label: { en: 'Documents', hi: 'दस्तावेज़', mr: 'कागदपत्रे' } },
    { reason: 'customer_payment', label: { en: 'Payment', hi: 'भुगतान', mr: 'पेमेंट' } },
    { reason: 'customer_decision', label: { en: 'Decision', hi: 'निर्णय', mr: 'निर्णय' } },
    { reason: 'utility_approval', label: { en: 'Approval', hi: 'अनुमोदन', mr: 'मान्यता' } },
    {
      reason: 'utility_inspection',
      label: { en: 'Inspection date', hi: 'निरीक्षण की तारीख', mr: 'तपासणीची तारीख' },
    },
    { reason: 'utility_meter', label: { en: 'Meter', hi: 'मीटर', mr: 'मीटर' } },
    {
      reason: 'incentive_rejected',
      label: { en: 'Subsidy claim rejected', hi: 'सब्सिडी दावा अस्वीकार', mr: 'अनुदान दावा नाकारला' },
    },
    {
      reason: 'incentive_payout',
      label: { en: 'Subsidy payout', hi: 'सब्सिडी भुगतान', mr: 'अनुदान वितरण' },
    },
    {
      reason: 'material_supply',
      label: { en: 'Supplier or stock', hi: 'सप्लायर या स्टॉक', mr: 'पुरवठादार किंवा साठा' },
    },
    { reason: 'material_transport', label: { en: 'Transport', hi: 'परिवहन', mr: 'वाहतूक' } },
    { reason: 'other', label: { en: 'Something else', hi: 'कुछ और', mr: 'इतर काही' } },
  ],
  /**
   * One name per mode `IN_PAYMENT_RAILS` declares. `UPI` is the market's own word, not
   * translated copy; `neft` stands for every bank transfer (NEFT, RTGS, IMPS).
   */
  paymentModes: [
    { mode: 'upi', label: { en: 'UPI' } },
    { mode: 'neft', label: { en: 'Bank transfer', hi: 'बैंक ट्रांसफ़र', mr: 'बँक ट्रान्सफर' } },
    { mode: 'cheque', label: { en: 'Cheque', hi: 'चेक', mr: 'चेक' } },
    { mode: 'cash', label: { en: 'Cash', hi: 'नकद', mr: 'रोख' } },
  ],
};
