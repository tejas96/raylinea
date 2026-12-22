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
import { overOffer } from './wiring-foot-of';
import type { WiringMoves } from './wiring-screen-view';

/** The part of the step where a person puts a fault right; `null` for one that only says something. */
export function footOfFault(fault: WiringFault, works: WiringWorks): WiringFoot | null {
  const { wiring, read } = works;
  const box = 'box' in fault ? wiring.boxes[fault.box - 1] : undefined;
  const string =
    'string' in fault && fault.string !== null ? wiring.strings[fault.string - 1] : undefined;
  switch (fault.kind) {
    case 'string':
      return string === undefined ? null : { kind: 'string', string: string.id };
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
    case 'one_phase':
    case 'other_volts':
    case 'phase_gap':
      return read.boxes.length > 1 || box === undefined
        ? { kind: 'boxes' }
        : { kind: 'box', box: box.id };
    case 'three_phase':
    case 'one_phase_meter':
      return { kind: 'phases' };
    case 'thin_cable':
    case 'loses':
      return { kind: 'cable', cable: fault.cable };
    case 'no_way':
      return string === undefined
        ? null
        : { kind: 'cable', cable: cableNameOf({ of: 'string', string: string.id }) };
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
      return { kind: 'cable', cable: check.cable };
    case 'inside_metres':
      return { kind: 'number', number: { of: 'inside', box: check.box } };
    case 'diesel':
    case 'earth':
      return { kind: check.kind };
    default:
      return null;
  }
}

/** The same over an offer: another inverter is picked from the list, and what only the yes makes stays shut. */
export function footOfOffered(fault: WiringFault, works: WiringWorks): WiringFoot | null {
  const foot = footOfFault(fault, works);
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
  | 'openEarth'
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
 * stands over that card, and its × leads back there. While an offer stands only what changes the offer opens.
 */
export function wiringOpenActs(input: {
  readonly works: WiringWorks | null;
  /** An offer stands: nothing of it is the design's yet. */
  readonly offering: boolean;
  /** The part that stands at the foot now. */
  readonly foot: WiringFoot | null;
  /** The string last in hand. */
  readonly last: StringId | null;
  readonly dispatch: (event: WiringStepEvent) => void;
}): OpenActs {
  const { works, offering, foot: now, last, dispatch } = input;
  const open = (foot: WiringFoot) => {
    if (!offering) dispatch({ type: 'open', foot });
  };
  const over = (foot: WiringFoot) => dispatch({ type: 'over', foot });
  const boxes = works?.wiring.boxes ?? [];
  return {
    openString: (string) => open({ kind: 'string', string }),
    openBox: (box) => (boxes.length > 1 ? over({ kind: 'box', box }) : open({ kind: 'box', box })),
    openInverters: () => {
      const [first] = boxes;
      if (boxes.length === 1 && first !== undefined) open({ kind: 'box', box: first.id });
      else open({ kind: 'boxes' });
    },
    openStrings: () => open({ kind: 'strings' }),
    openCable: (cable) => {
      const strings = works?.wiring.strings ?? [];
      const string = strings.find(({ id }) => id === last) ?? strings[0];
      const named = cable ?? (string ? cableNameOf({ of: 'string', string: string.id }) : null);
      if (named !== null) open({ kind: 'cable', cable: named });
    },
    openChecks: () => dispatch({ type: 'open', foot: { kind: 'checks' } }),
    openEarth: () => over({ kind: 'earth' }),
    openFree: () => open({ kind: 'free' }),
    openModels: (one) => over({ kind: 'models', one }),
    openPlace: (to) => over({ kind: 'place', to }),
    openMove: (thing) => over({ kind: 'move', thing }),
    openNumber: (number) => over({ kind: 'number', number }),
    openRemove: (box) => over({ kind: 'remove', box }),
    openFault: (fault) => {
      if (works === null) return;
      const foot = (offering ? footOfOffered : footOfFault)(fault, works);
      if (foot === null) return;
      const here = now?.kind === 'box' && (foot.kind === 'box' || foot.kind === 'boxes');
      over(here ? footOnCard(fault, works, now.box) : foot);
    },
    openCheck: (check) => {
      const foot = works === null ? null : footOfCheck(check, works);
      if (foot !== null) over(foot);
    },
    openFaults: () => open({ kind: 'faults' }),
  };
}
