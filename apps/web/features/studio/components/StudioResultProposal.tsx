'use client';
import type { DesignProposalScreen, ProposalBehind, ToProposal } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph, useFormat } from '@raylinea/ui';

interface ProposalFacts {
  readonly proposal: DesignProposalScreen;
  readonly words: StudioCanvasWords;
  /** `null`: this app is too old to open one. */
  readonly door: ToProposal | null;
}

/** Said to an app too old to open one: the proposal is there, and it is made all the same. */
const NOWHERE: ToProposal = () => undefined;

function Behind({ behind, said }: { behind: ProposalBehind; said: StudioCanvasWords['proposal'] }) {
  const format = useFormat();
  const { number, statedKwh } = behind;
  return (
    <span className="hg-result-note-said">
      {statedKwh === null ? said.behind(behind) : said.behindYear(number, format.number(statedKwh))}
    </span>
  );
}

/**
 * That its pictures are being taken; why the last press gave none; or that it stands on an older version or states
 * another year than the design, with *Update from design*.
 */
export function ProposalLine({ proposal, words: { proposal: said }, door }: ProposalFacts) {
  const { act, behind, trouble, sending, moves, house } = proposal;
  const go = door ?? NOWHERE;
  if (house.on) {
    return (
      <span className="hg-result-note" data-tone="quiet" role="status">
        <ShellGlyph name="camera" size="md" tone="current" />
        <span className="hg-result-note-said">{said.picturing}</span>
      </span>
    );
  }
  const update = behind?.mayUpdate ? (
    <Button variant="ghost" size="md" disabled={sending} onClick={() => moves.update(go)}>
      {said.update}
    </Button>
  ) : null;
  if (trouble !== null) {
    return (
      <span className="hg-result-note" data-tone="warning" role="status">
        <ShellGlyph name="alert-triangle" size="md" tone="current" />
        <span className="hg-result-note-said">{said.trouble(trouble)}</span>
        {update}
      </span>
    );
  }
  if (behind !== null) {
    return (
      <span className="hg-result-note" data-tone="quiet">
        <ShellGlyph name="document" size="md" tone="current" />
        <Behind behind={behind} said={said} />
        {update}
      </span>
    );
  }
  if (act !== 'open' || door !== null) return null;
  return (
    <span className="hg-result-note" data-tone="quiet" role="status">
      <ShellGlyph name="document" size="md" tone="current" />
      <span className="hg-result-note-said">{said.inTheApp}</span>
    </span>
  );
}

/** *Make proposal*, or *Open proposal* once the design has one. `quiet`: another act is the person's next one. */
export function ProposalButton({
  proposal,
  words,
  door,
  quiet,
}: ProposalFacts & { quiet: boolean }) {
  const { act, sending, moves } = proposal;
  if (act === null || (act === 'open' && door === null)) return null;
  return (
    <Button
      variant={quiet ? 'secondary' : 'primary'}
      size="md"
      loading={act === 'coming' || sending}
      onClick={() => moves.open(door ?? NOWHERE)}
    >
      {act === 'open' ? words.proposal.open : words.proposal.make}
    </Button>
  );
}
