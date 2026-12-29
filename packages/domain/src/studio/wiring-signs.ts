import type { StringCable, WiringCables } from './cables';
import type { PlatePlace } from './drawing-safety-words';
import type { StringId } from './wiring-ids';
import type { WiredAsk, WiringParts } from './wiring-parts';
import { SPARE_TIMES } from './wiring-protect-grid';
import { boardsNeeded, boxesAlone, sendsDc } from './wiring-shutdown';

/** How many plates and labels a wiring takes. The BOM orders the danger plates and the connectors by the same counts. */

/** So many danger plates at one kind of place. */
export interface PlateStand {
  readonly at: PlatePlace;
  readonly many: number;
}

/** One on each box and each inverter, and one where a person goes up. `dc`: on what has the panels' direct current. */
export function dangerPlatesOf(
  ask: WiredAsk,
  { boxes }: WiringParts,
): Readonly<Record<'dc' | 'ac', readonly PlateStand[]>> {
  const { wiring, cables } = ask;
  const { boards, mains } = boardsNeeded(ask);
  const dc = sendsDc(ask);
  const stands = (all: readonly PlateStand[]) => all.filter(({ many }) => many > 0);
  return {
    dc: stands([
      { at: 'dc_box', many: boxes.filter(({ dcdb }) => dcdb !== null).length },
      { at: 'combiner', many: cables.combinerStands.length },
      { at: 'inverter', many: wiring.boxes.length },
      { at: 'way_up', many: dc ? 1 : 0 },
    ]),
    ac: stands([
      { at: 'board', many: boards },
      { at: 'main_board', many: mains },
      { at: 'transformer', many: boxesAlone(ask) },
      { at: 'way_up', many: dc ? 0 : 1 },
    ]),
  };
}

export const platesIn = (stands: readonly PlateStand[]): number =>
  stands.reduce((sum, { many }) => sum + many, 0);

/** Connectors: at both ends of a string, at one of a string on a combiner, and one for each cable between two rows. */
const PAIRS_A_STRING = 2;

export const connectorPairs = ({ jumps }: Pick<StringCable, 'jumps'>, combined: boolean): number =>
  (combined ? 1 : PAIRS_A_STRING) + jumps.length;

export const stringsOnCombiners = ({
  combinerStands,
}: Pick<WiringCables, 'combinerStands'>): ReadonlySet<StringId> =>
  new Set(combinerStands.flatMap(({ strings }) => strings));

/** The pairs of connectors of all strings that send direct current down. */
export function connectorPairsOf({ cables }: Pick<WiredAsk, 'cables'>): number {
  const combined = stringsOnCombiners(cables);
  return cables.strings
    .filter(({ box }) => box !== null)
    .reduce((sum, cable) => sum + connectorPairs(cable, combined.has(cable.string)), 0);
}

/** How far the panels' direct current goes in pipes, in metres: a stretch that strings share is there once. */
export function dcPipeM({ cables, worked }: Pick<WiredAsk, 'cables' | 'worked'>): number {
  const down = new Set(cables.strings.flatMap(({ box, string }) => (box === null ? [] : [string])));
  const shared = cables.stretches.filter((stretch) => stretch.cables.some((id) => down.has(id)));
  const thick = worked.combiners.reduce((sum, { metres }) => sum + metres / SPARE_TIMES / 2, 0);
  return shared.reduce((sum, { metres }) => sum + metres, thick);
}
