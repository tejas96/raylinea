import {
  type BoxId,
  cableNameOf,
  type StringId,
  type WiringCheck,
  type WiringFault,
  type WiringFoot,
  type WiringStepEvent,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { footOpens, overOffer, stillThere } from './wiring-foot-of';
import type { FaultShown } from './wiring-parts-shown';
import type { WiringMoves } from './wiring-screen-view';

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
  return one.kind === 'string' || one.kind === 'shade' || one.kind === 'cable'
    ? { kind: 'strings' }
    : one;
}

function footOfOne(fault: WiringFault, works: WiringWorks): WiringFoot | null {
  const { wiring, read } = works;
  const box = 'box' in fault ? wiring.boxes[fault.box - 1] : undefined;
  const string =
    'string' in fault && fault.string !== null ? wiring.strings[fault.string - 1] : undefined;
  switch (fault.kind) {
    case 'string':
      return string === undefined ? null : { kind: 'string', string: string.id };
    case 'shaded':
      return string === undefined ? null : { kind: 'shade', string: string.id };
    case 'gone':
    case 'blocked':
    case 'indoors':
    case 'in_sun':
    case 'way_out':
    case 'walk':
      return box === undefined ? null : { kind: 'move', thing: { of: 'box', box: box.id } };
    case 'over_panels':
    case 'full':
    case 'empty':
    case 'big':
    case 'too_big':
    case 'phase_gap':
      return read.boxes.length > 1 || box === undefined
        ? { kind: 'boxes' }
        : { kind: 'box', box: box.id };
    // No other share of the roof helps: the list has the ones that fit this site first.
    case 'one_phase':
    case 'other_volts':
      return { kind: 'models', one: null };
    case 'three_phase':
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
    case 'guessed':
      return box === undefined
        ? null
        : { kind: 'number', number: { of: 'fact', model: box.model, path: SHORT_CIRCUIT } };
    case 'over_load':
      return { kind: 'load' };
    case 'shut_off':
    case 'transformer':
      return null;
  }
}
const SHORT_CIRCUIT = 'mppt.maxShortCircuitA';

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
      else if (boxes.length === 1 && first !== undefined) open({ kind: 'box', box: first.id });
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
