import type { StudioDocument } from './document';
import { filledCells } from './panel-rows';
import { endsOnBox, type WiredString } from './wiring';
import type { StringId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { inputFitOf, panelsOn, stringsAt, type WiringWork, wiringWorkOf } from './wiring-work';

/** A string a person made that a change of the panels would break. */
export interface WiringLost {
  readonly string: StringId;
  /** What a person reads it as: its place in the list before the change, from 1. */
  readonly nth: number;
  readonly panels: number;
  /** How many panels stay on it; 0 where it goes. */
  readonly now: number;
}

/**
 * A string that is right by its panels: long enough and not too long, of one model, like its twins, and
 * with no more of them than its input carries.
 */
function stands(work: WiringWork, string: WiredString): boolean {
  const panels = panelsOn(work, string);
  const [first] = panels;
  if (first === undefined) return false;
  if (!endsOnBox(string.to)) return true;
  const { kind } = work.site;
  if (panels.some((panel) => kind(panel)?.id !== kind(first)?.id)) return false;
  const twins = stringsAt(work, string.to);
  const fit = inputFitOf(work, string.to, first);
  if (fit !== null) {
    const { least, never } = fit.span;
    if (panels.length < least || panels.length > never || twins.length > fit.room) return false;
  }
  return twins.every((twin) => panelsOn(work, twin).length === panels.length);
}

/**
 * The strings a person made that a change of the panels would break: one that goes
 * with its panels, gets a length that does not fit, or is no longer like its twin. One that was wrong
 * before is not named, and a change of the wiring alone never is.
 */
export function wiringLostOf(
  before: StudioDocument,
  after: StudioDocument,
  rules: WiringRules,
): readonly WiringLost[] {
  if (before.wiring === undefined || before.panels === after.panels) return [];
  const byHand = before.wiring.strings.some(({ setBy }) => setBy === 'person');
  if (!byHand) return [];
  const was = wiringWorkOf(before, before.wiring, rules);
  const now = after.wiring === undefined ? null : wiringWorkOf(after, after.wiring, rules);
  return before.wiring.strings.flatMap((string, i): readonly WiringLost[] => {
    if (string.setBy !== 'person' || !stands(was, string)) return [];
    const left = now?.strings.get(string.id);
    if (now !== null && left !== undefined && stands(now, left)) return [];
    return [
      {
        string: string.id,
        nth: i + 1,
        panels: panelsOn(was, string).length,
        now: now === null || left === undefined ? 0 : panelsOn(now, left).length,
      },
    ];
  });
}

/** The design with those strings no more a person's own: they said yes to losing them, so nobody asks again. */
export function stringsTakenBackOn(
  document: StudioDocument,
  strings: ReadonlySet<StringId>,
): StudioDocument {
  const { wiring } = document;
  if (wiring === undefined || strings.size === 0) return document;
  const given = wiring.strings.map(
    (string): WiredString => (strings.has(string.id) ? { ...string, setBy: 'system' } : string),
  );
  return { ...document, wiring: { ...wiring, strings: given } };
}

/** How many rows a change takes away, where it does nothing else to the panels; 0 where it does. */
export function rowsTakenOf(before: StudioDocument, after: StudioDocument): number {
  const was = new Map(before.panels?.rows.map((row) => [row.id, filledCells(row).length]));
  const now = after.panels?.rows ?? [];
  const same = now.every((row) => was.get(row.id) === filledCells(row).length);
  return same ? was.size - now.length : 0;
}
