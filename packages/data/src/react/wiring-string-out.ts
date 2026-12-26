import {
  type BoxId,
  endsOnBox,
  type FactPath,
  type ModelId,
  type RedStringFault,
  type StringRead,
  type StudioWiring,
  stringHolds,
  type WiringFoot,
  type WiringNumber,
  type WiringRead,
} from '@raylinea/domain';

/** What leads out of a red string that no other length puts right. */
export type StringOut =
  | {
      readonly to: 'inverter';
      /** The one to change; `null`: all of them, the only one, or the small ones where no other stands. */
      readonly one: BoxId | null;
      /** Its limit is only guessed, so the fault may be too: the number to type; else `null`. */
      readonly number: WiringNumber | null;
    }
  /** The strings laid anew: not the inverter's fault, or not one that another for all may put right. */
  | { readonly to: 'anew' };

/** What leads out of each red fault, and whether another length may put it right first. */
const WAYS: Readonly<
  Record<RedStringFault, { readonly to: StringOut['to']; readonly length: boolean }>
> = {
  breaks: { to: 'inverter', length: true },
  over_limit: { to: 'inverter', length: true },
  stops: { to: 'inverter', length: true },
  short_over: { to: 'inverter', length: false },
  small_no_fit: { to: 'inverter', length: false },
  // The strings themselves are at fault: laid anew they are right.
  two_models: { to: 'anew', length: true },
  unequal: { to: 'anew', length: true },
  input_full: { to: 'anew', length: true },
  line_full: { to: 'anew', length: true },
};

/** Whether another length may put a string right: then its card tries one first. */
export const lengthHeals = ({ faults: [worst] }: Pick<StringRead, 'faults'>): boolean =>
  worst !== undefined && (!stringHolds(worst) || WAYS[worst].length);

/** The short-circuit limit that a person types for a model whose datasheet does not say it. */
export const shortCircuitOf = (model: ModelId, limit: FactPath): WiringNumber => ({
  of: 'fact',
  model,
  path: limit,
});

/** What a string's way out is read from. */
interface OutFrom {
  readonly wiring: StudioWiring;
  readonly read: WiringRead;
}

/** The inverter to change for a string, or `null` for all: beside one that takes none of the panels no other fits. */
function oneToChange(on: BoxId | null, { wiring, read }: OutFrom): BoxId | null {
  const weakToo = read.strings.some(
    ({ string: { to }, faults: [worst] }) =>
      worst === 'short_over' && endsOnBox(to) && to.box !== on,
  );
  return weakToo || wiring.boxes.length === 1 ? null : on;
}

/** The way out of a string where another length is none; `null` for one that holds nothing up. */
export function stringOutOf(
  { string, faults: [worst], short }: StringRead,
  from: OutFrom,
): StringOut | null {
  const { wiring } = from;
  if (worst === undefined || !stringHolds(worst)) return null;
  if (WAYS[worst].to === 'anew') return { to: 'anew' };
  const on = endsOnBox(string.to) ? string.to.box : null;
  // Another small one is picked for the whole roof: the inverters beside the line would go with it.
  if (on === null && wiring.boxes.length > 0) return { to: 'anew' };
  const box = wiring.boxes.find(({ id }) => id === on);
  return {
    to: 'inverter',
    one: oneToChange(on, from),
    number:
      short?.guessed === true && box !== undefined ? shortCircuitOf(box.model, short.limit) : null,
  };
}

/** Where a fault of a string leads: to its card, or straight to the inverters where no length heals it. */
export function footOfString(read: StringRead, from: OutFrom): WiringFoot {
  const out = lengthHeals(read) ? null : stringOutOf(read, from);
  return out?.to === 'inverter' && out.number === null
    ? { kind: 'models', one: out.one }
    : { kind: 'string', string: read.string.id };
}
