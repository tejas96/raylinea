import { BOM_GROUPS, type Bom, type BomGroupName, type BomLine, type CountedStep } from './bom';
import { ALUMINIUM_GRADE, boughtAs, inSize } from './bom-bought';
import { whole } from './bom-lines';
import { namedAsStored, sameStoredName, storedNameOf, toldByName } from './bom-stored-name';
import { BOM_OPTIONS, type BomChange, type BomHand, type BomOption, type BomOwn } from './hand-bom';
import type { Stored } from './roof-parts';
import type { BomLabel, ShownBom, ShownGroup, ShownLine } from './shown-bom';

/**
 * The BOM with what a person changed of it on top. A change finds its line by the line's key; when the design
 * gave the part another size, by the size the person picked; and when the part had one line and has one now,
 * by its part. Only the size a person picked takes it to a line that stood beside its own.
 */

/** The step whose work a group counts; `null`: what the panels alone need. */
const GROUP_STEP: Readonly<Record<BomGroupName, CountedStep | null>> = {
  panels: null,
  inverters: 'wiring',
  mms: 'structure',
  dc: 'wiring',
  ac: 'wiring',
  protection: 'wiring',
  civil: 'structure',
  monitoring: 'wiring',
  consumables: null,
  services: null,
};

/** What the Panels step puts up, though it is bought with the steel or the earthing. */
const WITH_PANELS: ReadonlySet<string> = new Set([
  ...(['mms/safety_rail', 'mms/lifeline', 'protection/jumper', 'protection/arrestor'] as const),
]);

/** A group as stored, in one that this release knows. */
const groupOf = (stored: Stored<BomGroupName>): BomGroupName =>
  BOM_GROUPS.find((group) => group === stored) ?? 'consumables';

const linesOf = (bom: Bom): readonly (BomLine & { readonly group: BomGroupName })[] =>
  bom.groups.flatMap(({ group, lines }) => lines.map((line) => ({ ...line, group })));

/** The key of a rail's cleat as older designs hold it: it was called by the rail, and is now by its length alone. */
const RAIL_CLEAT = /^(mms\/cleat\|)(?!L )[^,|]+, /;

/** Each line's own change, and the changes whose line is gone. */
function matched(lines: readonly BomLine[], changes: readonly BomChange[]) {
  const own = new Map<string, BomChange>();
  const keys = new Set(lines.map(({ key }) => key));
  const inPart = new Map<string, BomLine[]>();
  for (const line of lines) inPart.set(line.part, [...(inPart.get(line.part) ?? []), line]);
  let loose = changes.filter((change) => {
    if (!keys.has(change.key)) return true;
    own.set(change.key, change);
    return false;
  });
  const lay = (find: (change: BomChange, same: readonly BomLine[]) => BomLine | undefined) => {
    loose = loose.filter((change) => {
      const line = find(change, inPart.get(change.seen.part) ?? []);
      if (line === undefined || own.has(line.key)) return true;
      own.set(line.key, change);
      return false;
    });
  };
  lay(({ key }, same) => same.find((line) => line.key === key.replace(RAIL_CLEAT, '$1')));
  lay(({ size }, same) => (size === undefined ? undefined : same.find((l) => inSize(l, size))));
  lay(({ seen }, same) => (seen.only && same.length === 1 ? same[0] : undefined));
  return { own, loose, inPart };
}

/** What is bought more of a line: the count's own, or the share a person typed. */
export const wastageOf = (
  { qty, wastage }: Pick<BomLine, 'qty' | 'wastage'>,
  typed: BomChange['wastage'],
): number => (typed === undefined ? wastage : whole((qty * typed.n) / typed.of));

const MODEL_STEP = {
  panel: 'panels',
  inverter: 'wiring',
  small: 'wiring',
  optimiser: 'wiring',
  battery: 'wiring',
} as const;

