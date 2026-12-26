'use client';
import type { SteelCardView, SteelRoofMoves } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, useFormat } from '@raylinea/ui';

/** The question that comes first (`R02`, `R03`, `R05`, `R06`, `R12`): a press opens its sheet. */
export function AskRow({
  card,
  roofs,
  words,
  units,
}: {
  card: SteelCardView;
  roofs: SteelRoofMoves;
  words: StudioCanvasWords;
  units: MeasurementSystem;
}) {
  const format = useFormat();
  const first = card.first;
  if (first === null) return null;
  const said = words.steel.roofs;
  const start = first.start === null ? null : format.steelLength(first.start, units);
  const blocks = card.lines.find((line) => line.key === first.line)?.blocked ?? false;
  const title =
    first.ask === 'purlins' && start !== null && !first.waits
      ? said.purlinsTaken(start)
      : said.ask(first.ask);
  const picked = card.lines.find((line) => line.key === first.line)?.picked;
  const open = () => {
    if (first.ask === 'maker') roofs.openMaker(picked === 'in_roof' ? 'in_roof' : 'cable');
    else roofs.openAsk(first.line, first.ask);
  };
  return (
    <Pressable className="hg-steel-notes-row hg-steel-asks" onPress={open}>
      <ShellGlyph name="alert-triangle" size="md" tone="current" />
      <span className="hg-steel-notes-said">
        <b>{title}</b>
        <span>
          {said.askSaid({
            waits: first.waits,
            blocks,
            start: first.ask === 'purlins' ? null : start,
          })}
        </span>
      </span>
      <ShellGlyph name="chevron-right" size="md" tone="current" />
    </Pressable>
  );
}
