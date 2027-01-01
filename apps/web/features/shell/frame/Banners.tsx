'use client';
import type { Me } from '@raylinea/contracts';
import { useIsOnline, useIsOutdated, useKeepAccount, useStopActing } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Banner, Button, useFormat, useToast } from '@raylinea/ui';
import { useContext, useState } from 'react';
import { useLeave, useRefusal } from '../../shared';
import { ReleaseContext } from '../providers/release-context';

/** What stands over every page until it is settled. Most days there is none of it, and no room for it. */
export function Banners({ me }: { me: Me }) {
  return (
    <div className="flex flex-col gap-(--sp-2) not-empty:has-[[data-slot=banner]]:pb-(--sp-6)">
      <Acting me={me} />
      <Offline />
      <Newer />
      <Deletion me={me} />
    </div>
  );
}

function Acting({ me }: { me: Me }) {
  const t = useT();
  const stop = useStopActing();
  const say = useRefusal();
  const toast = useToast();
  const { leave } = useLeave();
  const stopNow = async (): Promise<void> => {
    const answer = await stop.run(undefined);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
  };
  return (
    <Banner
      open={me.actingName !== null}
      tone="warning"
      title={t('shell.actingTitle', { name: me.member?.name ?? '' })}
      message={t('shell.actingWhat', { who: me.actingName ?? '' })}
      act={
        <Button
          size="sm"
          variant="secondary"
          loading={stop.pending}
          onClick={() => leave(() => void stopNow())}
        >
          {t('shell.stopActing')}
        </Button>
      }
    />
  );
}

function Offline() {
  const t = useT();
  const isOnline = useIsOnline();
  return (
    <Banner
      open={!isOnline}
      tone="warning"
      title={t('shell.offline')}
      message={t('shell.offlineWhat')}
    />
  );
}

/** A new release came. The page goes on as it is, and reloads when the person says so. */
function Newer() {
  const t = useT();
  const { leave } = useLeave();
  const own = useContext(ReleaseContext);
  const isOutdated = useIsOutdated({ own, address: '/version' });
  const [isPutOff, setPutOff] = useState(false);
  return (
    <Banner
      open={isOutdated && !isPutOff}
      tone="info"
      title={t('shell.newer')}
      message={t('shell.newerWhat')}
      act={
        <>
          <Button size="sm" variant="ghost" onClick={() => setPutOff(true)}>
            {t('shell.later')}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => leave(() => location.reload())}>
            {t('shell.reload')}
          </Button>
        </>
      }
    />
  );
}

function Deletion({ me }: { me: Me }) {
  const t = useT();
  const format = useFormat();
  const keep = useKeepAccount();
  const say = useRefusal();
  const toast = useToast();
  const { deletesAt } = me.person;
  const keepNow = async (): Promise<void> => {
    const answer = await keep.run(undefined);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind === 'done') toast.say({ tone: 'success', title: t('me.kept') });
  };
  return (
    <Banner
      open={deletesAt !== null}
      tone="warning"
      title={t('shell.deletionTitle', { day: deletesAt === null ? '' : format.date(deletesAt) })}
      act={
        <Button size="sm" variant="secondary" loading={keep.pending} onClick={() => void keepNow()}>
          {t('shell.keepAccount')}
        </Button>
      }
    />
  );
}
