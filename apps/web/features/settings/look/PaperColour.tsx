'use client';
import { useColourCheck, useFileBytes } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { MAIN_COLOURS, type MainColourName } from '@raylinea/theme';
import { ColourChoice, ColourField, type ColourOption, TextAct } from '@raylinea/ui';
import { useEffect, useState } from 'react';
import { logoColours } from './logo-colour';

const NAMES = Object.keys(MAIN_COLOURS) as MainColourName[];

/** The same on a dark screen: it is a colour for paper. */
const onPaper = (colour: string) => ({ value: colour, light: colour, dark: colour });

interface PaperColourProps {
  /** As typed: empty for none. */
  readonly value: string;
  readonly onChange: (colour: string) => void;
  readonly logoFileId: string | null;
  readonly isResting: boolean;
}

/** The colour of the papers: the logo's own first, a few that print well, or any by its code. */
export function PaperColour({ value, onChange, logoFileId, isResting }: PaperColourProps) {
  const t = useT();
  const check = useColourCheck();
  // The strongest colour of a logo is often too pale for a line on paper: the next one that prints is its own too.
  const own = useLogoColours(logoFileId).find((each) => check(each) === null);
  const wrong = value === '' ? null : check(value);
  const options: readonly ColourOption[] = [
    ...(own === undefined ? [] : [{ ...onPaper(own), label: t('settings.colourOfLogo') }]),
    ...NAMES.map((name) => ({
      ...onPaper(MAIN_COLOURS[name].light['action-primary'].toUpperCase()),
      label: t(`me.colourName.${name}`),
    })),
  ];
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <ColourField
        label={t('field.colour')}
        value={value}
        onChange={(next) => onChange(next.trim())}
        choose={t('settings.colourChoose')}
        helper={wrong === 'pale' ? t('settings.colourPale') : t('settings.colourWhat')}
        error={wrong === 'unread' && isResting ? t('settings.colourUnread') : undefined}
      />
      <ColourChoice
        label={t('settings.colourReady')}
        options={options}
        value={value.toUpperCase()}
        onChange={onChange}
      />
      {value === '' ? null : (
        <span className="text-sm">
          <TextAct onPress={() => onChange('')}>{t('settings.colourNone')}</TextAct>
        </span>
      )}
    </div>
  );
}

const NONE: readonly string[] = [];

function useLogoColours(logoFileId: string | null): readonly string[] {
  const read = useFileBytes(logoFileId);
  const picture = read.kind === 'ready' ? read.value : null;
  const [found, setFound] = useState<{ picture: Blob; colours: readonly string[] } | null>(null);
  useEffect(() => {
    if (picture === null) return;
    let isHere = true;
    void logoColours(picture).then((colours) => {
      if (isHere) setFound({ picture, colours });
    });
    return () => {
      isHere = false;
    };
  }, [picture]);
  return found !== null && found.picture === picture ? found.colours : NONE;
}
