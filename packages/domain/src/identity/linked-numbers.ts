import type { Region } from '../address/pack';
import type { PackLabel } from '../format/languages';
import { checkOfficialNumber } from './number-check';
import { type NumberTell, type OfficialNumber, TELLS_REGION } from './pack';

type Values = Readonly<Record<string, string>>;

/** The numbers a market knows a firm by, and the regions whose offices give them. */
export interface NumberBook {
  readonly specs: readonly OfficialNumber[];
  readonly regions: readonly Region[];
}

/** A company, a customer or a supplier, as far as its numbers speak of it. */
export interface NumberedFirm {
  readonly numbers: Values;
  readonly region: string | null;
}

export interface NumberHolder {
  readonly type: string;
  readonly sign: string;
  readonly label: PackLabel;
}

/** What the numbers say by themselves, so nobody types it again. */
export interface ToldByNumbers {
  readonly region: string | null;
  readonly numbers: Values;
  readonly holder: NumberHolder | null;
}

/** Something that is hardly right. `key` names it, and the same doubt is asked about once. */
export type NumberDoubt =
  | {
      readonly kind: 'unusual' | 'wrongCheck';
      readonly key: string;
      readonly type: string;
    }
  | {
      /** The number `type` says `told` about `what`: the region by its code, or another number. */
      readonly kind: 'differs';
      readonly key: string;
      readonly type: string;
      readonly what: string;
      readonly told: string;
      readonly given: string;
    };

interface Told {
  readonly type: string;
  readonly what: string;
  readonly value: string;
}

function partOf({ regions }: NumberBook, tell: NumberTell, number: string): string | null {
  const signs = number.slice(tell.from, tell.to);
  if (tell.what !== TELLS_REGION) return signs;
  return regions.find(({ officeCode }) => officeCode === signs)?.code ?? null;
}

/** The values that are right, as they are stored. */
function soundNumbers({ specs }: NumberBook, numbers: Values): Map<OfficialNumber, string> {
  const sound = new Map<OfficialNumber, string>();
  for (const spec of specs) {
    const typed = numbers[spec.type] ?? '';
    const checked = typed.trim() === '' ? null : checkOfficialNumber(spec, typed);
    if (checked?.ok === true) sound.set(spec, checked.value);
  }
  return sound;
}

function allTold(book: NumberBook, sound: ReadonlyMap<OfficialNumber, string>): readonly Told[] {
  return [...sound].flatMap(([{ type, tells }, number]) =>
    tells.flatMap((tell) => {
      const value = partOf(book, tell, number);
      return value === null ? [] : [{ type, what: tell.what, value }];
    }),
  );
}

export function toldByNumbers(book: NumberBook, numbers: Values): ToldByNumbers {
  const sound = soundNumbers(book, numbers);
  const told = allTold(book, sound);
  const others = told.filter(({ what }) => what !== TELLS_REGION);
  const known: Values = {
    ...Object.fromEntries([...sound].map(([{ type }, value]) => [type, value])),
    ...Object.fromEntries(others.map(({ what, value }) => [what, value])),
  };
  const holder = book.specs.flatMap(({ type, holders }): NumberHolder[] => {
    const sign = holders === null ? undefined : known[type]?.[holders.at];
    const label = sign === undefined ? undefined : holders?.kinds[sign];
    return sign === undefined || label === undefined ? [] : [{ type, sign, label }];
  });
  return {
    region: told.find(({ what }) => what === TELLS_REGION)?.value ?? null,
    numbers: Object.fromEntries(others.map(({ what, value }) => [what, value])),
    holder: holder[0] ?? null,
  };
}

/** What does not fit together, or is unlike any other number, and was not answered for yet. */
export function numberDoubts(
  book: NumberBook,
  { numbers, region }: NumberedFirm,
  answered: readonly string[] = [],
): readonly NumberDoubt[] {
  const sound = soundNumbers(book, numbers);
  const given: Values = {
    ...Object.fromEntries([...sound].map(([{ type }, value]) => [type, value])),
    ...(region === null || region === '' ? {} : { [TELLS_REGION]: region }),
  };
  const alone = [...sound].flatMap(([spec, value]): NumberDoubt[] => {
    const checked = checkOfficialNumber(spec, value);
    if (!checked.ok || checked.doubt === null) return [];
    const { type } = spec;
    return [{ kind: checked.doubt, key: `${type}:${checked.doubt}:${value}`, type }];
  });
  const apart = allTold(book, sound).flatMap(({ type, what, value: told }): NumberDoubt[] => {
    const other = given[what];
    if (other === undefined || other === told) return [];
    const key = `${type}:${what}:${told}:${other}`;
    return [{ kind: 'differs', key, type, what, told, given: other }];
  });
  return [...alone, ...apart].filter(({ key }) => !answered.includes(key));
}
