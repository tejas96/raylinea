'use client';
import type { ProposalTrackScreen as TrackView } from '@raylinea/data/react';
import { proposalScreenSaid, shareToastWords } from '@raylinea/i18n';
import type { FocusAfter } from '@raylinea/ui';
import { OneToast, type ToastLine } from '../../host/one-toast';
import { useProposalFormats } from '../shared/use-proposal-formats';
import type { Chat, HeldChat } from './use-chat';

/** A person who missed it would believe that the message is on its way. */
const CHAT_HELD_MS = 60_000;
const WITHDRAWN = { kind: 'withdrawn' } as const;

type HandOff = NonNullable<TrackView['said']>;
type Said =
  | HeldChat
  | HandOff
  | typeof WITHDRAWN
  | { readonly kind: 'pdf'; readonly late: boolean };

/**
 * What the page has to say once: the last hand-off, a PDF that is late or failed, a withdrawal. A chat that
 * did not open stands only before its own *Marked as shared*, so it never hides what another act has to say.
 */
function saidOf(screen: TrackView, chat: Chat): Said | null {
  const { said } = screen;
  if (said !== null && (chat.held === null || said.kind !== 'shared')) return said;
  const pdf = screen.pdf.file.kind;
  if (pdf === 'late' || pdf === 'unread') return { kind: 'pdf', late: pdf === 'late' };
  return screen.withdraw.done ? WITHDRAWN : chat.held;
}

/** The one toast that an act on a proposal leaves. */
export function TrackToast({
  screen,
  chat,
  focusAfter,
}: {
  screen: TrackView;
  chat: Chat;
  focusAfter: FocusAfter;
}) {
  const { t, format } = useProposalFormats();
  const said = proposalScreenSaid(t);
  const handedOff = (fact: HandOff): ToastLine => {
    if (fact.kind === 'not_copied') return { tone: 'warning', title: said.notCopied };
    const day = 'followUpOn' in fact && fact.followUpOn !== null ? fact.followUpOn : null;
    const words = shareToastWords(t, day === null ? null : format.date(day));
    const title = {
      shared: words.shared,
      link_copied: words.copied,
      message_copied: words.messageCopied,
    };
    return { tone: 'success', title: title[fact.kind] };
  };
  const lineOf = (fact: Said): ToastLine => {
    switch (fact.kind) {
      case 'chat_held': {
        const { chatHeld, openChat } = shareToastWords(t, null);
        const act = { label: openChat, onAct: chat.openHeld };
        return { tone: 'warning', title: chatHeld, duration: CHAT_HELD_MS, act };
      }
      case 'withdrawn':
        return { tone: 'success', title: said.withdrawn };
      case 'pdf':
        return { tone: 'warning', title: fact.late ? said.pdfLate : said.pdfFailed };
      default:
        return handedOff(fact);
    }
  };
  const fact = saidOf(screen, chat);
  return (
    <OneToast
      fact={fact}
      line={lineOf}
      onDismiss={fact?.kind === 'chat_held' ? chat.drop : screen.dismissSaid}
      focusAfter={focusAfter}
    />
  );
}
