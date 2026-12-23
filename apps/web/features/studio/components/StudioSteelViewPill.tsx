'use client';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';

/**
 * The foot of a view of the steel: one pill, full width on a phone,
 * with what the view shows, its own acts, and *× Back*, the one word a view leaves by.
 */
export function SteelViewPill({
  part,
  title = null,
  line = null,
  acts = null,
  words,
  onBack,
  footRef,
}: {
  part: string;
  /** What the view shows; none where its words stand elsewhere (the walk's at the top). */
  title?: ReactNode;
  line?: ReactNode;
  /** The view's own acts, before *Back*. */
  acts?: ReactNode;
  words: StudioCanvasWords;
  onBack: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-pill"
      data-part={part}
      aria-label={typeof title === 'string' ? title : undefined}
    >
      {title === null ? null : (
        <span className="hg-steel-pill-said">
          <span className="hg-steel-pill-title">{title}</span>
          {line === null ? null : <span className="hg-steel-pill-line">{line}</span>}
        </span>
      )}
      <span className="hg-steel-pill-acts">
        <Button
          variant="secondary"
          size="md"
          icon={<ShellGlyph name="close" size="sm" tone="current" />}
          onClick={onBack}
        >
          {words.back}
        </Button>
        {acts}
      </span>
    </section>
  );
}

/**
 * Show the customer: a look, not a link. Every kilo, price and button of the step
 * hides until *× Back*, nothing is saved, and the design says it is a draft until an engineer signs —
 * the sign-off is the Result step's, so here it is always a draft.
 */
export function StudioSteelCustomer({
  words,
  onBack,
  footRef,
}: {
  words: StudioCanvasWords;
  onBack: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const own = words.steel.views.customer;
  return (
    <SteelViewPill
      part="steel-customer"
      title={own.title}
      line={own.draft}
      {...{ words, onBack, footRef }}
    />
  );
}