/** What the drawings show and the BOM no longer does. */
function drawnOtherwise(line: BomLine, change: BomChange): readonly BomLabel[] {
  const { name, spec } = line;
  const { size, metal } = change;
  const labels: BomLabel[] = [];
  if (size !== undefined && 'size' in name && !inSize(line, size)) {
    labels.push({ kind: 'size', drawn: name.size });
  }
  if (metal !== undefined && spec?.kind === 'bar' && spec.section.mat === 'steel') {
    labels.push({ kind: 'metal' });
  }
  const step = Object.entries(MODEL_STEP).find(([kind]) => kind === spec?.kind)?.[1];
  if (change.name !== undefined && step !== undefined && name.of === 'model') {
    labels.push({ kind: 'model', drawn: name.name, step });
  }
  return labels;
}

/** More or fewer than the design, as a person asked for it: what a whole roll holds more is no wish of theirs. */
function besideDesign(
  { unit }: BomLine,
  { seen, extra = 0 }: BomChange,
  base: number,
  by: number,
): readonly BomLabel[] {
  if (extra === 0) return [];
  const moved: readonly BomLabel[] =
    seen.order === base ? [] : [{ kind: 'moved', was: seen.order, is: base, unit }];
  if (by === 0) return moved;
  return [by > 0 ? { kind: 'extra', by, unit } : { kind: 'fewer', by: -by, unit }, ...moved];
}

const wordsOf = ({ name, spec, make, note, off }: BomChange | BomOwn) => ({
  ...(name === undefined ? {} : { name }),
  ...(spec === undefined ? {} : { spec }),
  ...(make === undefined ? {} : { make }),
  ...(note === undefined ? {} : { note }),
  ...(off === undefined ? {} : { off }),
});

const OFF: BomLabel = { kind: 'off' };
const AGAIN: BomLabel = { kind: 'again' };

/** A line of the design, with its change on top. */
function designLine(
  line: BomLine & { readonly group: BomGroupName },
  change: BomChange | null,
  alone: boolean,
): ShownLine {
  const { key, group, name, spec, make, qty, wastage, order, unit } = line;
  const plain: ShownLine = {
    ...{ key, from: 'design', group, name, spec, words: {}, make, qty, wastage, base: order },
    ...{
      by: 0,
      order,
      unit,
      ownUnit: unit,
      holds: null,
      labels: [],
      alone,
      byHand: false,
      counts: true,
      line,
      change,
      own: null,
    },
  };
  if (change === null) return plain;
  const more = wastageOf(line, change.wastage);
  const base = qty + more;
  const holds = change.unit?.holds ?? null;
  const by = Math.max(-base, change.extra ?? 0);
  const ordered = holds === null ? base + by : whole((base + by) / holds);
  const labels = [
    ...besideDesign(line, change, base, by),
    ...drawnOtherwise(line, change),
    ...(change.off ? [OFF] : []),
  ];
  return {
    ...plain,
    ...boughtAs(line, change, ordered * (holds ?? 1)),
    group: change.group === undefined ? group : groupOf(change.group),
    words: wordsOf(change),
    make: change.make ?? make,
    ...{ wastage: more, base, by, order: ordered, unit: change.unit?.name ?? unit, holds, labels },
    byHand: labels.length > 0 || change.wastage !== undefined || change.kgEach !== undefined,
    counts: !change.off,
  };
}

const NO_LINE = {
  qty: null,
  wastage: null,
  base: 0,
  by: 0,
  holds: null,
  alone: true,
  line: null,
} as const;

/** An item of a person's own. `again`: the design has the line it was kept from again. */
function ownLine(own: BomOwn, again: boolean): ShownLine {
  const { id, group, option, named, order, unit, off } = own;
  const called = named === undefined ? null : namedAsStored(named);
  return {
    ...{ ...NO_LINE, key: id, from: 'own', group: groupOf(group), order, unit, ownUnit: unit },
    name: called?.name ?? (option === undefined ? null : { of: 'option', option }),
    spec: called?.spec ?? null,
    words: wordsOf(own),
    make: own.make ?? null,
    labels: [{ kind: 'added' }, ...(off ? [OFF] : again ? [AGAIN] : [])],
    ...{ byHand: true, counts: !off, change: null, own },
  };
}

