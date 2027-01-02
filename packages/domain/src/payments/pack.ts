import type { PackLabel } from '../format/languages';
import type { CheckRule } from '../identity/check-digits';
import type { MinorUnits } from '../money/minor-units';

export interface PayWay {
  readonly id: string;
  readonly name: PackLabel;
  /** What is written down with a payment of this kind: `chequeNumber`. */
  readonly notes: readonly string[];
  /** The smallest amount it carries. */
  readonly least: MinorUnits | null;
}

/** The code on an invoice that a bank's app reads. */
export const PAY_CODES = ['upi', 'giroCode'] as const;
export type PayCode = (typeof PAY_CODES)[number];

/** One box of the form for a bank account. */
export interface AccountField {
  readonly name: string;
  readonly label: PackLabel;
  readonly example: string;
  readonly isRequired: boolean;
  /** Shown by its last four signs to who may not see money. */
  readonly isHidden: boolean;
  /** Stored in the letters it was typed in, and not in capitals. */
  readonly keepsCase: boolean;
  /** RegExp source, tried in capitals and without spaces; `null` for any text, kept as typed. */
  readonly pattern: string | null;
  readonly format: PackLabel | null;
  readonly check: CheckRule;
}

export interface CashRule {
  /** The most that may be taken in cash for one sale, linked parts together. `null` for no limit. */
  readonly most: MinorUnits | null;
  /** The first day of that limit. */
  readonly since: string | null;
  /** Cash above this is told to the tax office. */
  readonly toldAbove: MinorUnits | null;
}

/** How a customer pays for the whole system. */
export interface Financing {
  readonly id: string;
  readonly name: PackLabel;
  /** Whether somebody else gives the money, so that the offer names them. */
  readonly hasLender: boolean;
}

/** `pack.payments`: how money moves in this market. */
export interface PaymentsPack {
  /** The usual ones first. */
  readonly ways: readonly PayWay[];
  /** The usual one first. */
  readonly financing: readonly Financing[];
  readonly payCode: PayCode | null;
  readonly accountFields: readonly AccountField[];
  readonly cash: CashRule;
  /** Whether a customer may be asked for more because of the way they pay. `byRegion`: each region has its own rule. */
  readonly surcharge: 'allowed' | 'forbidden' | 'byRegion';
}

export const NO_PAYMENTS: PaymentsPack = {
  ways: [],
  financing: [],
  payCode: null,
  accountFields: [],
  cash: { most: null, since: null, toldAbove: null },
  surcharge: 'forbidden',
};
