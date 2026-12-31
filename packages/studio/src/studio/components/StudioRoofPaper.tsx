'use client';
import type { RoofPaper } from '@raylinea/contracts';
import type { RoofHouse, RoofPaperAsk } from '@raylinea/data/react';
import { Button, Pressable, ShellGlyph } from '@raylinea/ui';
import { paperTaker } from '../hooks/paper-taker';
import { RoofPaperSheets } from '../paper/RoofPaperSheets';
import type { ApprovalFacts } from './approval-facts';
import { PaperFileActs, PaperSaid } from './StudioPaperFile';
import { StudioPaperView } from './StudioPaperView';

/** A certificate that was signed on paper is saved in the place of the app's own. */
export const signedWordOf = (
  { signedFileId }: Pick<RoofPaper, 'signedFileId'>,
  { said }: ApprovalFacts,
) => (signedFileId === null ? undefined : said.words.approval.roof.saveSigned);

/** A press for the paper, and what the device does with its file. */
export const roofTakeOf =
  ({ result }: ApprovalFacts) =>
  (ask: RoofPaperAsk) =>
    result.roofPapers.moves.take(ask, paperTaker(ask.use));

/** The certificate of a building, as a line of the steel: whoever may not sign sees one that was made. */
function RoofRow({ house, facts }: { house: RoofHouse; facts: ApprovalFacts }) {
  const { shown, result, said } = facts;
  const { roof } = said.words.approval;
  const { moves } = result.roofPapers;
  const { newest, changed, place } = house;
  const lineOf = ({ issue, day, signedFileId }: RoofPaper) => {
    if (changed) return roof.changed(issue.version);
    return signedFileId === null
      ? roof.made(issue.version, said.format.date(day))
      : roof.signed(issue.version);
  };
  if (newest === null && !shown.maySign) return null;
  return (
    <Pressable
      className="hg-approval-row"
      onPress={() => (shown.maySign || newest === null ? moves.toForm(house) : moves.see(newest))}
    >
      <ShellGlyph name={newest === null ? 'document' : 'circle-check'} size="md" tone="secondary" />
      <span className="hg-approval-said">
        <b>{roof.titleOf(place)}</b>
        <small data-tone={changed ? 'warning' : undefined}>
          {newest === null ? roof.why : lineOf(newest)}
        </small>
      </span>
      <ShellGlyph name="chevron-right" size="sm" tone="secondary" />
    </Pressable>
  );
}

/** The roof certificates under the steel, one for each building; none where nothing stands on a roof. */
export function RoofPaperRows({ facts }: { facts: ApprovalFacts }) {
  const { result, said, roofs } = facts;
  const { words } = said;
  const again = result.roofPapers.shown?.again ?? null;
  if (again !== null) {
    return (
      <div className="hg-approval-empty" role="status">
        <p>{words.approval.roof.unread}</p>
        <Button variant="secondary" size="md" onClick={again}>
          {words.tryAgain}
        </Button>
      </div>
    );
  }
  if (roofs.failed || result.roofPapers.shown?.failed === true)
    return <p>{words.approval.roof.noDrawing}</p>;
  if (roofs.houses === null || roofs.houses.length === 0) return null;
  return (
    <div className="hg-approval-roofs">
      {roofs.houses.map((house) => (
        <RoofRow key={house.roof} {...{ house, facts }} />
      ))}
    </div>
  );
}

/** A certificate on the screen as it is printed, over the window it was asked for in. */
export function RoofPaperOver({ facts }: { facts: ApprovalFacts }) {
  const { result, said } = facts;
  const { words } = said;
  const { paper, out, moves } = result.roofPapers;
  if (paper === null) return null;
  const take = roofTakeOf(facts);
  return (
    <StudioPaperView
      papers={[
        {
          id: paper.id,
          sheetsOf: (onDrawn) => <RoofPaperSheets paper={paper} onDrawn={onDrawn} />,
        },
      ]}
      title={words.approval.roof.titleOf(paper.house)}
      closeWord={words.closeCard}
      onClose={moves.close}
    >
      {{
        said: <PaperSaid {...{ out, words }} onAgain={take} />,
        acts: (
          <PaperFileActs
            {...{ out, words }}
            saveWord={signedWordOf(paper, facts)}
            onTake={(use) => take({ use, of: null })}
          />
        ),
      }}
    </StudioPaperView>
  );
}
