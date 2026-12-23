import type { StudioDocument } from './document';
import { endsOnBox, type StringOnBox, type StudioWiring, type WiredString } from './wiring';
import { refusedAt, stringTaken } from './wiring-hand-inputs';
import { shadeLeft } from './wiring-hand-things';
import type { StringId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { boxOf, panelsOn, stringsAt, type WiringWork, wiringWorkOf } from './wiring-work';

/** A string in shade on an input of its own (`T-M05-006`, `E04`): it no longer pulls down the one beside it. */

/** A free input of its own inverter for a string that shares its input now; `null` with none that suits it. */
function ownInputIn(work: WiringWork, string: WiredString): StringOnBox | null {
  const { to } = string;
  if (!endsOnBox(to) || stringsAt(work, to).length < 2) return null;
  const panels = panelsOn(work, string);
  const inputs = [...(boxOf(work, to.box)?.inputs.keys() ?? [])].map((input) => ({ ...to, input }));
  const suits = (at: StringOnBox) =>
    stringsAt(work, at).length === 0 && refusedAt(work, at, panels, string.id) === null;
  return inputs.find(suits) ?? null;
}

/** The input, from 0, that a string in shade could have for itself. */
export function ownInputOf(
  document: StudioDocument,
  wiring: StudioWiring,
  id: StringId,
  rules: WiringRules,
): number | null {
  const work = wiringWorkOf(document, wiring, rules);
  const string = work.strings.get(id);
  return string === undefined ? null : (ownInputIn(work, string)?.input ?? null);
}

/** The wiring with a string in shade on an input of its own; that is the answer to its shade too. */
export function stringAlone(
  document: StudioDocument,
  wiring: StudioWiring,
  id: StringId,
  rules: WiringRules,
): StudioWiring {
  const input = ownInputOf(document, wiring, id, rules);
  const to = wiring.strings.find((string) => string.id === id)?.to;
  if (input === null || to === undefined || !endsOnBox(to)) return wiring;
  const next = stringTaken(document, wiring, id, { ...to, input }, rules);
  return next === null ? wiring : shadeLeft(next, id);
}
