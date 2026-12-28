'use client';
import type { SignsSaid } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { Working } from './StudioSteelTile';

type Read = Exclude<SignsSaid, { readonly kind: 'coming' }>;

const LOOK: Readonly<
  Record<Read['kind'], { readonly glyph: ShellGlyphName; readonly tone: string }>
> = {
  unread: { glyph: 'alert-triangle', tone: 'warning' },
  returned: { glyph: 'undo', tone: 'danger' },
  outdated: { glyph: 'alert-triangle', tone: 'warning' },
  unsigned: { glyph: 'pencil', tone: 'warning' },
  signed: { glyph: 'shield-check', tone: 'success' },
};

function lineOf(
  said: Read,
  { line, unread }: StudioCanvasWords['approval'],
  maySend: boolean,
): string {
  switch (said.kind) {
    case 'unread':
      return unread;
    case 'returned':
      return line.returned(said.line.by.name, said.line.note ?? '');
    case 'outdated':
      return line.old(said.sign, said.version, said.changes);
    case 'unsigned':
      return line.unsigned(said.signed, said.left, maySend);
    case 'signed':
      return line.signed(said.signs, said.version);
  }
}

/** The one line of the first screen about the signs; a press opens them. */
export function ResultSignsLine({
  said,
  words: { approval },
  maySend,
  onOpen,
}: {
  said: SignsSaid;
  words: StudioCanvasWords;
  /** The person may send a proposal, which no sign holds up. */
  maySend: boolean;
  onOpen: () => void;
}) {
  if (said.kind === 'coming') {
    return (
      <span className="hg-result-note" data-tone="info" role="status">
        <Working now />
        <span className="hg-result-note-said">{approval.line.coming}</span>
      </span>
    );
  }
  const { glyph, tone } = LOOK[said.kind];
  return (
    <span className="hg-result-note" data-tone={tone}>
      <Pressable className="hg-result-note-go" onPress={onOpen}>
        <ShellGlyph name={glyph} size="md" tone="current" />
        <span className="hg-result-note-said">{lineOf(said, approval, maySend)}</span>
        <ShellGlyph name="chevron-right" size="sm" tone="current" />
      </Pressable>
    </span>
  );
}
