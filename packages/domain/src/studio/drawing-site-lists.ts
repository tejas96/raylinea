import type { GridStands } from './cables';
import type { StudioDocument } from './document';
import { equipmentBox } from './drawing-equipment';
import { DRAWING_COLUMN } from './drawing-frame';
import { heightKnown, roofHeights } from './drawing-heights';
import { boxDrawn } from './drawing-pen';
import { guardsOn, type PlanAsk, planLong } from './drawing-plan';
import { levelTag } from './drawing-site-marks';
import { type Block, type Fact, type LegendRow, legendBlock, notesBlock } from './drawing-tables';
import { roofsNamed, type Thing } from './drawing-things';
import { offSquare } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { buildingsOf } from './roof-buildings';
import { roofKindOf } from './roof-kind';
import { outlinesApart } from './roof-touch';

/** What stands in the column of the site plan: its lengths and heights, its legend and its notes. */

export interface SiteAsk extends PlanAsk {
  readonly upDeg: number;
  /** Where the boards and the meter stand; `null` where the wiring is not made. */
  readonly stands: GridStands | null;
}

const roofsOf = ({ roofs }: StudioDocument): readonly number[] => roofs.map((_, i) => i);

export function siteFacts(ask: SiteAsk, words: DrawingWords): readonly Fact[] {
  const { document, scene, upDeg } = ask;
  const buildings = buildingsOf(document);
  const { length, lengthUnit, place } = words;
  return [
    ...buildings.map(({ members }, i): Fact => {
      const { right, up } = planLong(document, members, upDeg);
      const size = place.size(length(right), lengthUnit(up));
      return [place.building(buildings.length === 1 ? null : i + 1), size];
    }),
    ...roofsNamed(document, roofsOf(document)).flatMap(({ index, name }): Fact[] => {
      const heights = roofHeights(scene, index);
      if (heights === null || name.kind === 'hole') return [];
      return [[words.roof(name), place.over(heights, heightKnown(document, index))]];
    }),
  ];
}

export function siteLegend(
  { document, tables }: SiteAsk,
  equipment: boolean,
  { layout, legend, place, oneM }: DrawingWords,
): Block {
  const guards = guardsOn(document, roofsOf(document)).many;
  const rows: readonly (LegendRow | null)[] = [
    tables.length === 0
      ? null
      : {
          says: place.solar,
          drawn: (room) => [boxDrawn({ ink: 'panel', fill: 'glass', wide: 0.2 }, room)],
        },
    equipment
      ? {
          says: place.equipment,
          drawn: ({ x, y, w, h }) => [equipmentBox([x + w / 2, y + h / 2])],
        }
      : null,
    {
      says: place.height,
      drawn: ({ x, y, w, h }) => levelTag(place.level(3 * oneM), [x + w / 2, y + h / 2]),
    },
    guards === 0
      ? null
      : {
          says: layout.guard,
          drawn: (room) => [boxDrawn({ ink: 'guard', wide: 0.3 }, room)],
        },
  ];
  return legendBlock(
    legend,
    rows.flatMap((row) => row ?? []),
  );
}

/** How far things stand off the nearest roof, the nearest first. */
const farOff = ({ roofs }: StudioDocument, things: readonly Thing[]) =>
  things
    .map(({ says, ring }) => ({
      ...{ says, apartM: Math.min(...roofs.map(({ corners }) => outlinesApart(corners, ring))) },
    }))
    .sort((a, b) => a.apartM - b.apartM);

export function siteNotes(
  { document, upDeg, stands }: SiteAsk,
  /** Things that the plan has no room for, and names that it has none for and no list says. */
  { further, unnamed }: { readonly further: readonly Thing[]; readonly unnamed: readonly string[] },
  words: DrawingWords,
): Block {
  const { place } = words;
  const shown = roofsOf(document).filter((i) => {
    const roof = document.roofs[i];
    return roof !== undefined && roofKindOf(roof) !== 'hole';
  });
  const known = shown.every((i) => heightKnown(document, i));
  const stairs = document.roofs.some((roof) => roofKindOf(roof) === 'stair_room');
  const off = Math.abs(offSquare(upDeg));
  const notes = [
    words.unit,
    place.noPlot,
    ...(known ? [] : [place.notMeasured]),
    ...(stairs ? [place.keepFree] : []),
    ...(off < 0.1 ? [] : [words.offNorth(off)]),
    ...(further.length === 0 ? [] : [place.further(farOff(document, further))]),
    ...(unnamed.length === 0 ? [] : [place.unnamed(unnamed)]),
    ...(stands === null ? [place.noWiring] : []),
  ];
  return notesBlock(words.notes, notes, DRAWING_COLUMN.w);
}
