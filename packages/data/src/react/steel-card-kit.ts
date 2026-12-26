import {
  type CardFrame,
  type CardLine,
  type RoofLineKey,
  type SteelCardNote,
  type SteelMakerSaid,
  type StudioDocument,
  steelNoteKeyOf,
} from '@raylinea/domain';
import { linePickOf, PICKED } from './steel-card-keys';
import { kitCountedOf } from './steel-kits-made';
import type { SteelKitView } from './steel-roofs-view';
import type { SteelFigures } from './steel-shown';
import type { SteelMakers } from './use-steel-makers';

/** What the kit's card reads of the card's own input. */
interface KitInput {
  readonly document: StudioDocument;
  readonly picks: Readonly<Record<RoofLineKey, CardFrame>>;
  readonly makers: Pick<SteelMakers, 'cable' | 'inRoof' | 'read'>;
  readonly figures: ReadonlyMap<string, SteelFigures | null>;
}

/**
 * A maker's system on the card: the maker the company typed, what its table
 * counts on the rows, and what it says of them — rows it cannot hold or close, a table short of anchors
 * — each with the way on.
 */

/** A maker's system picked on the open line: its own card; `null` for any other frame. */
export function kitOf(input: KitInput, line: CardLine | undefined): SteelKitView | null {
  if (line === undefined) return null;
  const picked = linePickOf(line, input.picks);
  if (picked !== 'cable' && picked !== 'in_roof') return null;
  const kit = picked === 'cable' ? input.makers.cable : input.makers.inRoof;
  const floor = input.document.steel?.floors.find((each) => each.on === line.roofIds[0]);
  const figures = input.figures.get(PICKED) ?? null;
  const on = new Set(line.roofIds);
  const roofs = new Set(input.document.roofs.flatMap((roof, at) => (on.has(roof.id) ? [at] : [])));
  return {
    ready: picked,
    maker: kit?.maker ?? null,
    read: input.makers.read,
    floor: floor ?? null,
    line: line.key,
    counted: figures === null ? null : kitCountedOf(figures, roofs, new Set(line.rows)),
    notes: kitNotesOf(figures),
  };
}

/** What a maker's system says of its rows on its card, each with the Panels step's move where rows move. */
const KIT_SAYS = {
  cable_anchors: null,
  cable_cannot: 'move',
  cable_crosses: null,
  block_open: 'close',
  block_margin: 'close',
} as const satisfies Partial<Record<SteelMakerSaid['kind'], 'move' | 'close' | null>>;
const isKitSay = (kind: string): kind is keyof typeof KIT_SAYS => Object.hasOwn(KIT_SAYS, kind);

/** Rows a person marked *An engineer draws it*: said on the kit's card too, the mark one Undo away. */
const isDrawn = (note: SteelCardNote): boolean =>
  note.kind === 'engineer' && note.say.kind === 'engineer' && note.say.why === 'drawn';

/** The kit's notes; rows it cannot hold may be marked for an engineer, named by their panel rows. */
function kitNotesOf(figures: SteelFigures | null | undefined): SteelKitView['notes'] {
  const tables = figures?.tables ?? [];
  const rowsOf = (numbers: readonly number[]) => numbers.flatMap((n) => tables[n - 1] ?? []);
  return (figures?.notes ?? []).flatMap((note): SteelKitView['notes'] => {
    if (isDrawn(note))
      return [{ note, key: steelNoteKeyOf(note), act: null, rows: [], draws: false }];
    if ((note.kind !== 'engineer' && note.kind !== 'said') || !isKitSay(note.say.kind)) return [];
    const rows = rowsOf(note.rows);
    const draws = note.say.kind === 'cable_cannot' && rows.length > 0;
    return [{ note, key: steelNoteKeyOf(note), act: KIT_SAYS[note.say.kind], rows, draws }];
  });
}

/**
 * Rows the picked frame cannot hold, with no other frame for them (§7.7, `R16`): no steel stands under
 * them, so the yes waits until each has a frame, is moved in Panels or is marked *An engineer draws
 * it* — a marked row's note is the engineer's (`steelSaidOf`), no longer "cannot hold".
 */
export const kitLeavesRows = (figures: SteelFigures | null | undefined): boolean =>
  (figures?.notes ?? []).some(
    (note) =>
      (note.kind === 'engineer' || note.kind === 'said') && note.say.kind === 'cable_cannot',
  );
