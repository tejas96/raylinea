'use client';
import { useNumberSeries } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, PageHead, ReadFrame, SettingRow } from '@raylinea/ui';
import { useState } from 'react';
import { NumberPanel } from './NumberPanel';
import { useNumberWords } from './use-number-words';

/** How each kind of paper is numbered. */
export function NumbersPart() {
  const t = useT();
  const series = useNumberSeries();
  const [open, setOpen] = useState<string | null>(null);
  const { nameOf } = useNumberWords();
  return (
    <div>
      <PageHead title={t('settings.numbers')} lead={t('settings.numbersWhat')} />
      <ReadFrame read={series} isNone={() => false} empty={null} failed={t('settings.failed')}>
        {(all) => (
          <>
            {all?.map((each) => (
              <SettingRow
                key={each.kind}
                name={nameOf(each.kind)}
                about={t('settings.numberNext', { number: each.preview })}
              >
                <Button
                  size="sm"
                  variant="secondary"
                  spokenName={t('me.changeOf', { name: nameOf(each.kind) })}
                  onClick={() => setOpen(each.kind)}
                >
                  {t('me.change')}
                </Button>
              </SettingRow>
            ))}
            {all?.map((each) => (
              <NumberPanel
                key={each.kind}
                series={each}
                all={all}
                open={open === each.kind}
                onClose={() => setOpen(null)}
              />
            ))}
          </>
        )}
      </ReadFrame>
    </div>
  );
}
