import type { BomLine } from './bom';
import { CORES, phasedParts } from './bom-ac';
import { asExtra, inRange, withBomHand } from './bom-acts';
import { boughtAs, inSize } from './bom-bought';
import type { WiredAsk } from './bom-dc';
import { keyOf, wholeOf } from './bom-lines';
import { twinOf } from './bom-twins';
import { wastageOf } from './bom-with';
import type { StudioDocument } from './document';
import type { BomChange, BomHand, BomSize, CableSizeAsked } from './hand-bom';
import type { DesignLine, ShownBom, ShownLine } from './shown-bom';
import { steelSectionChanged } from './steel-edit-section';
import type { SteelPartName } from './steel-parts';
import { type CableList, type CablePick, copperOf, thickList } from './wiring-cable-size';
import { cablesSized } from './wiring-hand-things';
import { type CableName, cableNameOf } from './wiring-ids';
import { partList } from './wiring-protect-grid';

/**
 * *Change the drawings too*: the size a person buys goes into the design, on the very cables or bars that made
 * the line and on nothing else, and their change of the BOM moves with it in the same step.
 */

/** A cable of the design as it is laid, and the sizes it may have. */
interface Laid {
  readonly cable: CableName;
  readonly pick: CablePick;
  readonly list: CableList;
}

/** The cables that a line of the BOM adds up. */
function laidOn(line: BomLine, ask: WiredAsk): readonly Laid[] {
  const { worked, cables, facts } = ask;
  const { name, spec, part } = line;
  if (spec?.kind !== 'cable') return [];
  const { metal, xlpe } = spec;
  const ofLine = ({ pick }: Laid) => inSize(line, pick) && pick.metal === metal;
  if (part === 'dc/dc_red' || part === 'dc/dc_black') {
    const onBox = new Set(
      cables.strings.flatMap(({ string, box }) => (box === null ? [] : string)),
    );
    const list = copperOf(facts.dcCable);
    return worked.strings
      .filter(({ string }) => onBox.has(string))
      .map(({ string, pick }) => ({ cable: cableNameOf({ of: 'string', string }), pick, list }))
      .filter(ofLine);
  }
  if (part === 'dc/combiner_red' || part === 'dc/combiner_black') {
    const list = thickList(facts);
    return worked.combiners.flatMap(({ hotKind, cable, pick }) =>
      hotKind === xlpe && ofLine({ cable, pick, list }) ? [{ cable, pick, list }] : [],
    );
  }
  if (part === 'dc/battery_red' || part === 'dc/battery_black') {
    const list = copperOf(facts.acCable);
    return worked.batteries.flatMap(({ hotKind, cable, pick }) =>
      hotKind === xlpe && ofLine({ cable, pick, list }) ? [{ cable, pick, list }] : [],
    );
  }
  const cores = 'cores' in name ? name.cores : null;
  return phasedParts(ask).flatMap(({ part: { cable, pick, hotKind, goes }, phases }) => {
    const laid = { cable, pick, list: partList(goes, facts) };
    return CORES[phases] === cores && hotKind === xlpe && ofLine(laid) ? [laid] : [];
  });
}

/** The size the design has a cable in, and every size the market has for it, the thinnest first. */
export interface CableSizes {
  readonly drawn: CableSizeAsked;
  readonly all: readonly CableSizeAsked[];
}

/** The sizes a line of cable may have, on every cable it adds up; `null` for any other line. */
export function cableSizesOf(line: BomLine, wired: WiredAsk | null): CableSizes | null {
  const [first, ...others] = wired === null ? [] : laidOn(line, wired);
  if (first === undefined) return null;
  const has = ({ list }: Laid, { mm2, metal }: CableSizeAsked) =>
    list.sizes.some((size) => size.mm2 === mm2 && size.metal === metal);
  const { mm2: drawnMm2, metal: drawnMetal } = first.pick;
  return {
    drawn: { mm2: drawnMm2, metal: drawnMetal },
    all: first.list.sizes
      .map(({ mm2, metal }) => ({ mm2, metal }))
      .filter((size) => others.every((other) => has(other, size))),
  };
}

/** The bars whose section a person changes in the Structure step: a rail and a base come with their maker's table. */
const CHANGED_BARS: ReadonlySet<SteelPartName> = new Set([
  ...(['leg', 'rafter', 'purlin', 'long', 'brace', 'cross', 'knee', 'beam'] as const),
]);

