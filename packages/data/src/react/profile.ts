'use client';
import { MUTABLE_NOTICE_KINDS, type MutableNoticeKind, type NoticeChannel } from '@raylinea/domain';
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

/**
 * One row for each kind of notice, with its three ways: the bell counts it, the browser shows it, a mail
 * brings it. Each is kept by itself.
 */
export function useNoticeChannels() {
  const member = useKnownMe()?.member;
  const change = useChangeProfile();
  const { mutedNotices = [], browserNotices = [], mailNotices = [] } = member ?? {};
  const isOn = (kind: MutableNoticeKind, channel: NoticeChannel) => {
    if (channel === 'bell') return !mutedNotices.includes(kind);
    return (channel === 'browser' ? browserNotices : mailNotices).includes(kind);
  };
  const turned = (channel: NoticeChannel, kind: MutableNoticeKind, wanted: boolean) =>
    MUTABLE_NOTICE_KINDS.filter((each) =>
      each === kind ? wanted : isOn(each, channel) === (channel !== 'bell'),
    );
  return {
    rows: MUTABLE_NOTICE_KINDS.map((kind) => ({
      kind,
      bell: isOn(kind, 'bell'),
      browser: isOn(kind, 'browser'),
      mail: isOn(kind, 'mail'),
    })),
    change,
    toggle: (kind: MutableNoticeKind, channel: NoticeChannel) => {
      const next = !isOn(kind, channel);
      if (channel === 'bell') return change.run({ mutedNotices: turned(channel, kind, !next) });
      if (channel === 'browser') return change.run({ browserNotices: turned(channel, kind, next) });
      return change.run({ mailNotices: turned(channel, kind, next) });
    },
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
