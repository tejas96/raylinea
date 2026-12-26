import {
  type BoxId,
  batteryAt,
  endsOnBox,
  type RenewFor,
  type StringId,
  type StudioWiring,
  stringHolds,
  type WiredBattery,
  type WiringRead,
} from '@raylinea/domain';
import type { AskedBox, WiringAskOf, WiringOn } from '@raylinea/domain/studio-kernel';
import type { InverterOffered } from './inverter-kind-of';
import type { RenewView } from './wiring-ask-shown';
import { handTaken } from './wiring-bar-view';

type CountAsk = WiringAskOf<'count'>;
type Facts = CountAsk['models'][number];

/** The facts of a catalog's inverter that a design keeps, without what only its row in the list says. */
export const factsOf = ({ item, brand, model, spec, filledIn }: InverterOffered): Facts => ({
  ...{ item, brand, model, spec, filledIn },
});

/** Small inverters of the catalog for the whole roof, or for the panels on no string. */
export function linesAskOf(
  on: WiringOn,
  wiring: StudioWiring,
  then: RenewFor,
  catalog: readonly InverterOffered[],
): WiringAskOf<'lines'> | null {
  const model = then.to === 'small' ? catalog.find(({ key }) => key === then.key) : undefined;
  if (then.to !== 'small' || model === undefined) return null;
  return { ...on, wiring, model, freeOnly: then.free };
}

/**
 * The inverters that go where fewer will stand, the last ones first: one that holds nothing of the person's
 * goes before one with a string in `stays`, and one with a battery of its own goes last.
 */
function goingOf(
  wiring: StudioWiring,
  count: number,
  stays: readonly StringId[],
): readonly BoxId[] {
  const wanted = new Set(stays);
  const strung = new Set(
    wiring.strings.flatMap(({ id, to }) => (wanted.has(id) && endsOnBox(to) ? [to.box] : [])),
  );
  const holds = (id: BoxId) => (batteryAt(wiring, id) === null ? 0 : 2) + (strung.has(id) ? 1 : 0);
  const last = wiring.boxes.map(({ id }) => id).reverse();
  const go = [...last].sort((a, b) => holds(a) - holds(b));
  return go.slice(0, Math.max(0, last.length - count));
}

/** Why a string that a person made does not stay: its inverter goes, or all of them stay and it is red on them. */
export const lostBy = ({ to }: RenewFor): RenewView['lost'] =>
  to === 'offer' || to === 'share' ? 'red' : 'box';

/**
 * The strings a person made that may stay through an act: those whose inverter it does not take away, and
 * where all of them stay the ones that are right as they are.
 */
export function handStaying(
  wiring: StudioWiring | null,
  then: RenewFor,
  read: Pick<WiringRead, 'strings'> | null,
): readonly StringId[] {
  if (wiring === null) return [];
  const red = new Set(
    (lostBy(then) === 'red' ? (read?.strings ?? []) : []).flatMap(({ string, faults: [worst] }) =>
      worst !== undefined && stringHolds(worst) ? [string.id] : [],
    ),
  );
  const hand = handTaken(wiring, then).filter((id) => !red.has(id));
  const gone = new Set(then.to === 'without' ? [then.box] : boxesTaken(wiring, then, true));
  const on = new Map(wiring.strings.map(({ id, to }) => [id, endsOnBox(to) ? to.box : null]));
  return hand.filter((id) => {
    const box = on.get(id) ?? null;
    return box === null || !gone.has(box);
  });
}

/** The inverters that an act takes away. `keep`: the strings that a person made stay, and their inverters too. */
function boxesTaken(wiring: StudioWiring, then: RenewFor, keep: boolean): readonly BoxId[] {
  const all = wiring.boxes.map(({ id }) => id);
  const stays = keep ? handTaken(wiring, then) : [];
  switch (then.to) {
    case 'offer':
      return keep ? [] : all;
    case 'small':
      return then.free ? [] : all;
    case 'count':
      return goingOf(wiring, then.count, stays);
    case 'model':
      return then.one === null ? goingOf(wiring, then.count, stays) : [];
    case 'share':
    case 'without':
      return [];
  }
}

/**
 * The batteries that go with the inverters an act takes away: it asks a person first. The card of one
 * inverter that goes says it itself.
 */
export function batteriesTaken(
  wiring: StudioWiring | null,
  then: RenewFor,
  keep: boolean,
): readonly WiredBattery[] {
  if (wiring === null) return [];
  return boxesTaken(wiring, then, keep).flatMap((box) => batteryAt(wiring, box) ?? []);
}

/**
 * The roof shared anew over the inverters a person asked for: one more or one less, another
 * size, one that goes, or the same ones once more. The strings in `stays` are left as they are. `null`
 * where the size asked is not in the catalog any more.
 */
export function shareAskOf(
  on: WiringOn,
  wiring: StudioWiring,
  then: RenewFor,
  stays: readonly StringId[],
  catalog: readonly InverterOffered[],
): CountAsk | null {
  const models: Facts[] = wiring.models.map(({ id: _id, ...facts }) => facts);
  const at = new Map(wiring.models.map(({ id }, i) => [id, i]));
  const now = wiring.boxes.map(
    ({ id, model, setBy }): AskedBox => ({ model: at.get(model) ?? 0, was: id, setBy }),
  );
  const ask = (boxes: readonly AskedBox[], more: Partial<CountAsk> = {}): CountAsk => ({
    ...{ ...on, wiring, models, boxes, stays, sizes: [], keep: true },
    ...more,
  });
  const staying = (count: number) => {
    const gone = new Set(goingOf(wiring, count, stays));
    return now.filter(({ was }) => was === undefined || !gone.has(was));
  };
  switch (then.to) {
    // Small ones are laid on lines: an ask of its own (`linesAskOf`).
    case 'small':
      return null;
    case 'offer':
    case 'share':
      return ask(now);
    case 'without':
      return ask(now.filter(({ was }) => was !== then.box));
    case 'count': {
      const last = now.at(-1);
      if (last === undefined || then.count < 1) return null;
      const added = Array.from(
        { length: Math.max(0, then.count - now.length) },
        (): AskedBox => ({ model: last.model, setBy: 'system' }),
      );
      const boxes = [...staying(then.count), ...added];
      if (then.same === true) return ask(boxes);
      const brand = models[last.model]?.brand;
      const sizes = catalog.filter((each) => each.brand === brand);
      return ask(boxes, { sizes, keep: false });
    }
    case 'model': {
      const picked = catalog.find(({ key }) => key === then.key);
      if (picked === undefined) return null;
      const model = models.length;
      const { one } = then;
      const stay = staying(then.count);
      const boxes =
        one === null
          ? Array.from({ length: then.count }, (_, i): AskedBox => {
              const was = stay[i]?.was;
              return { ...(was === undefined ? {} : { was }), model, setBy: 'person' };
            })
          : now.map(
              (box): AskedBox => (box.was === one ? { ...box, model, setBy: 'person' } : box),
            );
      return ask(boxes, { models: [...models, factsOf(picked)] });
    }
  }
}
