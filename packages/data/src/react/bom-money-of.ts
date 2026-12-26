import type { BomCostAsk, BomMoneyWire } from '@raylinea/contracts';
import {
  type BoughtBom,
  type BoughtLine,
  type BoughtTerms,
  boughtKeyOf,
  NOTHING_SAID,
  percentWireOf,
  type Read,
  type StandingTerms,
  sameTerm,
  termsThatCount,
} from '@raylinea/domain';
import type {
  BomLineMoney,
  BomPricesTrouble,
  BomSaid,
  BomSavedRate,
  BomSums,
} from './bom-money-view';
import { beyondOf, type RatesHeld } from './bom-rates-held';

/** What the BOM's window shows of its money, from the server's answer and what a person typed since. */

export const askOf = ({ lines, design }: BoughtBom): BomCostAsk => ({
  lines: lines.map(({ group, thing, tax, amount, counts }) => ({
    ...{ group, thing, tax, amount, counts },
  })),
  design: design === null ? null : [...design],
});

/** The server's answer, with what was asked. */
export interface Answered {
  readonly ask: BomCostAsk;
  readonly money: BomMoneyWire;
}

/** What was typed, as the wire has it. */
export function saidOf({ rate, taxPct, supplier }: BomSaid): Partial<BoughtTerms> {
  return {
    ...(rate === undefined ? {} : { rate: rate === null ? null : String(rate) }),
    ...(taxPct === undefined
      ? {}
      : { taxPct: taxPct === null ? null : percentWireOf(String(taxPct)) }),
    ...(supplier === undefined ? {} : { supplier: supplier?.trim() || null }),
  };
}

/** What an answer says of each thing that was asked. */
export const truthsOf = (
  { lines }: BomCostAsk,
  { lines: answered }: BomMoneyWire,
): ReadonlyMap<string, StandingTerms> =>
  new Map(
    lines.flatMap(({ thing }, at) => {
      const { design, saved } = answered[at] ?? {};
      return design && saved ? [[boughtKeyOf(thing), { design, saved }] as const] : [];
    }),
  );

/** The company's rate beside the one that counts. */
export function savedBeside(
  counts: string | null,
  truth: Pick<StandingTerms, 'saved'> | undefined,
): BomSavedRate {
  const rate = truth?.saved.rate ?? null;
  if (rate === null) return { kind: 'none' };
  return sameTerm('rate', counts, rate) ? { kind: 'same' } : { kind: 'other', rate };
}

/**
 * Whether what is typed is saved for all designs too: as the person said, else as long as the company has no
 * rate for it and nobody typed one here with the tick off. `null`: the company has all that is typed.
 */
function keepsOf(held: RatesHeld, key: string): boolean | null {
  const truth = held.known.get(key);
  const none = truth !== undefined && truth.saved.rate === null;
  if (!none && Object.keys(beyondOf(held, key)).length === 0) return null;
  const said = held.ticks.get(key)?.on ?? held.sent.get(key)?.keep;
  return said ?? (none && truth.design.rate === null);
}

/** The money of one line. `startTaxPct`: the market's, which stands until anyone says another. */
export function lineMoneyOf(
  line: Pick<BoughtLine, 'thing' | 'tax' | 'per'>,
  held: RatesHeld,
  answer: BomMoneyWire['lines'][number] | undefined,
  startTaxPct: string | null,
): BomLineMoney {
  const key = boughtKeyOf(line.thing);
  const truth = held.known.get(key);
  const sent = held.sent.get(key);
  // One on its way counts at once; one that is not saved stands in its field alone.
  const going = sent?.trouble === null ? sent.set : {};
  const terms =
    truth === undefined
      ? null
      : termsThatCount({
          design: { ...truth.design, ...going },
          ...{ saved: truth.saved, startTaxPct },
        });
  const typed = { ...(terms ?? NOTHING_SAID), ...sent?.set };
  return {
    per: line.per,
    terms,
    typed,
    saved: savedBeside(terms?.rate ?? null, truth),
    keeps: keepsOf(held, key),
    trouble: sent?.trouble ?? null,
    askTax:
      line.tax === 'inverters' &&
      truth !== undefined &&
      startTaxPct !== null &&
      truth.design.taxPct === null &&
      truth.saved.taxPct === null,
    cost: answer?.cost ?? null,
  };
}

/** Why the prices of an answer, or of none, are not here. */
export function pricesTroubleOf(
  read: Read<Pick<BomMoneyWire, 'tooLarge'>>,
  online: boolean,
): BomPricesTrouble | null {
  if (!online) return { kind: 'offline', retry: null };
  if (read.kind === 'failed') {
    const kind = read.failure === 'no_connection' ? 'offline' : 'failed';
    return { kind, retry: read.retry };
  }
  return read.kind === 'ready' && read.value.tooLarge ? { kind: 'too_large', retry: null } : null;
}

/** The sums of an answer. */
export function sumsOf({ all, bos, groups, taxMissing, changes }: BomMoneyWire): BomSums {
  const less = changes?.startsWith('-') === true;
  return {
    ...{ all, bos, taxMissing },
    groups: new Map(groups.map(({ group, ...sum }) => [group, sum])),
    changes: changes === null ? null : { less, amount: less ? changes.slice(1) : changes },
  };
}

/** Each line with its money, and how many wait for a rate or for a save. */
export function linesOf(
  bought: BoughtBom,
  held: RatesHeld,
  now: BomMoneyWire | null,
  last: Answered | null,
) {
  const starts = new Map(
    last?.ask.lines.map(({ tax }, at) => [tax, last.money.lines[at]?.startTaxPct ?? null]),
  );
  const lines = bought.lines.map(
    (line, at) =>
      [line, lineMoneyOf(line, held, now?.lines[at], starts.get(line.tax) ?? null)] as const,
  );
  const counted = lines.filter(([{ counts }]) => counts);
  const missing = counted.filter(([, { terms }]) => terms !== null && terms.rate === null);
  // One rate of steel stands on many lines, and is one rate that is not saved.
  const firstOf = (key: string) => lines.findIndex(([{ thing }]) => boughtKeyOf(thing) === key);
  const unsaved = lines.filter(
    ([{ thing }, { trouble }], at) => trouble !== null && firstOf(boughtKeyOf(thing)) === at,
  );
  return {
    lines: new Map<string, BomLineMoney>(lines.map(([{ key }, money]) => [key, money])),
    none: missing.length > 0 && missing.length === counted.length,
    ...{ missing: missing.map(([{ key }]) => key), unsaved: unsaved.map(([{ key }]) => key) },
  };
}
