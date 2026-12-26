import {
  type BoxId,
  batteryAt,
  cableNameOf,
  type StringId,
  type StudioWiring,
  type WiredBox,
  type WiringCheck,
  type WiringFault,
  type WiringFoot,
  type WiringStepEvent,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { footOpens, overOffer, stillThere } from './wiring-foot-of';
import type { FaultShown } from './wiring-parts-shown';
import type { WiringMoves } from './wiring-screen-view';
import { footOfString, shortCircuitOf } from './wiring-string-out';

/** Where a cable that finds no way is put right: its own card, or for the last way the thing it ends at. */
function footOfNoWay({ wiring }: WiringWorks, string: StringId | undefined): WiringFoot {
  if (string !== undefined) return { kind: 'cable', cable: cableNameOf({ of: 'string', string }) };
  return { kind: 'move', thing: { of: wiring.joins === undefined ? 'meter' : 'joins' } };
}

/** The part of the step where a person puts a fault right; `null` for one that only says something. */
export function footOfFault({ fault, many }: FaultShown, works: WiringWorks): WiringFoot | null {
  const one = footOfOne(fault, works);
  if (many === 1 || one === null) return one;
  // Of many the list says which: of the strings those that need a look first, of the inverters each its own.
  if (one.kind === 'move' || one.kind === 'box') return { kind: 'boxes' };
  // Of combiner boxes no list tells: the first of them opens, and the line then counts one less.
  if (one.kind === 'cable' && 'string' in fault && fault.string === null) return one;
  return one.kind === 'string' || one.kind === 'shade' || one.kind === 'cable'
    ? { kind: 'strings' }
    : one;
}

/** What puts a fault of one inverter right: another place, another share of the roof, or its number. */
function footOfBoxFault(
  fault: Extract<WiringFault, { readonly box: number }>,
  { id: box, model }: WiredBox,
  { read }: WiringWorks,
): WiringFoot {
  switch (fault.kind) {
    case 'gone':
    case 'blocked':
    case 'indoors':
    case 'in_sun':
    case 'way_out':
    case 'walk':
      return { kind: 'move', thing: { of: 'box', box } };
    // No other share of the roof helps: the list has the ones that fit this site first.
    case 'one_phase':
    case 'other_volts':
      return { kind: 'models', one: null };
    case 'three_phase':
      return { kind: 'phases' };
    case 'guessed':
      return { kind: 'number', number: shortCircuitOf(model, fault.limit) };
    default:
      return read.boxes.length > 1 ? { kind: 'boxes' } : { kind: 'box', box };
  }
}

function footOfBattery(
  { joins, fault }: Extract<WiringFault, { readonly kind: 'battery' }>,
  wiring: StudioWiring,
): WiringFoot {
  if (fault !== 'no_fit') return { kind: 'move', thing: { of: 'battery', joins } };
  // No place helps one that does not go with what stands: its card has the ones that do.
  const without = wiring.boxes.find(({ id }) => batteryAt(wiring, id) === null);
  return { kind: 'battery', box: joins === 'ac' ? (without?.id ?? null) : joins, pick: null };
}

/** Where the batteries of a house off the grid are set: at the first there is, else on the first inverter. */
function batteryBoxOf({ batteries, boxes }: StudioWiring): BoxId | null {
  const joins = batteries?.[0]?.joins;
  if (joins === 'ac') return null;
  return joins?.box ?? boxes[0]?.id ?? null;
}

function footOfOne(fault: WiringFault, works: WiringWorks): WiringFoot | null {
  const { wiring, read } = works;
  if ('box' in fault) {
    const box = wiring.boxes[fault.box - 1];
    return box === undefined ? null : footOfBoxFault(fault, box, works);
  }
  const string =
    'string' in fault && fault.string !== null ? wiring.strings[fault.string - 1] : undefined;
  switch (fault.kind) {
    case 'string': {
      const mine = read.strings[fault.string - 1];
      return mine === undefined ? null : footOfString(mine, works);
    }
    case 'shaded':
      return string === undefined ? null : { kind: 'shade', string: string.id };
    case 'phase_gap':
      return { kind: wiring.boxes.some(({ phase }) => phase !== undefined) ? 'boxes' : 'strings' };
    case 'one_phase_meter':
      return { kind: 'phases' };
    case 'thin_cable':
    case 'loses':
      return { kind: 'cable', cable: fault.cable };
    case 'no_way':
      return footOfNoWay(works, string?.id);
    case 'meter_gone':
      return { kind: 'move', thing: { of: fault.of } };
    case 'free':
      return { kind: 'free' };
    case 'cold_guess':
      return { kind: 'number', number: { of: 'cold' } };
    case 'over_load':
      return { kind: 'load' };
    case 'battery':
      return footOfBattery(fault, wiring);
    case 'no_battery':
    case 'small_battery':
      return { kind: 'battery', box: batteryBoxOf(wiring), pick: null };
    case 'shut_off':
      return { kind: 'shut_off' };
    case 'transformer':
      return null;
  }
}

/**
 * From the inverter's own card a fault of it leads on to what puts it right: another inverter in its place,
 * or a string for one that has none, which goes where others can do its work.
 */
function footOnCard(fault: WiringFault, works: WiringWorks, box: BoxId): WiringFoot {
  const alone = works.read.boxes.length === 1;
  if (fault.kind !== 'empty') return { kind: 'models', one: alone ? null : box };
  return alone ? { kind: 'place', to: { box, input: 0 } } : { kind: 'remove', box };
}

/** The part of the step a check is about; `null` for one that only says something. */
export function footOfCheck(check: WiringCheck, { wiring }: WiringWorks): WiringFoot | null {
  switch (check.kind) {
    case 'cold':
    case 'export':
      return { kind: 'number', number: { of: check.kind } };
    case 'volts': {
      const string = wiring.strings[check.string - 1];
      return string === undefined ? null : { kind: 'string', string: string.id };
    }
    case 'input': {
      const box = wiring.boxes[check.box - 1];
      return box === undefined ? null : { kind: 'box', box: box.id };
    }
    case 'dc_cable':
    case 'ac_cable':
    case 'hot_cable':
      return { kind: 'cable', cable: check.cable };
    case 'inside_metres':
      return { kind: 'number', number: { of: 'inside', box: check.box } };
    case 'diesel':
    case 'earth':
      return { kind: check.kind };
    case 'phases':
    case 'no_meter':
      return { kind: 'meter' };
    case 'joins':
      return { kind: 'move', thing: { of: 'joins' } };
    default:
      return null;
  }
}

/** The same over an offer: another inverter is picked from the list, and what only the yes makes stays shut. */
export function footOfOffered(shown: FaultShown, works: WiringWorks): WiringFoot | null {
  const foot = footOfOne(shown.fault, works);
  if (foot?.kind === 'box' || foot?.kind === 'boxes') return { kind: 'models', one: null };
  return foot !== null && overOffer(foot) ? foot : null;
}

type OpenActs = Pick<
  WiringMoves,
  | 'openString'
  | 'openBox'
  | 'openInverters'
  | 'openStrings'
  | 'openCable'
  | 'openChecks'
  | 'openFree'
  | 'openModels'
  | 'openPlace'
  | 'openMove'
  | 'openNumber'
  | 'openRemove'
  | 'openBattery'
  | 'openBatteries'
  | 'openBoard'
  | 'openFault'
  | 'openCheck'
  | 'openFaults'
>;

/**
 * What each tap opens. A thing touched on the house stands alone at the foot; one opened from a card
 * stands over that card, and its × leads back there. What may not stand now, for this person or over an
 * offer, does not open: hidden, it would take the next ×.
 */
export function wiringOpenActs(input: {
  readonly works: WiringWorks | null;
  /** An offer stands: nothing of it is the design's yet. */
  readonly offering: boolean;
  /** A person may change the design. */
  readonly editable: boolean;
  /** The part that stands at the foot now. */
  readonly foot: WiringFoot | null;
  /** A list stands under it, which × leads back to. */
  readonly listed: boolean;
  /** The string last in hand. */
  readonly last: StringId | null;
  readonly dispatch: (event: WiringStepEvent) => void;
  /** A string to the free place at the foot, where it fits there. */
  readonly take: (string: StringId) => void;
}): OpenActs {
  const { works, offering, editable, foot: now, last, dispatch } = input;
  const may = (foot: WiringFoot) => footOpens(foot, { stands: !offering, editable });
  const open = (foot: WiringFoot) => {
    if (may(foot)) dispatch({ type: 'open', foot });
  };
  const over = (foot: WiringFoot) => {
    if (may(foot)) dispatch({ type: 'over', foot });
  };
  /** An inverter that is only offered is changed for another one of the list. */
  const others = () => over({ kind: 'models', one: null });
  const boxes = works?.wiring.boxes ?? [];
  return {
    openString: (string, met) => {
      // A free place waits for a string: one touched goes there, and where it does not fit the card stays.
      if (now?.kind === 'place') input.take(string);
      else if (works === null || stillThere({ kind: 'string', string }, works.wiring)) {
        // With the list of strings under it, or *Checks*, × leads back there.
        const listed = input.listed || now?.kind === 'strings';
        (listed ? over : open)({ kind: 'string', string, ...(met && { met }) });
      }
    },
    openBox: (box) => {
      if (offering) others();
      else if (boxes.length > 1) over({ kind: 'box', box });
      else open({ kind: 'box', box });
    },
    openInverters: (near) => {
      const [first] = boxes;
      if (offering) others();
      // Small inverters alone have no card: the list shows what else could stand here, or their lines.
      else if (first === undefined) editable ? others() : open({ kind: 'strings' });
      else if (boxes.length === 1) open({ kind: 'box', box: first.id });
      else open({ kind: 'boxes', ...(near === null ? {} : { near }) });
    },
    openStrings: () => open({ kind: 'strings' }),
    openCable: (cable) => {
      const strings = works?.wiring.strings ?? [];
      const string = strings.find(({ id }) => id === last) ?? strings[0];
      const named = cable ?? (string ? cableNameOf({ of: 'string', string: string.id }) : null);
      if (named !== null) open({ kind: 'cable', cable: named });
    },
    openChecks: () => open({ kind: 'checks' }),
    openFree: () => open({ kind: 'free' }),
    openModels: (one) => over({ kind: 'models', one }),
    openPlace: (to) => over({ kind: 'place', to }),
    openMove: (thing) => over({ kind: 'move', thing }),
    openNumber: (number) => over({ kind: 'number', number }),
    openRemove: (box) => over({ kind: 'remove', box }),
    openBattery: (box) => over({ kind: 'battery', box, pick: null }),
    openBatteries: () => {
      if (offering) over({ kind: 'batteries', box: null, pick: null });
      else if (now?.kind === 'battery' || now?.kind === 'hybrid') {
        over({ kind: 'batteries', box: now.box, pick: now.pick });
      }
    },
    openBoard: (board) => over({ kind: 'board', board }),
    openFault: (shown) => {
      if (works === null) return;
      const foot = (offering ? footOfOffered : footOfFault)(shown, works);
      if (foot === null) return;
      const here = now?.kind === 'box' && (foot.kind === 'box' || foot.kind === 'boxes');
      over(here ? footOnCard(shown.fault, works, now.box) : foot);
    },
    openCheck: (check) => {
      const foot = works === null ? null : footOfCheck(check, works);
      if (foot !== null) over(foot);
    },
    openFaults: () => open({ kind: 'faults' }),
  };
}
