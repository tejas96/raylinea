import type { ReactNode, Ref } from 'react';
import { isPlainPress } from '../../primitives/plain-press';

export interface TextLinkProps {
  readonly href: string;
  /** The app's own way to go there. A press with a key held, or the middle button, is the browser's. */
  readonly onNavigate: (href: string) => void;
  readonly children: ReactNode;
  readonly ref?: Ref<HTMLAnchorElement>;
}

/** Words in a line that lead to another page. */
export function TextLink({ href, onNavigate, children, ref }: TextLinkProps) {
  return (
    <a
      ref={ref}
      href={href}
      onClick={(event) => {
        if (!isPlainPress(event)) return;
        event.preventDefault();
        onNavigate(href);
      }}
      className="rounded-2xs text-info no-underline underline-offset-4 hover:underline"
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
