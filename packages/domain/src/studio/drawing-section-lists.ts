import { DRAWING_COLUMN } from './drawing-frame';
import { heightKnown, heightTier } from './drawing-heights';
import { roofNamed } from './drawing-house-heights';
import { tablesSaid } from './drawing-loads-plan';
import type { DrawingMark } from './drawing-marks';
import { boxDrawn, linesDrawn, type Room } from './drawing-pen';
import type { RowPair, RowsTold } from './drawing-section-rows';
import type { SectionSeen } from './drawing-section-seen';
import { LOW_M } from './drawing-section-sizes';
import { cutLooks } from './drawing-section-views';
import { FAINT, fromSide } from './drawing-side';
import { spanSaid } from './drawing-size-lines';
import { LEGEND_PARTS, lookOf } from './drawing-steel-looks';
import {
  type Block,
  type Fact,
  factsBlock,
  type LegendRow,
  legendBlock,
  notesBlock,
} from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { floorOn } from './steel-card';

/** What stands beside the section: its heights and where they come from, its rows, and what the marks are. */

const factOf = (name: string, metres: readonly number[], words: DrawingWords): readonly Fact[] =>
  metres.length === 0 ? [] : [[name, spanSaid(metres, words.length, words.steel.span)]];

/** The roofs that the cut's tables stand on, each once. */
const roofsCut = ({ tables }: SectionSeen): readonly number[] => [
  ...new Set(tables.map(({ table }) => table.roof)),
];

export function heightFacts(seen: SectionSeen, words: DrawingWords): Block {
  const { plan, tables, house, sloped, slabs } = seen;
  const says = words.steel.section.heights;
  const { low, high } = words.steel.ga.table.heads;
  const walls = house.solids.filter(({ part }) => part === 'parapet');
  const typed = walls.every(({ roof }) => plan.document.roofs[roof]?.parapet?.setBy === 'person');
  return factsBlock(says.title, [
    ...roofsCut(seen).flatMap((roof): readonly Fact[] => {
      const topM = plan.scene.levels[roof]?.topM ?? 0;
      if (topM < LOW_M) return [];
      const from = says.from(words.length(topM), heightTier(plan.document, roof));
      const name = roofNamed(plan.document, roof, words);
      const thick = slabs.get(roof);
      return [
        [sloped.has(roof) ? says.eave(name) : name, from],
        ...(thick === undefined ? [] : [[says.slab(name), words.length(thick)] as const]),
      ];
    }),
    ...factOf(
      says.wall,
      walls.map(({ topM, footM }) => topM - footM),
      words,
    ).map(([name, high]): Fact => [name, says.from(high, typed ? 'estimated' : 'assumed')]),
    ...factOf(
      low,
      tables.map(({ lowM }) => lowM),
      words,
    ),
    ...factOf(
      high,
      tables.map(({ highM }) => highM),
      words,
    ),
  ]);
}

export function rowFacts(
  { tables }: SectionSeen,
  pairs: readonly RowPair[],
  told: RowsTold | null,
  words: DrawingWords,
): Block {
  const { degrees, steel } = words;
  const { facts } = steel.section;
  const tilts = tables.flatMap(({ rows }) => rows.map(({ tiltDeg }) => tiltDeg));
  const noon = told === null || typeof told.noon === 'string' ? null : told.noon;
  const limitDeg = told?.pair.limitDeg ?? null;
  return factsBlock(facts.title, [
    [facts.tables, tablesSaid([...new Set(tables.map(({ table }) => table.number))], words)],
    [facts.tilt, spanSaid(tilts, degrees, steel.span)],
    ...factOf(
      facts.gap,
      pairs.map(({ gapM }) => gapM),
      words,
    ),
    ...(noon === null ? [] : [[facts.noon(noon.june), degrees(noon.highDeg)] as const]),
    ...(limitDeg === null
      ? []
      : [[facts.limit(noon !== null), facts.over(noon?.highAt(limitDeg) ?? limitDeg)] as const]),
  ]);
}

/** How high a mark of the legend is: a bar of the steel, and the house. */
const PART_H = 1.6;
const HOUSE_H = 3.4;

