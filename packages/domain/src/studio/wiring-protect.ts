import type { WiringMarketFacts } from '../format/wiring-facts';
import type { StringCable, WiringCables } from './cables';
import type { StudioDocument } from './document';
import type { PanelFacts } from './panels';
import { rodsOf } from './panels-safety';
import type { StudioWiring } from './wiring';
import {
  type CablePick,
  type CableWork,
  cableFor,
  carriesIt,
  lossPercent,
  percentPerOhm,
} from './wiring-cable-size';
import type { BoxId, StringId } from './wiring-ids';
import { stringFuseOf, type WiringRules } from './wiring-lengths';
import {
  ampsTogether,
  type CableState,
  type GridPart,
  gridPartsOf,
  SPARE_TIMES,
} from './wiring-protect-grid';
import type { BoxLoad, StringRead, WiringRead } from './wiring-reads';

/**
 * What keeps a wiring safe (`T-M05-006`): the size of each cable and what it loses, the fuses, the
 * breakers, the surge parts, the switches and the earth, each by the market's own rule.
 */

/** A string's cable and its fuse. */
export interface StringWork {
  readonly string: StringId;
  readonly nth: number;
  /** Plus and minus together, with the spare that is bought. */
  readonly metres: number;
  /** The longer one of its two ways. */
  readonly wayM: number;
  /** `null`: it needs none. */
  readonly fuseA: number | null;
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
  readonly acWayM: number;
  /** Surge parts at both ends of its panels' way, and of its way to the grid. */
  readonly surgeDcBoth: boolean;
  readonly surgeAcBoth: boolean;
  /** A switch of its own for the panels' side: its datasheet names none inside. */
  readonly dcSwitch: boolean;
  /** One more where the cable enters the house. */
  readonly insideSwitch: boolean;
  /** Its breaker stands too far to be a switch for it. */
  readonly acSwitch: boolean;
  /** Its own earth wire. */
  readonly earthMm2: number;
}

export interface WiringWorked {
  readonly strings: readonly StringWork[];
  readonly boxes: readonly BoxWork[];
  readonly grid: readonly GridPart[];
  /** All inverters together, on the phase that carries the most. */
  readonly amps: number;
  /** A lightning rod stands on a roof: thicker earth wire, and stronger surge parts. */
  readonly rod: boolean;
  readonly earthMm2: number;
}

const HAIR = 1e-9;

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

/** What a string's cable has to do; `null` while a datasheet does not say. */
function stringWork(
  { span, panels, twins }: StringRead,
  panel: PanelFacts | undefined,
  cable: StringCable,
  { air }: StudioWiring,
  rules: WiringRules,
): { readonly work: CableWork; readonly fuseA: number | null } | null {
  if (panel === undefined || span === null || panel.iscA === null || panel.impA === null)
    return null;
  const { facts } = rules;
  const fuseA =
    twins.length >= (fuseFrom(panel, rules) ?? Number.POSITIVE_INFINITY)
      ? stringFuseOf(panel, rules)
      : null;
  return {
    fuseA,
    work: {
      carryA: Math.max(panel.iscA * facts.breaker.times, fuseA ?? 0),
      heatC: air.hotC + facts.strings.riseFrameC,
      percentPerOhm: percentPerOhm(panel.impA, span.volts.hotV * panels.length),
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
  if (!carriesIt(dcCable, pick, work)) return 'cannot';
  return lossPercent(dcCable, pick, work) > loss.dcPercent + HAIR ? 'loses' : 'good';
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
): readonly CableOption[] =>
  facts.dcCable.sizes
    .map(({ mm2 }) => {
      const pick = { mm2, sideBySide: 1 };
      return {
        mm2,
        lossPercent: lossPercent(facts.dcCable, pick, work),
        state: stringCableState(pick, work, facts),
      };
    })
    .filter(({ state }) => state !== 'cannot');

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
  return read.strings.flatMap((each): StringWork[] => {
    const { id } = each.string;
    const cable = byId.get(id);
    const panel = rows.get(each.panels[0]?.row ?? '');
    const need = cable === undefined ? null : stringWork(each, panel, cable, wiring, rules);
    if (cable === undefined || need === null) return [];
    const { work, fuseA } = need;
    const mm2 = picked.get(`string:${id}`);
    const own = cableFor(dcCable, work, loss.dcPercent);
    const pick = mm2 === undefined ? own : { mm2, sideBySide: 1 };
    if (pick === null) return [];
    return [
      {
        ...{ string: id, nth: each.nth, fuseA, pick, work },
        metres: work.metres,
        wayM: cable.longestM,
        lossPercent: lossPercent(dcCable, pick, work),
        state: stringCableState(pick, work, rules.facts),
      },
    ];
  });
}

/** What stands with one inverter, once its cables are known. */
function boxWorked(
  { box, nth, spec, strings }: BoxLoad,
  worked: readonly StringWork[],
  grid: readonly GridPart[],
  facts: WiringMarketFacts,
): BoxWork {
  const way = grid.filter(({ boxes }) => boxes.includes(box.id));
  const toBoard = way.find(({ goes }) => goes === 'to_board');
  const acWayM = way.reduce((sum, { metres }) => sum + metres / SPARE_TIMES, 0);
  const mine = worked.filter((each) => strings.includes(each.nth));
  const { bothEndsPastM } = facts.surge;
  return {
    box: box.id,
    nth,
    acWayM,
    lossPercent: way.reduce((sum, part) => sum + part.lossPercent, 0),
    surgeDcBoth: mine.some(({ wayM }) => wayM > bothEndsPastM),
    surgeAcBoth: acWayM > bothEndsPastM,
    dcSwitch: spec?.dcSwitch !== 'yes',
    insideSwitch: box.place.on === 'inside',
    acSwitch: (toBoard?.metres ?? 0) / SPARE_TIMES > facts.breaker.switchPastM,
    earthMm2: Math.min(toBoard?.pick.mm2 ?? 0, facts.earth.boxWireMostMm2),
  };
}

/** On a meter of 1 phase all give into the one wire, whatever phase each was put on for another meter. */
const onOneWire = (loads: readonly BoxLoad[]): readonly BoxLoad[] =>
  loads.map((load) => {
    const { phase: _none, ...box } = load.box;
    return { ...load, box };
  });

/** Every cable's size, every fuse, breaker, switch and earth wire of a wiring, once its cables are known. */
export function wiringWorkedOf(
  document: StudioDocument,
  wiring: StudioWiring,
  read: WiringRead,
  cables: WiringCables,
  rules: WiringRules,
  /** The phases of the meter; `null` while nobody told them. */
  phases: 1 | 3 | null,
): WiringWorked {
  const { facts } = rules;
  const loads = phases === 1 ? onOneWire(read.boxes) : read.boxes;
  const strings = stringsWorked(document, wiring, read, cables, rules);
  const grid = gridPartsOf(wiring, loads, cables.grid, facts);
  const rod = rodsOf(document).length > 0;
  return {
    ...{ strings, grid, rod },
    boxes: loads.map((load) => boxWorked(load, strings, grid, facts)),
    amps: ampsTogether(loads, facts.supply),
    earthMm2: rod ? facts.earth.wireWithRodMm2 : facts.earth.wireMm2,
  };
}
