'use client';
import { useAccess, useMe } from '@raylinea/data/react';
import type { Page as PageName, Right } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import type { ReactNode } from 'react';
import { PageMessage, PageTitle, useRoleName } from '../../shared';
import { type PageAbove, usePlace } from './page-context';

interface PageProps {
  /** The page's name, or the record's own: on the tab and in the bar. */
  readonly title: string;
  /** The pages above it, the nearest last. */
  readonly above?: readonly PageAbove[];
  /** The page's own name in the roles, when a role can hide it. */
  readonly page?: PageName;
  /** Any one of them opens it. */
  readonly right?: Right | readonly Right[];
  /** The page saves what is typed on it: the button of the to-dos does not float over it. */
  readonly isForm?: boolean;
  readonly children: ReactNode;
}

/**
 * **Every page of a signed-in person stands in this.** It names the page on the tab and in the bar, and
 * it keeps out who may not see it, as the server does too.
 */
export function Page({ title, above, page, right, isForm, children }: PageProps) {
  const { can, sees } = useAccess();
  const rights = typeof right === 'string' ? [right] : right;
  const isOpen = (page === undefined || sees(page)) && (rights === undefined || rights.some(can));
  usePlace(title, above, isForm);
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
