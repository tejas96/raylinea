import type { BomGroupName, BomLine } from './bom';
import { boughtAs, inSize } from './bom-bought';
import { HAIR, whole } from './bom-lines';
import { storedNameOf } from './bom-stored-name';
import { wastageOf } from './bom-with';
import type { StudioDocument } from './document';
import {
  BOM_CHANGES_MAX,
  BOM_ORDER_MAX,
  BOM_OWN_MAX,
  type BomAct,
  type BomChange,
  type BomHand,
  type BomOwn,
  type BomSeen,
  type BomSize,
} from './hand-bom';
import type { DesignLine, ShownBom, ShownLine } from './shown-bom';

/**
 * What a person does to the BOM. Each act gives the whole of their changes again, and a change that says
 * nothing more than the design does goes: a design no one changed holds no key for it.
 */

type Typed = Extract<BomAct, { readonly do: 'words' }>['to'];

const CENTS = 100;
/** A count and an extra as a design holds them: one it refuses would stop every later save. */
export const inRange = (n: number): number => Math.min(Math.max(0, n), BOM_ORDER_MAX);
export const asExtra = (n: number): number => Math.min(Math.max(-BOM_ORDER_MAX, n), BOM_ORDER_MAX);

/** What an act lays over a change: `undefined` takes that part of it away. */
type Laid<T> = { readonly [Key in keyof T]?: T[Key] | undefined };

/** Without the keys that hold nothing, and without the ones `drop` names. */
function kept<T extends object>(from: Laid<T>, drop: ReadonlySet<string> = new Set()): T {
  const holds = Object.entries(from).filter(
    ([key, value]) => value !== undefined && value !== '' && !drop.has(key),
  );
  return Object.fromEntries(holds) as T;
}

const trimmed = (words: Typed): Typed =>
  Object.fromEntries(Object.entries(words).map(([key, word]) => [key, word?.trim()]));

type Change = Laid<Omit<BomChange, 'key' | 'seen'>>;

/** The parts of a bar's change that say no more than the design does. */
function idleOnBar(line: BomLine, { size: picked, metal, kgEach }: Change): readonly string[] {
  // The design's own size is not kept, and a weight typed with it stands against the design's.
  const size = picked !== undefined && inSize(line, picked) ? undefined : picked;
  const drawn = boughtAs(line, kept({ size }), 1).spec;
  if (drawn?.kind !== 'bar') return ['metal', 'kgEach'];
  const light = boughtAs(line, kept({ size, metal }), 1).spec;
  const kg = light?.kind === 'bar' ? light.kg : 0;
  return [
    ...(drawn.section.mat === 'steel' ? [] : ['metal']),
    ...(kgEach === undefined || Math.abs(kg - kgEach) < HAIR ? ['kgEach'] : []),
  ];
}

/** The parts of a change that say no more than the design does. */
function idle(line: BomLine & { readonly group: BomGroupName }, change: Change) {
  const { extra, wastage, size, make, group } = change;
  const said: readonly (readonly [string, boolean])[] = [
    ['extra', extra === 0],
    ['wastage', wastage?.n === line.wastage && wastage.of === line.qty],
    ['size', size !== undefined && inSize(line, size)],
    ['make', make === line.make],
    ['group', group === line.group],
  ];
  return new Set([...said.flatMap(([key, no]) => (no ? [key] : [])), ...idleOnBar(line, change)]);
}

/** The weight of one bar, where a person typed the design's own section with another weight a metre. */
function ownWeight(line: BomLine, change: BomChange | null, to: BomSize): number | undefined {
  const { spec } = line;
  if (!('section' in to) || spec?.kind !== 'bar' || !inSize(line, to)) return undefined;
  return change?.metal === undefined ? to.section.kgM * spec.barM : undefined;
}

type Laying = {
  readonly [Do in BomAct['do']]: (
    shown: DesignLine,
    act: Extract<BomAct, { readonly do: Do }>,
  ) => Change;
};

