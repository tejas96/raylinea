import type { BasisFact } from './design-basis';
import type { DrawingBasis } from './drawing-basis-ask';
import { basisRow, checkRows, notKnown } from './drawing-basis-rows';
import type { BasisCable } from './drawing-basis-words';
import { cablesMarked, cutStringsOf } from './drawing-cables';
import type { CableMarked } from './drawing-electric';
import { summed } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { numbersSaid } from './numbers-said';
import { rodsOf } from './panels-safety';
import { overRodOf } from './rod-over';

import type { WiringCheck } from './wiring-check-kinds';
import { wiringChecksOf } from './wiring-checks';
import { feedsNothing } from './wiring-lines';
import { phasedParts, type WiredAsk } from './wiring-parts';
import { stringLimitsOf } from './wiring-reads';

/** The electrical parts of the design basis report: the strings, the cables, the earth and the LAs. */

/** The wiring where it feeds something; `null`: there is none yet, or no inverter is in it. */
export const wiredOn = ({ wired }: DrawingBasis): WiredAsk | null =>
  wired === null || feedsNothing(wired) ? null : wired;

/** What *Checks* says of the wiring, for the site and the market of the report. */
export function checksOf(ask: DrawingBasis, wired: WiredAsk): readonly WiringCheck[] {
  const { document, scene, site, rules } = ask;
  const { wiring, read, cables, worked } = wired;
  const shown = { ...document, wiring };
  return wiringChecksOf({
    ...{ document: shown, wiring, read, made: { cables, worked }, rules },
    overRod: overRodOf(document, scene),
    // The report has rows of its own for the supply, the sea and the air.
    supply: { phases: null, loadKw: site.sanctionedLoadKw },
    ...{ saltKm: null, airOurs: null },
  });
}

/** What nobody can say of the strings, because a datasheet does not: each line of *Checks* speaks of those it can read. */
function unreadRows({ read, worked }: WiredAsk, words: DrawingWords): readonly BasisFact[] {
  const { volts, fuse } = words.basis.checks;
  const onBox = read.strings.filter(({ box }) => box !== null);
  const known = new Set<string>(worked.strings.map(({ string }) => string));
  return [
    ...(onBox.every((each) => stringLimitsOf(read, each) !== null) ? [] : [notKnown(volts, words)]),
    ...(onBox.every(({ string }) => known.has(string.id)) ? [] : [notKnown(fuse, words)]),
  ];
}

export function stringRowsOf(
  wired: WiredAsk,
  checks: readonly WiringCheck[],
  words: DrawingWords,
): readonly BasisFact[] {
  const { basis, cover, electric } = words;
  const { facts, lists, strings: said } = electric;
  const { strings, free } = wired.read;
  const counted = (name: string, onBox: boolean): readonly BasisFact[] => {
    const many = strings
      .filter(({ box }) => (box !== null) === onBox)
      .map(({ panels }) => panels.length);
    if (many.length === 0) return [];
    const [least, most] = [
      many.reduce((a, b) => Math.min(a, b)),
      many.reduce((a, b) => Math.max(a, b)),
    ];
    return [basisRow(name, basis.strings(many.length, least, most), basis.from.design)];
  };
  const { building, source } = wired.facts.dcLimitV;
  return [
    ...(strings.length === 0 ? [basisRow(basis.names.inString, cover.notMade, null, true)] : []),
    ...counted(basis.names.inString, true),
    ...counted(lists.lines, false),
    ...(free.length === 0
      ? []
      : [basisRow(said.noString, `${free.length}`, basis.from.design, true)]),
    ...(building === null ? [] : [basisRow(facts.names.limit, facts.volts(building), source)]),
    ...checkRows(checks, 'strings', words),
    ...unreadRows(wired, words),
  ];
}

function cableIs({ goes }: CableMarked): BasisCable {
  switch (goes.from) {
    case 'string':
      return goes.to === 'board' ? 'ac' : 'dc';
    case 'combiner':
    case 'battery':
    case 'earth':
      return goes.from;
    case 'inverter':
    case 'ac_battery':
    case 'board':
    case 'last':
      return 'ac';
  }
}

