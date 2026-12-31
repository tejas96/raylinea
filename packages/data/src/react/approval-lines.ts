import type { EngineerNote, StudioDocument, StudioWiring } from '@raylinea/domain';
import { caseNameOf, type HouseDrawn, pointsOfThings } from './approval-points';
import type { SignLine, SignLineSaid } from './approval-view';
import type { EngineerLookAt, EngineerScreen } from './steel-follow-view';
import { walkNumberOf } from './steel-walks-shown';
import type { StepRead } from './step-read';
import type { CheckRow, ChecksView } from './wiring-checks-shown';
import type { FaultRow } from './wiring-parts-shown';

/**
 * What an engineer checks before a sign, and what stands behind it as a plain fact. First what the app found
 * wrong, then what it took for granted or could not know: only those have a tick.
 */

/** What the Wiring step says of the wiring that stands. */
export interface WiringSaid extends Pick<ChecksView, 'faults' | 'checks' | 'count' | 'waits'> {
  readonly wiring: StudioWiring;
  readonly retry: () => void;
}

export interface LinesRead {
  readonly lines: readonly SignLine[];
  readonly coming: boolean;
}

/** Each line by what it says: two that read alike are told apart by their place among those. */
function keyed(lines: readonly Omit<SignLine, 'key'>[]): readonly SignLine[] {
  const met = new Map<string, number>();
  return lines.map((line) => {
    // An act has no place in what a line says: JSON leaves it out.
    const said = JSON.stringify(line.said);
    const nth = met.get(said) ?? 0;
    met.set(said, nth + 1);
    return { ...line, key: `${said}#${nth}` };
  });
}

const unread = (
  what: Extract<SignLineSaid, { readonly of: 'unread' }>['what'],
  retry: () => void,
): Omit<SignLine, 'key'> => ({ said: { of: 'unread', what, retry }, things: [] });

/** The panel rows, the walkway or the roofs that a line of the engineer's list is about. */
export function thingsLookedAt(
  document: StudioDocument | null,
  at: EngineerLookAt,
): readonly string[] {
  const steel = document?.steel;
  switch (at.kind) {
    case 'rows':
      return at.rows;
    case 'frame':
      return (steel?.rows ?? []).filter(({ frame }) => frame === at.id).map(({ row }) => row);
    case 'walk':
      return (steel?.walks ?? [])
        .filter(({ id }) => walkNumberOf(id) === at.number)
        .map(({ id }) => id);
    case 'roofs':
      return document?.roofs.map(({ id }) => id) ?? [];
  }
}

/** What a note is about: the roofs or the rows of steel that it names. */
function thingsOfNote(note: EngineerNote, tables: EngineerScreen['tables']): readonly string[] {
  if ('roofs' in note && typeof note.roofs !== 'number') {
    return note.roofs.map((roof) => (typeof roof === 'string' ? roof : roof.id));
  }
  const numbers =
    note.kind === 'low_edge'
      ? note.named
      : note.kind === 'caps'
        ? note.legs.map(({ row }) => row)
        : [];
  return [...new Set(numbers)].flatMap((number) => tables[number - 1] ?? []);
}

export function steelLinesOf(engineer: EngineerScreen | null, steel: StepRead<unknown>): LinesRead {
  if (engineer === null) return { lines: [], coming: steel.kind !== 'none' };
  const { faults, list, place, tables, weatherRetry } = engineer;
  const { starts, torqueNm } = list;
  const lines = keyed([
    ...(steel.kind === 'failed' ? [unread('steel', steel.retry)] : []),
    ...faults.map((fault) => ({ said: { of: 'fault', fault } as const, things: fault.rows })),
    ...list.notes.flatMap((note) =>
      // It only sums up the faults, which each have a line.
      note.kind === 'marked'
        ? []
        : [{ said: { of: 'note', note } as const, things: thingsOfNote(note, tables) }],
    ),
    ...(starts.length === 0 && torqueNm === null
      ? []
      : [{ said: { of: 'starts', starts, torqueNm } as const, things: [] }]),
    ...(weatherRetry === null ? [] : [unread('weather', weatherRetry)]),
  ]);
  const placeComing = weatherRetry === null && place.codeWind.kind === 'coming';
  const making = steel.kind === 'making' || (steel.kind === 'made' && steel.coming);
  return { lines, coming: making || placeComing };
}

/** The numbers nobody can read off the design: a person has to know them. */
function asksPerson({ check, tone }: CheckRow): boolean {
  if (tone !== null) return true;
  switch (check.kind) {
    case 'cold':
    case 'breaker_strength':
    case 'panel_guess':
    case 'no_rule':
    case 'no_load':
    case 'ground':
    case 'inside_metres':
      return true;
    case 'phases':
      return check.phases === null;
    case 'diesel':
      return check.has === null;
    case 'surge_ac':
      return check.unknown;
    case 'input':
    case 'battery_cable':
      return check.guessed;
    default:
      return false;
  }
}

/** The inverter, the string or the cable that a line names by its number or its name, or the roof or the thing on it. */
function thingsWired(
  about: FaultRow['fault'] | CheckRow['check'],
  { boxes, strings }: StudioWiring,
): readonly string[] {
  if ('cable' in about) return [about.cable];
  if ('string' in about && about.string !== null) return idsAt(strings, about.string);
  if ('box' in about) {
    return typeof about.box === 'string' ? [about.box] : idsAt(boxes, about.box);
  }
  switch (about.kind) {
    case 'meter_gone':
      return [caseNameOf(about.of)];
    case 'la_low':
      return [about.id];
    case 'joins':
      return [caseNameOf('joins')];
    case 'battery':
      return [caseNameOf(`battery:${about.joins}`)];
    case 'breaker_strength':
    case 'phases':
      return [caseNameOf('meter')];
    default:
      return [];
  }
}

const idsAt = (all: readonly { readonly id: string }[], nth: number): readonly string[] =>
  all.slice(nth - 1, nth).map(({ id }) => id);

export function electricLinesOf(said: WiringSaid | null): LinesRead {
  if (said === null) return { lines: [], coming: true };
  const { faults, checks, count, waits, wiring, retry } = said;
  const lines = keyed([
    ...(waits === 'failed' ? [unread('wiring', retry)] : []),
    ...faults.map((row) => ({
      said: { of: 'wiring_fault', row, count } as const,
      things: thingsWired(row.fault, wiring),
    })),
    ...checks.filter(asksPerson).map(({ check, tone }) => ({
      said: { of: 'check', check, tone } as const,
      things: thingsWired(check, wiring),
    })),
  ]);
  return { lines, coming: waits === 'coming' };
}

/** The lines as they lead to the house: one of a thing that stands there no more leads nowhere. */
export const linesOnHouse = (read: LinesRead, house: HouseDrawn | null): LinesRead =>
  house === null
    ? read
    : {
        ...read,
        lines: read.lines.map((line) =>
          line.things.some((name) => pointsOfThings([name], house).length > 0)
            ? line
            : { ...line, things: [] },
        ),
      };

/** The checks that only say how the wiring is. */
export const plainChecksOf = (said: WiringSaid | null): readonly CheckRow[] =>
  said?.checks.filter((row) => !asksPerson(row)) ?? [];
