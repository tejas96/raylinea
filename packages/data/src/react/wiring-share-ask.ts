import {
  type BoxId,
  batteryAt,
  type RenewFor,
  type StringId,
  type StudioWiring,
} from '@raylinea/domain';
import type { AskedBox, WiringAskOf, WiringOn } from '@raylinea/domain/studio-kernel';
import type { InverterOffered } from './inverter-kind-of';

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

const holdsBattery = (wiring: StudioWiring, box: BoxId): boolean => batteryAt(wiring, box) !== null;

/**
 * How many batteries go with the inverters that an act takes away: it asks a person first. `keep`: the strings
 * they made stay. The card of one that goes says it itself.
 */
export function batteriesTaken(wiring: StudioWiring | null, then: RenewFor, keep: boolean): number {
  if (wiring === null) return 0;
  const held = wiring.boxes.filter(({ id }) => holdsBattery(wiring, id)).length;
  switch (then.to) {
    case 'offer':
      return keep ? 0 : held;
    case 'fewer':
      return held;
    case 'small':
      return then.free ? 0 : held;
    case 'count':
      return Math.max(0, held - then.count);
    case 'model':
      return then.one === null ? Math.max(0, held - then.count) : 0;
    case 'share':
    case 'without':
      return 0;
  }
}

/** The inverters that stay where fewer will stand: one with a battery of its own goes last. */
function stayingOf(
  wiring: StudioWiring,
  now: readonly AskedBox[],
  count: number,
): readonly AskedBox[] {
  const holds = ({ was }: AskedBox) => was !== undefined && holdsBattery(wiring, was);
  const last = [...now].reverse();
  const go = [...last.filter((box) => !holds(box)), ...last.filter(holds)];
  const gone = new Set(go.slice(0, Math.max(0, now.length - count)));
  return now.filter((box) => !gone.has(box));
}

/**
 * The roof shared anew over the inverters a person asked for (`T-M05-006`): one more or one less, another
 * size, one that goes, or the same ones once more. The strings in `stays` are left as they are. `null`
 * where the size asked is not in the catalog any more, and for an offer with fewer panels, which is made anew.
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
  switch (then.to) {
    // Small ones are laid on lines: an ask of its own (`linesAskOf`).
    case 'fewer':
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
      const boxes = [...stayingOf(wiring, now, then.count), ...added];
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
      const staying = stayingOf(wiring, now, then.count);
      const boxes =
        one === null
          ? Array.from({ length: then.count }, (_, i): AskedBox => {
              const was = staying[i]?.was;
              return { ...(was === undefined ? {} : { was }), model, setBy: 'person' };
            })
          : now.map(
              (box): AskedBox => (box.was === one ? { ...box, model, setBy: 'person' } : box),
            );
      return ask(boxes, { models: [...models, factsOf(picked)] });
    }
  }
}
