'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import type { ReactNode } from 'react';

/**
 * A studio panel's title row: its name, and its × in the top-right corner — the one way out of
 * every panel, always in the same place (the studio tools board, round 4). A panel may put one small
 * control at the end of its title, before the ×, and a panel one level in has ‹ back before it.
 */
export function StudioPanelHead({
  id,
  title,
  closeLabel,
  onClose,
  back,
  children,
}: {
  /** The title's id, which names the panel for a screen reader. */
  id: string;
  title: TranslatedText;
  closeLabel: TranslatedText;
  onClose: () => void;
  /** A small control at the end of the title, before the ×: Roofs' metres or feet. */
  children?: ReactNode;
  /** One level in (the + list's type question): ‹ back to where it came from, before the title. */
  back?: { readonly label: TranslatedText; readonly onBack: () => void };
}) {
  return (
    <div className="hg-studio-panel-head" data-back={back !== undefined}>
      {back === undefined ? null : (
        <IconButton label={back.label} variant="ghost" onClick={back.onBack}>
          <ShellGlyph name="chevron-left" size="sm" />
        </IconButton>
      )}
      {/* A panel that opens with nothing to land on hands the focus to its title. */}
      <span id={id} className="hg-studio-panel-title" tabIndex={-1}>
        {title}
      </span>
      {children}
      <IconButton label={closeLabel} variant="ghost" onClick={onClose}>
        <ShellGlyph name="close" size="sm" />
      </IconButton>
    </div>
  );
}
