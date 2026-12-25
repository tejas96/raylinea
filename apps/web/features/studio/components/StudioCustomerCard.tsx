'use client';
import type { ResultScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import type { Ref } from 'react';
import { CustomerFigures } from './StudioResultFigures';

/**
 * *Show the customer*, from the Structure and from the Result step: the finished house, its two figures, and
 * that it is a draft until an engineer checks it; of a house with no meter, that not all of the year's
 * power is used. A look, not a link: every tool, fault, kilo and price of the step hides until ×, and
 * nothing is saved.
 */
export function StudioCustomerCard({
  result,
  words,
  footRef,
}: {
  result: ResultScreen;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const { customer, note } = words.result;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-customer"
      data-part="customer"
      aria-label={customer.title}
    >
      <CustomerFigures size={result.size} words={words.result} />
      <p className="hg-customer-draft">
        {result.noMeter ? `${note.noMeter} ` : null}
        {customer.draft}
      </p>
      <IconButton label={words.closeCard} onClick={result.customer.close}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </section>
  );
}
