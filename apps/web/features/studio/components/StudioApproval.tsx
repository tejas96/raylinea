'use client';
import type { ApprovalShown } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';
import { signLineSaid } from '../approval-said';
import { usePageFocus } from '../hooks/use-page-focus';
import { useRoofHouses } from '../hooks/use-roof-houses';
import { useSaidWith } from '../hooks/use-said-with';
import type { ApprovalFacts, KnownFacts } from './approval-facts';
import { ApprovalAsk } from './StudioApprovalAsk';
import { ApprovalBack } from './StudioApprovalBack';
import { ApprovalList } from './StudioApprovalList';
import { ApprovalHead, SignPicks } from './StudioApprovalParts';
import { ApprovalReturned } from './StudioApprovalReturned';
import { ApprovalSign } from './StudioApprovalSign';
import { ApprovalStands, standTogether } from './StudioApprovalStands';
import { RoofForm } from './StudioRoofForm';
import { RoofPaperOver } from './StudioRoofPaper';
import { Working } from './StudioSteelTile';

/** The signs are still read, or could not be: a person never takes that for "not signed". */
function NotRead({ facts: { shown, said } }: { facts: ApprovalFacts }) {
  const { words } = said;
  const { unread } = shown;
  if (unread === null || unread === 'coming') {
    return (
      <p className="hg-approval-wait" role="status">
        <Working now />
        {words.approval.reading}
      </p>
    );
  }
  return (
    <div className="hg-approval-empty" role="status">
      <p>{unread.offline ? words.approval.unreadOffline : words.approval.unread}</p>
      <Button variant="secondary" size="md" onClick={unread.retry}>
        {words.tryAgain}
      </Button>
    </div>
  );
}

function Page({ facts }: { facts: KnownFacts }): ReactNode {
  const { shown, known, result, said } = facts;
  const { page, kind, from } = shown;
  const { approval } = said.words;
  const { moves } = result.approval;
  const onBack = () => moves.toPage(from);
  switch (page) {
    case 'returned':
      return <ApprovalReturned facts={facts} />;
    case 'sign':
      return (
        <>
          <ApprovalHead {...{ facts, title: approval.signTitle(kind), onBack }} />
          <ApprovalSign key={kind} facts={facts} />
        </>
      );
    case 'back':
      return (
        <>
          <ApprovalHead {...{ facts, title: approval.sendBack, onBack }} />
          <ApprovalBack key={kind} facts={facts} />
        </>
      );
    case 'ask':
      return (
        <>
          <ApprovalHead {...{ facts, title: approval.ask.send, onBack }} />
          <ApprovalAsk facts={facts} />
        </>
      );
    case 'roof':
      return <RoofForm {...{ facts, onBack }} />;
    case 'list':
      return (
        <>
          {known.signs[kind].state === 'outdated' ? (
            <ApprovalHead {...{ facts, title: approval.checkAndSign, onBack }} />
          ) : (
            <>
              <ApprovalHead facts={facts} />
              <SignPicks facts={facts} />
            </>
          )}
          <ApprovalList facts={facts} />
        </>
      );
    case 'stands':
      return (
        <>
          <ApprovalHead facts={facts} />
          {standTogether(facts) ? null : <SignPicks facts={facts} />}
          <ApprovalStands facts={facts} />
        </>
      );
  }
}

/** On a phone the window steps back while the house shows what a line is about, or takes a tap. */
function Aside({ facts: { shown, result, said } }: { facts: ApprovalFacts }) {
  const { approval } = said.words;
  const { moves } = result.approval;
  const line = shown.lists[shown.kind].lines.find(({ key }) => key === shown.at);
  // One of the plain facts has no line of its own.
  const title = line === undefined ? approval.facts : signLineSaid(line.said, said).title;
  return (
    <div className="hg-approval-aside">
      <p role="status">{shown.picking ? approval.back.tap : title}</p>
      <Button
        variant="secondary"
        size="md"
        onClick={shown.picking ? moves.stopPicking : moves.toList}
      >
        {shown.picking ? approval.back.stop : approval.toList}
      </Button>
    </div>
  );
}

/**
 * The two signs of the design: beside the house on a laptop, so what a line is about stays in sight; a sheet on a
 * phone, which steps back while the house shows it.
 */
export function StudioApproval({
  result,
  shown,
  words,
  units,
  phone,
  footRef,
}: {
  result: ApprovalFacts['result'];
  shown: ApprovalShown;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const { page, kind, at, picking, known } = shown;
  const said = useSaidWith(words, units, shown);
  const together = known !== null && standTogether({ shown, known });
  const roofs = useRoofHouses(result.roofPapers.shown, units, kind === 'steel' || together);
  const facts = { shown, result, said, roofs };
  const holder = usePageFocus(`${page}:${kind}:${result.roofPapers.shown?.open ?? ''}`);
  const aside = phone && (at !== null || picking);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-side hg-approval"
      data-part="approval"
      data-page={aside ? 'aside' : page}
      aria-label={words.approval.tab}
    >
      {aside ? <Aside facts={facts} /> : null}
      <div ref={holder} className="hg-side-page" hidden={aside}>
        {known === null ? (
          <>
            <ApprovalHead facts={facts} />
            <div className="hg-side-body">
              <NotRead facts={facts} />
            </div>
          </>
        ) : (
          <Page facts={{ ...facts, known }} />
        )}
      </div>
      <RoofPaperOver facts={facts} />
    </section>
  );
}
