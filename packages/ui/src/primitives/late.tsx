import {
  type ComponentType,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { whenQuiet, whenSpare } from './quiet';

/** The network went, or a release took the file away. */
const AGAIN_MS = 2_000;

/** What stands in the page until the part is there: it looks the same, and can be pressed already. */
export type Before<Props> = ComponentType<
  Props & {
    /** On the element that is pressed: while the keyboard is on it, it stays. */
    readonly hold: (element: HTMLElement | null) => void;
    /** Somebody pressed it: the part comes at once, and open. */
    readonly start: () => void;
  }
>;

/** A part that can be in the page from its first moment, and whether it opens as it comes. */
export type Started<Props> = Props & { readonly startsOpen?: boolean };

interface Code<Props> {
  readonly read: () => ComponentType<Started<Props>> | null;
  readonly bring: () => void;
  readonly subscribe: (read: () => void) => () => void;
}

function codeOf<Props>(load: () => Promise<ComponentType<Started<Props>>>): Code<Props> {
  let there: ComponentType<Started<Props>> | null = null;
  let isOut = false;
  const readers = new Set<() => void>();
  const bring = () => {
    if (isOut || there !== null) return;
    isOut = true;
    load().then(
      (part) => {
        there = part;
        for (const read of readers) read();
      },
      () =>
        setTimeout(() => {
          isOut = false;
          if (readers.size > 0) bring();
        }, AGAIN_MS),
    );
  };
  return {
    read: () => there,
    bring,
    subscribe: (read) => {
      readers.add(read);
      return () => {
        readers.delete(read);
      };
    },
  };
}

const onServer = () => null;
const opensAtOnce = (props: object) => 'startsOpen' in props && props.startsOpen === true;

/**
 * **What opens over a page comes after the page.** The code of a menu, a tip or a list weighs more than the
 * page it stands on, and nobody needs it to read. The server and the first moments draw `Before`; the part
 * takes its place in the first quiet moment, or as it is pressed.
 */
export function late<Props extends object>(
  load: () => Promise<ComponentType<Started<Props>>>,
  Before: Before<Props>,
): ComponentType<Props> {
  const code = codeOf(load);
  return function Late(props: Props) {
    const held = useRef<HTMLElement | null>(null);
    const hold = useCallback((element: HTMLElement | null) => {
      held.current = element;
    }, []);
    const [isStarted, setStarted] = useState(false);
    const subscribe = useCallback((read: () => void) => {
      const stop = code.subscribe(read);
      const element = held.current;
      const onLeft = () => setTimeout(read, 0);
      element?.addEventListener('focusout', onLeft);
      return () => {
        stop();
        element?.removeEventListener('focusout', onLeft);
      };
    }, []);
    const isWanted = isStarted || opensAtOnce(props);
    const read = () => {
      const isHeld = !isWanted && held.current?.contains(document.activeElement) === true;
      return isHeld ? null : code.read();
    };
    const Part = useSyncExternalStore(subscribe, read, onServer);
    useEffect(() => (isWanted ? code.bring() : whenQuiet(code.bring)), [isWanted]);
    if (Part !== null) return <Part {...props} startsOpen={isWanted} />;
    const start = () => {
      setStarted(true);
      code.bring();
    };
    return <Before {...props} hold={hold} start={start} />;
  };
}

/** The same for what is not in the page at all until it opens: a dialog, a panel, a whole palette. */
export function lateOver<Props extends { readonly open: boolean }>(
  load: () => Promise<ComponentType<Props>>,
): ComponentType<Props> {
  const code = codeOf<Props>(load);
  return function LateOver(props: Props) {
    const Part = useSyncExternalStore(code.subscribe, code.read, onServer);
    const { open } = props;
    useEffect(() => {
      if (open) code.bring();
      else whenSpare(code.bring);
    }, [open]);
    return Part === null ? null : <Part {...props} />;
  };
}
