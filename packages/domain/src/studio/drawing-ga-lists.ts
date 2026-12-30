import { DRAWING_COLUMN } from './drawing-frame';
import { offLineM, type SteelMember } from './drawing-ga-parts';
import type { TableKind, TablesSeen } from './drawing-ga-seen';
import { panelsReach } from './drawing-ga-views';
import { type LoadsAsk, type Material, materialsOf } from './drawing-loads-facts';
import { tablesSaid } from './drawing-loads-plan';
import { spanSaid } from './drawing-size-lines';
import {
  type Block,
  type Fact,
  factsBlock,
  type Grid,
  type GridCell,
  notesBlock,
  summed,
} from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { roofNameOf } from './roof-names';

/** What a kind of table is made of, which tables it is, and what the drawing leaves out. */

type ListsAsk = Pick<LoadsAsk, 'document' | 'steel' | 'concrete'>;

function sizeSaid({ of, size }: SteelMember, { steel, none }: DrawingWords): GridCell {
  const { members } = steel.ga;
  if (typeof size === 'string') return size;
  if (size !== null) return members.block(...size);
  return of === 'beam' ? { warns: members.byEngineer } : none;
}

/** Each part by its number on the side view. */
export function membersGrid(members: readonly SteelMember[], words: DrawingWords): Grid {
  const { title, number, part, size, many, name } = words.steel.ga.members;
  return {
    title,
    columns: [
      { head: number, share: 0.6, side: 'start', bold: true },
      { head: part, share: 2.5, side: 'start' },
      { head: size, share: 2.6, side: 'end', bold: true },
      { head: many, share: 0.9, side: 'end' },
    ],
    rows: members.map((member, i) => [
      words.count(i + 1),
      name(member.of),
      sizeSaid(member, words),
      words.count(member.many),
    ]),
  };
}

const SHOWN: readonly Material[] = ['metals', 'zinc', 'block', 'bolts'];

export function materialsBlock(ask: ListsAsk, kind: TableKind, words: DrawingWords): Block {
  const materials = materialsOf(ask, words, kind.rows);
  return factsBlock(
    words.steel.loads.materials.title,
    SHOWN.flatMap((material) => materials[material]),
  );
}

/** Past so many roofs none of them has its name here. */
const ROOFS_MAX = 2;

/** What each table of a kind is. */
export function tableFacts(
  { document, tables }: ListsAsk & Pick<LoadsAsk, 'tables'>,
  kind: TableKind,
  words: DrawingWords,
): Block {
  const { table } = words.steel.ga;
  const { heads } = table;
  const { numbers, frames, placed, tilts, legs } = kind;
  const [low, high] = panelsReach(kind).high;
  const own = new Set(numbers);
  const roofs = [...new Set(tables.flatMap(({ number, roof }) => (own.has(number) ? [roof] : [])))];
  const names = roofs.flatMap((roof) => {
    const name = roofNameOf(document, roof);
    return name === null ? [] : [words.roof(name)];
  });
  const roof = names.length > ROOFS_MAX ? table.roofs(names.length) : names.join(', ');
  const facts: readonly Fact[] = [
    [heads.tables, tablesSaid(numbers, words)],
    ...(roof === '' ? [] : [[heads.roof, roof] as const]),
    [heads.panels, words.count(summed(placed, ({ panels }) => panels.length))],
    ...(legs === 0 ? [] : [[heads.legs, words.count(legs)] as const]),
    [heads.tilt, spanSaid(tilts, words.degrees, words.steel.span)],
    [heads.low, words.steel.exact(low)],
    [heads.high, words.steel.exact(high)],
  ];
  return factsBlock(table.title(numbers.length, frames), facts);
}

/** `first`: the first sheet names the tables that have none. */
export function gaNotes(
  { bare, byEngineer }: Pick<TablesSeen, 'bare' | 'byEngineer'>,
  { kind, first }: GaShown,
  words: DrawingWords,
): Block {
  const { notes } = words.steel.ga;
  const { members, sloped, falls, shares } = kind;
  const has = (...kinds: readonly SteelMember['of'][]) =>
    members.some(({ of }) => kinds.includes(of));
  const offM = offLineM(kind.boxes);
  const beam = members.some(({ of, size }) => of === 'beam' && size === null);
  return notesBlock(
    words.notes,
    [
      notes.exact,
      notes.edges,
      ...(has('leg', 'post') && has('rafter', 'beam') ? [notes.legs] : []),
      ...(offM > OFF_M ? [notes.offLine(words.steel.exact(offM))] : []),
      ...(sloped ? [notes.square] : []),
      ...(falls ? [notes.falls] : []),
      ...(shares ? [notes.shared] : []),
      ...(beam ? [notes.beam] : []),
      notes.bolts,
      ...(first && bare.length > 0 ? [notes.noSteel(tablesSaid(bare, words))] : []),
      ...(first && byEngineer.length > 0 ? [notes.byEngineer(tablesSaid(byEngineer, words))] : []),
      notes.estimate,
    ],
    DRAWING_COLUMN.w,
  );
}

/** Supports this near their line stand on it, for a sheet to the millimetre. */
const OFF_M = 0.0015;

export interface GaShown {
  readonly kind: TableKind;
  readonly first: boolean;
}
