'use client';
import type { OpenInvitation } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { useRoleName } from '../../shared';

export interface InviteProps {
  readonly token: string;
  readonly invite: OpenInvitation;
}

/** What every page of an invite says first: which company, who asked, and as what. */
export function useInviteHead({ companyName, invitedByName, role }: OpenInvitation) {
  const t = useT();
  const roleName = useRoleName();
  return {
    title: t('door.inviteTo', { company: companyName }),
    lead: t('door.inviteFrom', { who: invitedByName, role: roleName(role) }),
  };
}

/** The address the invite went to. */
export const loginOf = ({ email, phoneE164 }: OpenInvitation) => email ?? phoneE164 ?? '';
