'use client';
import type { PanelCard, PanelPicker } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { StudioPanelArt } from './StudioPanelArt';

/** The height the longest panel of the shelf is drawn at, in CSS pixels. */
const ART_PX = 84;

/** A panel's own short facts under its watts: its brand, its technology and its price. */
function CardFacts({ card, words }: { card: PanelCard; words: StudioCanvasWords['panel'] }) {
  const format = useFormat();
  return (
    <span className="hg-panel-card-facts">
      <span>{card.brand}</span>
      <span>{card.spec.technology === null ? ' ' : words.technology(card.spec.technology)}</span>
      {card.price === null ? null : (
        <span className="hg-panel-figure">{format.money(card.price.amount)}</span>
      )}
    </span>
  );
}

/**
 * The marks on a panel's card: those it carries; the one this customer's incentive asks for and it
 * lacks, said as what it is; and whether it can be bought now. A mark the whole catalog lacks is said
 * once over the shelf, never on each card.
 */
function CardMarks({
  card,
  picker,
  words,
}: {
  card: PanelCard;
  picker: PanelPicker;
  words: StudioCanvasWords['panel'];
}) {
  const { asked, marks } = picker;
  const lacks = marks.filter(
    ({ scheme, count }) =>
      asked.includes(scheme) && (count ?? 0) > 0 && !card.marks.includes(scheme),
  );
  return (
    <span className="hg-panel-card-marks">
      {card.marks.map((mark) => (
        <span key={mark} className="hg-panel-mark">
          {mark}
        </span>
      ))}
      {lacks.map(({ scheme }) => (
        <span key={scheme} className="hg-panel-mark" data-tone="warn">
          {words.noMark(scheme, scheme === picker.first)}
        </span>
      ))}
      {card.stock === null ? null : (
        <span className="hg-panel-mark" data-tone="warn">
          {words.stock(card.stock)}
        </span>
      )}
    </span>
  );
}

/** How many of this panel fit on the roofs, and the size they make. */
function CardFits({ card, words }: { card: PanelCard; words: StudioCanvasWords['panel'] }) {
  const format = useFormat();
  if (card.counting) {
    return (
      <span className="hg-panel-card-fits" role="status" aria-label={words.counting}>
        <span className="hg-panel-bone" />
        <span className="hg-panel-bone" data-short="true" />
      </span>
    );
  }
  if (card.fits === null || card.kwp === null) return null;
  return (
    <span className="hg-panel-card-fits">
      <span className="hg-panel-card-count">{words.fits(card.fits, card.fewer)}</span>
      <span className="hg-panel-figure">{format.withUnit(card.kwp, 'kWp')}</span>
    </span>
  );
}

/**
 * One panel on the shelf: drawn to its true shape, then its watts, who makes it,
 * its marks and how many fit on these roofs. One press picks it; the foot of the picker uses it.
 */
export function StudioPanelCard({
  card,
  picker,
  longestMm,
  tabbable,
  words,
  onPick,
  onKey,
}: {
  card: PanelCard;
  picker: PanelPicker;
  longestMm: number;
  /** The one card of the shelf the Tab key lands on. */
  tabbable: boolean;
  words: StudioCanvasWords['panel'];
  onPick: () => void;
  onKey: (key: string) => boolean;
}) {
  const format = useFormat();
  const picked = picker.picked?.key === card.key;
  const { watt } = card.spec;
  return (
    <Pressable
      className="hg-panel-card"
      accessibilityRole="radio"
      accessibilityState={{ checked: picked }}
      focusGroup={{ tabbable, onKey }}
      onPress={onPick}
    >
      <span className="hg-panel-card-art">
        <StudioPanelArt spec={card.spec} tall={ART_PX} longestMm={longestMm} />
      </span>
      {card.preferred ? (
        <span className="hg-panel-card-star" role="img" aria-label={words.preferred}>
          <ShellGlyph name="star" size="sm" tone="current" />
        </span>
      ) : null}
      <span className="hg-panel-card-watts">
        {watt === null ? card.model : format.withUnit(watt, 'W')}
      </span>
      <CardFacts card={card} words={words} />
      <CardMarks card={card} picker={picker} words={words} />
      <CardFits card={card} words={words} />
    </Pressable>
  );
}
