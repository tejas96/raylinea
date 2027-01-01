'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type {
  PaperLack,
  PaperList,
  PaperOffered,
  PaperRow,
  PaperSetScreen,
  ResultScreen,
} from '@raylinea/data/react';
import { type DrawingReader, PAPER_LANGUAGE } from '@raylinea/domain';
import { drawingSheetName, type StudioCanvasWords } from '@raylinea/i18n';
import { Button, Checkbox, Pressable, ShellGlyph } from '@raylinea/ui';
import { type ReactNode, useId, useState } from 'react';

function nameOf(
  offered: Exclude<PaperOffered, { kind: 'drawing' }>,
  { paperSet, energy, approval }: StudioCanvasWords,
  reader: DrawingReader,
): TranslatedText {
  switch (offered.kind) {
    case 'bom':
      return paperSet.bomFor(reader);
    case 'energy':
      return energy.report;
    case 'basis':
      return paperSet.basis;
    case 'roof':
      return approval.roof.titleOf(offered.paper.house);
    case 'handover':
      return paperSet.handover(offered.what);
  }
}

/** A paper by its name: a drawing by its number too, in the papers' own language. */
function namedOf(
  offered: PaperOffered,
  words: StudioCanvasWords,
  reader: DrawingReader,
): { readonly name: TranslatedText; readonly seen: ReactNode } {
  if (offered.kind === 'drawing') {
    const { code, title } = offered.sheet;
    const seen = (
      <span lang={PAPER_LANGUAGE}>
        <b>{code}</b> {title}
      </span>
    );
    return { name: drawingSheetName({ ...offered.sheet, part: null }), seen };
  }
  const name = nameOf(offered, words, reader);
  return { name, seen: <span>{name}</span> };
}

function Rows({
  rows,
  reader,
  words,
  onTick,
}: {
  rows: readonly PaperRow[];
  reader: DrawingReader;
  words: StudioCanvasWords;
  onTick: PaperSetScreen['moves']['tick'];
}) {
  const id = useId();
  return (
    <ul>
      {rows.map(({ key, offered, ticked, waits }) => {
        const { name, seen } = namedOf(offered, words, reader);
        const at = `${id} ${key}`;
        return (
          <li key={key} data-waits={waits || undefined}>
            <Checkbox
              id={at}
              checked={ticked}
              disabled={waits}
              ariaLabel={name}
              onChange={(on) => onTick(key, on)}
            />
            <label htmlFor={at}>{seen}</label>
          </li>
        );
      })}
    </ul>
  );
}

/** The papers of this reader, each with its tick, and the others of the design a press away. */
export function PaperSetList({
  list: { own, more },
  reader,
  words,
  moves,
}: {
  list: PaperList;
  reader: DrawingReader;
  words: StudioCanvasWords;
  moves: PaperSetScreen['moves'];
}) {
  const [open, setOpen] = useState(false);
  const said = words.paperSet;
  const title = said.count([...own, ...more].filter(({ ticked }) => ticked).length);
  return (
    <section className="hg-paper-set-list" aria-label={title}>
      <h3>{title}</h3>
      <Rows {...{ rows: own, reader, words, onTick: moves.tick }} />
      {more.length === 0 ? null : (
        <Pressable
          className="hg-paper-set-more"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
        >
          <ShellGlyph name={open ? 'chevron' : 'chevron-right'} size="sm" tone="current" />
          {said.more(more.length)}
        </Pressable>
      )}
      {open ? <Rows {...{ rows: more, reader, words, onTick: moves.tick }} /> : null}
    </section>
  );
}

type LackInLine = Exclude<PaperLack, { why: 'roof' | 'roofs' }>;

/** Why a paper of this reader is not in the list, said in one line. */
function lackSaid(lack: LackInLine, words: StudioCanvasWords): TranslatedText {
  const { lacks } = words.paperSet;
  switch (lack.why) {
    case 'la':
      return words.drawings.missing.la;
    case 'views':
      return words.drawings.noViews;
    case 'bom':
      return lacks.bom;
    case 'energy':
      return lacks.energy(lack.lost);
    case 'stage':
      return lacks.stage;
    default:
      return lacks.drawings(lack.why, lack.codes);
  }
}

/** Reads again what a line is about, where that may help. */
function againOf(
  lack: LackInLine,
  { drawings, afterBuild }: Pick<ResultScreen, 'drawings' | 'afterBuild'>,
  canRetry: boolean,
): (() => void) | null {
  if (lack.why === 'stage') return afterBuild.moves.readAgain;
  return lack.why === 'energy' && lack.lost && canRetry ? drawings.moves.readAgain : null;
}

/** A line of what is not there, and a press that reads it again where that may help. */
function LackLine({
  said,
  again,
  words,
}: {
  said: TranslatedText;
  again: (() => void) | null;
  words: StudioCanvasWords;
}) {
  return (
    <p>
      {said}
      {again === null ? null : (
        <Button variant="ghost" size="md" onClick={again}>
          {words.tryAgain}
        </Button>
      )}
    </p>
  );
}

/** What this reader's set has not: a line each, and the way to where a certificate is made. */
export function PaperSetLacks({
  list: { lacks },
  result,
  canRetry,
  words,
}: {
  list: PaperList;
  result: Pick<ResultScreen, 'approval' | 'roofPapers' | 'drawings' | 'afterBuild'>;
  /** What the drawings could not read may be there the next time: the energy of a year is a part of that. */
  canRetry: boolean;
  words: StudioCanvasWords;
}) {
  const { approval, roofPapers } = result;
  const { roof } = words.approval;
  if (lacks.length === 0) return null;
  return (
    <div className="hg-paper-set-lacks">
      {lacks.map((lack) => {
        if (lack.why === 'roofs') {
          const again = roofPapers.shown?.again ?? null;
          const said = again === null ? roof.noDrawing : roof.unread;
          return <LackLine key="roofs" {...{ said, again, words }} />;
        }
        if (lack.why !== 'roof') {
          const again = againOf(lack, result, canRetry);
          return <LackLine key={lack.why} said={lackSaid(lack, words)} {...{ again, words }} />;
        }
        const { place, old } = lack;
        return (
          <Pressable
            key={`roof ${place.number}`}
            className="hg-bom-paper-row"
            onPress={() => approval.moves.open('steel')}
          >
            <ShellGlyph name="document" size="md" tone="secondary" />
            <span>
              <b>{roof.titleOf(place)}</b>
              <small>
                {old === null ? words.paperSet.lacks.roof : roof.changed(old.issue.version)}
              </small>
            </span>
            <ShellGlyph name="chevron-right" size="sm" tone="secondary" />
          </Pressable>
        );
      })}
    </div>
  );
}