/** The design with this size on what the line counts; `null` where only the step itself can do it. */
function drawnIn(
  document: StudioDocument,
  line: BomLine,
  size: BomSize,
  wired: WiredAsk | null,
): StudioDocument | null {
  const { spec } = line;
  if ('section' in size) {
    if (spec?.kind !== 'bar' || spec.section.mat !== 'steel') return null;
    if (spec.uses.length === 0 || !spec.uses.every((part) => CHANGED_BARS.has(part))) return null;
    return steelSectionChanged(document, spec.section, size.section);
  }
  const laid = wired === null ? [] : laidOn(line, wired);
  const { wiring } = document;
  // Two side by side are not one thicker cable: how many it takes is the Wiring step's to say.
  const alone = laid.length > 0 && laid.every(({ pick }) => pick.sideBySide === 1);
  const offered = cableSizesOf(line, wired)?.all.some(
    ({ mm2, metal }) => mm2 === size.mm2 && metal === size.metal,
  );
  if (wiring === undefined || !alone || !offered) return null;
  const names = laid.map(({ cable }) => cable);
  return { ...document, wiring: cablesSized(wiring, names, size.mm2) };
}

type Sized = DesignLine & { readonly change: BomChange };

/**
 * The change of a line once another comes in on it: extras, typed wastage and the counts that were seen add up,
 * and a tick is off only where it was off on both.
 */
function together(on: DesignLine, come: BomChange, from: Sized): BomChange {
  const { extra: more = 0, off, wastage, ...first } = on.change ?? {};
  const { extra: own = 0, off: offToo, wastage: typed, ...second } = come;
  const extra = asExtra(more + own);
  // Rounded up once for the two, as the design's next count does it.
  const sum = wholeOf(on.line.amount + from.line.amount, on.line.spare);
  const share =
    wastage === undefined && typed === undefined
      ? undefined
      : { n: inRange(on.wastage + from.wastage), of: inRange(on.qty + from.qty) };
  return {
    ...{ ...second, ...first },
    seen: { ...come.seen, order: inRange(sum.qty + wastageOf(sum, share)) },
    ...(extra === 0 ? {} : { extra }),
    ...(share === undefined ? {} : { wastage: share }),
    ...(off && offToo ? { off } : {}),
  };
}

/** The changes once a line comes in this size from the design: its own moves to the line it becomes. */
function handAfter(
  hand: BomHand,
  from: Sized,
  size: BomSize,
  lines: readonly ShownLine[],
): BomHand {
  const { line, change } = from;
  const next = boughtAs(line, { size }, 1);
  const key = keyOf(line.part, next);
  const { size: asked, ...rest } = change;
  // A black cable with a size of its own keeps it, and the drawings show another.
  const kept = asked === undefined || inSize({ ...line, ...next }, asked) ? {} : { size: asked };
  const moved: BomChange = { ...rest, ...kept, key, seen: { ...change.seen, name: next.name } };
  const others = (hand.changes ?? []).filter((each) => each.key !== change.key);
  const on = lines.find((each): each is DesignLine => each.line?.key === key);
  const met = on === undefined ? moved : { ...together(on, moved, from), key };
  const { key: _, seen: __, ...left } = met;
  const now = Object.keys(left).length === 0 ? [] : [met];
  return {
    ...hand,
    changes: [...others.filter((each) => each.key !== key && each.key !== on?.change?.key), ...now],
  };
}

/** The design with a size drawn, and the key of the line it is bought on from now. */
export interface BomDrawn {
  readonly document: StudioDocument;
  readonly key: string;
}

/**
 * The design with a line's size drawn as it is bought; `null` where that is not the BOM's to do: two cables side
 * by side, a size the market has not, a bar of aluminium or of a maker's kit.
 */
export function bomDrawn(
  document: StudioDocument,
  bom: Pick<ShownBom, 'groups'>,
  shown: ShownLine,
  wired: WiredAsk | null,
): BomDrawn | null {
  const { line, change } = shown;
  const size = change?.size;
  if (line === null || size === undefined || change?.metal !== undefined) return null;
  const drawn = drawnIn(document, line, size, wired);
  if (drawn === null) return null;
  // One pair of cables has one size in the design, so the other colour's change moves too.
  const twin = twinOf(bom, shown)?.key;
  const lines = bom.groups.flatMap((group) => group.lines);
  const pair = lines.filter(({ key }) => key === shown.key || key === twin);
  const { changes = [], ...others } = pair.reduce(
    (now, each) =>
      each.from !== 'design' || each.change === null
        ? now
        : handAfter(now, { ...each, change: each.change }, size, lines),
    drawn.bom ?? {},
  );
  const hand = changes.length === 0 ? others : { ...others, changes };
  return {
    document: withBomHand(drawn, hand),
    key: keyOf(line.part, boughtAs(line, { size }, 1)),
  };
}
