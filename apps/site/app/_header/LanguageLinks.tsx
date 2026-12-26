'use client';

import type { MouseEvent } from 'react';
import { href, type Page, pages } from '../../routing/links';

/** One published language and the address of this page in it. */
export type LanguageLink = { code: string; label: string; path: string };

type Props = {
  links: readonly LanguageLink[];
  current: string;
  page: Page;
  className: string | undefined;
};

/** Each language by its own name, as a real link. A press takes the choices in the address along. */
export function LanguageLinks({ links, current, page, className }: Props) {
  function keepChoices(event: MouseEvent<HTMLAnchorElement>, code: string) {
    event.currentTarget.href = href(code, pages[page], new URL(location.href));
  }
  return (
    <ul className={className}>
      {links.map(({ code, label, path }) => (
        <li key={code}>
          <a
            href={path}
            lang={code}
            hrefLang={code}
            aria-current={code === current ? 'true' : undefined}
            onClick={(event) => keepChoices(event, code)}
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
