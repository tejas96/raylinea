'use client';
import { useT } from '@raylinea/i18n/react';
import { MAIN_COLOURS, type MainColourName } from '@raylinea/theme';
import { ColourChoice, SettingRow } from '@raylinea/ui';
import { useState } from 'react';
import { COLOUR_NAMES, keepColour, shownColour } from '../../../lib/keep';

/** The colour of the buttons and of what is chosen. This browser keeps it, as it keeps the folded menu. */
export function ColourRow() {
  const t = useT();
  const [colour, setColour] = useState<MainColourName>(shownColour);
  return (
    <SettingRow name={t('me.colour')} about={t('me.colourWhat')}>
      <ColourChoice
        label={t('me.colour')}
        value={colour}
        onChange={(next) => {
          setColour(next);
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
