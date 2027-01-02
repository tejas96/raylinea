'use client';
import type { Me } from '@raylinea/contracts';
import { useChangeProfile, usePutAway } from '@raylinea/data/react';
import { LANGUAGES, LIVE_LANGUAGES, MEASUREMENT_SYSTEMS } from '@raylinea/domain';
import { useReader, useT } from '@raylinea/i18n/react';
import { PageHead, SegmentedControl, Select, SettingRow, Switch, useFormat } from '@raylinea/ui';
import { useLook, useMenuLook, useSayFailure } from '../../shared';
import { ColourRow } from './ColourRow';

/** A roof as people know one, for the line that shows the units. */
const ROOF = { metres: 12, squareMetres: 96 } as const;

/** The choice of a person who has no units of their own. */
const AS_COMPANY = 'company';

type Change = Parameters<ReturnType<typeof useChangeProfile>['run']>[0];

/** One press each, kept at once: what changes is the page itself, so there is nothing to save. */
export function LookPart({ me }: { me: Me }) {
  const { t, language, setLanguage } = useReader();
  const { look, choose } = useLook();
  const menu = useMenuLook();
  const format = useFormat();
  const sayFailure = useSayFailure();
  const profile = useChangeProfile();
  const change = (next: Change) => void profile.run(next).then(sayFailure);
  return (
    <div>
      <PageHead title={t('me.look')} lead={t('me.lookWhat')} />
      <SettingRow name={t('me.language')} about={t('me.languageWhat')}>
        <Select
          ariaLabel={t('me.language')}
          density="functional"
          value={language}
          onChange={(next) => {
            const code = LIVE_LANGUAGES.find((each) => each === next);
            if (code !== undefined)
              setLanguage(code).catch((error) => sayFailure({ kind: 'failed', error }));
          }}
          options={LIVE_LANGUAGES.map((code) => ({ value: code, label: LANGUAGES[code].name }))}
        />
      </SettingRow>
      <SettingRow name={t('me.screen')}>
        <SegmentedControl
          ariaLabel={t('me.screen')}
          value={look}
          onChange={choose}
          options={[
            { value: 'device', label: t('me.asDevice') },
            { value: 'light', label: t('me.light') },
            { value: 'dark', label: t('me.dark') },
          ]}
        />
      </SettingRow>
      <ColourRow />
      <SettingRow name={t('me.menu')} about={t('me.menuWhat')}>
        <SegmentedControl
          ariaLabel={t('me.menu')}
          value={menu.look}
          onChange={menu.choose}
          options={[
            { value: 'page', label: t('me.menuPage') },
            { value: 'dark', label: t('me.menuDark') },
          ]}
        />
      </SettingRow>
      <SettingRow
        name={t('me.units')}
        about={t('me.unitsLike', {
          length: format.length(ROOF.metres),
          area: format.area(ROOF.squareMetres),
        })}
      >
        <Select
          ariaLabel={t('me.units')}
          density="functional"
          value={me.person.measurementSystem ?? AS_COMPANY}
          onChange={(next) => {
            const own = MEASUREMENT_SYSTEMS.find((each) => each === next);
            change({ measurementSystem: own ?? null });
          }}
          options={[
            { value: AS_COMPANY, label: t('me.unitsCompany') },
            { value: 'metric', label: t('me.unitsMetric') },
            { value: 'imperial', label: t('me.unitsImperial') },
          ]}
        />
      </SettingRow>
      <TaskButtonRow />
    </div>
  );
}

/** The small button of the to-dos in the corner of each page. The key for it stays. */
function TaskButtonRow() {
  const t = useT();
  const { isAway, put, bring } = usePutAway();
  const sayFailure = useSayFailure();
  const isShown = !isAway('taskButton');
  return (
    <SettingRow name={t('me.taskButton')} about={t('me.taskButtonWhat')}>
      <Switch
        ariaLabel={t('me.taskButton')}
        checked={isShown}
        onChange={(next) => void (next ? bring('taskButton') : put('taskButton')).then(sayFailure)}
      />
    </SettingRow>
  );
}
