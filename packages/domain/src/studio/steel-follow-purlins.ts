import { MM_PER_M } from '../format/measurement';
import { rowReachOf } from './panel-holds';
import type { PanelKind, PanelRow } from './panels';
import type { SteelHand } from './steel';
import { inPanelLine, type PanelReach } from './steel-panel-line';

/**
 * Where a hand's purlins go when the lines of panels of its table change: each is saved in metres up the
 * tilt from the table's low edge, so one whose panels went goes with them, and the others are measured
 * again.
 */

/** A row's saved place is rounded to the centimetre: a line this near a piece's edge stands on it. */
export const EDGE_M = 0.01;
const RADIANS = Math.PI / 180;
/** A place on a table, measured again, kept to the millimetre. */
export const toMm = (metres: number) => Math.round(metres * MM_PER_M) / MM_PER_M;

/** A list with nothing left in it is left out. */
export const some = <Item>(items: readonly Item[] | undefined): readonly Item[] | undefined =>
  items === undefined || items.length === 0 ? undefined : items;

/** What a row lost of its depth: its first metres, and the stretch past its new high edge. */
export interface TiersWent {
  readonly frontM: number;
  readonly backFromM: number;
  readonly backToM: number;
}

/** The purlins under the tiers a row still has or past its old high edge, measured again from its low one. */
const purlinsOn = (hand: SteelHand, { frontM, backFromM, backToM }: TiersWent) =>
  hand.purlins
    ?.filter(({ at }) => inPanelLine({ from: frontM, to: backFromM }, at) || at > backToM + EDGE_M)
    .map((one) => ({ ...one, at: Math.max(0, toMm(one.at - frontM)) }));

/** The hand with these of its purlins and their joins: none left, and the maker places its own. */
function purlinsLeft(hand: SteelHand, left: SteelHand['purlins']): SteelHand {
  const { purlins: _purlins, joins, ...rest } = hand;
  const purlins = some(left);
  const ids = new Set(purlins?.map(({ id }) => id));
  const kept = some(joins?.filter((join) => ids.has(join.purlin)));
  return {
    ...rest,
    ...(purlins === undefined ? {} : { purlins }),
    ...(kept === undefined ? {} : { joins: kept }),
  };
}

/** The hand with its purlins where the tiers they hold went. */
export const tiersOn = (hand: SteelHand, row: PanelRow, went: TiersWent | null): SteelHand =>
  went === null
    ? hand
    : { ...purlinsLeft(hand, purlinsOn(hand, went)), was: { ...hand.was, up: row.up } };

/** The lines of panels of a table, in metres up its tilt from the low edge of the row that leads it. */
function linesOf(table: readonly PanelRow[], kinds: readonly PanelKind[]): readonly PanelReach[] {
  const [lead] = table;
  const leadUpM = lead === undefined ? undefined : rowReachOf(lead, kinds)?.upM;
  if (lead === undefined || leadUpM === undefined) return [];
  const [turn, tilt] = [lead.turnDeg * RADIANS, lead.tilt.degrees * RADIANS];
  return table.flatMap((row) => {
    const reach = rowReachOf(row, kinds);
    if (reach === null) return [];
    const behindM =
      (lead.at.east - row.at.east) * Math.sin(turn) +
      (lead.at.north - row.at.north) * Math.cos(turn);
    const lowM = leadUpM + behindM / Math.cos(tilt) - reach.upM;
    const pitchM = (2 * reach.upM + row.gap.metres) / row.up;
    return Array.from({ length: row.up }, (_, tier) => {
      const from = lowM + tier * pitchM;
      return { from, to: from + pitchM - row.gap.metres };
    });
  });
}

/**
 * The hand of the row that leads `table` after the change, without the purlins that held a row behind it
 * before and hold no panel now: that row went from the table, or a line of its panels did. One that held
 * nothing before stays, and the maker says it.
 */
export function purlinsStanding(
  hand: SteelHand,
  was: {
    readonly hand: SteelHand;
    readonly lead: PanelRow;
    readonly behind: readonly PanelRow[];
  },
  table: readonly PanelRow[],
  kinds: readonly PanelKind[],
): SteelHand {
  if (hand.purlins === undefined || was.behind.length === 0) return hand;
  const under = (lines: readonly PanelReach[], at: number) =>
    lines.some(({ from, to }) => at >= from - EDGE_M && at <= to + EDGE_M);
  const before = linesOf([was.lead, ...was.behind], kinds);
  const after = linesOf(table, kinds);
  const held = new Set(
    was.hand.purlins?.filter(({ at }) => under(before, at)).map(({ id }) => id) ?? [],
  );
  const left = hand.purlins.filter(({ id, at }) => !held.has(id) || under(after, at));
  return left.length === hand.purlins.length ? hand : purlinsLeft(hand, left);
}
