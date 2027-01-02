import type { Me, ProfileChange } from '@raylinea/contracts';
import type { QueryClient } from '@tanstack/react-query';
import { isMarketRead, isSomebodysRead, pageReads } from '../cache/keys';
import type { ShownSeat } from '../transport/window-seat';
import { createChoices } from './choices';

/** What other windows of this browser hear. It carries nobody's name: each of them asks the server. */
const CHANNEL = 'raylinea_seat';

const ASK_AGAIN_MS = 20_000;

interface Told {
  /** The person signed out themselves. */
  readonly hasLeft: boolean;
}

/** What became of the one session of this browser, seen from this window. */
export interface SessionState {
  /** It belongs to somebody else, to another company or to nobody, while the window shows what it showed. */
  readonly moved: { readonly me: Me | null } | null;
  /** Nobody is signed in, because the person signed out themselves: it did not just end. */
  readonly hasLeft: boolean;
  /** An act in this window was refused for it, so the person must read it. */
  readonly isRefused: boolean;
}

const SETTLED: SessionState = { moved: null, hasLeft: false, isRefused: false };

const isSameSeat = (one: Me | null, other: Me | null) =>
  one?.person.id === other?.person.id &&
  one?.company?.id === other?.company?.id &&
  one?.member?.id === other?.member?.id;

const ME = pageReads.me().key;

/**
 * **Who this window shows, and the one place that changes it.** One browser has one session and many
 * windows. A window never turns into another company by itself under what somebody types: a new answer of
 * the server about another seat is kept beside it (`moved`) until the app follows it.
 */
export function createWindowSeat(client: QueryClient) {
  let state = SETTLED;
  const readers = new Set<() => void>();
  let channel: BroadcastChannel | null = null;
  /** What another window said last, until the server was asked. */
  let told: Told = { hasLeft: false };
  let isRefused = false;

  const put = (next: SessionState) => {
    state = next;
    for (const read of readers) read();
  };
  const shown = () => client.getQueryData<Me | null>(ME) ?? null;
  /** An answer that is still on its way is older than this one. */
  const show = (me: Me | null) => {
    void client.cancelQueries({ queryKey: ME });
    client.setQueryData(ME, me);
  };
  const reread = () =>
    void client.invalidateQueries({ predicate: (query) => !isMarketRead(query) });

  /** What the window shows after this answer of the server. */
  const settle = (me: Me | null): Me | null => {
    const now = shown();
    if (now?.member != null && !isSameSeat(now, me)) {
      put({ moved: { me }, hasLeft: me === null && told.hasLeft, isRefused });
      return now;
    }
    const hasLeft = state.hasLeft || told.hasLeft;
    told = { hasLeft: false };
    isRefused = false;
    put(me === null ? { ...SETTLED, hasLeft } : SETTLED);
    return me === null ? null : choices.over(me);
  };
  const take = (me: Me) => show(settle(me));
  /** One for each seat: an answer to what was chosen in the last one changes nothing here. */
  const choicesHere = () => {
    const own = createChoices({
      show: (me) => {
        if (choices === own) show(me);
      },
      take: (me) => {
        if (choices === own) take(me);
      },
    });
    return own;
  };
  let choices = choicesHere();

  /** Somebody else, another company or nobody: what was read before is dropped, never shown again. */
  const turnTo = (me: Me | null, hasLeft: boolean) => {
    client.removeQueries({ predicate: isSomebodysRead });
    choices.stop();
    choices = choicesHere();
    show(me === null ? null : choices.over(me));
    told = { hasLeft: false };
    isRefused = false;
    put({ ...SETTLED, hasLeft });
  };
  const goOn = (me: Me) => {
    take(me);
    reread();
  };
  const tell = (hasLeft: boolean) => channel?.postMessage({ hasLeft } satisfies Told);
  const askAgain = () => void client.invalidateQueries({ queryKey: ME });

  /** The last difference that was asked about, so that answers on their way do not ask about it again. */
  let asked = { marks: '', at: 0 };
  /** Somebody gave or took a right: what the page shows follows without a new sign-in. */
  const compareRights = (mark: string) => {
    const now = shown();
    if (now?.member == null || now.rightsMark === mark) return;
    const marks = `${now.rightsMark} ${mark}`;
    if (asked.marks === marks && Date.now() - asked.at < ASK_AGAIN_MS) return;
    asked = { marks, at: Date.now() };
    reread();
  };

  /** For the transport: each call carries the member, and a refusal for it asks who is signed in. */
  const seat: ShownSeat = {
    memberId: () => shown()?.member?.id ?? null,
    onMoved: (isWrite) => {
      isRefused ||= isWrite;
      askAgain();
    },
    onRights: compareRights,
  };

  return {
    seat,
    shown,
    settle,
    reread,
    /** A write that answers with the person anew. */
    takeFrom: async (call: () => Promise<Me>): Promise<Me> => {
      const before = choices;
      const me = await call();
      if (choices === before) take(me);
      return me;
    },
    choose: (change: ProfileChange, send: (change: ProfileChange) => Promise<Me>) =>
      choices.choose(change, send),
    /** An act in this window went there, and the other windows hear of it. The same seat stays as it is. */
    enter: (me: Me | null, hasLeft = false) => {
      if (me?.member != null && isSameSeat(shown(), me)) goOn(me);
      else turnTo(me, hasLeft);
      tell(hasLeft);
    },
    /** The company of the page that waits for its person to sign in again, when they came into another one. */
    waitingCompany: ({ person, company, companies }: Me): string | null => {
      const here = shown();
      const id = here?.company?.id;
      if (id === undefined || id === company?.id || here?.person.id !== person.id) return null;
      return companies.some((each) => each.id === id) ? id : null;
    },
    /** Somebody signed in. Over a page that waits for it, all goes on where it stopped. */
    arrive: (me: Me) => {
      if (shown()?.member == null) turnTo(me, false);
      else goOn(me);
      tell(false);
    },
    /**
     * Shows what the session holds now, one turn after it was asked for. Until then the answer that told
     * of it is not put down yet, and the other effects of the page would read again what is dropped here.
     */
    follow: async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (state.moved !== null) turnTo(state.moved.me, state.hasLeft);
    },
    /** Hears the other windows until the answer is called. */
    listen: () => {
      const open = new BroadcastChannel(CHANNEL);
      open.onmessage = ({ data }: MessageEvent<Told>) => {
        told = data;
        askAgain();
      };
      channel = open;
      return () => open.close();
    },
    state: () => state,
    subscribe: (read: () => void) => {
      readers.add(read);
      return () => {
        readers.delete(read);
      };
    },
  };
}

export type WindowSeat = ReturnType<typeof createWindowSeat>;
