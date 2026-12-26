'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { FocusParts, RoofBar, StepInHand } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph, Text, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { roofWordsShown } from './roof-words-shown';
import { objectsPillOf } from './StudioObjectPill';
import { StudioPanelsPill } from './StudioPanelsPill';
import { picturePillOf } from './StudioPicturePills';
import { StudioResultBar } from './StudioResultBar';
import { StudioPickPill, StudioRowBar } from './StudioRowBar';
import { StudioSteelBar } from './StudioSteelBar';
import { StudioWiringBar } from './StudioWiringBar';

interface PillFacts {
  readonly studio: SteadyStudio;
  readonly words: StudioCanvasWords;
}

/** The magnet: pressed while on. One tap turns it off for every corner, drawn or dragged. */
export function MagnetSwitch({
  studio,
  words,
}: {
  studio: Pick<SteadyStudio, 'magnet' | 'moves'>;
  words: StudioCanvasWords;
}) {
  return (
    <span className="hg-studio-magnet">
      <IconButton label={words.magnet} pressed={studio.magnet} onClick={studio.moves.toggleMagnet}>
        <ShellGlyph name="magnet" size="md" tone="current" />
      </IconButton>
    </span>
  );
}

/**
 * The foot while drawing: one slim pill, no sentence, so the map keeps its room — Type the size
 * before the first corner, and Close shape once the shape can close; the magnet is in the left
 * tool column. A refusal is the tag by the line, and is read out here.
 */
export function DrawPill({
  bar,
  studio,
  words,
  phone,
}: PillFacts & { bar: Extract<RoofBar, { kind: 'drawing' }>; phone: boolean }) {
  const format = useFormat();
  const shown = roofWordsShown(format, studio.units, studio.startHeightM, studio.roofNames);
  const refusal = bar.refused === null ? null : words.drawRefusal(bar.refused, shown);
  return (
    <>
      {/* The drawing may be a line on a roof: it says which. A phone
          offering both acts has no room for it in one row: it is read out, and the acts say it. */}
      {bar.line === null ? null : phone && bar.canClose ? (
        <Text spokenOnly>{words.lineOn(bar.line.name)}</Text>
      ) : (
        <span className="hg-studio-pill-text">{words.lineOn(bar.line.name)}</span>
      )}
      {/* A face drawn by hand is named by its number on its roof. */}
      {bar.face === null ? null : (
        <span className="hg-studio-pill-text">{words.faceDrawing(bar.face)}</span>
      )}
      {/* Before the first corner, typing the size is one tap away; the first corner takes it away.
          A face has no size to type. */}
      {bar.first?.kind === 'roof' || bar.first?.kind === 'stair_room' ? (
        <Button variant="secondary" size="md" onClick={studio.moves.typeSize}>
          {words.typeSize}
        </Button>
      ) : null}
      {/* Follow, only while it can act: the shared wall's corners, and the roof closes. */}
      {bar.follow === null ? null : (
        <Button variant="secondary" size="md" onClick={studio.moves.follow}>
          {words.follow(bar.follow, shown.roofName)}
        </Button>
      )}
      {/* Finish line: the main act with two points; beside Close shape where both can be. */}
      {bar.line === null ? null : (
        <Button
          variant={bar.canClose ? 'secondary' : 'primary'}
          size="md"
          icon={<ShellGlyph name="check" size="sm" />}
          onClick={studio.moves.finishLine}
        >
          {words.finishLine}
        </Button>
      )}
      {bar.canClose ? (
        <Button
          variant="primary"
          size="md"
          icon={<ShellGlyph name="check" size="sm" />}
          onClick={studio.moves.close}
        >
          {words.closeShape}
        </Button>
      ) : null}
      <span role="status" className="hg-studio-pill-status">
        {refusal === null ? null : <Text spokenOnly>{`${refusal.title}. ${refusal.line}`}</Text>}
      </span>
    </>
  );
}

