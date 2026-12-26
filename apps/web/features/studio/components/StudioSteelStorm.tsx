'use client';
import type { SteelStormSaid } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, type ShellGlyphName } from '@raylinea/ui';

/** What a person can do about a storm fact that is not in. */
interface StormAct {
  readonly glyph: ShellGlyphName;
  readonly word: StudioCanvasWords['steel']['retry'];
  readonly press: () => void;
}

/**
 * A storm not read is asked again; a site with no district is given one in Site details. `null` where
 * only waiting or an engineer helps, or for a reader who may not change the site.
 */
export function stormActOf(
  storm: SteelStormSaid | null,
  { onAgain, onSite }: { onAgain: () => void; onSite: (() => void) | null },
  words: StudioCanvasWords,
): StormAct | null {
  if (storm?.kind === 'failed') {
    return { glyph: 'cloud-off', word: words.steel.retry, press: onAgain };
  }
  return storm?.kind === 'unknown' && storm.fact === 'district' && onSite !== null
    ? { glyph: 'pin', word: words.weather.storm.toSite, press: onSite }
    : null;
}

/**
 * Why block feet start plain while a storm fact is not in: still read, not read, or not known once the
 * weather is in — then which fact, and the source that would hold it — with what to do about it beside
 * it. The card, the notes and the feet's sheet say it alike.
 */
export function StormSaid({
  storm,
  act,
  words,
}: {
  storm: SteelStormSaid;
  act: StormAct | null;
  words: StudioCanvasWords['steel'];
}) {
  const unknown = storm.kind === 'unknown';
  return (
    <>
      <span className="hg-steel-notes-said">
        <span>
          {unknown
            ? words.card.stormUnknown(storm.fact)
            : words.card.storm(storm.kind === 'failed')}
        </span>
        {unknown && storm.source !== null ? <small>{storm.source}</small> : null}
      </span>
      {act === null ? null : (
        <Button variant="ghost" size="sm" onClick={act.press}>
          {act.word}
        </Button>
      )}
    </>
  );
}
