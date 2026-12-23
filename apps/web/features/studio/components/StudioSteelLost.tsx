'use client';
import type { SteelLostAsk } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';

/**
 * The question a change asks before it takes steel a person changed by hand (`T-M05-005`): in the
 * step where the change was made, at its foot, alone (`E33`); in the Structure step it says the row's
 * panels now (`E05`). The change shows and is not saved: *Keep my legs* keeps what still has a panel over
 * it, *Make it new* gives the rows back to the maker, × puts the panels back. Rows that are all gone ask
 * only to go on, with the act's own word.
 */
export function StudioSteelLost({
  ask,
  words,
  structure,
  footRef,
}: {
  ask: SteelLostAsk;
  words: StudioCanvasWords;
  /** Asked in the Structure step itself. */
  structure: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const said = words.steel.follow;
  const { lost } = ask;
  const [hand = '', ...lines] = said.askLines(lost, structure);
  return (
    <SteelAskCard
      title={said.askTitle(lost, structure)}
      part="steel-lost"
      said={<SteelAskSaid glyph="alert-triangle" line={hand} lines={lines} />}
      {...{ words, footRef }}
      onClose={ask.back}
    >
      {lost.why === 'changed' ? (
        <>
          <Button variant="ghost" size="md" onClick={() => ask.answer(true)}>
            {said.makeNew}
          </Button>
          <Button variant="primary" size="md" onClick={() => ask.answer(false)}>
            {said.keepLegs}
          </Button>
        </>
      ) : (
        <Button variant="primary" size="md" onClick={() => ask.answer(false)}>
          {said.goOn(lost.why)}
        </Button>
      )}
    </SteelAskCard>
  );
}

/** What the card says: the first line with its sign, and what more there is. */
export function SteelAskSaid({
  glyph,
  line: first,
  lines,
}: {
  glyph: ShellGlyphName;
  line: string;
  lines: readonly string[];
}) {
  return (
    <div className="hg-steel-lost-said">
      <p className="hg-steel-lost-hand">
        <ShellGlyph name={glyph} size="sm" tone="current" />
        <span>{first}</span>
      </p>
      {lines.map((line) => (
        <p key={line} className="hg-steel-lost-line">
          {line}
        </p>
      ))}
    </div>
  );
}

/**
 * The card a held change asks from, at the foot of the step where the change was made, alone: its
 * title and ×, what it says, and its answers with a quiet line before them.
 */
export function SteelAskCard({
  title,
  part,
  said,
  hint = null,
  words,
  footRef,
  onClose,
  children,
}: {
  title: string;
  part: string;
  said: ReactNode;
  hint?: string | null;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-lost"
      data-part={part}
      aria-label={title}
    >
      <div className="hg-panels-head">
        <span className="hg-panels-names">
          <span className="hg-panels-title">{title}</span>
        </span>
        <IconButton label={words.closeCard} variant="ghost" onClick={onClose}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      {said}
      <div className="hg-panels-foot">
        {hint === null ? null : <span className="hg-panels-line">{hint}</span>}
        <span className="hg-panels-acts">{children}</span>
      </div>
    </section>
  );
}
