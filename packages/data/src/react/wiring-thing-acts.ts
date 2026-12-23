import {
  airSet,
  type BoxId,
  type CableName,
  cableHandSet,
  cableNamed,
  cableNameOf,
  cablesSized,
  dieselSet,
  exportSet,
  factTyped,
  pitMoved,
  type StudioWiring,
  type WiringAir,
  type WiringNumber,
} from '@raylinea/domain';
import { airTyped } from './wiring-air-read';
import { type WiringActs, wiringChange } from './wiring-now';
import type { WiringMoves } from './wiring-screen-view';

/** Metres of cable inside the room an inverter stands in. */
function insideSet(wiring: StudioWiring, box: BoxId, metres: number): StudioWiring {
  return {
    ...wiring,
    boxes: wiring.boxes.map((each) =>
      each.id === box && each.place.on === 'inside'
        ? { ...each, place: { ...each.place, insideM: metres } }
        : each,
    ),
  };
}

/** A cable's size and its bends, an earth pit, and each number a person slides. */
export function wiringThingActs(
  acts: WiringActs & {
    readonly cable: CableName | null;
    readonly number: WiringNumber | null;
    /** The studio's own air for the site; `null` while no station says it. */
    readonly air: WiringAir | null;
    /** The air on the slider now, for the end that is not in hand. */
    readonly airNow: Pick<WiringAir, 'coldC' | 'hotC'>;
  },
): Pick<
  WiringMoves,
  'cableSize' | 'cableBend' | 'cableNext' | 'setNumber' | 'numberBack' | 'movePit' | 'diesel'
> {
  const { cable, number, air, airNow, dispatch } = acts;
  const wiringNow = () => acts.latest.current?.present.wiring;
  /** The air a person typed; `null`: the station's again. */
  const typeAir = (typed: Pick<WiringAir, 'coldC' | 'hotC'> | null) => {
    // Before the first yes there is no wiring to keep it: the offer is made from it.
    if (wiringNow() === undefined) dispatch({ type: 'air', air: typed });
    else {
      const next = typed === null ? air : airTyped(typed);
      if (next !== null) wiringChange(acts, (wiring) => airSet(wiring, next));
    }
  };
  return {
    cableSize: (mm2) => {
      if (cable === null) return;
      wiringChange(acts, (wiring) => {
        const strings = wiring.strings.map(({ id }) => cableNameOf({ of: 'string', string: id }));
        // One drum is bought for all strings, so one size is picked for all of them.
        return cablesSized(wiring, cableNamed(cable)?.of === 'string' ? strings : [cable], mm2);
      });
    },
    cableBend: (points) => {
      if (cable !== null) wiringChange(acts, (wiring) => cableHandSet(wiring, cable, { points }));
    },
    cableNext: (by) => {
      const named = cable === null ? null : cableNamed(cable);
      const strings = wiringNow()?.strings ?? [];
      if (named?.of !== 'string' || strings.length === 0) return;
      const at = strings.findIndex(({ id }) => id === named.string);
      const next = strings[(at + by + strings.length) % strings.length];
      if (next === undefined) return;
      const foot = {
        kind: 'cable',
        cable: cableNameOf({ of: 'string', string: next.id }),
      } as const;
      dispatch({ type: 'over', foot });
    },
    setNumber: (value) => {
      if (number === null) return;
      if (number.of === 'cold') typeAir({ hotC: airNow.hotC, coldC: value });
      else {
        wiringChange(acts, (wiring) => {
          if (number.of === 'export') return exportSet(wiring, value);
          if (number.of === 'inside') return insideSet(wiring, number.box, value);
          return factTyped(wiring, number.model, number.path, value);
        });
      }
    },
    numberBack: () => {
      if (number === null) return;
      if (number.of === 'cold') typeAir(null);
      else if (number.of === 'export') wiringChange(acts, (wiring) => exportSet(wiring, null));
      else if (number.of === 'fact') {
        wiringChange(acts, (wiring) => factTyped(wiring, number.model, number.path, null));
      }
    },
    movePit: ({ of, kept }, at) => {
      wiringChange(acts, (wiring) => pitMoved(wiring, { of, at }, kept));
    },
    diesel: (has) => {
      wiringChange(acts, (wiring) => dieselSet(wiring, has));
      dispatch({ type: 'close' });
    },
  };
}
