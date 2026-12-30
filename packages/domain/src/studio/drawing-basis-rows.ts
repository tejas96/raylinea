import type { BasisFact } from './design-basis';
import { type BasisCheck, type BasisChecks, checksIn } from './drawing-basis-words';
import type { Fact } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { FactTold } from './weather-shown';
import { losesTooMuch } from './wiring-cable-size';
import type { WiringCheck } from './wiring-check-kinds';

/** How a row of the design basis report is made. */

export const basisRow = (
  name: string,
  says: string,
  from: string | null,
  warns = false,
): BasisFact => ({ name, says, from, warns });

/** Nobody knows it, and the paper says so. */
export const notKnown = (name: string, { unknown }: Pick<DrawingWords, 'unknown'>): BasisFact =>
  basisRow(name, unknown, null, true);

/** A value and who says it, or that nobody knows it. */
export const knownRow = (
  name: string,
  says: string | null | undefined,
  from: string | null,
  words: DrawingWords,
): BasisFact => (says ? basisRow(name, says, from) : notKnown(name, words));

/** A thing told, or that nobody knows it, or that it is not read. */
export function toldRow<Value>(
  name: string,
  told: FactTold<Value>,
  words: DrawingWords,
  say: (value: Value) => readonly [says: string, from: string, warns?: boolean],
): BasisFact {
  if (told === null) return notKnown(name, words);
  if (told === 'unread') return basisRow(name, words.basis.notRead, null, true);
  return basisRow(name, ...say(told as Value));
}

/** Two values of one row; one that the datasheet does not say stands there as not known. */
export const pairRow = (
  name: string,
  pair: readonly [string | null, string | null],
  from: string,
  words: DrawingWords,
): BasisFact =>
  pair.every((each) => each === null)
    ? notKnown(name, words)
    : basisRow(
        name,
        pair.map((each) => each ?? words.unknown).join(', '),
        from,
        pair.includes(null),
      );

/** Who says some facts of a model: its datasheet, or a person who typed one of them here. */
export const saidBy =
  <Fact extends string>(
    { item, filledIn }: { readonly item: string | null; readonly filledIn: readonly Fact[] },
    sheet: string,
    { basis }: DrawingWords,
  ) =>
  (...facts: readonly Fact[]): string =>
    item === null || facts.some((fact) => filledIn.includes(fact)) ? basis.from.typed : sheet;

/** Rows of a drawing's list that are all of one source; one that the list says is not known, as that. */
export const rowsFrom = (
  facts: readonly Fact[],
  from: string,
  words: DrawingWords,
): readonly BasisFact[] =>
  facts.map(([name, says]) => knownRow(name, says === words.unknown ? null : says, from, words));

/** The rows of one name stand together, where the first of them stands. */
export const togetherByName = (facts: readonly BasisFact[]): readonly BasisFact[] =>
  [...new Set(facts.map(({ name }) => name))].flatMap((name) =>
    facts.filter((fact) => fact.name === name),
  );

/** Whether a line is over a limit, is guessed or not known, or somebody has to be asked. */
function warnsOf(check: BasisCheck): boolean {
  switch (check.kind) {
    case 'no_rule':
    case 'breaker_strength':
    case 'inside_metres':
    case 'la_low':
    case 'panel_guess':
      return true;
    case 'volts':
      return check.waits || check.coldV > check.toV || check.hotV < check.fromV;
    case 'input':
      // No short-circuit current: the datasheet of its panels does not say it.
      return check.over !== null || check.guessed || check.shortA === 0;
    case 'small':
      return check.over !== null || check.mostV === null || check.mostShortA === null;
    case 'dc_cable':
      return losesTooMuch(check.lossPercent, check.mostPercent);
    case 'fuse':
      return check.from === null;
    case 'breaker':
      // No amps: a datasheet says neither them nor the power.
      return check.breaker === null || check.amps === 0;
    case 'ac_cable':
      return check.thin || check.overPercent !== null || check.breakerA === null;
    case 'battery_cable':
      return (
        [check.askPort, check.guessed, check.fuseA === null].some(Boolean) ||
        losesTooMuch(check.lossPercent, check.mostPercent)
      );
    case 'combiners':
      return check.switchA === null;
    case 'surge_ac':
      return check.unknown;
    case 'parts':
    case 'hot_cable':
    case 'earth':
    case 'surge_dc':
    case 'leak':
      return false;
  }
}

/** The lines of *Checks* of one part of the report: an engineer reads the same on the screen and on the paper. */
export const checkRows = (
  checks: readonly WiringCheck[],
  part: BasisChecks,
  { basis }: DrawingWords,
): readonly BasisFact[] =>
  checksIn(checks, part).map((check) => {
    const { says, from } = basis.check(check);
    return basisRow(basis.checks[check.kind], says, from, warnsOf(check));
  });