/** The cables of a wiring that are of these kinds: those of one kind and one size together, in the order the power goes. */
function cablesSaid(
  wired: WiredAsk,
  is: (cable: BasisCable) => boolean,
  { basis, electric }: DrawingWords,
): readonly BasisFact[] {
  const kinds = new Map<string, { kind: BasisCable; size: string | null; all: CableMarked[] }>();
  for (const cable of cablesMarked(wired, phasedParts(wired))) {
    const kind = cableIs(cable);
    if (!is(kind)) continue;
    const { made, size: sizeOf } = electric.cable;
    const size = cable.made && `${made(cable.made)}, ${sizeOf(cable.made)}`;
    const key = `${kind}:${size}`;
    const same = kinds.get(key);
    if (same === undefined) kinds.set(key, { kind, size, all: [cable] });
    else same.all.push(cable);
  }
  return [...kinds.values()].map(({ kind, size, all }) => {
    const many = summed(all, ({ goes }) => (goes.from === 'earth' ? goes.wires : 1));
    const lost = all.filter(({ metres }) => metres === null).length;
    const says = basis.cables(
      kind,
      many,
      summed(all, ({ metres }) => metres ?? 0),
      lost,
    );
    // With no way it is not worked out either, and the way is the reason.
    const of = size ?? (lost < many ? basis.noSize : null);
    // As the cable schedule marks it: too thin, or it loses too much.
    const isWrong = all.some(({ state }) => state === 'cannot' || state === 'loses');
    return basisRow(
      basis.cable[kind],
      of === null ? says : `${of}: ${says}`,
      basis.from.measured,
      lost > 0 || size === null || isWrong,
    );
  });
}

/** The first sentence of a source names its paper; the rest says how it was read. */
const paperOf = (source: string): string => source.split('. ')[0] ?? source;

/** What each size on the grid's side carries where it lies, to hold against its breaker: one picked by hand may carry less. */
function carriedRows({ worked, facts }: WiredAsk, { basis }: DrawingWords): readonly BasisFact[] {
  const kinds = new Map(
    worked.grid.map((part) => {
      const { pick, carriesA, heatC } = part;
      return [`${pick.metal} ${pick.mm2} ${pick.sideBySide} ${heatC}`, { pick, carriesA, heatC }];
    }),
  );
  return [...kinds.values()].map(({ pick, carriesA, heatC }) =>
    basisRow(
      basis.cable.ac,
      carriesA === null ? basis.noSize : basis.carries(pick, carriesA, heatC),
      paperOf((pick.metal === 'copper' ? facts.acCable : facts.aluminium).source),
      carriesA === null,
    ),
  );
}

/** The strings whose metres lack a cable between two rows. */
function cutRows(wired: WiredAsk, { basis, electric }: DrawingWords): readonly BasisFact[] {
  const nths = cutStringsOf(wired);
  return nths.length === 0
    ? []
    : [
        basisRow(
          basis.cable.dc,
          electric.cable.short(numbersSaid(nths)),
          basis.from.measured,
          true,
        ),
      ];
}

export const cableRows = (
  wired: WiredAsk,
  checks: readonly WiringCheck[],
  words: DrawingWords,
): readonly BasisFact[] => [
  ...cablesSaid(wired, (cable) => cable !== 'earth', words),
  ...cutRows(wired, words),
  ...carriedRows(wired, words),
  ...checkRows(checks, 'cables', words),
];

export function earthRowsOf(
  { document }: DrawingBasis,
  wired: WiredAsk | null,
  checks: readonly WiringCheck[],
  words: DrawingWords,
): readonly BasisFact[] {
  const { basis, cover, electric } = words;
  const rods = rodsOf(document).map(({ highM }) => highM);
  const [least, most] = [Math.min(...rods), Math.max(...rods)];
  const lost = wired?.cables.earth.lost.length ?? 0;
  // With combiner boxes the SPDs stand in those; else with none said, no string's cable is worked out.
  const noSurge =
    wired !== null &&
    wired.cables.combinerStands.length === 0 &&
    wired.read.strings.some(({ box }) => box !== null) &&
    !checks.some(({ kind }) => kind === 'surge_dc');
  return [
    ...(wired === null
      ? [basisRow(basis.checks.earth, cover.notMade, null, true)]
      : cablesSaid(wired, (cable) => cable === 'earth', words)),
    ...(lost === 0
      ? []
      : [basisRow(basis.cable.earth, electric.cable.noEarth(lost), basis.from.design, true)]),
    basisRow(
      basis.names.rods,
      rods.length === 0 ? basis.noRods : basis.rods(rods.length, least, most),
      basis.from.design,
    ),
    ...checkRows(checks, 'earth', words),
    ...(noSurge ? [notKnown(basis.checks.surge_dc, words)] : []),
  ];
}
