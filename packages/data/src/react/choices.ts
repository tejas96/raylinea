import type { Me, ProfileChange } from '@raylinea/contracts';
import { RequestCancelledError } from '../errors/errors';

/** One press of a switch, and who waits for what became of it. */
interface Press {
  readonly change: ProfileChange;
  readonly onSaved: (me: Me) => void;
  readonly onFailed: (error: unknown) => void;
}

type Name = keyof ProfileChange;
/** The name is typed into a form and saved by a button: it is not on the screen before it is saved. */
const OF_PERSON = ['language', 'look', 'menuLook', 'measurementSystem'] as const;
const OF_MEMBER = ['mutedNotices', 'browserNotices', 'mailNotices', 'putAway'] as const;

const chosen = (change: ProfileChange, names: readonly Name[]) =>
  Object.fromEntries(
    names.flatMap((name) => (change[name] === undefined ? [] : [[name, change[name]]])),
  );

const withChoice = (me: Me, change: ProfileChange): Me => ({
  ...me,
  person: { ...me.person, ...chosen(change, OF_PERSON) },
  member: me.member === null ? null : { ...me.member, ...chosen(change, OF_MEMBER) },
});

interface ChoicesConfig {
  /** Draws the person with what they chose. */
  readonly show: (me: Me) => void;
  /** Takes over what the server answered. */
  readonly take: (me: Me) => void;
}

/**
 * **What a person sets for themselves with one press.** It is on the screen at once, and goes out one call
 * after another: what was pressed meanwhile goes together in the next call, so no press is lost, and the
 * last one wins here and on the server. A call that fails takes back only its own presses.
 */
export function createChoices({ show, take }: ChoicesConfig) {
  /** What the server said last, without what is still on its way. */
  let saved: Me | null = null;
  let out: readonly Press[] = [];
  let waiting: readonly Press[] = [];

  const over = (me: Me) =>
    [...out, ...waiting].reduce((now, { change }) => withChoice(now, change), me);

  async function sendNext(send: (change: ProfileChange) => Promise<Me>): Promise<void> {
    if (out.length > 0 || waiting.length === 0) return;
    const sent = waiting;
    [out, waiting] = [sent, []];
    try {
      const me = await send(Object.assign({}, ...sent.map(({ change }) => change)));
      out = [];
      take(me);
      for (const { onSaved } of sent) onSaved(me);
    } catch (error) {
      out = [];
      if (saved !== null) show(over(saved));
      for (const { onFailed } of sent) onFailed(error);
    }
    await sendNext(send);
  }

  return {
    /** The window went on to another person or company: what has not left yet belongs to neither. */
    stop: () => {
      const dropped = waiting;
      waiting = [];
      for (const { onFailed } of dropped) onFailed(new RequestCancelledError());
    },
    /** Each answer of the server goes through this: what is still on its way stays on the screen. */
    over: (me: Me): Me => {
      saved = me;
      return over(me);
    },
    choose: (change: ProfileChange, send: (change: ProfileChange) => Promise<Me>) =>
      new Promise<Me>((onSaved, onFailed) => {
        waiting = [...waiting, { change, onSaved, onFailed }];
        if (saved !== null) show(over(saved));
        void sendNext(send);
      }),
  };
}