/** Type the size: Place roof alone, off while the card cannot place its roof. */
export function TypingPill({ studio, words }: PillFacts) {
  return (
    <Button
      variant="primary"
      size="md"
      disabled={studio.sizeCard?.placeable !== true}
      icon={<ShellGlyph name="check" size="sm" />}
      onClick={studio.moves.placeRoof}
    >
      {words.placeRoof}
    </Button>
  );
}

/**
 * The pill the foot shows instead of the bar, for an editor in the top view: while drawing or while
 * the size card is open; `null` when the bar shows. On a phone with the
 * card's boxes open the keyboard covers the foot, so Place roof is the card's and the foot is empty.
 */
export function pillOf(
  studio: SteadyStudio,
  words: StudioCanvasWords,
  part: FocusParts['bottomBar'],
  phone: boolean,
): ReactNode {
  if (part === 'hidden') return null;
  const pill: Readonly<Record<StepInHand, () => ReactNode>> = {
    roof: () => roofPillOf(studio, words, phone),
    // The Objects step has its own foot; a reader sees a picked thing's name there.
    objects: () => objectsPillOf(studio, words),
    // A row in hand has the foot (G10); else the design's panels in one line.
    panels: () => {
      const { row, rowMoves, picking, moves } = studio.panels;
      const facts = { moves: rowMoves, words: words.panel, phone };
      if (row !== null) {
        const undo = phone && studio.canUndo;
        return (
          <StudioRowBar
            {...{ row, picking, ...facts }}
            close={picking ? words.closeCard : words.panel.rowLetGo}
            onClose={picking ? moves.close : () => rowMoves.pickRow(null)}
            undo={undo ? { label: words.undo, onPress: studio.moves.undo } : null}
          />
        );
      }
      return picking ? (
        <StudioPickPill {...facts} close={words.closeCard} onClose={moves.close} />
      ) : (
        <StudioPanelsPill studio={studio} words={words} phone={phone} />
      );
    },
    // The steel in one line, or what the step says while it has none.
    structure: () => <StudioSteelBar {...{ studio, words, phone }} />,
    // The wiring in one line, or what it waits for.
    wiring: () => <StudioWiringBar {...{ studio, words, phone }} />,
    // How big the design is and what it gives, with the BOM and what the customer sees.
    result: () => <StudioResultBar {...{ studio, words, phone }} />,
  };
  return pill[studio.step]() ?? (part === 'main' ? backPillOf(studio, words) : null);
}

/**
 * *Back to Panels*, alone at the foot of the step that was opened from there, with no job in hand. The marks
 * on the map keep clear of it (`useClearOfBack`). While Line up the picture or Match a corner is open,
 * it has the foot.
 */
function backPillOf({ panels, lineUp }: SteadyStudio, words: StudioCanvasWords): ReactNode {
  const { leadsBack, moves } = panels;
  return leadsBack && !lineUp.sheet.open ? (
    <span data-back-pill>
      <Button variant="primary" size="md" onClick={moves.comeBack}>
        {words.panel.backToPanels}
      </Button>
    </span>
  ) : null;
}

/** The Roof step's pill: the job in hand's own, for an editor. */
function roofPillOf(studio: SteadyStudio, words: StudioCanvasWords, phone: boolean): ReactNode {
  const { bar } = studio;
  if (studio.editing.kind !== 'editor') return null;
  const picture = picturePillOf(studio, words);
  if (picture !== null) return picture;
  if (bar?.kind === 'drawing') {
    return <DrawPill bar={bar} studio={studio} words={words} phone={phone} />;
  }
  if (bar?.kind === 'typing') {
    return phone && studio.sizeCard?.boxes ? null : <TypingPill studio={studio} words={words} />;
  }
  return null;
}

/**
 * Before the first corner, one line says what to do; the first tap takes it away. Once a roof
 * stands, it says a line can be traced across one too, and what a line just finished did.
 */
export function DrawHint({ studio, words }: PillFacts) {
  const first = studio.bar?.kind === 'drawing' ? studio.bar.first : null;
  if (first === null) return null;
  const roofs = studio.roofNames.length > 0;
  return (
    <p className="hg-studio-glass hg-studio-hint" role="status">
      {words.drawFirst(first, roofs)}
    </p>
  );
}
