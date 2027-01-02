'use client';
import type { Me, ProfileChange } from '@raylinea/contracts';
import {
  canReach,
  MUTABLE_NOTICE_KINDS,
  type MutableNoticeKind,
  type NoticeChannel,
} from '@raylinea/domain';
import { useRef } from 'react';
import type { Action } from './action';
import { useRepositories, useWindowSeat } from './context';
import { useKnownMe } from './seat';
import { useMeWrite, useWrite } from './write';

/**
 * What a person sets for themselves. A choice shows at once, and no press is ever `out`: one that comes
 * while another is on its way goes after it (`choices.ts`).
 */
export function useChangeProfile(): Action<ProfileChange, Me> {
  const { profile } = useRepositories();
  const { choose } = useWindowSeat();
  const presses = useRef(0);
  const key = () => {
    presses.current += 1;
    return String(presses.current);
  };
  return useWrite((change: ProfileChange) => choose(change, profile.change), { key });
}

export function useChangeLogin() {
  const { profile } = useRepositories();
  return useMeWrite(profile.changeLogin);
}

export function useChangePhoto() {
  const { profile } = useRepositories();
  return useMeWrite(profile.changePhoto);
}

type Member = NonNullable<Me['member']>;

const LISTS = { bell: 'mutedNotices', browser: 'browserNotices', mail: 'mailNotices' } as const;

/** The bell counts every kind but those on its list; the other two ways bring only what is on theirs. */
const isOn = (member: Member | null | undefined, kind: MutableNoticeKind, channel: NoticeChannel) =>
  (member?.[LISTS[channel]].includes(kind) ?? false) !== (channel === 'bell');

/**
 * One row for each kind of notice, with its three ways: the bell counts it, the browser shows it, a mail
 * brings it. Each is kept by itself.
 */
export function useNoticeChannels() {
  const member = useKnownMe()?.member;
  const { shown } = useWindowSeat();
  const change = useChangeProfile();
  return {
    // A switch for what can never come to this role would say that it does.
    rows: MUTABLE_NOTICE_KINDS.filter((kind) => member != null && canReach(kind, member)).map(
      (kind) => ({
        kind,
        bell: isOn(member, kind, 'bell'),
        browser: isOn(member, kind, 'browser'),
        mail: isOn(member, kind, 'mail'),
      }),
    ),
    change,
    toggle: (kind: MutableNoticeKind, channel: NoticeChannel) => {
      // As it is now: a second press can come before the page is drawn with the first.
      const now: readonly string[] = shown()?.member?.[LISTS[channel]] ?? [];
      const isListed = now.includes(kind);
      const list = MUTABLE_NOTICE_KINDS.filter((each) =>
        each === kind ? !isListed : now.includes(each),
      );
      return change.run({ [LISTS[channel]]: list });
    },
  };
}

/** The code is in the answer alone: nobody can read it again. */
export function useMakeRecoveryCode() {
  const { profile } = useRepositories();
  return useWrite(profile.makeRecoveryCode);
}

export function useDeleteAccount() {
  const { profile } = useRepositories();
  return useWrite(profile.askDeletion);
}

export function useKeepAccount() {
  const { profile } = useRepositories();
  return useWrite((_: undefined) => profile.cancelDeletion());
}
