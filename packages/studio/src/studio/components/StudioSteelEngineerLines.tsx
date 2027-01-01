'use client';
import type { EngineerLookAt, EngineerScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, type ShellGlyphName, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { engineerNoteSaid } from './steel-engineer-said';

/**
 * The lines of the engineer's list: each a fact, what it means, and where it comes
 * from; the notes the design raised, and the facts of the place from the weather route. A line with a
 * place is one tap that flies the camera there, the list kept open.
 */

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
      {notes.map(({ note, key }) => (
        <EngineerLine
          key={key}
          glyph="note"
          {...engineerNoteSaid(note, words, format, units)}
          onLook={lookOf(engineer)}
        />
      ))}
    </EngineerGroup>
  );
}
