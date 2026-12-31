import type { WiringMarketFacts } from '../format/wiring-facts';
import type { StringCable, WiringCables } from './cables';
import type { SurgeAsked } from './device-sheets';
import type { StudioDocument } from './document';
import type { PanelFacts } from './panels';
import { rodsOf } from './panels-safety';
import { between } from './roof-shape';
import type { StudioWiring, WirePlace } from './wiring';
import {
  type CablePick,
  type CableWork,
  cableFor,
  carriesIt,
  copperOf,
  losesTooMuch,
  lossPercent,
  percentPerOhm,
  pickOf,
} from './wiring-cable-size';
import type { BoxId, StringId } from './wiring-ids';
import { stringFuseOf, type WiringRules, worksAt } from './wiring-lengths';
import { type BatteryWork, batteriesWorked } from './wiring-protect-battery';
import { type CombinerWork, combinersWorked } from './wiring-protect-combiner';
import { caseEarthMm2, type EarthWork, earthWorked } from './wiring-protect-earth';
import { type CableState, type GridPart, gridPartsOf, SPARE_TIMES } from './wiring-protect-grid';
import type { BoxLoad, WiringRead } from './wiring-reads';
import { turnBetween } from './wiring-site';
import type { StringRead } from './wiring-string-reads';

/**
 * What keeps a wiring safe: the size of each cable and what it loses, the fuses, the
 * breakers, the SPDs, the switches and the earth, each by the market's own rule.
 */

/** A string's cable and its fuse. */
export interface StringWork {
  readonly string: StringId;
  readonly nth: number;
  /** Plus and minus together, with the spare that is bought. */
  readonly metres: number;
  /** The longer one of its two ways. */
  readonly wayM: number;
  /** `null`: it needs none, or none of the market's sizes fits (`needsFuse`). */
  readonly fuseA: number | null;
  readonly needsFuse: boolean;
  readonly pick: CablePick;
  readonly lossPercent: number;
  readonly state: CableState;
  readonly work: CableWork;
}

/** What stands with an inverter. */
export interface BoxWork {
  readonly box: BoxId;
  readonly nth: number;
  /** What its whole way to where solar joins loses, in percent. */
  readonly lossPercent: number;
  /** Surge parts at both ends of its panels' way. */
  readonly surgeDcBoth: boolean;
  /** A switch of its own for the panels' side: its datasheet names none inside. */
  readonly dcSwitch: boolean;
  /** One more where the cable enters the house. */
  readonly insideSwitch: boolean;
  /** Its breaker stands out of sight or too far, so it is no switch for it. */
  readonly acSwitch: boolean;
  /** Its own earth wire. */
  readonly earthMm2: number;
}

export interface WiringWorked {
  readonly strings: readonly StringWork[];
  readonly boxes: readonly BoxWork[];
  readonly grid: readonly GridPart[];
  readonly batteries: readonly BatteryWork[];
  readonly combiners: readonly CombinerWork[];
  /** An LA stands on a roof: thicker earthing cable, and stronger SPDs. */
  readonly rod: boolean;
  readonly earthMm2: number;
  readonly earth: EarthWork;
}

const HAIR = 1e-9;

export const surgeAskedOf = ({ rod }: Pick<WiringWorked, 'rod'>): SurgeAsked =>
  rod ? 'type_1_2' : 'type_2';

/**
 * From how many strings on an input each needs a fuse: the others can then push more into one than its
 * panels stand. `null` while the datasheet does not say.
 */
export function fuseFrom(
  { iscA, maxFuseA }: Pick<PanelFacts, 'iscA' | 'maxFuseA'>,
  { facts }: WiringRules,
): number | null {
  if (iscA === null || iscA <= 0) return null;
  return Math.floor((maxFuseA ?? facts.strings.panelMaxFuseA) / iscA + HAIR) + 2;
}

/** Whether so many strings on one input each need a fuse. */
export const needsFuseOf = (
  panel: Pick<PanelFacts, 'iscA' | 'maxFuseA'>,
  twins: number,
  rules: WiringRules,
): boolean => twins >= (fuseFrom(panel, rules) ?? Number.POSITIVE_INFINITY);

/** What a string's cable has to do; `null` while a datasheet does not say. */
function stringWork(
  { span, panels, twins }: StringRead,
  panel: PanelFacts | undefined,
  cable: StringCable,
  { air }: StudioWiring,
  rules: WiringRules,
): Pick<StringWork, 'work' | 'fuseA' | 'needsFuse'> | null {
  if (panel === undefined || span === null || panel.iscA === null) return null;
  const at = worksAt(panel, span, panels.length);
  if (at === null) return null;
  const { facts } = rules;
  const needsFuse = needsFuseOf(panel, twins.length, rules);
  const fuseA = needsFuse ? stringFuseOf(panel, rules) : null;
  return {
    ...{ fuseA, needsFuse },
    work: {
      carryA: Math.max(Math.max(panel.iscA, at.amps) * facts.breaker.times, fuseA ?? 0),
      heatC: air.hotC + facts.strings.riseFrameC,
      percentPerOhm: percentPerOhm(at.amps, at.volts),
      metres: cable.metres * SPARE_TIMES,
    },
  };
}

/** Whether a cable of a string is right. */
export function stringCableState(
  pick: CablePick,
  work: CableWork,
  { dcCable, loss }: WiringMarketFacts,
): CableState {
  const list = copperOf(dcCable);
  if (!carriesIt(list, pick, work)) return 'cannot';
  return losesTooMuch(lossPercent(list, pick, work), loss.dcPercent) ? 'loses' : 'good';
}

