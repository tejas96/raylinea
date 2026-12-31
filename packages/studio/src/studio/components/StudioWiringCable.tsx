'use client';
import type { CableCardView, CableSizeView } from '@raylinea/data/react';
import { IconButton, Pressable, ShellGlyph } from '@raylinea/ui';
import { useRef } from 'react';
import { radioWalk } from '../hooks/radio-walk';
import { DoneButton, WiringCard, type WiringFacts } from './StudioWiringCard';
import { StringDot, WiringNote } from './StudioWiringParts';

/** The copper's radius in the picture, and the sheath round it. */
const COPPER = { least: 4, grows: 2.6, most: 17, sheath: 5 } as const;

/** A cable cut across, true to its size beside the others: copper in its red sheath. */
function CableArt({ mm2 }: { mm2: number }) {
  const copper = Math.min(COPPER.most, COPPER.least + Math.sqrt(mm2) * COPPER.grows);
  return (
    <svg className="hg-cable-art" viewBox="0 0 48 48" aria-hidden="true">
      <circle className="hg-cable-sheath" cx="24" cy="24" r={copper + COPPER.sheath} />
      <circle className="hg-cable-copper" cx="24" cy="24" r={copper} />
    </svg>
  );
}

/** One size there is in the shop, with what is lost on it; one that cannot carry the current is dim, and says so. */
function Size({
  size,
  facts,
  tabbable,
  onKey,
}: {
  size: CableSizeView;
  facts: WiringFacts;
  tabbable: boolean;
  onKey: (key: string) => boolean;
}) {
  const { studio, words, say } = facts;
  const { moves, editable } = studio.wiring;
  const said = words.wiring.place.cable;
  const cannot = size.state === 'cannot';
  return (
    <Pressable
      className={`hg-wiring-size${size.state === 'loses' ? ' hg-wiring-tone-amber' : ''}`}
      accessibilityRole="radio"
      accessibilityState={{ checked: size.picked, disabled: cannot || !editable }}
      disabled={cannot || !editable}
      focusGroup={{ tabbable, onKey }}
      onPress={() => moves.cableSize(size.mm2)}
    >
      <CableArt mm2={size.mm2} />
      <span className="hg-wiring-said">
        <b>{say.mm2(size.mm2)}</b>
        <small>{cannot ? said.cannot : said.lost(say.percent(size.lossPercent))}</small>
      </span>
    </Pressable>
  );
}

/**
 * One cable (`A5`): its metres, the sizes there are with their loss, and how to bend it. ‹ and › go to the
 * cable of the next string.
 */
export function StudioWiringCable({ facts, view }: { facts: WiringFacts; view: CableCardView }) {
  const { studio, words, say } = facts;
  const { moves, editable } = studio.wiring;
  const said = words.wiring.place.cable;
  const { string, where, to, metres, lossPercent, askPort, sizes, bent, sized, of } = view;
  const title = said.title(metres === null ? null : say.metres(metres));
  const lost = lossPercent === null ? null : say.percent(lossPercent);
  const way = to === null ? null : said.to(to, lost, say);
  const row = useRef<HTMLDivElement>(null);
  const walk = radioWalk(
    row,
    sizes.map(({ mm2, state }) =>
      editable && state !== 'cannot' ? () => moves.cableSize(mm2) : null,
    ),
  );
  const stop = sizes.find(({ picked }) => picked)?.mm2 ?? sizes[0]?.mm2;
  return (
    <WiringCard
      facts={facts}
      part="cable"
      lead={string === null ? null : <StringDot nth={string.nth} size="lg" />}
      title={title}
      sub={where === null ? way : words.wiring.string.where(where.box, where.input)}
      busy={metres === null}
      onClose={moves.close}
      foot={{
        tools:
          of > 1 ? (
            <>
              <IconButton label={said.last} onClick={() => moves.cableNext(-1)}>
                <ShellGlyph name="chevron-left" size="md" />
              </IconButton>
              <IconButton label={said.next} onClick={() => moves.cableNext(1)}>
                <ShellGlyph name="chevron-right" size="md" />
              </IconButton>
            </>
          ) : null,
        hint: editable ? (bent ? said.bent : said.bend) : null,
        act: <DoneButton facts={facts} />,
      }}
    >
      {askPort === null ? null : (
        <WiringNote tone="amber" title={words.wiring.checks.port(askPort, say)} line={null} />
      )}
      {sizes.length === 0 ? null : (
        <div
          ref={row}
          className="hg-wiring-sizes"
          role="radiogroup"
          aria-label={title}
          data-count={sizes.length}
        >
          {sizes.map((size, i) => (
            <Size
              key={size.mm2}
              {...{ size, facts }}
              tabbable={size.mm2 === stop}
              onKey={walk(i)}
            />
          ))}
        </div>
      )}
      {editable && (bent || sized) ? (
        <Pressable
          className="hg-wiring-back"
          onPress={() => (bent ? moves.cableBend([]) : moves.cableSize(null))}
        >
          <ShellGlyph name="retry" size="sm" tone="current" />
          <span>{words.wiring.place.back}</span>
        </Pressable>
      ) : null}
    </WiringCard>
  );
}
