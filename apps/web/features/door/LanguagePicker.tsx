'use client';
import { LANGUAGES, LIVE_LANGUAGES } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Button, Menu, ShellGlyph, useToast } from '@raylinea/ui';
import { useRefusal } from '../shared';

/** Every language by its own name, so a person finds theirs on a page they cannot read. */
export function LanguagePicker() {
  const { language, setLanguage, t } = useReader();
  const say = useRefusal();
  const toast = useToast();
  return (
    <Menu
      label={t('door.language')}
      align="start"
      selection="single"
      items={LIVE_LANGUAGES.map((code) => ({
        key: code,
        name: LANGUAGES[code].name,
        selected: code === language,
        onSelect: () => {
          setLanguage(code).catch((error: unknown) =>
            toast.say({ tone: 'danger', title: say(error) }),
          );
        },
      }))}
      trigger={(opener) => (
        <Button
          variant="ghost"
          size="sm"
          icon={<ShellGlyph name="globe" size="sm" tone="current" />}
          spokenName={t('door.languageNow', { language: LANGUAGES[language].name })}
          opener={opener}
        >
          {t('door.languageShown', { language: LANGUAGES[language].name })}
        </Button>
      )}
    />
  );
}
