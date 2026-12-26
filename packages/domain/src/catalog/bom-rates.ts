import type { BomLine } from '../studio/bom';
import { keyOf, whole } from '../studio/bom-lines';
import { sameStoredName, storedNameOf } from '../studio/bom-stored-name';
import type { DesignLine, ShownBom, ShownLine } from '../studio/shown-bom';
import type { PurchaseKind } from '../tax/pack';
import {
  type BoughtBom,
  type BoughtLine,
  type BoughtThing,
  ownItemKeyOf,
  plainWord,
} from './bought-rates';

/** Each line of a BOM as the thing that is bought, and how many: what the server prices. */

type Priced = Pick<BoughtLine, 'thing' | 'tax' | 'amount' | 'per'>;

const TAX_KIND: Readonly<Record<string, PurchaseKind>> = {
  'panels/panel': 'panels',
  'inverters/inverter': 'inverters',
  'inverters/small_inverter': 'inverters',
};
const taxKindOf = (part: string): PurchaseKind => TAX_KIND[part] ?? 'other';

/** Every aluminium bar is bought by the kilo at one rate; the price book holds that of steel alone. */
const ALUMINIUM: BoughtThing = { of: 'part', key: 'mms/aluminium|kg' };

interface AsBought extends Pick<BomLine, 'name' | 'spec'> {
  /** In what it is ordered in. */
  readonly order: number;
  readonly unit: string;
  readonly holds: number | null;
  /** The model a person bought in place of the design's. */
  readonly other?: string;
}

/** A line of the design in the size, the metal and the pack it is bought in. */
function pricedOf({ part, item }: BomLine, as: AsBought): Priced {
  const { name, spec, order, unit, holds, other } = as;
  const tax = taxKindOf(part);
  if (spec?.kind === 'bar') {
    const thing = spec.section.mat === 'steel' ? ({ of: 'steel' } as const) : ALUMINIUM;
    return { thing, tax, amount: Math.round(spec.kg), per: 'kg' };
  }
  const key = other === undefined ? keyOf(part, { name, spec }) : `${part}|${plainWord(other)}`;
  // A catalog price is for one: a box of panels costs what the panels in it do.
  if (item !== null && other === undefined) {
    return { thing: { of: 'item', item }, tax, amount: order * (holds ?? 1), per: 'nos' };
  }
  const pack = holds === null ? '' : `|${plainWord(unit)} ${holds}`;
  return { thing: { of: 'part', key: `${key}${pack}` }, tax, amount: order, per: unit };
}

const modelTyped = ({ name, words }: DesignLine): { readonly other?: string } =>
  name?.of === 'model' && words.name !== undefined ? { other: words.name } : {};

function designPriced(shown: DesignLine): Priced {
  const { name, spec, order, unit, holds, line } = shown;
  const called = name === null || name.of === 'option' ? line.name : name;
  return pricedOf(line, { ...{ name: called, spec, order, unit, holds }, ...modelTyped(shown) });
}

/** The same line with nothing changed, in the pack it is ordered in now. */
function drawnPriced({ line, unit, holds }: DesignLine): Priced {
  const { name, spec, order } = line;
  return holds === null
    ? pricedOf(line, { name, spec, order, unit: line.unit, holds })
    : pricedOf(line, { name, spec, order: whole(order / holds), unit, holds });
}

/** An own item: a spare of something the design has is that thing, else it is its own. */
function ownPriced(
  { own, order, unit }: Extract<ShownLine, { from: 'own' }>,
  all: ShownBom,
): Priced {
  const named = own.name === undefined ? own.named : undefined;
  const twin =
    named &&
    all.groups
      .flatMap(({ lines }) => lines)
      .find(
        (each): each is DesignLine =>
          each.from === 'design' &&
          each.line.unit === unit &&
          // A bar is priced by its kilos, and nothing says what an own one weighs.
          each.line.spec?.kind !== 'bar' &&
          sameStoredName(storedNameOf(each.line), named),
      );
  if (twin) {
    const { name, spec } = twin.line;
    return pricedOf(twin.line, { name, spec, order, unit, holds: null });
  }
  // A spare panel is taxed as a panel, and a line a person kept as what it was, whatever they call it.
  const panel = own.group === 'panels' && own.named?.of === 'model';
  const tax = panel ? 'panels' : taxKindOf(own.part ?? '');
  return { thing: { of: 'part', key: ownItemKeyOf(own) }, tax, amount: order, per: unit };
}

/** What a BOM asks a price for. */
export function boughtOf(bom: ShownBom): BoughtBom {
  const all = bom.groups.flatMap(({ lines }) => lines);
  const lines = all.flatMap((line): readonly BoughtLine[] => {
    if (line.from === 'gone') return [];
    const { key, group, counts } = line;
    const priced = line.from === 'design' ? designPriced(line) : ownPriced(line, bom);
    return [{ key, group, counts, ...priced }];
  });
  const changed = all.some(({ byHand, counts }) => byHand || !counts);
  const design = all.flatMap((line) => {
    if (line.from !== 'design') return [];
    const { thing, amount } = drawnPriced(line);
    return [{ thing, amount }];
  });
  return { lines, design: changed ? design : null };
}
