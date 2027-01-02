'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { useReader } from '@raylinea/i18n/react';
import { Select } from '@raylinea/ui';
import { useMemo } from 'react';

interface LanguagesProps {
  readonly label: TranslatedText;
  readonly placeholder?: TranslatedText;
  readonly value: string | null;
  readonly onChange: (language: string) => void;
}

/** A language by its name in the reader's own. */
export function useLanguageName(): (code: string) => string {
  const { language } = useReader();
  return useMemo(() => {
    const names = new Intl.DisplayNames(language, { type: 'language' });
    return (code: string) => names.of(code) ?? code;
  }, [language]);
}

/** The languages in which the product can write to a customer. */
export function Languages({ label, placeholder, value, onChange }: LanguagesProps) {
  const { languages } = useReader();
  const nameOf = useLanguageName();
  return (
    <Select
      label={label}
      placeholder={placeholder}
      value={value ?? undefined}
      onChange={onChange}
      options={languages.map((each) => ({ value: each, label: nameOf(each) }))}
    />
  );
}