/** What a person would still have of a line the design dropped: the extra alone where its part has another line. */
const keptOf = ({ seen, extra = 0 }: BomChange, other: boolean): number =>
  extra === 0 ? 0 : other ? extra : seen.order + extra;

/** A change whose line the design no longer has, where there is something to ask. */
function goneLine(change: BomChange, other: boolean): readonly ShownLine[] {
  const { key, seen, off, unit } = change;
  const kept = keptOf(change, other);
  if (off || kept <= 0) return [];
  const { name, spec } = boughtAs(namedAsStored(seen.name), change, kept);
  return [
    {
      ...{
        ...NO_LINE,
        name,
        // The metal is all that still tells a bar bought in aluminium from the steel one.
        spec: change.metal === undefined ? spec : { kind: 'size', size: ALUMINIUM_GRADE },
        key,
        from: 'gone',
        // In the rolls or boxes it was ordered in.
        order: unit === undefined ? kept : whole(kept / unit.holds),
        unit: unit?.name ?? seen.unit,
        ownUnit: seen.unit,
        holds: unit?.holds ?? null,
      },
      group: groupOf(change.group ?? seen.group),
      words: wordsOf(change),
      make: change.make ?? null,
      labels: [{ kind: 'gone' }],
      ...{ byHand: true, counts: false, change, own: null },
    },
  ];
}

/** The optional items a design may count itself, by the part of its line. */
const COUNTED_AS: Partial<Readonly<Record<BomOption, string>>> = {
  walkway: 'mms/walkway_',
  lifeline: 'mms/lifeline',
  dc_tray: 'dc/tray',
  ac_tray: 'ac/tray',
};

/** The BOM of a design as a person reads it. `done`: the steps done far enough that a changed line the count no longer has is gone. */
export function bomWith(
  bom: Bom,
  { changes = [], own = [] }: BomHand,
  done: ReadonlySet<CountedStep>,
): ShownBom {
  const lines = linesOf(bom);
  const { own: byLine, loose, inPart } = matched(lines, changes);
  const bought = lines
    .filter((line) => !byLine.get(line.key)?.off && toldByName(line))
    .map(storedNameOf);
  // An item of our own list is called by a design's name too (a spare panel): it is no second one of a line.
  const again = ({ named, option }: BomOwn): boolean =>
    named !== undefined &&
    option === undefined &&
    bought.some((name) => sameStoredName(name, named));
  const all = [
    ...lines.map((line) =>
      designLine(line, byLine.get(line.key) ?? null, inPart.get(line.part)?.length === 1),
    ),
    ...own.map((item) => ownLine(item, again(item))),
    ...loose.flatMap((change) => {
      const { part, group } = change.seen;
      const step = WITH_PANELS.has(part) ? null : GROUP_STEP[groupOf(group)];
      if (step !== null && !done.has(step)) return [];
      return goneLine(change, inPart.has(part));
    }),
  ];
  const added = new Set(own.map(({ option }) => option));
  const offersOf = (group: BomGroupName): readonly BomOption[] =>
    (Object.keys(BOM_OPTIONS) as BomOption[]).filter((option) => {
      const counted = COUNTED_AS[option];
      if (BOM_OPTIONS[option].group !== group || added.has(option)) return false;
      return counted === undefined || !lines.some(({ part }) => part.startsWith(counted));
    });
  return {
    groups: BOM_GROUPS.map(
      (group): ShownGroup => ({
        group,
        lines: all.filter((line) => line.group === group),
        offers: offersOf(group),
      }),
    ),
    items: all.filter(({ counts }) => counts).length,
    byHand: all.filter(({ byHand }) => byHand).length,
    left: bom.left,
  };
}
