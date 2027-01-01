'use client';
import { useLookOnly } from '@raylinea/data/react';
import { studioDoorWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Banner } from '@raylinea/ui';
import type { ReactNode } from 'react';
import './frame.css';

/**
 * A settings page for a person who may read it and not change it: a viewer, or anybody of a paused
 * company. The line over the page says why; each screen rests its own controls.
 * `focus`: the page has the whole window and scrolls inside it, so it gives the line its room.
 */
export function LookOnly({ focus = false, children }: { focus?: boolean; children: ReactNode }) {
  const words = studioDoorWords(useTranslate());
  const why = useLookOnly();
  if (why === null) return children;
  return (
    <div className="sw-looks" data-focus={focus || undefined}>
      <div className="sw-look-only">
        <Banner kind="info">{why === 'paused' ? words.paused : words.lookOnly}</Banner>
      </div>
      {children}
    </div>
  );
}
