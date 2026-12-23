import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { between } from './roof-shape';
import type { StudioWiring } from './wiring';
import { stringPainted } from './wiring-hand-inputs';
import type { StringId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { wiringReadOf } from './wiring-reads';
import type { PanelAt } from './wiring-runs';
import { wiringSiteOf } from './wiring-site';

/** So many strings are tried, the nearest first: more would keep a person waiting. */
const TRIED = 24;

/** Panels on no string that joined one. */
export interface FreeJoined {
  readonly string: StringId;
  readonly wiring: StudioWiring;
}

/**
 * Panels on no string put on the nearest string that takes them all with nothing wrong after (`T-M05-006`,
 * `E02`): the lead to it may be long, which is why the maker left them. `null` where none does.
 */
export function freeJoined(
  document: StudioDocument,
  wiring: StudioWiring,
  free: readonly PanelAt[],
  rules: WiringRules,
): FreeJoined | null {
  if (free.length === 0) return null;
  const { strings } = wiringReadOf(document, wiring, rules);
  const { spot } = wiringSiteOf(document);
  const spots = free.map(spot);
  const near = strings
    .filter(({ span, panels }) => span !== null && panels.length + free.length <= span.most)
    .map(({ string, panels }) => ({ string, farM: farOf(spots, panels.map(spot)) }))
    .sort((a, b) => a.farM - b.farM);
  for (const { string } of near.slice(0, TRIED)) {
    const next = stringPainted(document, wiring, string.id, free, true, rules);
    const after = wiringReadOf(document, next, rules);
    const mine = after.strings.find((each) => each.string.id === string.id);
    const box = after.boxes.find(({ nth }) => nth === mine?.box);
    // What is wrong elsewhere in the design is not this string's.
    const good = mine?.faults.length === 0 && box?.over === false;
    if (good && after.free.length === 0) return { string: string.id, wiring: next };
  }
  return null;
}

const farOf = (some: readonly GroundPoint[], others: readonly GroundPoint[]): number =>
  Math.min(...some.flatMap((a) => others.map((b) => between(a, b))));
