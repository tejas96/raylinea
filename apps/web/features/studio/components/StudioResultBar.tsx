'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph } from '@raylinea/ui';
import { BarSaid } from './StudioBarPlace';
import { footUndoOf, StudioFootUndo } from './StudioFootUndo';
import { DesignFigures } from './StudioResultFigures';
import { ResultFirstNote } from './StudioResultNote';

interface BarFacts {
  readonly studio: Pick<
    SteadyStudio,
    'result' | 'measure' | 'canUndo' | 'canRedo' | 'editing' | 'moves' | 'units'
  >;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
}

function ShowCustomer({ studio, words }: Omit<BarFacts, 'phone'>) {
  return (
    <Button
      variant="ghost"
      size="md"
      icon={<ShellGlyph name="eye" size="md" tone="current" />}
      onClick={studio.result.customer.show}
    >
      {words.result.customer.show}
    </Button>
  );
}

/** A phone's tools, over its card: a laptop has them in the left bar, and *Show the customer* in the card. */
function PhoneTools({ studio, words }: Omit<BarFacts, 'phone'>) {
  const { measure, moves, canUndo, canRedo, editing } = studio;
  const editable = editing.kind === 'editor';
  return (
    <span className="hg-result-tools" role="toolbar" aria-label={words.result.tools}>
      <IconButton label={words.steel.measure} onClick={measure.moves.toggle}>
        <ShellGlyph name="measure" size="md" tone="current" />
      </IconButton>
      {editable ? (
        <IconButton label={words.undo} disabled={!canUndo} onClick={moves.undo}>
          <ShellGlyph name="undo" size="md" />
        </IconButton>
      ) : null}
      {/* Only after an Undo: the row is narrow, and there is nothing to do again before one. */}
      {editable && canRedo ? (
        <IconButton label={words.redo} onClick={moves.redo}>
          <ShellGlyph name="redo" size="md" />
        </IconButton>
      ) : null}
      <span className="hg-studio-glass hg-result-show">
        <ShowCustomer {...{ studio, words }} />
      </span>
    </span>
  );
}

/** There is nothing to count yet: the way to the step it comes from. */
function NoPanels({ studio, words, phone }: BarFacts) {
  const editable = studio.editing.kind === 'editor';
  const undo = footUndoOf(studio, words.undo, phone && editable && studio.canUndo);
  return (
    <BarSaid
      glyph={<ShellGlyph name="solar-panel" size="md" tone="current" />}
      line={words.result.none}
      under={words.result.noneWhy}
      acts={
        <>
          {undo === null ? null : <StudioFootUndo undo={undo} />}
          <Button variant="primary" size="md" onClick={() => studio.result.moves.toStep('panels')}>
            {words.result.goTo('panels')}
          </Button>
        </>
      }
    />
  );
}

/**
 * The Result step's first screen, over the finished house: how big it is, what it gives in a year, the BOM,
 * and what the customer sees. One line at most stands on top, with what a person must know first.
 */
export function StudioResultBar(facts: BarFacts) {
  const { studio, words, phone } = facts;
  const { size, note, moves } = studio.result;
  if (size.panels === 0) return <NoPanels {...facts} />;
  return (
    <span className="hg-result">
      {phone ? <PhoneTools {...{ studio, words }} /> : null}
      <span className="hg-studio-glass hg-result-card">
        {note === null ? null : (
          <ResultFirstNote {...{ note, words, moves }} units={studio.units} />
        )}
        <span className="hg-result-row">
          <DesignFigures size={size} words={words} />
          <span className="hg-result-acts">
            {phone ? null : <ShowCustomer {...{ studio, words }} />}
            <Button variant="primary" size="md" onClick={moves.openBom}>
              {words.bom.title}
            </Button>
          </span>
        </span>
      </span>
    </span>
  );
}
