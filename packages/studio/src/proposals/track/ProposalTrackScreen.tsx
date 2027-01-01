'use client';
import {
  type ProposalTrackScreen as TrackView,
  useProposalMarketNames,
  useProposalTrackScreen,
} from '@raylinea/data/react';
import {
  designChangedNoticeWords,
  destinationLabel,
  messageSheetWords,
  proposalActFailureWords,
  proposalPageHeadWords,
  proposalScreenSaid,
  proposalTrackWords,
  shareToastWords,
  taxNumberNoticeWords,
} from '@raylinea/i18n';
import {
  MessageSheet,
  type MessageSheetNotice,
  ProposalTrack,
  ScaledProposalPage,
  TRACK_COVER_WIDTH,
  useOwnWidth,
} from '@raylinea/ui';
import { useEffect, useInsertionEffect, useRef } from 'react';
import { OneToast } from '../../host/one-toast';
import { useStudioHost } from '../../host/studio-host';
import { PROPOSAL_WIDE_FROM } from '../shared/constants';
import { ProposalPageHead } from '../shared/ProposalPageHead';
import { useProposalFormats } from '../shared/use-proposal-formats';
import { type ProposalMoves, useProposalMoves } from '../shared/use-proposal-moves';
import { useProposalPages } from '../shared/use-proposal-pages';
import { TrackMenu } from './TrackMenu';

import '../shared/proposals.css';

/**
 * A proposal after it is built, on the web: the rep came to see what happened and do
 * the one next thing — share, call, make a version, confirm the win — and could be frustrated by a
 * screen that claims a delivery it never saw, or an act they must hunt for. What is read and sent is
 * `useProposalTrackScreen`'s, the phone's too; the web's own parts are the router, the chat opened
 * in a tab, the clipboard and the PDF it saves.
 */
export function ProposalTrackScreen({
  proposalId,
  share,
}: {
  proposalId: string;
  /** The address asked for the share sheet — the document's and the versions' *Share*. */
  share: boolean;
}) {
  const { t, locale, format, formats } = useProposalFormats();
  const said = proposalScreenSaid(t);
  const moves = useProposalMoves();
  const { product } = useStudioHost();
  const screen = useProposalTrackScreen(proposalId, trackMovesOf(moves));
  useShareOnArrival(share, proposalId, screen, moves);
  const [room, width] = useOwnWidth<HTMLDivElement>();
  const wide = width !== null && width >= PROPOSAL_WIDE_FROM;
  const detail = screen.read.kind === 'ready' ? screen.read.value : null;
  const head = proposalPageHeadWords(t, formats);
  const shown = screen.shown.kind === 'ready' ? screen.shown.value : null;
  const pages = useProposalPages(shown);
  const { taxName } = useProposalMarketNames();
  const customer = detail?.document.deal.clientName ?? null;
  const sheetWords = (kind: 'share' | 'thank' | 'crew') =>
    messageSheetWords(t, kind, {
      name: customer,
      segment: detail?.document.deal.segment ?? null,
      language:
        new Intl.DisplayNames([locale], { type: 'language' }).of(
          detail?.document.language ?? locale,
        ) ?? '',
      withoutTaxNumber: kind === 'share' && screen.withoutTaxNumber,
    });
  const menu =
    detail === null ? null : (
      <TrackMenu
        detail={detail}
        withdraw={screen.withdraw}
        label={head.more}
        words={head}
        focusAfter={room}
      />
    );
  return (
    <div
      ref={room}
      tabIndex={-1}
      className="hg-shell-page hg-focus-target hg-proposal-page"
      data-narrow="true"
    >
      <ProposalPageHead
        wide={wide}
        trail={[{ label: destinationLabel(t, 'proposals'), onOpen: moves.toList }]}
        here={head.name(detail?.document.number ?? null)}
        label={head.trail}
        title={head.name(detail?.document.number ?? null)}
        summary={
          shown === null
            ? undefined
            : head.summary({
                customerName: customer,
                capacityKw: shown.fields.system.capacityKw,
                payable: shown.money?.payable.amount ?? null,
              })
        }
        mono={detail?.document.number != null}
        acts={menu}
        barActs={menu}
      />
      <ProposalTrack
        read={screen.read}
        words={proposalTrackWords(t, formats)}
        cover={
          pages === null ? undefined : (
            <ScaledProposalPage
              page="cover"
              {...pages}
              width={wide ? TRACK_COVER_WIDTH.wide : TRACK_COVER_WIDTH.narrow}
              still
            />
          )
        }
        shown={pages}
        hasLeads={product !== null}
        crewMessageDue={screen.crewMessageDue}
        pending={null}
        failure={null}
        onAct={(act) => screen.acts[act]()}
        onOpenDocument={screen.openDocument}
        onOpenVersions={screen.openVersions}
        onOpenLinks={screen.openLinks}
        onOpenFollowUp={screen.openFollowUp}
        onThank={() => screen.open('thank')}
        onCrewMessage={() => screen.open('crew')}
        focusAfter={room}
      />
      {(['share', 'thank', 'crew'] as const).map((kind) => (
        <MessageSheet
          key={kind}
          open={screen.sheet === kind}
          onClose={screen.close}
          words={sheetWords(kind)}
          message={screen.message}
          notices={
            kind === 'share' ? shareNoticesOf(t, taxName, detail, screen, product !== null) : []
          }
          pending={screen.sheet === kind ? screen.pending : null}
          failure={screen.sheet === kind ? proposalActFailureWords(t, screen.failure) : null}
          onShare={screen.share}
          onCopy={screen.copy}
          {...(kind === 'share' ? { onPdf: screen.getPdf } : {})}
        />
      ))}
      <OneToast
        fact={screen.said ?? pdfSaid(screen) ?? (screen.withdraw.done ? WITHDRAWN : null)}
        line={(fact) => {
          if (fact.kind === 'withdrawn') return { tone: 'success', title: said.withdrawn };
          if (fact.kind === 'pdf') {
            return { tone: 'warning', title: fact.late ? said.pdfLate : said.pdfFailed };
          }
          if (fact.kind === 'message_copied') {
            return { tone: 'success', title: shareToastWords(t, '').messageCopied };
          }
          if (fact.kind === 'not_copied') return { tone: 'warning', title: said.notCopied };
          const toast = shareToastWords(
            t,
            fact.followUpOn === null ? null : format.date(fact.followUpOn),
          );
          return { tone: 'success', title: fact.kind === 'shared' ? toast.shared : toast.copied };
        }}
        onDismiss={screen.dismissSaid}
        focusAfter={room}
      />
    </div>
  );
}

