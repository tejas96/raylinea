import type { StudioDocument } from './document';
import {
  type CableHand,
  type CablePoint,
  type EarthPit,
  endsOnBox,
  type StudioWiring,
  type WiredBoard,
  type WirePlace,
  type WiringAir,
} from './wiring';
import { batteryAt, batterySet } from './wiring-battery';
import { bendsFollowed } from './wiring-bends';
import { boardName } from './wiring-boards';
import { factSet } from './wiring-facts-edit';
import type { BoxId, CableName, ModelId, StringId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { type PanelAt, panelKey, panelsOfRuns, rowsRead, runsOfPanels } from './wiring-runs';
import type { StoodThing } from './wiring-things';
import { wiringTidied } from './wiring-tidied';

/**
 * What a person does to the things of a wiring that are not strings (`T-M05-006`): an inverter, the meter
 * or a board on another place, a cable bent or of another size, an earth pit moved, a number typed. None of
 * these changes a string, but the one that takes an inverter away.
 */

/** A thing of the wiring that a finger moves. */
export type WiredThing =
  | StoodThing
  | { readonly of: 'meter' }
  /** The main electrical panel, where solar joins. */
  | { readonly of: 'joins' }
  | { readonly of: 'board'; readonly board: Omit<WiredBoard, 'place'> };

/** What *Move* holds: one thing, or all inverters. */
export type InHand = WiredThing | { readonly of: 'all' };

/** Some of a list with one of them in the place of the one of its name, or at the end. */
function withOne<Item>(
  items: readonly Item[] | undefined,
  one: Item,
  nameOf: (item: Item, i: number) => string,
  name: string,
): readonly Item[] {
  const held = items ?? [];
  const at = held.findIndex((item, i) => nameOf(item, i) === name);
  return at < 0 ? [...held, one] : held.map((item, i) => (i === at ? one : item));
}

/** Where a person put a thing; `null` for a board, the panel or the meter that nobody placed. */
export function placeGiven(wiring: StudioWiring, thing: WiredThing): WirePlace | null {
  switch (thing.of) {
    case 'box':
      return wiring.boxes.find(({ id }) => id === thing.box)?.place ?? null;
    case 'battery':
      return batteryAt(wiring, thing.joins)?.place ?? null;
    case 'board': {
      const name = boardName(thing.board);
      return wiring.boards?.find((each) => boardName(each) === name)?.place ?? null;
    }
    default:
      return wiring[thing.of] ?? null;
  }
}

/** The wiring with a thing at another place. `stood`: where a board stood that nobody had moved before. */
export function thingMoved(
  wiring: StudioWiring,
  thing: WiredThing,
  place: WirePlace,
  stood: WirePlace | null = null,
): StudioWiring {
  switch (thing.of) {
    case 'meter': {
      const moved = { ...wiring, meter: place };
      // With a main electrical panel no cable of the solar ends at the meter.
      return wiring.meter === undefined || wiring.joins !== undefined
        ? moved
        : bendsFollowed(moved, { of: 'joins' }, wiring.meter.at, place.at);
    }
    case 'joins': {
      const was = wiring.joins ?? wiring.meter;
      const moved = { ...wiring, joins: place };
      return was === undefined ? moved : bendsFollowed(moved, thing, was.at, place.at);
    }
    case 'board': {
      const board: WiredBoard = { ...thing.board, place };
      const was = placeGiven(wiring, thing) ?? stood;
      const boards = withOne(wiring.boards, board, boardName, boardName(board));
      const moved = { ...wiring, boards };
      return was === null ? moved : bendsFollowed(moved, thing, was.at, place.at);
    }
    case 'battery': {
      const was = batteryAt(wiring, thing.joins);
      if (was === null) return wiring;
      const moved = batterySet(wiring, thing.joins, { ...was, place });
      return bendsFollowed(moved, thing, was.place.at, place.at);
    }
    default: {
      const was = wiring.boxes.find(({ id }) => id === thing.box);
      if (was === undefined) return wiring;
      const boxes = wiring.boxes.map((box) => (box === was ? { ...box, place } : box));
      return bendsFollowed({ ...wiring, boxes }, thing, was.place.at, place.at);
    }
  }
}

/**
 * The wiring with a board where the studio stands it again, or with solar joining at the meter again;
 * `null` where no person moved that thing. `homeOf`: where a board stands in the wiring without that move.
 */
export function thingPutBack(
  wiring: StudioWiring,
  thing: Extract<WiredThing, { readonly of: 'board' | 'joins' }>,
  homeOf: (wiring: StudioWiring) => WirePlace | null = () => null,
): StudioWiring | null {
  if (thing.of === 'joins') {
    const { joins, ...rest } = wiring;
    if (joins === undefined) return null;
    return rest.meter === undefined ? rest : bendsFollowed(rest, thing, joins.at, rest.meter.at);
  }
  const { boards = [], ...rest } = wiring;
  const was = boards.find((each) => boardName(each) === boardName(thing.board));
  if (was === undefined) return null;
  const left = boards.filter((each) => each !== was);
  const back = left.length === 0 ? rest : { ...rest, boards: left };
  const home = homeOf(back);
  return home === null ? back : bendsFollowed(back, thing, was.place.at, home.at);
}

/**
 * The design without an inverter: its strings go with it, so their panels are on no string, and so does
 * all else that names it (`wiringTidied`). The other inverters stay as they are.
 */
export function boxTakenAway(
  document: StudioDocument,
  wiring: StudioWiring,
  box: BoxId,
  rules: WiringRules,
): StudioWiring {
  const left: StudioWiring = {
    ...wiring,
    boxes: wiring.boxes.filter(({ id }) => id !== box),
    strings: wiring.strings.filter(({ to }) => !endsOnBox(to) || to.box !== box),
  };
  return wiringTidied({ ...document, wiring: left }, rules).wiring ?? left;
}

/** The wiring with some free panels that a person leaves on no string: they are not asked about again. */
export function panelsLeftOut(
  { panels }: Pick<StudioDocument, 'panels'>,
  wiring: StudioWiring,
  out: readonly PanelAt[],
): StudioWiring {
  const held = panelsOfRuns(wiring.leftOut ?? []);
  const all = new Map([...held, ...out].map((panel) => [panelKey(panel), panel]));
  if (all.size === 0) return wiring;
  // Side by side in their rows, so a whole row is one stretch.
  const inRows = [...all.values()].sort((a, b) => a.row.localeCompare(b.row) || a.cell - b.cell);
  return { ...wiring, leftOut: runsOfPanels(inRows, rowsRead(panels?.rows ?? [])) };
}

/** The wiring with one cable changed; with no point and no size of its own it is the studio's again. */
export function cableHandSet(
  wiring: StudioWiring,
  cable: CableName,
  change: { readonly points?: readonly CablePoint[]; readonly mm2?: number | null },
): StudioWiring {
  const { bends = [], ...rest } = wiring;
  const was = bends.find((bend) => bend.cable === cable);
  const { points = was?.points ?? [], mm2 = was?.mm2 ?? null } = change;
  // The shift of its points on the ground is that of the points it had.
  const shift = change.points === undefined && was?.shiftBy ? { shiftBy: was.shiftBy } : {};
  const next: CableHand = { cable, points, ...shift, ...(mm2 === null ? {} : { mm2 }) };
  const others = bends.filter((bend) => bend.cable !== cable);
  const now = points.length === 0 && mm2 === null ? others : [...others, next];
  return now.length === 0 ? rest : { ...rest, bends: now };
}

/** Which cables one size is picked for: all strings share one, since a person buys one drum. */
export const cablesSized = (
  wiring: StudioWiring,
  cables: readonly CableName[],
  mm2: number | null,
): StudioWiring => cables.reduce((now, cable) => cableHandSet(now, cable, { mm2 }), wiring);

/** The wiring with an earth pit at another place: the one kept `at` there, else a new one. */
export const pitMoved = (wiring: StudioWiring, pit: EarthPit, at: number | null): StudioWiring => {
  const kept = wiring.pits ?? [];
  const pits = at === null ? [...kept, pit] : kept.map((each, i) => (i === at ? pit : each));
  return { ...wiring, pits };
};

/** The wiring with a number typed that a model's datasheet does not give; `null`: it is guessed again. */
export const factTyped = (
  wiring: StudioWiring,
  model: ModelId,
  path: string,
  value: number | null,
): StudioWiring => ({
  ...wiring,
  models: wiring.models.map((each) => {
    if (each.id !== model) return each;
    const filled = each.filledIn.filter((one) => one !== path);
    return {
      ...each,
      spec: factSet(each.spec, path, value),
      filledIn: value === null ? filled : [...filled, path],
    };
  }),
});

/** The wiring for another air: what a person typed, or the station's own again. */
export const airSet = (wiring: StudioWiring, air: WiringAir): StudioWiring => ({ ...wiring, air });

/** The wiring with the most that may go out to the street; `null`: all of it. */
export function exportSet(wiring: StudioWiring, kw: number | null): StudioWiring {
  const { exportKw: _was, ...rest } = wiring;
  return kw === null ? rest : { ...rest, exportKw: kw };
}

/** The wiring once a person said whether a diesel set stands on the site. */
export const dieselSet = (wiring: StudioWiring, diesel: boolean): StudioWiring => ({
  ...wiring,
  diesel,
});

/** The wiring with the shade on a string left as it is: it is not asked about again. */
export const shadeLeft = (wiring: StudioWiring, id: StringId): StudioWiring => ({
  ...wiring,
  strings: wiring.strings.map((each) => (each.id === id ? { ...each, shadeLeft: true } : each)),
});

/** The wiring with the plus and the minus end of one string changed over: no panel moves. */
export const endsSwapped = (wiring: StudioWiring, id: StringId): StudioWiring => ({
  ...wiring,
  strings: wiring.strings.map((string) => {
    if (string.id !== id) return string;
    const { flip, ...rest } = string;
    return flip === true ? rest : { ...rest, flip: true };
  }),
});
