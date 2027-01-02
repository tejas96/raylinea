'use client';
import type { NumberSeries } from '@raylinea/contracts';
import { useNumberSeries } from '@raylinea/data/react';
import { ALL_NUMBER_KINDS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, PageHead, ReadFrame, SettingRow } from '@raylinea/ui';
import { useState } from 'react';
import { NumberPanel } from './NumberPanel';

/** How each kind of paper is numbered. */
export function NumbersPart() {
  const t = useT();
  const series = useNumberSeries();
  const [open, setOpen] = useState<string | null>(null);
  const nameOf = ({ kind }: NumberSeries) => {
    const known = ALL_NUMBER_KINDS.find((each) => each === kind);
    return known === undefined ? kind : t(`numberKind.${known}`);
  };
  return (
    <div>
      <PageHead title={t('settings.numbers')} lead={t('settings.numbersWhat')} />
      <ReadFrame read={series} isNone={() => false} empty={null} failed={t('settings.failed')}>
        {(all) => (
          <>
            {all?.map((each) => (
              <SettingRow
                key={each.kind}
                name={nameOf(each)}
                about={t('settings.numberNext', { number: each.preview })}
              >
                <Button
                  size="sm"
                  variant="secondary"
                  spokenName={t('me.changeOf', { name: nameOf(each) })}
                  onClick={() => setOpen(each.kind)}
                >
                  {t('me.change')}
                </Button>
              </SettingRow>
            ))}
            {all?.map((each) => (
              <NumberPanel
                key={`${each.kind} ${each.version}`}
                series={each}
                name={nameOf(each)}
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
