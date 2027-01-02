import type { FrameLeaveAsk, FrameLend, FrameSaid, FrameSetup } from '@raylinea/contracts';
import { leaveQuestion } from './leave-question';
import { followSeenPart, seenPartOf } from './seen-part';
import type { NoToken, StudioExit, StudioFrame, StudioOptions, StudioTheme } from './types';

const V = 1 satisfies FrameSaid['v'];
/** The frame shows itself by now also where the studio said nothing: what the browser says instead is seen. */
const SHOW_BY_MS = 2_000;
/** Every reason of `FrameLend`, which has no list to import here: one that is added there and not here does not compile. */
const NO_TOKEN: Readonly<Record<NoToken, true>> = {
  'signed-out': true,
  'no-right': true,
  'not-now': true,
};

const isNoToken = (answer: string): answer is NoToken => Object.hasOwn(NO_TOKEN, answer);

/** A message of this version. The studio's own address sent it, so its parts are as `FrameSaid` says. */
function saidIn(data: unknown): FrameSaid | null {
  if (typeof data !== 'object' || data === null) return null;
  return (data as FrameSaid).v === V ? (data as FrameSaid) : null;
}

/** The page's full address. It is a page of the studio, or nothing opens. */
function addressOf({ address, page }: StudioOptions): URL {
  const studio = new URL(address);
  const url = new URL(page, studio);
  if (url.origin !== studio.origin) throw new Error(`The studio has no page at ${page}`);
  return url;
}

function frameOf(url: URL, title: string): HTMLIFrameElement {
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.src = url.href;
  // A browser with no list of the websites around a page tells the studio in no other way who shows it.
  frame.referrerPolicy = 'origin';
  frame.allow = 'clipboard-write; web-share';
  // Seen once it has your theme: no white flash in a dark product.
  frame.style.cssText = 'display:block;width:100%;height:100%;border:0;opacity:0';
  return frame;
}

/** Shows the studio inside `place`, which has the size that the studio gets. */
export function openStudio(place: HTMLElement, options: StudioOptions): StudioFrame {
  const url = addressOf(options);
  const frame = frameOf(url, options.title ?? 'Studio');
  let theme: StudioTheme = options.theme ?? 'device';
  let told = '';
  let shown = false;
  /** The studio runs in the frame. Before that, nobody there hears a message or has work to lose. */
  let runs = false;

  const send = (message: FrameLend | FrameSetup | FrameLeaveAsk) =>
    frame.contentWindow?.postMessage(message, url.origin);
  const setUp = () => {
    if (!runs) return;
    const setup: FrameSetup = {
      v: V,
      kind: 'setup',
      theme: theme === 'device' ? null : theme,
      seen: seenPartOf(frame),
      exits: options.onExit !== undefined,
    };
    const now = JSON.stringify(setup);
    if (now === told) return;
    told = now;
    send(setup);
  };
  const show = () => {
    if (shown) return;
    shown = true;
    frame.style.opacity = '';
    frame.focus({ preventScroll: true });
  };
  const lend = async () => {
    let answer: string = 'not-now';
    try {
      answer = await options.lend();
    } catch (error) {
      // The studio hears at once that there is none, and your own error report hears why.
      reportError(error);
    }
    send(
      isNoToken(answer)
        ? { v: V, kind: 'no-token', why: answer }
        : { v: V, kind: 'token', token: answer },
    );
  };
  const question = leaveQuestion((ask) => send({ v: V, kind: 'leave-ask', ask }));

  const answer = (said: FrameSaid) => {
    switch (said.kind) {
      case 'token-needed':
        // A page that starts knows nothing yet, also one that was loaded again.
        runs = true;
        told = '';
        setUp();
        void lend();
        return;
      case 'page':
        // It says this only once it has the theme.
        show();
        options.onPage?.(said.path);
        return;
      case 'exit': {
        const exit: StudioExit =
          said.to === 'deal' ? { to: 'deal', dealId: said.dealId } : { to: 'home' };
        options.onExit?.(exit);
        return;
      }
      case 'leave-answer':
        question.heard(said.ask, said.answer);
        return;
    }
  };
  const hear = ({ source, origin, data }: MessageEvent) => {
    if (source !== frame.contentWindow || origin !== url.origin) return;
    const said = saidIn(data);
    if (said !== null) answer(said);
  };

  window.addEventListener('message', hear);
  const unfollow = followSeenPart(frame, setUp);
  let late: ReturnType<typeof setTimeout> | undefined;
  frame.addEventListener('load', () => {
    question.gone();
    clearTimeout(late);
    late = setTimeout(show, SHOW_BY_MS);
  });
  place.append(frame);

  return {
    setTheme: (next) => {
      theme = next;
      setUp();
    },
    canLeave: () => (runs ? question.ask() : Promise.resolve('yes')),
    close: () => {
      window.removeEventListener('message', hear);
      unfollow();
      clearTimeout(late);
      question.gone();
      frame.remove();
    },
  };
}
