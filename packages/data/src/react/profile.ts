'use client';
import { MUTABLE_NOTICE_KINDS, type MutableNoticeKind } from '@raylinea/domain';
import { useRepositories } from './context';
import { useKnownMe } from './seat';
import { useMeWrite, useWrite } from './write';

export function useChangeProfile() {
  const { profile } = useRepositories();
  return useMeWrite(profile.change);
}

export function useChangeLogin() {
  const { profile } = useRepositories();
  return useMeWrite(profile.changeLogin);
}

export function useChangePhoto() {
  const { profile } = useRepositories();
  return useMeWrite(profile.changePhoto);
}

/** The switches of the bell: the word of each is `noticeKind.<kind>`. */
export function useNoticeSwitches() {
  const muted = useKnownMe()?.member?.mutedNotices ?? [];
  const change = useChangeProfile();
  const isOn = (kind: MutableNoticeKind) => !muted.includes(kind);
  return {
    switches: MUTABLE_NOTICE_KINDS.map((kind) => ({ kind, isOn: isOn(kind) })),
    change,
    toggle: (kind: MutableNoticeKind) =>
      change.run({
        mutedNotices: MUTABLE_NOTICE_KINDS.filter((each) =>
          each === kind ? isOn(each) : !isOn(each),
        ),
      }),
  };
}

export function useDeleteAccount() {
  const { profile } = useRepositories();
  return useWrite(profile.askDeletion);
}

export function useKeepAccount() {
  const { profile } = useRepositories();
  return useWrite((_: undefined) => profile.cancelDeletion());
}
