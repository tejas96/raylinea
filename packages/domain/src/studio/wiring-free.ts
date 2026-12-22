import type { StudioDocument } from './document';
import type { StudioWiring } from './wiring';
import { stringPainted } from './wiring-hand-inputs';
import type { StringId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { stringHolds, wiringReadOf } from './wiring-reads';
import type { PanelAt } from './wiring-runs';

/** So many strings are tried, the ones with the most room first: more would keep a person waiting. */
const TRIED = 24;

/**
 * Panels on no string put on the one string that takes them all with nothing wrong after (`T-M05-006`,
 * `E02`): the lead to it may be long, which is why the maker left them. `null` where none does.
 */
export function freeJoined(
  document: StudioDocument,
  wiring: StudioWiring,
  free: readonly PanelAt[],
  rules: WiringRules,
): { readonly string: StringId; readonly wiring: StudioWiring } | null {
  if (free.length === 0) return null;
  const { strings } = wiringReadOf(document, wiring, rules);
  const room = strings
    .filter(({ span, panels }) => span !== null && panels.length + free.length <= span.most)
    .sort((a, b) => a.panels.length - b.panels.length);
  for (const { string } of room.slice(0, TRIED)) {
    const next = stringPainted(document, wiring, string.id, free, true, rules);
    const after = wiringReadOf(document, next, rules);
    const holds = after.strings.some(({ faults }) => stringHolds(faults[0] ?? null));
    if (!holds && after.free.length === 0) return { string: string.id, wiring: next };
  }
  return null;
}
