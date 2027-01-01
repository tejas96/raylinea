import type { TranslatedText } from '@raylinea/contracts';
import { useSyncExternalStore } from 'react';
import { Keys } from '../../shadcn/kbd';

/** One thing a keyboard does by itself. */
export interface Shortcut {
  readonly key: string;
  readonly does: TranslatedText;
  /** `mod` is Cmd on a Mac and Ctrl elsewhere; any other is the letter on the key. */
  readonly keys: readonly string[];
}

const never = () => () => {};
const isApple = () => /mac|iphone|ipad/i.test(navigator.userAgent);

/** What the keyboard can do here, each with its keys as this person's keyboard prints them. */
export function ShortcutList({ shortcuts }: { shortcuts: readonly Shortcut[] }) {
  const apple = useSyncExternalStore(never, isApple, () => false);
  const printed = (key: string) => (key !== 'mod' ? key : apple ? '⌘' : 'Ctrl');
  return (
    <dl className="m-0 flex flex-col">
      {shortcuts.map(({ key, does, keys }) => (
        <div
          key={key}
          className="flex min-h-touch items-center justify-between gap-4 border-0 border-b border-solid border-border last:border-b-0"
        >
          <dt className="text-sm text-foreground">{does}</dt>
          <dd className="m-0">
            <Keys of={keys.map(printed)} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
