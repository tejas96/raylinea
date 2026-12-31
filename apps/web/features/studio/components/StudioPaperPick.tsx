'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { useRef } from 'react';
import { radioWalk } from '../hooks/radio-walk';
import { Working } from './StudioSteelTile';

/** Who a paper is for: one of them is always picked. */
export function PaperReaders<Reader extends string>({
  label,
  readers,
  now,
  onPick,
}: {
  label: TranslatedText;
  readers: readonly {
    readonly reader: Reader;
    readonly name: TranslatedText;
    readonly glyph: ShellGlyphName;
  }[];
  now: Reader;
  onPick: (reader: Reader) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const walk = radioWalk(
    row,
    readers.map(
      ({ reader }) =>
        () =>
          onPick(reader),
    ),
  );
  return (
    <div ref={row} className="hg-bom-readers" role="radiogroup" aria-label={label}>
      {readers.map(({ reader, name, glyph }, at) => (
        <Pressable
          key={reader}
          className="hg-bom-reader"
          accessibilityRole="radio"
          accessibilityState={{ checked: reader === now }}
          focusGroup={{ tabbable: reader === now, onKey: walk(at) }}
          onPress={() => onPick(reader)}
        >
          <ShellGlyph name={glyph} size="md" tone="current" />
          {name}
        </Pressable>
      ))}
    </div>
  );
}

/** The paper itself, a press away: as it is printed. */
export function PaperLookRow({
  name,
  said,
  off,
  making,
  onLook,
}: {
  name: TranslatedText;
  said: TranslatedText;
  off: boolean;
  /** It is made after the press. */
  making: boolean;
  onLook: () => void;
}) {
  return (
    <Pressable className="hg-bom-paper-row" disabled={off} onPress={onLook}>
      <ShellGlyph name="document" size="md" tone="secondary" />
      <span>
        <b>{name}</b>
        <small>{said}</small>
      </span>
      {making ? <Working now /> : <ShellGlyph name="chevron-right" size="sm" tone="secondary" />}
    </Pressable>
  );
}
