import type { StudioDocument } from './document';
import type { PanelFacts, PanelRow, StudioPanels } from './panels';
import { panelsOf } from './panels-edit';
import type { SteelByEngineer } from './steel';
import { EMPTY_STEEL } from './steel-answers';
import { laidOf } from './steel-laid';
import { STEEL_ROWS_MAX } from './steel-values';

/**
 * *An engineer draws it* (plan edge 214): rows no frame of the card can hold — a cable
 * frame's rows it cannot clamp, on a roof that takes no other frame — marked by a person, so the yes no
 * longer waits on them. A mark holds the row's sum when it was marked: a row moved since asks again,
 * and only a row gone takes its mark away (`steelTidied`). One mark is one change, one Undo step.
 */

const NO_ROWS: ReadonlySet<string> = new Set();

/** Each panel kind's facts, by its id: a row's sum reads its panel's sides. */
const specsOf = (panels: StudioPanels): ReadonlyMap<string, PanelFacts> =>
  new Map(panels.kinds.map((kind) => [kind.id, kind.spec]));

/**
 * The rows whose mark stands, of `marks` over `panels`: the row is there and lays as it did when it
 * was marked. A hook keeps it by these two, so a change of the steel alone keeps the same set.
 */
export function byEngineerStanding(
  marks: readonly SteelByEngineer[] | undefined,
  panels: StudioPanels | undefined,
): ReadonlySet<string> {
  if (marks === undefined || marks.length === 0 || panels === undefined) return NO_ROWS;
  const specs = specsOf(panels);
  const rows = new Map(panels.rows.map((row) => [row.id, row]));
  const standing = new Set<string>();
  for (const mark of marks) {
    const row = rows.get(mark.row);
    if (row !== undefined && laidOf(row, specs.get(row.kind)) === mark.laid) standing.add(mark.row);
  }
  return standing;
}

/** The rows whose mark stands in a design (`byEngineerStanding`). */
export const steelRowsByEngineer = (document: StudioDocument): ReadonlySet<string> =>
  byEngineerStanding(document.steel?.byEngineer, document.panels);

/**
 * The design with `rows` marked, each at its sum now, a row's older mark replaced; the design as it is
 * where every one already stands or is no longer in the design (an Undo, or another device, took it);
 * `null` (refused) only where the marks would pass the most a design keeps.
 */
export function steelByEngineer(
  document: StudioDocument,
  rows: readonly string[],
): StudioDocument | null {
  const standing = steelRowsByEngineer(document);
  const fresh = [...new Set(rows)].filter((row) => !standing.has(row));
  if (fresh.length === 0) return document;
  const specs = specsOf(panelsOf(document));
  const byId = new Map(panelsOf(document).rows.map((row) => [row.id, row]));
  const marks: SteelByEngineer[] = [];
  for (const id of fresh) {
    const row = byId.get(id);
    if (row !== undefined) marks.push({ row: id, laid: laidOf(row, specs.get(row.kind)) });
  }
  if (marks.length === 0) return document;
  const steel = document.steel ?? EMPTY_STEEL;
  const marked = new Set(marks.map((mark) => mark.row));
  const kept = (steel.byEngineer ?? []).filter((mark) => !marked.has(mark.row));
  const byEngineer = [...kept, ...marks];
  if (byEngineer.length > STEEL_ROWS_MAX) return null;
  return { ...document, steel: { ...steel, byEngineer } };
}

/**
 * The marks after a change the steel made itself to rows' panels (a hold written with the yes): a mark
 * that stood before it stands after it, at the row's new sum. `before` and `after` are the rows.
 */
export function byEngineerRelaid(
  marks: readonly SteelByEngineer[] | undefined,
  before: readonly PanelRow[],
  after: readonly PanelRow[],
  specs: ReadonlyMap<string, Pick<PanelFacts, 'lengthMm' | 'widthMm'>>,
): readonly SteelByEngineer[] | undefined {
  if (marks === undefined) return marks;
  const was = new Map(before.map((row) => [row.id, row]));
  const now = new Map(after.map((row) => [row.id, row]));
  return marks.map((mark) => {
    const old = was.get(mark.row);
    const row = now.get(mark.row);
    if (old === undefined || row === undefined || old === row) return mark;
    if (laidOf(old, specs.get(old.kind)) !== mark.laid) return mark;
    return { ...mark, laid: laidOf(row, specs.get(row.kind)) };
  });
}
