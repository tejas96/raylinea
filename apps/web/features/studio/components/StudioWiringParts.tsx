'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { StringChip } from '@raylinea/data/react';
import type { FaultTone } from '@raylinea/domain';
import { Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { stringTintStyle } from '../constants';

/** The small parts the Wiring step's cards share (`T-M05-006`): a string's dot, an inverter's picture, a note, a row. */

/** A string's number on its own colour, as its panels and its tag on the roof have it. */
export const StringDot = ({ nth, size = 'md' }: { nth: number; size?: 'sm' | 'md' | 'lg' }) => (
  <span className="hg-string-dot" data-size={size} style={stringTintStyle(nth)} aria-hidden="true">
    {nth}
  </span>
);

/** A string's dot and its panels: "② 15". */
export const StringPill = ({ chip }: { chip: StringChip }) => (
  <span className="hg-string-pill" data-tone={chip.tone}>
    <StringDot nth={chip.nth} />
    <b>{chip.panels}</b>
  </span>
);

/** So many side by side at most: past it the number says it. */
const ARTS_MOST = 3;

/** A small inverter: its panel, and the little case under it. One stands for all. */
const SmallArt = () => (
  <span className="hg-inverter-arts" data-count={1}>
    <svg viewBox="0 0 50 74" className="hg-inverter-art" aria-hidden="true">
      <rect className="hg-inverter-front" x="4" y="2" width="42" height="46" rx="3" />
      <path className="hg-inverter-cells" d="M18 2v46M32 2v46M4 17.3h42M4 32.7h42" />
      <path className="hg-inverter-cables" d="M25 48v6M36 63h8" />
      <rect className="hg-inverter-case" x="14" y="54" width="22" height="18" rx="4" />
      <circle className="hg-inverter-light" cx="30" cy="60" r="1.8" />
    </svg>
  </span>
);

/** An inverter as it looks on a wall: its case, its display and the cables under it. Three stand for more. */
export function InverterArt({ count = 1, small = false }: { count?: number; small?: boolean }) {
  if (small) return <SmallArt />;
  const one = (key: number) => (
    <svg key={key} viewBox="0 0 50 74" className="hg-inverter-art" aria-hidden="true">
      <path className="hg-inverter-cables" d="M12 60v6M19 60v6M26 60v6M33 60v6M39 60v8" />
      <rect className="hg-inverter-case" x="4" y="2" width="42" height="58" rx="6" />
      <rect className="hg-inverter-front" x="9" y="9" width="32" height="30" rx="4" />
      <rect className="hg-inverter-screen" x="15" y="15" width="16" height="2.5" rx="1" />
      <circle className="hg-inverter-light" cx="35" cy="16" r="1.8" />
    </svg>
  );
  const shown = Math.min(count, ARTS_MOST);
  return (
    <span className="hg-inverter-arts" data-count={shown}>
      {Array.from({ length: shown }, (_, i) => one(i))}
    </span>
  );
}

const TONE_GLYPH: Readonly<Record<FaultTone | 'info', ShellGlyphName>> = {
  red: 'alert-triangle',
  amber: 'alert-triangle',
  info: 'info',
};

/** What a card has to say, in two lines; pressed, it opens where a person puts it right. */
export function WiringNote({
  tone,
  glyph,
  title,
  line,
  onPress = null,
}: {
  tone: FaultTone | 'info';
  glyph?: ShellGlyphName;
  title: TranslatedText;
  line: TranslatedText | null;
  onPress?: (() => void) | null;
}) {
  const said = (
    <>
      <ShellGlyph name={glyph ?? TONE_GLYPH[tone]} size="md" tone="current" />
      <span className="hg-wiring-said">
        <b>{title}</b>
        {line === null ? null : <small>{line}</small>}
      </span>
      {onPress === null ? null : <ShellGlyph name="chevron-right" size="sm" tone="current" />}
    </>
  );
  const className = `hg-wiring-note hg-wiring-tone-${tone}`;
  return onPress === null ? (
    <div className={className} role={tone === 'red' ? 'alert' : 'status'}>
      {said}
    </div>
  ) : (
    <Pressable className={className} onPress={onPress}>
      {said}
    </Pressable>
  );
}

/** A row of a list: what leads it, its two lines, and what stands at its end. */
export function WiringRow({
  lead,
  title,
  line,
  end = null,
  tone = null,
  off = false,
  onPress = null,
}: {
  lead: ReactNode;
  title: TranslatedText;
  line: TranslatedText | null;
  end?: ReactNode;
  tone?: FaultTone | null;
  /** It cannot be picked: its line says why. */
  off?: boolean;
  onPress?: (() => void) | null;
}) {
  const body = (
    <>
      {lead}
      <span className="hg-wiring-said">
        <b>{title}</b>
        {line === null ? null : <small>{line}</small>}
      </span>
      {end}
    </>
  );
  const toned = tone === null ? '' : ` hg-wiring-tone-${tone}`;
  const className = `hg-wiring-row${off ? ' hg-wiring-row-off' : ''}${toned}`;
  return (
    <li>
      {onPress === null ? (
        <div className={className}>{body}</div>
      ) : (
        <Pressable className={className} onPress={onPress}>
          {body}
        </Pressable>
      )}
    </li>
  );
}

/** An act at the start of a card's foot: its glyph over its word. */
export function WiringAct({
  glyph,
  label,
  onPress,
}: {
  glyph: ShellGlyphName;
  label: TranslatedText;
  onPress: () => void;
}) {
  return (
    <Pressable className="hg-steel-place" onPress={onPress}>
      <span className="hg-steel-place-glyph">
        <ShellGlyph name={glyph} size="md" tone="current" />
      </span>
      <span>{label}</span>
    </Pressable>
  );
}