type T = ReturnType<typeof useProposalFormats>['t'];

type Detail = NonNullable<Extract<TrackView['read'], { kind: 'ready' }>['value']>;

/** What a person should know before the share: neither stops it. */
function shareNoticesOf(
  t: T,
  taxName: string | null,
  detail: Detail | null,
  screen: TrackView,
  hasProfile: boolean,
): readonly MessageSheetNotice[] {
  const notices: MessageSheetNotice[] = [];
  if (screen.designBehind !== null) {
    const said = designChangedNoticeWords(t, { version: screen.designBehind });
    notices.push({
      ...{ glyph: 'alert-triangle', title: said.title, line: said.line },
      act: { label: said.open, onPress: screen.openDesign },
    });
  }
  if (screen.withoutTaxNumber && detail !== null && taxName !== null) {
    notices.push(taxNumberNoticeOf(t, taxName, detail, screen, hasProfile));
  }
  return notices;
}

/** The first send with no tax number: who may add it is offered *Add it*, where the app has that page. */
function taxNumberNoticeOf(
  t: T,
  taxName: string,
  detail: Detail,
  screen: TrackView,
  hasProfile: boolean,
): MessageSheetNotice {
  const mayAdd = detail.rights.writesCompanyFacts;
  const notice = taxNumberNoticeWords(t, {
    taxName,
    mayAdd,
    ownerName: detail.companyFactsBy?.name ?? null,
  });
  return {
    glyph: 'shield-check',
    title: notice.title,
    line: notice.line,
    ...(mayAdd && hasProfile ? { act: { label: notice.add, onPress: screen.addTaxNumber } } : {}),
  };
}

const WITHDRAWN = { kind: 'withdrawn' } as const;

/** A PDF that is late or did not come says so once, where the toast is. */
function pdfSaid(screen: TrackView): { readonly kind: 'pdf'; readonly late: boolean } | null {
  const { kind } = screen.pdf.file;
  if (kind === 'late') return { kind: 'pdf', late: true };
  if (kind === 'unread') return { kind: 'pdf', late: false };
  return null;
}

/** The view model's moves, performed by the web. */
function trackMovesOf(moves: ProposalMoves) {
  return {
    toBuilder: moves.toBuilder,
    toDocument: (proposalId: string) => moves.toDocument(proposalId),
    toVersions: moves.toVersions,
    toLinks: moves.toLinks,
    toLead: moves.toLeadWon,
    toProject: moves.toProject,
    callLead: moves.callLead,
    dial: moves.dial,
    openChat: moves.openChat,
    copy: moves.copy,
    openFile: moves.openFile,
    toTaxNumber: moves.toTaxNumber,
    toDesign: moves.toDesign,
  };
}

/**
 * `?share=1` opens the share sheet once the proposal is read and the reader may share — only once.
 * The mark leaves the address once the proposal is read either way.
 */
function useShareOnArrival(
  share: boolean,
  proposalId: string,
  screen: TrackView,
  moves: ProposalMoves,
) {
  const handled = useRef(false);
  const read = screen.read.kind === 'ready';
  const mayShare = read && screen.read.value.rights.share;
  const open = useRef(screen.open);
  useInsertionEffect(() => {
    open.current = screen.open;
  });
  const drop = useRef(moves.dropShareMark);
  useInsertionEffect(() => {
    drop.current = moves.dropShareMark;
  });
  useEffect(() => {
    if (!share || !read || handled.current) return;
    handled.current = true;
    if (mayShare) open.current('share');
    // The link has done its job: a reload shows the page, not the sheet again.
    drop.current(proposalId);
  }, [share, read, mayShare, proposalId]);
}
