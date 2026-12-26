'use client';

import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import type { Messages } from '../../i18n/validate';
import { ChoiceGroup } from '../_ui/choice-group';

const themes = ['system', 'light', 'dark'] as const;
const never = () => () => {};

/** The theme is known only in the browser, so no choice is marked before that. */
export function Appearance({ words }: { words: Messages['Appearance'] }) {
  const { theme, setTheme } = useTheme();
  const here = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return (
    <ChoiceGroup
      label={words.label}
      value={here ? themes.find((name) => name === theme) : undefined}
      choices={themes.map((name) => ({ value: name, label: words[name] }))}
      onChoose={setTheme}
    />
  );
}
