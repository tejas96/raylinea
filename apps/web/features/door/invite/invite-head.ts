'use client';
import type { OpenInvitation, useAcceptInvitation } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { useRoleName } from '../../shared';

type Accepted = Parameters<ReturnType<typeof useAcceptInvitation>['run']>[0];

/** The one press that takes the invite. */
export interface Join {
  readonly isOut: boolean;
  readonly failure: unknown;
  /** Somebody new says who they are; a person who is signed in says nothing more. */
  readonly onJoin: (who: Omit<Accepted, 'token'>) => void;
}

export interface JoinProps {
  readonly invite: OpenInvitation;
  readonly join: Join;
}

/** What every page of an invite says first: which company, who asked, and as what. */
export function useInviteHead({
  companyName,
  companyLogoUrl,
  invitedByName,
  role,
}: OpenInvitation) {
  const t = useT();
  const roleName = useRoleName();
  return {
    logo: companyLogoUrl === null ? undefined : { url: companyLogoUrl, name: companyName },
    title: t('door.inviteTo', { company: companyName }),
    lead: t('door.inviteFrom', { who: invitedByName, role: roleName(role) }),
  };
}

/** The address the invite went to. */
export const loginOf = ({ email, phoneE164 }: OpenInvitation) => email ?? phoneE164 ?? '';
