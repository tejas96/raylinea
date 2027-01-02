'use client';
import { useT } from '@raylinea/i18n/react';
import { MAIN_COLOUR_START, MAIN_COLOURS, type MainColourName } from '@raylinea/theme';
import { ColourChoice, SettingRow } from '@raylinea/ui';
import { useState, useSyncExternalStore } from 'react';
import { COLOUR_NAMES, keepColour, shownColour } from '../../../lib/keep';

/** Only this row changes the colour, and it says so itself. */
const noChange = () => () => undefined;

/** The colour of the buttons and of what is chosen. This browser keeps it, as it keeps the folded menu. */
export function ColourRow() {
  const t = useT();
  const [chosen, setChosen] = useState<MainColourName | null>(null);
  const shown = useSyncExternalStore(noChange, shownColour, () => MAIN_COLOUR_START);
  return (
    <SettingRow name={t('me.colour')} about={t('me.colourWhat')}>
      <ColourChoice
        label={t('me.colour')}
        value={chosen ?? shown}
        onChange={(next) => {
          setChosen(next);
          keepColour(next);
        }}
        options={COLOUR_NAMES.map((name) => ({
          value: name,
          label: t(`me.colourName.${name}`),
          light: MAIN_COLOURS[name].light['action-primary'],
          dark: MAIN_COLOURS[name].dark['action-primary'],
        }))}
      />
    </SettingRow>
  );
}
