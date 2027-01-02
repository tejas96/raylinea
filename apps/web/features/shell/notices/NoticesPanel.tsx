'use client';
import type { Notice } from '@raylinea/contracts';
import { useNoticeActs, useNotices, useUnread } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import {
  Button,
  EmptyState,
  type MarketFormat,
  type NoticeLine,
  NoticeList,
  ReadFrame,
  SegmentedControl,
  SidePanel,
  useFormat,
} from '@raylinea/ui';
import { useState } from 'react';
import { AppLink, addressOf, useGo, useSayFailure } from '../../shared';
import { useNoticeFace } from './notice-words';

interface NoticesPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** The hour today, and the day before that. */
function whenOf(format: MarketFormat, at: string): string {
  const isToday = format.dayAt(at) === format.dayAt(new Date().toISOString());
  return isToday ? format.clockAt(at) : format.dayMonth(at);
}

/** What came for this person, the newest first. A press reads one and opens what it is about. */
export function NoticesPanel({ open, onClose }: NoticesPanelProps) {
  const t = useT();
  const format = useFormat();
  const go = useGo();
  const face = useNoticeFace();
  const [only, setOnly] = useState<'all' | 'unread'>('all');
  const feed = useNotices(only, { enabled: open });
  const unread = useUnread();
  const { markRead, markAllRead } = useNoticeActs();
  const sayFailure = useSayFailure();
  const hasNew = unread.kind === 'ready' && unread.value > 0;

  const lineOf = (notice: Notice): NoticeLine => ({
    key: notice.id,
    ...face(notice),
    when: whenOf(format, notice.at),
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
      onClose={onClose}
      title={t('notices.title')}
      meta={
        <div className="flex flex-wrap items-center justify-between gap-(--sp-2)">
          <SegmentedControl
            ariaLabel={t('notices.title')}
            value={only}
            onChange={setOnly}
            options={[
              { value: 'all', label: t('notices.all') },
              { value: 'unread', label: t('notices.unread') },
            ]}
          />
          {hasNew ? (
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
            description={t('notices.noneWhat')}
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
