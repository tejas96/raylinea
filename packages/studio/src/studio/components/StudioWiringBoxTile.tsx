'use client';
import type { BoxTile } from '@raylinea/data/react';
import type { WiringFault } from '@raylinea/domain';
import { Pressable } from '@raylinea/ui';
import type { WiringFacts } from './StudioWiringCard';
import { InverterArt, StringDot } from './StudioWiringParts';

/** Past this many strings a picture says only how many panels it has. */
const DOTS_MOST = 4;

/** The strings on it, by their colours. */
export const StringDots = ({ strings }: Pick<BoxTile, 'strings'>) =>
  strings.length > DOTS_MOST ? null : (
    <span className="hg-wiring-box-dots">
      {strings.map((chip) => (
        <StringDot key={chip.id} nth={chip.nth} size="sm" />
      ))}
    </span>
  );

/** One inverter as a small picture: its number, the colours of its strings, its panels. */
export function BoxPicture({
  tile,
  facts,
  mixed,
  noted,
}: {
  tile: BoxTile;
  facts: WiringFacts;
  mixed: boolean;
  /** What the card's note speaks of: no picture says it again. */
  noted: WiringFault['kind'] | null;
}) {
  const { words, studio, say } = facts;
  const said = words.wiring;
  const { nth, kw, strings, panels, fault, box } = tile;
  const size = kw === null ? null : say.kw(kw);
  const tone = fault === null ? '' : ` hg-wiring-tone-${fault.tone}`;
  const why =
    fault === null || fault.fault.kind === noted ? null : said.box.short(fault.fault.kind);
  return (
    <Pressable
      className={`hg-wiring-box-tile${tone}`}
      accessibilityLabel={said.box.tile(nth, size, panels)}
      {...(why === null ? {} : { accessibilityHint: why })}
      onPress={() => studio.wiring.moves.openBox(box)}
    >
      <span className="hg-wiring-box-nth">{nth}</span>
      <InverterArt />
      <StringDots strings={strings} />
      <b>{said.string.panels(panels)}</b>
      {why === null ? null : <small className="hg-wiring-box-why">{why}</small>}
      {mixed && size !== null ? <small>{size}</small> : null}
    </Pressable>
  );
}
