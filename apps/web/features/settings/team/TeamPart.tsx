'use client';
import { useAccess } from '@raylinea/data/react';
import { useEffect, useRef } from 'react';
import { useGo, useOverPage } from '../../shared';
import type { SettingsPartProps } from '../part-props';
import { MemberPage } from './MemberPage';
import { TeamList } from './TeamList';

const INVITE = 'invite';

/** The people of the company, or one of them. */
export function TeamPart({ path: [id] }: SettingsPartProps) {
  const go = useGo();
  const { can } = useAccess();
  const { isOpen, open } = useOverPage('invite');
  const isAsked = id === INVITE;
  const wasOpen = useRef(false);
  const mayInvite = can('team.manage');
  // An address that somebody kept: it opens the invite over the list, and the list stays when that closes.
  useEffect(() => {
    if (!isAsked) return;
    if (isOpen) wasOpen.current = true;
    else if (wasOpen.current || !mayInvite) go('/settings/team');
    else open();
  }, [isAsked, isOpen, mayInvite, open, go]);
  if (id !== undefined && !isAsked) return <MemberPage key={id} id={id} />;
  return <TeamList onInvite={open} />;
}
