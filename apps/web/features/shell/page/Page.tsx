'use client';
import { useAccess, useMe } from '@raylinea/data/react';
import type { Page as PageName, Right } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { type ReactNode, useContext, useLayoutEffect } from 'react';
import { PageMessage, PageTitle, useRoleName } from '../../shared';
import { type PageAbove, PagePlaceContext } from './page-context';

interface PageProps {
  /** The page's name, or the record's own: on the tab and in the bar. */
  readonly title: string;
  /** The pages above it, the nearest last. */
  readonly above?: readonly PageAbove[];
  /** The page's own name in the roles, when a role can hide it. */
  readonly page?: PageName;
  readonly right?: Right;
  readonly children: ReactNode;
}

const NONE_ABOVE: readonly PageAbove[] = [];

/**
 * **Every page of a signed-in person stands in this.** It names the page on the tab and in the bar, and
 * it keeps out who may not see it, as the server does too.
 */
export function Page({ title, above = NONE_ABOVE, page, right, children }: PageProps) {
  const { can, sees } = useAccess();
  const place = useContext(PagePlaceContext);
  const isOpen = (page === undefined || sees(page)) && (right === undefined || can(right));
  // A page makes its list anew each time it is drawn, and the bar is told only of another one.
  const key = JSON.stringify([title, above]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` holds both
  useLayoutEffect(() => place({ here: title, above }), [place, key]);
  if (!isOpen) return <NoRight />;
  return (
    <>
      <PageTitle of={title} />
      {children}
    </>
  );
}

function NoRight() {
  const t = useT();
  const roleName = useRoleName();
  const me = useMe();
  const member = me.kind === 'ready' ? me.value?.member : null;
  if (member === null || member === undefined) return null;
  return (
    <PageMessage
      glyph="lock"
      title={t('pageState.noRight')}
      message={t('pageState.noRightWhat', { role: roleName(member.role) })}
    />
  );
}
