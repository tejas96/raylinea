'use client';
import { useIsOutdated, useIsUnreadable } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Banner, Button } from '@raylinea/ui';
import { useContext, useEffect, useState } from 'react';
import { useLeave } from '../../shared';
import { ReleaseContext } from '../providers/release-context';

/** The release that this tab last loaded itself anew from: it does so once, never in a circle. */
const RELOADED_FROM = 'raylinea_reloaded';

/**
 * A new release came. The page goes on as it is, and reloads when the person says so. One that cannot
 * read the server's answers any more reloads by itself, unless something typed is not saved.
 */
export function Newer() {
  const t = useT();
  const { leave, isHeld } = useLeave();
  const own = useContext(ReleaseContext);
  const isOutdated = useIsOutdated({ own, address: '/version' });
  const isTooOld = useIsUnreadable() && isOutdated;
  const [isPutOff, setPutOff] = useState(false);
  useEffect(() => {
    if (!isTooOld || isHeld || sessionStorage.getItem(RELOADED_FROM) === own) return;
    sessionStorage.setItem(RELOADED_FROM, own);
    location.reload();
  }, [isTooOld, isHeld, own]);
  return (
    <Banner
      open={isTooOld || (isOutdated && !isPutOff)}
      tone={isTooOld ? 'warning' : 'info'}
      title={isTooOld ? t('shell.tooOld') : t('shell.newer')}
      message={isTooOld ? t('shell.tooOldWhat') : t('shell.newerWhat')}
      act={
        <>
          {isTooOld ? null : (
            <Button size="sm" variant="ghost" onClick={() => setPutOff(true)}>
              {t('shell.later')}
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => leave(() => location.reload())}>
            {t('shell.reload')}
          </Button>
        </>
      }
    />
  );
}
