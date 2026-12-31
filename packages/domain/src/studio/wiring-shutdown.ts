import type { ShutdownAt, ShutdownStep, SuppliesSaid } from './drawing-safety-words';
import type { WiredAsk, WiringParts } from './wiring-parts';
import { acBoardsOf, mainBoardsOf } from './wiring-sources';

/**
 * How a person switches the solar off: one list, so the customer's page, the O&M manual and the plates on the boxes
 * never name another box or another order. First the grid's side, so that no switch for direct current opens under load; then
 * the panels' side; the battery last, as makers ask for it.
 */

/** The central inverters whose power goes to a transformer, past all boards of ours. */
export function boxesAlone({ wiring, facts }: Pick<WiredAsk, 'wiring' | 'facts'>): number {
  const boarded = new Set(acBoardsOf(wiring, facts.supply).flatMap(({ from }) => from));
  return wiring.boxes.filter(({ id }) => !boarded.has(id)).length;
}

/** The switch on the inverters; none where every datasheet says that there is none. */
function inverterStep({ read: { boxes } }: WiredAsk): ShutdownStep | null {
  const switched = boxes.filter(({ spec }) => spec?.dcSwitch !== 'no');
  if (switched.length === 0) return null;
  const sure =
    switched.length === boxes.length && switched.every(({ spec }) => spec?.dcSwitch === 'yes');
  return { at: 'inverter', many: switched.length, ...(sure ? {} : { unsure: true as const }) };
}

/** How many boards of the grid's side the wiring needs, also those that have no place yet. */
export function boardsNeeded({ wiring, facts }: Pick<WiredAsk, 'wiring' | 'facts'>) {
  const boards = acBoardsOf(wiring, facts.supply);
  return { boards: boards.length, mains: mainBoardsOf(boards).length };
}

export function shutdownOf(ask: WiredAsk, parts: WiringParts): readonly ShutdownStep[] {
  const { wiring, cables } = ask;
  const count = (at: ShutdownAt, many: number): ShutdownStep | null =>
    many === 0 ? null : { at, many };
  const { boards, mains } = boardsNeeded(ask);
  return [
    // A main board cuts off all that stand before it.
    mains === 0 ? count('board', boards) : count('main_board', mains),
    count('transformer', boxesAlone(ask)),
    inverterStep(ask),
    count('dc_box', parts.boxes.filter(({ dcdb }) => dcdb !== null).length),
    count('combiner', cables.combinerStands.length),
    count(
      'door',
      parts.boxes.reduce((sum, { atDoor }) => sum + atDoor, 0),
    ),
    count(
      'battery',
      (wiring.batteries ?? []).reduce((sum, { count: units }) => sum + units, 0),
    ),
  ].flatMap((step) => step ?? []);
}

/** Whether an inverter waits for direct current: its panels have power in daylight, also with no string yet. */
export const staysLive = ({ wiring }: Pick<WiredAsk, 'wiring'>): boolean => wiring.boxes.length > 0;

/** Whether cables of the panels come down to an inverter. */
export const sendsDc = ({ read }: Pick<WiredAsk, 'read'>): boolean =>
  read.strings.some(({ box }) => box !== null);

/** What feeds the house beside the solar. */
export const otherSupplies = ({ wiring }: Pick<WiredAsk, 'wiring'>): SuppliesSaid => ({
  battery: (wiring.batteries ?? []).length > 0,
  grid: wiring.grid !== 'none',
  generator: wiring.diesel ?? null,
});

/** The panels' cables that have no way yet, or a piece without one: no plan shows them, and no list counts their labels. */
export function dcWaysMissing({ cables, read }: Pick<WiredAsk, 'cables' | 'read'>): number {
  const { lost, strings, combinerStands, combiners } = cables;
  const gone = new Set([
    ...lost,
    ...strings.flatMap(({ string, jumpsLost }) => (jumpsLost > 0 ? [string] : [])),
  ]);
  // A line of small inverters sends no direct current down.
  const down = read.strings.filter(({ box, string }) => box !== null && gone.has(string.id));
  return down.length + (combinerStands.length - combiners.length);
}