/** What each act does to a line of the design. */
const LAID: Laying = {
  order: ({ base, order, holds }, act) => {
    const to = inRange(Math.round(act.to));
    if (to === (holds === null ? base : whole(base / holds))) return { extra: 0 };
    const more = to * (holds ?? 1) - base;
    // Down to the whole: a hair more would be one roll more. Of packs that hold less than one it goes up by a
    // whole one, or + would change nothing.
    const up = holds !== null && holds < 1 && to > order;
    return { extra: asExtra(up ? Math.ceil(more - HAIR) : Math.floor(more + HAIR)) };
  },
  wastage: ({ line: { qty } }, { to }) => ({
    wastage: { n: Math.min(inRange(Math.round(to)), Math.max(0, BOM_ORDER_MAX - qty)), of: qty },
  }),
  size: ({ line, change }, { to }) => ({ size: to, kgEach: ownWeight(line, change, to) }),
  metal: (_, { to }) => ({ metal: to === 'aluminium' ? to : undefined, kgEach: undefined }),
  kg: (_, { to }) => (to > 0 ? { kgEach: to } : {}),
  unit: (_, { to }) => {
    if (to === null) return { unit: undefined };
    return to.holds > 0 && to.name !== '' ? { unit: to } : {};
  },
  own_unit: () => ({}),
  told: () => ({}),
  words: (_, { to }) => trimmed(to),
  group: (_, { to }) => ({ group: to }),
  off: (_, { to }) => ({ off: to ? true : undefined }),
  remove: () => ({ off: true }),
  use: () => ({ extra: undefined }),
  keep: ({ base, change }) =>
    change === null ? {} : { extra: asExtra(change.seen.order + (change.extra ?? 0) - base) },
  accept: () => ({}),
};

/**
 * The acts on what is bought: how much, in which size and unit. With one of these the person has seen the
 * design's count as it is now, and one of a pair takes the other with it. A word, a tick and a group are each
 * line's own.
 */
export const BUYING_ACTS: ReadonlySet<BomAct['do']> = new Set([
  ...(['order', 'wastage', 'size', 'unit', 'use', 'keep', 'accept'] as const),
]);

function laidBy<Do extends BomAct['do']>(
  shown: DesignLine,
  act: Extract<BomAct, { readonly do: Do }>,
): Change {
  // Each act has its own reader: the act and its reader are of one kind.
  return LAID[act.do as Do](shown, act);
}

/** A line's change with these parts laid over it; `null`: nothing is left of it. `looked`: the person saw the count as it is now. */
function changeWith(shown: DesignLine, laid: Change, looked: boolean): BomChange | null {
  const { line, change, alone } = shown;
  const { key: _, seen: had, ...before } = change ?? { key: line.key, seen: null };
  const after: Change = { ...before, ...laid };
  const left = kept<Omit<BomChange, 'key' | 'seen'>>(after, idle(line, after));
  if (Object.keys(left).length === 0) return null;
  const now: BomSeen = {
    ...{ group: line.group, part: line.part, name: storedNameOf(line), unit: line.unit },
    order: inRange(line.qty + wastageOf(line, left.wastage)),
    ...(alone ? { only: true } : {}),
  };
  return { key: line.key, seen: looked || had === null ? now : had, ...left };
}

/** An own item after an act; `null`: it goes. */
function ownAfter(own: BomOwn, act: BomAct): BomOwn | null {
  switch (act.do) {
    case 'order':
      return { ...own, order: inRange(Math.round(act.to * CENTS) / CENTS) };
    case 'own_unit':
      return act.to === '' ? own : { ...own, unit: act.to };
    case 'words': {
      const words = trimmed(act.to);
      const named = own.option !== undefined || own.named !== undefined;
      // An item with no name of ours keeps the one it has: nothing would be left to read.
      const nameless = words.name === '' && !named;
      return kept<BomOwn>({ ...own, ...words, ...(nameless ? { name: own.name } : {}) });
    }
    case 'group':
      return { ...own, group: act.to };
    case 'off':
      return kept<BomOwn>({ ...own, off: act.to ? true : undefined });
    case 'told':
      return kept<BomOwn>({ ...own, told: act.to ? true : undefined });
    case 'remove':
      return null;
    default:
      return own;
  }
}

/** The changes with one line's taken out and what stands now in its place. */
function withChange(
  changes: readonly BomChange[],
  had: BomChange | null,
  now: BomChange | null,
): readonly BomChange[] {
  const next = now === null ? [] : [now];
  if (had === null) return [...changes, ...next];
  return changes.flatMap((each) => (each.key === had.key ? next : [each]));
}

/** The hand with these two lists; a list with nothing in it goes. */
function handOf(hand: BomHand, changes: readonly BomChange[], own: readonly BomOwn[]): BomHand {
  const { changes: _, own: __, ...rest } = hand;
  return {
    ...rest,
    ...(changes.length === 0 ? {} : { changes }),
    ...(own.length === 0 ? {} : { own }),
  };
}

