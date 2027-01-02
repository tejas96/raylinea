'use client';
import type { FileLink } from '@raylinea/contracts';
import { useFileLink } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, PageHead, ReadFrame } from '@raylinea/ui';
import { PageMessage, useGo } from '../shared';
import { Page } from '../shell';

/**
 * One stored file at an address of its own. The store's links end after minutes; this page asks for a
 * new one each time, so a kept address opens for as long as the person may see the file.
 */
export function FilePage({ id }: { id: string }) {
  const t = useT();
  const go = useGo();
  const link = useFileLink(id);
  if (link.kind === 'failed' && link.failure === 'gone') {
    return (
      <PageMessage
        glyph="document"
        title={t('files.gone')}
        message={t('files.goneWhat')}
        act={<Button onClick={() => go('/')}>{t('pageState.home')}</Button>}
      />
    );
  }
  return (
    <Page title={link.kind === 'ready' ? link.value.name : t('files.one')}>
      <ReadFrame read={link} isNone={() => false} empty={null} failed={t('files.failed')}>
        {(value) => (value === null ? null : <Opened file={value} />)}
      </ReadFrame>
    </Page>
  );
}

function Opened({ file }: { file: FileLink }) {
  const t = useT();
  const { name, contentType, url } = file;
  const isPicture = contentType.startsWith('image/');
  return (
    <div>
      <PageHead
        title={name}
        lead={isPicture ? undefined : t('files.toRead')}
        act={
          <Button
            variant={isPicture ? 'secondary' : 'primary'}
            onClick={() => location.assign(url)}
          >
            {t('files.download')}
          </Button>
        }
      />
      {isPicture ? (
        // biome-ignore lint/performance/noImgElement: its address ends after minutes, and it is stored once
        <img src={url} alt={name} className="max-w-full rounded-lg" />
      ) : null}
    </div>
  );
}
