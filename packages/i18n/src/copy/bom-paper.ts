import type { BomPaperContent, BomSumWire, TranslatedText } from '@raylinea/contracts';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { type PaperSignLine, paperSignLines } from './paper-signs';
import { studioBomMoneyWords } from './studio-bom-money';

type T = Translator['t'];

/** The words of the BOM on paper: its title block, its table and the lists beside it, as a PDF and as an Excel. */

/** One with rates says so: it is easily sent to the wrong company. */
const TITLE = {
  counts: /*i18n*/ { id: 'BOM' },
  rates: /*i18n*/ { id: 'BOM with rates' },
  crewCounts: /*i18n*/ { id: 'BOM for the crew' },
  crewRates: /*i18n*/ { id: 'BOM for the crew with rates' },
  /** For a customer or a power company: what stands at the site. */
  outside: /*i18n*/ { id: 'List of parts' },
} as const;

const PLAIN = {
  project: /*i18n*/ { id: 'Project' },
  site: /*i18n*/ { id: 'Site' },
  madeBy: /*i18n*/ { id: 'Made by' },
  date: /*i18n*/ { id: 'Date' },
  approved: /*i18n*/ { id: 'Approved' },
  notSigned: /*i18n*/ { id: 'Not signed' },
  sheet: /*i18n*/ { id: 'Sheet' },
  /** The company's number for a design, on all its papers. */
  job: /*i18n*/ { id: 'Job' },
  version: /*i18n*/ { id: 'Version' },
  counted: /*i18n*/ { id: 'Counted from the 3D design.' },
  noRates: /*i18n*/ { id: 'No rates on this paper.' },
  madeWith: /*i18n*/ { id: 'Made with Raylinea' },
  group: /*i18n*/ { id: 'Group' },
  item: /*i18n*/ { id: 'Item' },
  spec: /*i18n*/ { id: 'Specification' },
  make: /*i18n*/ { id: 'Make' },
  qty: /*i18n*/ { id: 'Qty' },
  wastage: /*i18n*/ { id: 'Wastage' },
  order: /*i18n*/ { id: 'Order qty' },
  unit: /*i18n*/ { id: 'Unit' },
  note: /*i18n*/ { id: 'Note' },
  /** What a person changed on a line: "+ 30 extra". */
  changed: /*i18n*/ { id: 'Changed' },
  ratePer: /*i18n*/ { id: 'Rate per' },
  supplier: /*i18n*/ { id: 'Supplier' },
  /** Under the head of what is not there. */
  missing: /*i18n*/ { id: 'Missing' },
  notDrawn: /*i18n*/ { id: 'Not on the drawings' },
  asks: /*i18n*/ { id: 'Ask before you start' },
  notes: /*i18n*/ { id: 'Notes' },
} as const;

const WITH = {
  design: /*i18n*/ { id: 'Design {number}' },
  sheetOf: /*i18n*/ { id: '{sheet} of {count}' },
  issued: /*i18n*/ { id: 'Design {number}, job {job}, version {version}' },
} as const;

type Cost = NonNullable<BomSumWire['cost']>;

/** A sum on a paper: its name, what it has not, and its amounts; `null`: it has none to say. */
export interface PaperSum extends Readonly<Record<keyof Cost, string | null>> {
  readonly name: TranslatedText;
  readonly lacks: TranslatedText | null;
}
const NO_AMOUNT = { amount: null, tax: null, total: null };
/** Nothing in it has a price to add, and none is missing: as the screen says it. */
const NOTHING: Cost = { amount: '0', tax: '0', total: '0' };

/** The words that every drawing of a paper places round its rows; the rows bring their own. */
export function bomPaperWords(t: T) {
  const all = Object.fromEntries(
    Object.entries<MessageRef>(PLAIN).map(([key, message]) => [key, t(message)]),
  ) as Record<keyof typeof PLAIN, TranslatedText>;
  const money = studioBomMoneyWords(t);
  const sumOf = (name: TranslatedText, { cost, missing }: BomSumWire): PaperSum => ({
    ...(cost ?? NO_AMOUNT),
    ...{ name, lacks: missing === 0 ? null : money.missing(missing) },
  });
  return {
    ...all,
    title: ({ reader, money: rates }: Pick<BomPaperContent, 'reader' | 'money'>) => {
      if (reader === 'outside') return t(TITLE.outside);
      const crew = reader === 'crew';
      if (rates === null) return t(crew ? TITLE.crewCounts : TITLE.counts);
      return t(crew ? TITLE.crewRates : TITLE.rates);
    },
    design: (number: number) => t(WITH.design, { number }),
    /** "Design 1, job 0042, version 2"; a paper of before versions says its design alone. */
    issued: ({ design: number, issue }: Pick<BomPaperContent, 'design' | 'issue'>) =>
      t(issue ? WITH.issued : WITH.design, { number, ...issue }),
    /** Who signed the design this paper is of. */
    signed: (
      { signs, issue }: Pick<BomPaperContent, 'signs' | 'issue'>,
      dayOf: (day: string) => string,
    ): readonly PaperSignLine[] =>
      paperSignLines(t, signs, { version: issue?.version ?? null, dayOf }),
    sheetOf: (sheet: number, count: number) => t(WITH.sheetOf, { sheet, count }),
    /** "Kulkarni, 23.4 kW"; `size`: as it is printed. */
    projectOf: (project: string | null, size: string): TranslatedText =>
      assembled(project === null ? size : `${project}, ${size}`),
    madeOn: (by: string, day: string): TranslatedText => assembled(`${by}, ${day}`),
    /** "Counted from the 3D design. No rates on this paper." */
    basis: (withRates: boolean): TranslatedText =>
      withRates ? all.counted : assembled(`${all.counted} ${all.noRates}`),
    /** "Amount (INR)": a column of plain numbers says its currency once. */
    inCurrency: (head: TranslatedText, code: string): TranslatedText =>
      assembled(`${head} (${code})`),
    /** The sum of a group, or of the balance of system. */
    sumOf,
    /** What ends a paper with rates: each amount as the server said it, and what it has not. */
    sums: (of: NonNullable<BomPaperContent['money']>): readonly PaperSum[] => {
      const { bos, all: every, taxMissing, tooLarge, taxName } = of;
      if (tooLarge) return [{ ...NO_AMOUNT, name: money.tooLarge, lacks: null }];
      if (every.cost === null && every.missing > 0) return [sumOf(money.noTotal, every)];
      const { amount, tax, total } = every.cost ?? NOTHING;
      const lacks = [
        ...(every.missing > 0 ? [money.missing(every.missing)] : []),
        ...(taxMissing > 0 ? [money.taxMissing(taxMissing, taxName)] : []),
      ];
      const said = lacks.length === 0 ? null : money.joined(lacks);
      return [
        ...(bos === null ? [] : [sumOf(money.bos, bos)]),
        { ...NO_AMOUNT, name: money.subtotal, lacks: said, amount },
        { ...NO_AMOUNT, name: money.asPrinted(taxName), lacks: null, tax },
        { ...NO_AMOUNT, name: money.grand, lacks: null, total },
      ];
    },
    money,
  };
}
export type BomPaperWords = ReturnType<typeof bomPaperWords>;
