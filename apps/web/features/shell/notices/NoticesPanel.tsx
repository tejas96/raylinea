'use client';
import type { Notice } from '@raylinea/contracts';
import { useNoticeActs, useNotices, useUnread } from '@raylinea/data/react';
import type { NoticeSide } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import {
  Button,
  Chip,
  EmptyState,
  type NoticeLine,
  NoticeList,
  ReadFrame,
  SegmentedControl,
  SidePanel,
} from '@raylinea/ui';
import { useState } from 'react';
import { AppLink, addressOf, useGo, useMoment, useSayFailure } from '../../shared';
import { useNoticeFace } from './notice-words';

const NONE_NEW = { count: 0, general: 0 } as const;

interface NoticesPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/**
 * What came, the newest first: for this person, and apart from it what the company hears. A press reads one
 * and opens what it is about.
 */
export function NoticesPanel({ open, onClose }: NoticesPanelProps) {
  const t = useT();
  const { momentOf } = useMoment();
  const go = useGo();
  const face = useNoticeFace();
  const [isNewOnly, setNewOnly] = useState(false);
  const [chosen, setChosen] = useState<NoticeSide | null>(null);
  const unread = useUnread();
  const { count, general } = unread.kind === 'ready' ? unread.value : NONE_NEW;
  const mine = count - general;
  // It opens where the news is, and stays where the person looks.
  const side = chosen ?? (mine === 0 && general > 0 ? 'general' : 'mine');
  const feed = useNotices({ only: isNewOnly ? 'unread' : 'all', side }, { enabled: open });
  const { markRead, markAllRead } = useNoticeActs();
  const sayFailure = useSayFailure();

  const lineOf = (notice: Notice): NoticeLine => ({
    key: notice.id,
    ...face(notice),
    when: momentOf(notice.at),
    isRead: notice.isRead,
    onPress: () => {
      if (!notice.isRead) void markRead.run(notice.id).then(sayFailure);
      const address = addressOf(notice.subject.kind, notice.subject.id);
      if (address === null) return;
      onClose();
      go(address);
    },
  });

  return (
    <SidePanel
      open={open}
      onClose={() => {
        setChosen(null);
        onClose();
      }}
      title={t('notices.title')}
      meta={
        <div className="flex flex-wrap items-center gap-(--sp-2)">
          <SegmentedControl
            ariaLabel={t('notices.about')}
            value={side}
            onChange={setChosen}
            options={[
              { value: 'mine', label: t('notices.mine'), count: mine || undefined },
              { value: 'general', label: t('notices.general'), count: general || undefined },
            ]}
          />
          <Chip active={isNewOnly} onClick={() => setNewOnly(!isNewOnly)}>
            {t('notices.unread')}
          </Chip>
          {count > 0 ? (
            <Button
              size="sm"
              variant="ghost"
              loading={markAllRead.pending}
              onClick={() => void markAllRead.run(undefined).then(sayFailure)}
            >
              {t('notices.readAll')}
            </Button>
          ) : null}
        </div>
      }
      footer={
        <AppLink href="/me/notices" onLeave={onClose}>
          {t('notices.choose')}
        </AppLink>
      }
    >
      <ReadFrame
        read={feed.read}
        isNone={(notices) => notices.length === 0}
        failed={t('notices.failed')}
        empty={
          <EmptyState
            scene="settle"
            title={t('notices.none')}
            description={side === 'mine' ? t('notices.noneWhat') : t('notices.noneGeneral')}
          />
        }
      >
        {(notices) =>
          notices === null ? null : (
            <NoticeList
              label={t('notices.title')}
              notices={notices.map(lineOf)}
              earlier={
                feed.hasNextPage
                  ? {
                      onMore: () => void feed.fetchNextPage(),
                      loading: feed.isFetchingNextPage,
                      failed: feed.isFetchNextPageError,
                    }
                  : undefined
              }
            />
          )
        }
      </ReadFrame>
    </SidePanel>
  );
}
