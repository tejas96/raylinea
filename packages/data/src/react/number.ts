'use client';
import type { NumberSeries } from '@raylinea/contracts';
import {
  ALL_NUMBER_KINDS,
  areNumbersAlike,
  dayAt,
  isTaxPaper,
  moneyYearOf,
  NUMBER_RESTARTS,
  NUMBER_SIGNS,
  type NumberFormatProblem,
  type NumberLook,
  type NumberRestart,
  type NumberSign,
  numberFormatProblem,
  numberLookOf,
  numberPatternOf,
  paperNumber,
  type Read,
} from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompany } from './company';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useCompanyPack } from './market';
import { useWrite } from './write';

/** Each kind of paper with its format, its next number and how that is printed. */
export function useNumberSeries(): Read<readonly NumberSeries[]> {
  const { number } = useRepositories();
  return useCompanyRead(companyReads.numbers(), number.list);
}

/** A refusal `NUMBER_GIVEN` says in `lowest` the first number that is still free. */
export function useChangeNumberSeries() {
  const { number } = useRepositories();
  return useWrite(number.change);
}

/** How one kind of paper is numbered, as its form holds it. */
export interface NumberForm extends NumberLook {
  readonly digits: number;
  readonly restarts: NumberSeries['restarts'];
  readonly next: number;
}

export const numberFormOf = ({ pattern, digits, restarts, next }: NumberSeries): NumberForm => ({
  ...numberLookOf({ pattern }),
  digits,
  restarts,
  next,
});

const ownRestarts = (restarts: string): NumberRestart =>
  NUMBER_RESTARTS.find((each) => each === restarts) ?? 'never';

/** The pattern of a form. One that was set another way stays until its letters, sign or year change. */
function patternOf(series: NumberSeries, value: NumberForm): string {
  const saved = numberFormOf(series);
  const isSame = (['letters', 'sign', 'restarts'] as const).every(
    (name) => value[name] === saved[name],
  );
  if (isSame) return series.pattern;
  const { sign, restarts } = value;
  return numberPatternOf({ letters: value.letters.trim(), sign }, ownRestarts(restarts));
}

/** What `useChangeNumberSeries` takes, from what differs; `null` for a kind that this app does not know yet. */
export function numberChangeOf(
  series: NumberSeries,
  { letters, sign, ...changes }: Partial<NumberForm>,
  version: number,
) {
  const kind = ALL_NUMBER_KINDS.find((each) => each === series.kind);
  if (kind === undefined) return null;
  const { restarts } = changes;
  const pattern = patternOf(series, {
    ...numberFormOf(series),
    ...(letters === undefined ? {} : { letters }),
    ...(sign === undefined ? {} : { sign }),
    ...(restarts === undefined ? {} : { restarts }),
  });
  return {
    kind,
    version,
    ...(pattern === series.pattern ? {} : { pattern }),
    ...(restarts === undefined ? {} : { restarts: ownRestarts(restarts) }),
    ...(changes.digits === undefined ? {} : { digits: changes.digits }),
    ...(changes.next === undefined ? {} : { next: changes.next }),
  };
}

export interface NumberCheck {
  readonly problem: NumberFormatProblem | 'numberGiven' | 'sameAsOther' | null;
  /** The next number as it is printed. */
  readonly preview: string;
  /** How many signs the market's rule takes; `null` without one. */
  readonly most: number | null;
  /** The other kind of paper whose numbers look the same. */
  readonly other: string | null;
  /** The same number with each sign that can stand between its parts. */
  readonly bySign: readonly { readonly sign: NumberSign; readonly preview: string }[];
}

/** What is wrong with a typed format, as the server will say it too, and the next number as it is printed. */
export function useNumberCheck(
  series: NumberSeries,
  all: readonly NumberSeries[],
): (value: NumberForm) => NumberCheck {
  const pack = useCompanyPack();
  const company = useCompany();
  const kind = ALL_NUMBER_KINDS.find((each) => each === series.kind);
  return (value) => {
    if (pack.kind !== 'ready' || company.kind !== 'ready') {
      return { problem: null, preview: series.preview, most: null, other: null, bySign: [] };
    }
    const today = dayAt(pack.value.formats, Date.now());
    const year = moneyYearOf(today, company.value.moneyYearStartMonth);
    const formatOf = (form: NumberForm) => ({
      pattern: patternOf(series, form),
      digits: form.digits,
      restarts: ownRestarts(form.restarts),
    });
    const format = formatOf(value);
    const rule = kind !== undefined && isTaxPaper(kind) ? pack.value.company.invoiceNumber : null;
    const other = all.find(
      (each) =>
        each.kind !== series.kind &&
        areNumbersAlike(format, { ...each, restarts: ownRestarts(each.restarts) }),
    );
    const wrong = numberFormatProblem(format, { running: value.next, year }, rule);
    const taken = other === undefined ? null : 'sameAsOther';
    return {
      problem: value.next < series.lowestNext ? 'numberGiven' : (wrong ?? taken),
      preview: paperNumber(format, value.next, year),
      most: rule?.maxLength ?? null,
      other: other?.kind ?? null,
      bySign: NUMBER_SIGNS.map((sign) => ({
        sign,
        preview: paperNumber(formatOf({ ...value, sign }), value.next, year),
      })),
    };
  };
}
