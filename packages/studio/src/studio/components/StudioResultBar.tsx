'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph } from '@raylinea/ui';
import { useProposalDoor } from '../hooks/use-proposal-door';
import { BarSaid } from './StudioBarPlace';
import { footUndoOf, StudioFootUndo } from './StudioFootUndo';
import { DesignFigures } from './StudioResultFigures';
import { ResultFirstNote } from './StudioResultNote';
import { ProposalButton, ProposalLine } from './StudioResultProposal';
import { ResultSignsLine } from './StudioResultSigns';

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
  const { measure, editing } = studio;
  const undo = footUndoOf(studio, words, editing.kind === 'editor');
  return (
    <span className="hg-result-tools" role="toolbar" aria-label={words.result.tools}>
      <IconButton label={words.steel.measure} onClick={measure.moves.toggle}>
        <ShellGlyph name="measure" size="md" tone="current" />
      </IconButton>
      {undo === null ? null : <StudioFootUndo undo={undo} />}
      <span className="hg-studio-glass hg-result-show">
        <ShowCustomer {...{ studio, words }} />
      </span>
    </span>
  );
}

/** There is nothing to count yet: the way to the step it comes from. */
function NoPanels({ studio, words, phone }: BarFacts) {
  const editable = studio.editing.kind === 'editor';
  const undo = footUndoOf(studio, words, phone && editable);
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
 * the proposal and what the customer sees. One line of the design stands on top, with what a person must know
 * first, and one of its proposal.
 */
export function StudioResultBar(facts: BarFacts) {
  const { studio, words, phone } = facts;
  const { size, yearOpens, note, moves, approval, proposal } = studio.result;
  const door = useProposalDoor();
  const { said, calls, moves: signs } = approval;
  // A design sent back, or changed since it was signed, is said before all else; what a step still wants, before
  // how its signs stand.
  const before = said?.kind === 'returned' || said?.kind === 'outdated';
  const first = note === null || before ? said : null;
  if (size.panels === 0) return <NoPanels {...facts} />;
  return (
    <span className="hg-result">
      {phone ? <PhoneTools {...{ studio, words }} /> : null}
      <span className="hg-studio-glass hg-result-card">
        {first !== null ? (
          <ResultSignsLine
            {...{ said: first, words, maySend: proposal.maySend }}
            onOpen={signs.openSaid}
          />
        ) : note === null ? null : (
          <ResultFirstNote {...{ note, words, moves }} units={studio.units} />
        )}
        <ProposalLine {...{ proposal, words, door }} />
        <span className="hg-result-row">
          <DesignFigures
            size={size}
            words={words}
            onYear={yearOpens ? moves.openEnergy : undefined}
          />
          <span className="hg-result-acts">
            {phone ? null : <ShowCustomer {...{ studio, words }} />}
            <Button
              variant={calls || proposal.act !== null ? 'secondary' : 'primary'}
              size="md"
              onClick={moves.openBom}
            >
              {words.bom.title}
            </Button>
            <ProposalButton {...{ proposal, words, door }} quiet={calls} />
            {calls ? (
              <Button variant="primary" size="md" onClick={() => signs.open()}>
                {words.approval.checkAndSign}
              </Button>
            ) : null}
          </span>
        </span>
      </span>
    </span>
  );
}