/**
 * What a person keeps of a line the design dropped, as an item of their own: in the line's own unit, for an
 * own item does not say how long a roll is.
 */
function keptItem(gone: Extract<ShownLine, { readonly from: 'gone' }>, id: string): BomOwn {
  const { name, spec, group, words, holds, ownUnit } = gone;
  const named =
    name === null || name.of === 'option' ? {} : { named: storedNameOf({ name, spec }) };
  // Beside a size in its name, what is still said of a line is its metal.
  const metal = spec?.kind === 'size' && name !== null && 'size' in name ? { spec: spec.size } : {};
  const counted =
    holds === null
      ? { order: gone.order, unit: gone.unit }
      : { order: inRange(gone.order * holds), unit: ownUnit };
  return { id, group, part: gone.change.seen.part, ...counted, ...named, ...metal, ...words };
}

function actedOn(hand: BomHand, shown: ShownLine, act: BomAct, newId: () => string): BomHand {
  const { changes = [], own = [] } = hand;
  if (shown.from === 'own') {
    const now = ownAfter(shown.own, act);
    const left = own.flatMap((each) =>
      each.id !== shown.own.id ? [each] : now === null ? [] : [now],
    );
    return handOf(hand, changes, left);
  }
  if (shown.from === 'design') {
    const now = changeWith(shown, laidBy(shown, act), BUYING_ACTS.has(act.do));
    return handOf(hand, withChange(changes, shown.change, now), own);
  }
  const rest = withChange(changes, shown.change, null);
  if (act.do === 'keep') return handOf(hand, rest, [...own, keptItem(shown, newId())]);
  return act.do === 'remove' ? handOf(hand, rest, own) : hand;
}

/** The hand where a design may hold it; `null`: it is past what a design holds. */
const fitting = (hand: BomHand): BomHand | null =>
  (hand.changes?.length ?? 0) > BOM_CHANGES_MAX || (hand.own?.length ?? 0) > BOM_OWN_MAX
    ? null
    : hand;

/** The hand with these parts laid over the change of one line, its count seen as it is now. */
function changedTo(hand: BomHand, shown: DesignLine, laid: Change): BomHand {
  const { changes = [], own = [] } = hand;
  return handOf(hand, withChange(changes, shown.change, changeWith(shown, laid, true)), own);
}

const lineOf = ({ groups }: Pick<ShownBom, 'groups'>, key: string): ShownLine | undefined =>
  groups.flatMap(({ lines }) => lines).find((line) => line.key === key);

/** The acts that end in an extra. */
const COUNTS: ReadonlySet<BomAct['do']> = new Set(['order', 'keep'] as const);

/**
 * The changes after an act on these lines of the BOM: the red and the black cable are changed as one. The
 * second line gets as many more or fewer as the first, since the two cables are not equally long. `null`: the
 * design holds no more of them.
 */
export function bomActed(
  hand: BomHand,
  bom: Pick<ShownBom, 'groups'>,
  keys: readonly string[],
  act: BomAct,
  newId: () => string,
): BomHand | null {
  const [first, ...others] = keys.flatMap((key) => lineOf(bom, key) ?? []);
  if (first === undefined) return hand;
  const one = actedOn(hand, first, act, newId);
  const extra = one.changes?.find(({ key }) => key === first.line?.key)?.extra;
  return fitting(
    others.reduce((so, line) => {
      const counts = COUNTS.has(act.do) && line.from === 'design';
      return counts ? changedTo(so, line, { extra }) : actedOn(so, line, act, newId);
    }, one),
  );
}

/** One cable of a pair bought as the other is: as many more or fewer, in its size, its wastage and its unit. */
export function bomPaired(
  hand: BomHand,
  bom: Pick<ShownBom, 'groups'>,
  from: string,
  to: string,
): BomHand | null {
  const other = lineOf(bom, to);
  if (other?.from !== 'design') return hand;
  const { extra, wastage, size, unit } = lineOf(bom, from)?.change ?? {};
  return fitting(changedTo(hand, other, { extra, wastage, size, unit }));
}

/** The changes with one more item of a person's own; `null`: the design holds no more of them. */
export const bomAdded = (hand: BomHand, item: BomOwn): BomHand | null =>
  fitting({ ...hand, own: [...(hand.own ?? []), item] });

/** The design with these changes of its BOM; one with none holds no key for them. */
export function withBomHand(document: StudioDocument, hand: BomHand): StudioDocument {
  const { bom: _, ...rest } = document;
  return Object.keys(hand).length === 0 ? rest : { ...rest, bom: hand };
}
