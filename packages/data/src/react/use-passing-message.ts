import { goesByItself, MESSAGE_DWELL_MS, type MessageTone, worstMessage } from '@raylinea/domain';
import { useCallback, useEffect, useRef, useState } from 'react';

/** A message a screen may show for a while: who it is, how much it matters, whether it asks. */
export interface PassingMessage {
  /** Who the message is: one closed shows again once it has gone and is said anew. */
  readonly key: string;
  readonly tone: MessageTone;
  /** It has an act or a choice of its own: it waits for the person. */
  readonly asks: boolean;
  /** It holds a job in hand (a drag, a length in the box): it stays while the job lasts. */
  readonly stays: boolean;
  /** Its act is also on the screen elsewhere (Adjust in the Picture menu): it goes by itself all the same. */
  readonly actElsewhere?: boolean;
  /**
   * Its key names one act (what Undo did, a roof just placed): it shows once, when the act happens.
   * Once gone it never shows again, though it is still said, or said again after a while unsaid;
   * said while `shows` keeps it out of view, its moment has passed and it never shows.
   */
  readonly once?: boolean;
  /** It answers a press just made, which looks dead without it: it goes before a warning that stands. */
  readonly answers?: boolean;
}

/** The one message in view, and how it is closed. */
export interface PassingMessageView<M extends PassingMessage> {
  /** The worst message not closed; `null` with nothing to say. */
  readonly shown: M | null;
  /** Closes the message in view: the next worst, if any, shows. */
  readonly close: () => void;
}

const NONE: ReadonlySet<string> = new Set();

/** An error first, then the answer to a press, then the worst of the rest. */
function firstOf<M extends PassingMessage>(messages: readonly M[]): M | null {
  const worst = worstMessage(messages);
  if (worst?.tone === 'error') return worst;
  return messages.find(({ answers }) => answers === true) ?? worst;
}

/**
 * Of the messages there, the worst not closed is in view — an error, a warning, a question, an
 * info line — one at a time: × closes it, and one that only reports goes by itself after
 * `MESSAGE_DWELL_MS`, and `gone` is told, so the screen puts away what said it. A closed message is
 * forgotten once it is no longer said, so the same words said again later show again — but never
 * a `once` message. `shows` narrows what may be in view for a while (a job holds the screen)
 * without forgetting what was closed among the rest.
 */
export function usePassingMessage<M extends PassingMessage>(
  messages: readonly M[],
  shows: (message: M) => boolean = () => true,
  gone?: (message: M) => void,
): PassingMessageView<M> {
  const [closed, setClosed] = useState<ReadonlySet<string>>(NONE);
  // `once` keys whose moment has passed: never forgotten.
  const [spent, setSpent] = useState<ReadonlySet<string>>(NONE);
  // `once` keys already met, so the first time one is said is known.
  const met = useRef<Set<string>>(new Set());
  const said = messages.map((message) => message.key).join('\n');
  const worst = firstOf(
    messages.filter(
      (message) => shows(message) && !closed.has(message.key) && !spent.has(message.key),
    ),
  );
  // A `once` message is in view the first time it is said only if it is the one shown: held out by
  // `shows` or by a worse message in view, it has missed its moment.
  const unseen = messages
    .filter((message) => message.once === true && !met.current.has(message.key))
    .map((message) => `${message.key}\t${message.key === worst?.key ? 1 : 0}`)
    .join('\n');
  // A key no longer said is forgotten.
  useEffect(() => {
    const now = new Set(said.split('\n'));
    setClosed((was) => {
      const kept = [...was].filter((key) => now.has(key));
      return kept.length === was.size ? was : new Set(kept);
    });
  }, [said]);
  // A `once` message first said out of view (a job held the screen, a worse message stood) is
  // spent: shown later, it would speak of an act long past.
  useEffect(() => {
    if (unseen === '') return;
    const missed: string[] = [];
    for (const row of unseen.split('\n')) {
      const [key = '', inView] = row.split('\t');
      met.current.add(key);
      if (inView === '0') missed.push(key);
    }
    if (missed.length > 0) setSpent((was) => new Set([...was, ...missed]));
  }, [unseen]);
  const key = worst?.key ?? null;
  const once = worst?.once === true;
  const close = useCallback(() => {
    if (key === null) return;
    setClosed((was) => new Set([...was, key]));
    if (once) setSpent((was) => new Set([...was, key]));
  }, [key, once]);
  const fades =
    worst !== null && !worst.stays && goesByItself(worst.tone, worst.asks, worst.actElsewhere);
  // The message that goes, as it was when it showed: `gone` hears of that one.
  const going = useRef<M | null>(null);
  useEffect(() => {
    going.current = fades ? worst : null;
  });
  useEffect(() => {
    if (!fades) return;
    const timer = setTimeout(() => {
      close();
      if (going.current !== null) gone?.(going.current);
    }, MESSAGE_DWELL_MS);
    return () => clearTimeout(timer);
  }, [fades, close, gone]);
  return { shown: worst, close };
}
