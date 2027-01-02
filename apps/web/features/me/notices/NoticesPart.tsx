'use client';
import type { Me } from '@raylinea/contracts';
import { useNoticeChannels } from '@raylinea/data/react';
import { NOTICE_CHANNELS, type NoticeChannel } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { PageHead, TickTable, useToast } from '@raylinea/ui';
import { useRefusal } from '../../shared';

/** Whether this browser may tell of notices: it asks the person the first time. */
async function isBrowserWilling(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  return (await Notification.requestPermission()) === 'granted';
}

/** What the person is told of, and by which way. Each tick is kept at once. */
export function NoticesPart({ me }: { me: Me }) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const { rows, toggle } = useNoticeChannels();
  const tick = async (rowKey: string, columnKey: string): Promise<void> => {
    const row = rows.find(({ kind }) => kind === rowKey);
    const channel = NOTICE_CHANNELS.find((each) => each === columnKey);
    if (row === undefined || channel === undefined) return;
    if (channel === 'browser' && !row.browser && !(await isBrowserWilling())) {
      toast.say({
        tone: 'warning',
        title: t('me.browserRefuses'),
        message: t('me.browserRefusesWhat'),
      });
      return;
    }
    const answer = await toggle(row.kind, channel);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
  };
  const offReason = (channel: NoticeChannel) =>
    channel === 'mail' && !me.services.mail ? t('me.notConnected') : undefined;
  return (
    <div>
      <PageHead
        title={t('me.notices')}
        lead={t('me.noticesWhat', { company: me.company?.name ?? '' })}
      />
      <TickTable
        label={t('me.notices')}
        columns={NOTICE_CHANNELS.map((channel) => ({
          key: channel,
          label: t(`me.channel.${channel}`),
          offReason: offReason(channel),
        }))}
        rows={rows.map((row) => ({
          key: row.kind,
          label: t(`noticeKind.${row.kind}`),
          on: NOTICE_CHANNELS.filter((channel) => row[channel]),
        }))}
        onTick={(row, column) => void tick(row, column)}
      />
    </div>
  );
}
