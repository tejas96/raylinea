'use client';
import { useLookOnly } from '@raylinea/data/react';
import { studioDoorWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Banner } from '@raylinea/ui';
import type { ReactNode } from 'react';
import './frame.css';

/**
 * The catalog for a person who may read it and not change it: a viewer, or anybody of a paused
 * company. The line over the page says why; the screen rests its own controls.
 */
export function LookOnly({ children }: { children: ReactNode }) {
  const words = studioDoorWords(useTranslate());
  const why = useLookOnly();
  if (why === null) return children;
  return (
    <>
      <div className="sw-look-only">
        <Banner kind="info">{why === 'paused' ? words.paused : words.lookOnly}</Banner>
      </div>
      {children}
    </>
  );
}
