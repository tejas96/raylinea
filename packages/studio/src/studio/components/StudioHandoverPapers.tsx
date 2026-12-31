'use client';
import type { HandoverPaperAsk } from '@raylinea/data/react';
import { HANDOVER_PAPERS, type HandoverPaperKind } from '@raylinea/domain';
import { Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { paperTaker } from '../hooks/paper-taker';
import { HandoverPaperSheets } from '../paper/HandoverPaperSheets';
import type { ApprovalFacts } from './approval-facts';
import { BuiltLine } from './StudioAfterBuildChanges';
import { PaperFileActs, PaperSaid } from './StudioPaperFile';
import { StudioPaperView } from './StudioPaperView';
import { Working } from './StudioSteelTile';

const GLYPH: Readonly<Record<HandoverPaperKind, ShellGlyphName>> = {
  ...{ manual: 'document', tests: 'clipboard', completion: 'circle-check' },
};

const takeOf =
  ({ result }: ApprovalFacts) =>
  (ask: HandoverPaperAsk) =>
    result.handoverPaper.moves.take(ask, paperTaker(ask.use));

/** The papers that go with the plant, each a press away from how it prints; none where the design has no panel. */
export function HandoverRows({ facts }: { facts: ApprovalFacts }) {
  const { result, said } = facts;
  const { shown, out } = result.handoverPaper;
  const take = takeOf(facts);
  if (result.size.panels === 0) return null;
  const making = shown === null && out.kind === 'making' ? out.ask.what : null;
  return (
    <>
      {HANDOVER_PAPERS.map((what) => (
        <Pressable
          key={what}
          className="hg-approval-row"
          onPress={() => take({ what, use: 'look' })}
        >
          <BuiltLine
            glyph={GLYPH[what]}
            {...said.words.afterBuild.handover(what)}
            end={
              making === what ? (
                <Working now />
              ) : (
                <ShellGlyph name="chevron-right" size="sm" tone="secondary" />
              )
            }
          />
        </Pressable>
      ))}
      {shown === null ? <PaperSaid {...{ out, words: said.words }} onAgain={take} /> : null}
    </>
  );
}

/** One of them on the screen as it is printed, over the window it was asked for in. */
export function HandoverPaperOver({ facts }: { facts: ApprovalFacts }) {
  const { result, said } = facts;
  const { words } = said;
  const { shown, out, moves } = result.handoverPaper;
  if (shown === null) return null;
  const take = takeOf(facts);
  // What it is comes back as the server says it, and that may be of a later release.
  const what = HANDOVER_PAPERS.find((known) => known === shown.what);
  return (
    <StudioPaperView
      papers={[
        {
          id: shown.id,
          sheetsOf: (onDrawn) => <HandoverPaperSheets paper={shown} onDrawn={onDrawn} />,
        },
      ]}
      title={words.paperSet.handover(shown.what)}
      closeWord={words.closeCard}
      onClose={moves.close}
    >
      {{
        said: <PaperSaid {...{ out, words }} onAgain={take} />,
        acts:
          what === undefined ? null : (
            <PaperFileActs {...{ out, words }} onTake={(use) => take({ what, use })} />
          ),
      }}
    </StudioPaperView>
  );
}