/** A size a person may pick for a string's cable, with what it loses then. */
export interface CableOption {
  readonly mm2: number;
  readonly lossPercent: number;
  readonly state: CableState;
}

/** Every size of the market's list for a string: what each would lose. One that cannot carry it is not among them. */
export const stringCableOptions = (
  { work }: Pick<StringWork, 'work'>,
  { facts }: WiringRules,
): readonly CableOption[] => {
  const list = copperOf(facts.dcCable);
  return list.sizes
    .map(({ mm2 }) => {
      const pick = pickOf(list, mm2);
      return {
        mm2,
        lossPercent: lossPercent(list, pick, work),
        state: stringCableState(pick, work, facts),
      };
    })
    .filter(({ state }) => state !== 'cannot');
};

function stringsWorked(
  document: StudioDocument,
  wiring: StudioWiring,
  read: WiringRead,
  cables: WiringCables,
  rules: WiringRules,
): readonly StringWork[] {
  const kinds = new Map((document.panels?.kinds ?? []).map(({ id, spec }) => [id, spec]));
  const rows = new Map((document.panels?.rows ?? []).map(({ id, kind }) => [id, kinds.get(kind)]));
  const byId = new Map(cables.strings.map((cable) => [cable.string, cable]));
  const picked = new Map((wiring.bends ?? []).map(({ cable, mm2 }) => [cable, mm2]));
  const { dcCable, loss } = rules.facts;
  const list = copperOf(dcCable);
  return read.strings.flatMap((each): StringWork[] => {
    const { id } = each.string;
    const cable = byId.get(id);
    const panel = rows.get(each.panels[0]?.row ?? '');
    const need = cable === undefined ? null : stringWork(each, panel, cable, wiring, rules);
    if (cable === undefined || need === null) return [];
    const { work, fuseA, needsFuse } = need;
    const mm2 = picked.get(`string:${id}`);
    const own = cableFor(list, work, loss.dcPercent);
    const pick = mm2 === undefined ? own : pickOf(list, mm2);
    if (pick === null) return [];
    return [
      {
        ...{ string: id, nth: each.nth, fuseA, needsFuse, pick, work },
        metres: work.metres,
        wayM: cable.longestM,
        lossPercent: lossPercent(list, pick, work),
        state: stringCableState(pick, work, rules.facts),
      },
    ];
  });
}

/** Two things on walls that look the same way to within this are taken as on one wall. */
const ONE_WALL_DEG = 10;

/** Whether a person at one place sees and reaches the other: on one wall, roof or ground, and not far. */
function atHand(from: WirePlace, to: WirePlace, mostM: number): boolean {
  if (from.on !== to.on) return false;
  if (from.on === 'roof' && to.on === 'roof' && from.roof !== to.roof) return false;
  const walls = 'upM' in from && 'upM' in to;
  if (walls && turnBetween(from.faceDeg, to.faceDeg) > ONE_WALL_DEG) return false;
  // Not by the cable: that goes down from one case and up to the next.
  const higherM = walls ? to.upM - from.upM : 0;
  return Math.hypot(between(from.at, to.at), higherM) <= mostM;
}

/** What stands with one inverter, once its cables are known. */
function boxWorked(
  { box, nth, spec, strings }: BoxLoad,
  worked: readonly StringWork[],
  grid: readonly GridPart[],
  board: WirePlace | null,
  facts: WiringMarketFacts,
): BoxWork {
  const way = grid.filter(({ from }) => from.includes(box.id));
  const toBoard = way.find(({ goes }) => goes === 'to_board');
  const mine = worked.filter((each) => strings.includes(each.nth));
  const { bothEndsPastM } = facts.surge;
  return {
    box: box.id,
    nth,
    lossPercent: way.reduce((sum, part) => sum + part.lossPercent, 0),
    surgeDcBoth: mine.some(({ wayM }) => wayM > bothEndsPastM),
    dcSwitch: spec?.dcSwitch !== 'yes',
    insideSwitch: box.place.on === 'inside',
    acSwitch: board !== null && !atHand(box.place, board, facts.breaker.switchPastM),
    earthMm2: caseEarthMm2(toBoard?.pick.mm2, facts.earth),
  };
}

/**
 * Every cable's size, every fuse, breaker, switch and earth wire of a wiring, once its cables are known;
 * `wiring`: as its meter makes it (`onMeter`).
 */
export function wiringWorkedOf(
  document: StudioDocument,
  wiring: StudioWiring,
  read: WiringRead,
  cables: WiringCables,
  rules: WiringRules,
): WiringWorked {
  const { facts } = rules;
  const strings = stringsWorked(document, wiring, read, cables, rules);
  const grid = gridPartsOf(wiring, cables, facts);
  const combiners = combinersWorked(document, wiring, read.strings, cables, strings, facts);
  const batteries = batteriesWorked(wiring, cables, facts);
  const rod = rodsOf(document).length > 0;
  const earthMm2 = rod ? facts.earth.wireWithRodMm2 : facts.earth.wireMm2;
  const picks = [...grid, ...batteries, ...combiners];
  return {
    ...{ strings, grid, rod, combiners, batteries, earthMm2 },
    boxes: read.boxes.map((load) => {
      const board = cables.stands.boards.find(({ from }) => from.includes(load.box.id));
      return boxWorked(load, strings, grid, board?.place ?? null, facts);
    }),
    earth: earthWorked(cables.earth, earthMm2, picks, facts.earth),
  };
}
