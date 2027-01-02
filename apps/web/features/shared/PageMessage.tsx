'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { type ShellGlyphName, StatePage } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { PageTitle } from './PageTitle';

interface PageMessageProps {
  readonly glyph: ShellGlyphName;
  readonly title: TranslatedText;
  readonly message: TranslatedText;
  readonly act?: ReactNode;
}

/** In place of a whole page that cannot be shown: what happened, and the one way on. */
export function PageMessage({ glyph, title, message, act }: PageMessageProps) {
  return (
    <>
      <PageTitle of={title} />
      <StatePage glyph={glyph} title={title} message={message} action={act} />
    </>
  );
}
