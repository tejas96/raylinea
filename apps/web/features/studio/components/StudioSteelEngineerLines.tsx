'use client';
import type { EngineerLookAt, EngineerScreen } from '@raylinea/data/react';
import {
  type EngineerNote,
  type MeasurementSystem,
  STEEL_NOTE_ORDER,
  type SteelCardNote,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import {
  type MarketFormat,
  Pressable,
  ShellGlyph,
  type ShellGlyphName,
  useFormat,
} from '@raylinea/ui';
import type { ReactNode } from 'react';
import { noteFiguresOf } from './steel-note-line';

/**
 * The lines of the engineer's list: each a fact, what it means, and where it comes
 * from; the notes the design raised, and the facts of the place from the weather route. A line with a
 * place is one tap that flies the camera there, the list kept open.
 */

const CARD_NOTES: ReadonlySet<string> = new Set(STEEL_NOTE_ORDER);
const isCardNote = (note: EngineerNote): note is SteelCardNote => CARD_NOTES.has(note.kind);

/** Where a line flies to: the roofs, unless it names its own place. */
const ROOFS: EngineerLookAt = { kind: 'roofs' };

/**
 * One line: its glyph, the fact, what it means, where it comes from, and a short word beside it. With
 * `onLook` the whole line is the tap that flies to its place, a chevron at its end.
 */
export function EngineerLine({
  glyph,
  fact,
  from,
  more = null,
  tag = null,
  onLook = null,
}: {
  glyph: ShellGlyphName;
  fact: string;
  from: string;
  more?: string | null;
  /** A short word beside the fact: a company's own frame. */
  tag?: string | null;
  onLook?: (() => void) | null;
}) {
  const said = (
    <>
      <ShellGlyph name={glyph} size="md" tone="current" />
      <span className="hg-steel-more-said">
        <b>{fact}</b>
        {more === null ? null : <span>{more}</span>}
        <span className="hg-steel-engineer-from">{from}</span>
      </span>
      {tag === null ? null : <span className="hg-steel-saved">{tag}</span>}
    </>
  );
  return (
    <li className="hg-steel-engineer-line">
      {onLook === null ? (
        said
      ) : (
        <Pressable className="hg-steel-engineer-look" onPress={onLook}>
          {said}
          <ShellGlyph name="chevron-right" size="sm" tone="current" />
        </Pressable>
      )}
    </li>
  );
}

/** The tap of a line that flies to `at`, the roofs unless it names its own place. */
export const lookOf =
  (engineer: EngineerScreen, at: EngineerLookAt = ROOFS) =>
  () =>
    engineer.look(at);

export function EngineerGroup({ head, children }: { head: string; children: ReactNode }) {
  return (
    <section className="hg-steel-more-group">
      <h3 className="hg-steel-more-head">{head}</h3>
      <ul className="hg-steel-engineer-lines">{children}</ul>
    </section>
  );
}

/** An extra note's figures, in the reader's format, by the names its words read. */
function noteFigures(
  note: EngineerNote,
  words: StudioCanvasWords,
  format: MarketFormat,
  units: MeasurementSystem,
): Readonly<Record<string, string>> {
  switch (note.kind) {
    case 'low_edge':
      return { least: format.steelLength(note.leastM, units) };
    case 'walk_under':
      return note.freeM === null ? {} : { free: format.steelLength(note.freeM, units) };
    case 'railless':
      return { sheet: format.withUnit(note.sheetMm, 'mm'), rib: format.withUnit(note.ribMm, 'mm') };
    case 'cable':
      return note.anchor === null ? {} : { anchor: words.steel.roofs.sheets.pull(note.anchor) };
    case 'caps':
      return { stub: `${note.stubMm[0]} × ${format.withUnit(note.stubMm[1], 'mm')}` };
    case 'cleats':
      return {
        plates: note.plates
          .map(([wide, long, thick]) => `${wide} × ${long} × ${format.withUnit(thick, 'mm')}`)
          .join(', '),
        bolt: `M${note.d}`,
      };
    case 'rods':
      return {
        rods: note.rods
          .map(({ heightM, overM }, i) =>
            words.steel.follow.engineer.rod(
              i + 1,
              format.steelLength(heightM, units),
              overM === null
                ? null
                : { length: format.steelLength(Math.abs(overM), units), lower: overM < 0 },
            ),
          )
          .join('. '),
      };
    case 'soil':
      return {
        depth: format.withUnit(note.mm, 'mm'),
        kg: format.withUnit(Math.round(note.kgM2), 'kg'),
        per: format.withUnit(note.perKg, 'kg'),
      };
    default:
      return {};
  }
}

/** Every note the design raised, the card's own with what each means and what raised it. */
export function EngineerNotes({
  engineer,
  words,
  units,
}: {
  engineer: EngineerScreen;
  words: StudioCanvasWords;
  units: MeasurementSystem;
}) {
  const format = useFormat();
  const said = words.steel.follow.engineer;
  // The checker's marks have their own group, each named.
  const notes = engineer.list.notes.flatMap((note, i) =>
    note.kind === 'marked' ? [] : [{ note, key: engineer.noteKeys[i] ?? note.kind }],
  );
  if (notes.length === 0) return null;
  return (
    <EngineerGroup head={said.group.notes}>
      {notes.map(({ note, key }) => {
        if (isCardNote(note)) {
          const figures = noteFiguresOf(note, format, units);
          return (
            <EngineerLine
              key={key}
              glyph="note"
              fact={words.steel.noteLine(note, figures)}
              more={words.steel.noteWhy(note, figures)}
              from={said.noteFrom(note.kind)}
              onLook={lookOf(engineer)}
            />
          );
        }
        const [fact = '', from = ''] = said.note(note, noteFigures(note, words, format, units));
        return (
          <EngineerLine key={key} glyph="note" fact={fact} from={from} onLook={lookOf(engineer)} />
        );
      })}
    </EngineerGroup>
  );
}
