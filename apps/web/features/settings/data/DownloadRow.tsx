'use client';
import { useAskDownload, useCompanyDownload } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, SettingRow, useToast } from '@raylinea/ui';
import { useMoment, useRefusal } from '../../shared';
import { usePicture } from '../../shell';

/** All data of the company as one file. It is made in the background, and the bell tells when it is there. */
export function DownloadRow() {
  const t = useT();
  const { momentOf } = useMoment();
  const say = useRefusal();
  const toast = useToast();
  const read = useCompanyDownload();
  const ask = useAskDownload();
  const last = read.kind === 'ready' ? read.value : null;
  const link = usePicture(last?.fileId);
  const isRunning = last?.state === 'running';
  const askNow = async (): Promise<void> => {
    const answer = await ask.run(undefined);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
  };
  const about = () => {
    if (isRunning) return t('settings.downloadRunning');
    if (last?.state === 'ready' && last.askedAt !== null) {
      return t('settings.downloadReady', { when: momentOf(last.askedAt, 'inText') });
    }
    return t('settings.downloadWhat');
  };
  return (
    <SettingRow name={t('settings.download')} about={about()}>
      {link === undefined || isRunning ? null : (
        <Button size="sm" variant="secondary" onClick={() => location.assign(link)}>
          {t('settings.downloadOpen')}
        </Button>
      )}
      <Button
        size="sm"
        variant={link === undefined ? 'secondary' : 'ghost'}
        loading={ask.pending || isRunning}
        onClick={() => void askNow()}
      >
        {link === undefined ? t('settings.downloadMake') : t('settings.downloadAgain')}
      </Button>
    </SettingRow>
  );
}
