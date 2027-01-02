import type { ReactNode, Ref } from 'react';
import { isPlainPress } from '../../primitives/plain-press';
import { cn } from '../../shadcn/cn';

export interface TextLinkProps {
  readonly href: string;
  /**
   * The app's own way to go there. A press with a key held, or the middle button, is the browser's.
   * Without one the browser does it all: a mail address.
   */
  readonly onNavigate?: (href: string) => void;
  /** `ink` for the name of a record in a list: a page of blue names is hard to read. */
  readonly tone?: 'link' | 'ink';
  readonly children: ReactNode;
  readonly ref?: Ref<HTMLAnchorElement>;
}

/** Words in a line that lead to another page. */
export function TextLink({ href, onNavigate, tone = 'link', children, ref }: TextLinkProps) {
  return (
    <a
      ref={ref}
      href={href}
      onClick={(event) => {
        if (onNavigate === undefined || !isPlainPress(event)) return;
        event.preventDefault();
        onNavigate(href);
      }}
      className={cn(
        'rounded-2xs no-underline underline-offset-4 hover:underline',
        tone === 'link' ? 'text-info' : 'text-inherit',
      )}
    >
      {children}
    </a>
  );
}

/** The same words where they do something on this page. */
export function TextAct({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="cursor-pointer rounded-2xs border-0 bg-transparent p-0 text-start text-info underline-offset-4 [font:inherit] hover:underline"
    >
      {children}
    </button>
  );
}
