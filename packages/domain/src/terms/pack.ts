import type { PackLabel } from '../format/languages';

/**
 * `pack.terms`: what one thing is called in this market. Only names that stand alone, as a label, a column
 * or a stage: put into the middle of a sentence one would need another ending in most languages.
 */
export const TERM_NAMES = [
  'region',
  'gridCompany',
  'consumerNumber',
  'meterNumber',
  'electricityBill',
  'exportMeter',
  'exportCredit',
  'gridApplication',
  'powerOn',
  'incentive',
  'taxName',
  'taxNumber',
  'quote',
  'ownersGroup',
  'systemSize',
] as const;
export type TermName = (typeof TERM_NAMES)[number];

/** A term that the stored pack lacks is absent, and a screen shows the product's own word for it. */
export type TermsPack = Readonly<Partial<Record<TermName, PackLabel>>>;