export function sectionLegend(seen: SectionSeen, words: DrawingWords): Block {
  const { legend } = words.steel.section;
  const { tables, behind, heights, cut } = seen;
  const shown = new Set(tables.flatMap(({ parts }) => parts.map(({ box }) => box.of)));
  const bar =
    (look: Parameters<typeof boxDrawn>[0], high: number) =>
    ({ x, y, w, h }: Room): readonly DrawingMark[] => [
      boxDrawn(look, { x, y: y + (h - high) / 2, w, h: high }),
    ];
  const mast =
    (dashed: boolean) =>
    ({ x, y, w, h }: Room): readonly DrawingMark[] => [
      linesDrawn(
        'sun',
        1,
        [
          [
            [x, y + h / 2],
            [x + w, y + h / 2],
          ],
        ],
        dashed,
      ),
    ];
  const see = fromSide(cut.upDeg);
  const far = new Set(heights.rods.map(({ at }) => see({ ...at, up: 0 }).farM >= cut.atM));
  const rows: readonly LegendRow[] = [
    ...(seen.house.solids.length + seen.house.lines.length === 0
      ? []
      : [{ says: legend.cut, drawn: bar(cutLooks.house, HOUSE_H) }]),
    ...(behind.length === 0
      ? []
      : [
          {
            says: legend.behind,
            drawn: bar(FAINT, HOUSE_H),
          },
        ]),
    ...LEGEND_PARTS.filter((of) => shown.has(of)).map((of) => ({
      says: of === 'panel' ? legend.panel : words.steel.ga.members.name(of),
      drawn: bar(lookOf(of), PART_H),
    })),
    ...(far.has(true) ? [{ says: legend.la, drawn: mast(false) }] : []),
    ...(far.has(false) ? [{ says: legend.before, drawn: mast(true) }] : []),
  ];
  return legendBlock(words.legend, rows);
}

/** So many roofs have their names in a note. */
const NAMES_MAX = 3;

/** The roofs of the building whose height nobody measured; nothing where all are known. */
function guessedSaid({ plan, roofs }: SectionSeen, words: DrawingWords): readonly string[] {
  const names = roofs
    .filter((i) => !heightKnown(plan.document, i))
    .map((i) => roofNamed(plan.document, i, words))
    .filter(Boolean);
  if (names.length === 0) return [];
  const first = names.slice(0, NAMES_MAX).join(', ');
  const more = names.length - NAMES_MAX;
  return [words.steel.section.notes.guess(more > 0 ? words.andMore(first, more) : first)];
}

/** A flat roof of a house, not the ground, whose slab nobody measured. */
const slabAsked = ({ plan, sloped, slabs }: SectionSeen, roof: number): boolean =>
  !sloped.has(roof) && !slabs.has(roof) && (plan.scene.levels[roof]?.topM ?? 0) >= LOW_M;

/** What a note says of the floors that fall to their drains: the drawing shows them level. */
const fallsSaid = (
  { plan: { document } }: SectionSeen,
  roofs: readonly number[],
  words: DrawingWords,
) =>
  roofs.flatMap((roof) => {
    const fall = floorOn(document, document.roofs[roof]?.id ?? '')?.fallIn?.value;
    return fall === undefined
      ? []
      : [words.steel.section.notes.fall(roofNamed(document, roof, words), fall)];
  });

/** A ray this much steeper than its sun is one of a turned row. */
const TURNED_DEG = 0.5;

/** What a section says of its rows and the sun. */
function sunSaid(told: RowsTold | null, { steel }: DrawingWords): readonly string[] {
  const { notes } = steel.section;
  if (told === null) return [];
  const { pair, noon } = told;
  if (noon === 'no_pin') return [notes.noPin];
  if (noon === 'aside') return [notes.aside];
  return [
    ...((pair.limitDeg ?? 0) > noon.rayDeg ? [notes.shade(noon.june)] : []),
    ...(noon.rayDeg - noon.highDeg > TURNED_DEG ? [notes.turned] : []),
  ];
}

export function sectionNotes(
  seen: SectionSeen,
  {
    told,
    broken,
    numbered,
  }: {
    readonly told: RowsTold | null;
    readonly broken: boolean;
    /** Every table has its number on the section. */
    readonly numbered: boolean;
  },
  words: DrawingWords,
): Block {
  const { notes } = words.steel.section;
  const { tables, heights } = seen;
  const roofs = roofsCut(seen);
  const own = tables.filter(({ steel }) => steel === 'by_engineer');
  return notesBlock(
    words.notes,
    [
      words.unit,
      ...(seen.behind.length > 0 ? [notes.cut] : []),
      ...(broken ? [notes.broken] : []),
      ...(roofs.some((roof) => slabAsked(seen, roof)) ? [notes.slab] : []),
      ...fallsSaid(seen, roofs, words),
      ...(tables.some(({ table }) => table.ground.slopeDeg >= 1) ? [notes.level] : []),
      ...sunSaid(told, words),
      ...(own.length === 0
        ? []
        : [
            notes.byEngineer(tablesSaid([...new Set(own.map(({ table }) => table.number))], words)),
          ]),
      ...(tables.some(({ steel }) => steel === 'no_steel') ? [notes.noSteel] : []),
      ...(numbered ? [] : [notes.someNumbers]),
      ...guessedSaid(seen, words),
      ...(heights.left > 0 ? [words.electric.build.lightning.moreHeights(heights.left)] : []),
      notes.site,
    ],
    DRAWING_COLUMN.w,
  );
}
