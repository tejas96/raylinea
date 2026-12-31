'use client';
import type { MoreRoomTile, MoreRoomView } from '@raylinea/data/react';
import { Button, IconButton, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { useRef } from 'react';
import { usePickedInView } from '../hooks/use-picked-in-view';
import type { CardFacts } from './panels-card-facts';
import { StudioPanelsPlan } from './StudioPanelsPlan';
import { CardLine } from './StudioPanelsSaid';

interface MoreFacts extends CardFacts {
  readonly more: MoreRoomView;
}

/** One way to make more room: its picture, what it gives and what it takes. */
function MoreTile({ tile, facts }: { tile: MoreRoomTile; facts: MoreFacts }) {
  const { card, moves, words, phone, units } = facts;
  const { panel } = words;
  const format = useFormat();
  const { photoSpareM, shadeLimitPercent } = format.pack.panels;
  return (
    <Pressable
      className="hg-panels-tile"
      accessibilityRole="radio"
      accessibilityState={{ checked: tile.picked }}
      focusGroup={{ tabbable: tile.picked, onKey: () => false }}
      onPress={() => moves.pickMore(tile.key)}
    >
      <StudioPanelsPlan plan={card.plan} panels={tile.panels} pale={tile.others} />
      <span className="hg-panels-tick" data-on={tile.picked}>
        {tile.picked ? <ShellGlyph name="check" size="sm" tone="current" /> : null}
      </span>
      <span className="hg-panels-tile-name">{panel.moreName(tile.key, tile.tanks, phone)}</span>
      <span className="hg-panels-tile-line" data-gains="true">
        <b>{panel.moreAdds(tile.key, tile.adds)}</b>
        {tile.sameFrame ? <span>{panel.moreFree}</span> : null}
      </span>
      <span className="hg-panels-tile-why">
        {panel.moreWhy(tile.key, {
          gap: format.roofLength(photoSpareM, units, false),
          from: tile.sunPercent,
          to: shadeLimitPercent,
        })}
      </span>
    </Pressable>
  );
}

/**
 * *Make more room?* — past the end of the slider, each way to fit more panels as a
 * picture of the person's own roof, with what it gives. Its yes places exactly what its picture shows;
 * measuring the roof places nothing, it opens the side to measure.
 */
export function StudioPanelsMore(facts: MoreFacts) {
  const { more, moves, words } = facts;
  const { panel } = words;
  const row = useRef<HTMLDivElement>(null);
  usePickedInView(row, more.tiles.find(({ picked }) => picked)?.key ?? null);
  return (
    <>
      <div className="hg-panels-head">
        <span className="hg-panels-names">
          <span className="hg-panels-title" tabIndex={-1}>
            {panel.moreTitle}
          </span>
          <span className="hg-panels-line">{panel.moreNow(more.now)}</span>
        </span>
        <IconButton label={panel.backToCard} variant="ghost" onClick={() => moves.showMore(false)}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      <div
        ref={row}
        className="hg-panels-tiles"
        role="radiogroup"
        aria-label={panel.moreTitle}
        data-count={more.tiles.length}
      >
        {more.tiles.map((tile) => (
          <MoreTile key={tile.key} tile={tile} facts={facts} />
        ))}
      </div>
    </>
  );
}

/** What the picked way makes, the one line that must be known first, and its yes. */
export function MoreFoot({
  lines,
  ...facts
}: MoreFacts & {
  /** Every line stands over it already. */
  lines: boolean;
}) {
  const { card, more, moves, words, phone, units } = facts;
  const format = useFormat();
  const { panel } = words;
  const { key, count, kwp, kwh } = more.picked;
  const energy = kwh === null ? null : panel.energy(format.number(kwh), false);
  const line = lines ? null : <CardLine {...{ card, moves, words: panel, phone, units }} />;
  const makes = (
    <span className="hg-panels-more-makes" aria-live="polite">
      <b>{panel.moreSize(count, format.number(kwp))}</b>
      {energy === null || phone ? null : <span>{energy}</span>}
    </span>
  );
  return (
    <>
      {phone ? line : null}
      <div className="hg-panels-foot">
        {phone ? (
          makes
        ) : (
          <span className="hg-panels-said">
            {makes}
            {line}
          </span>
        )}
        <span className="hg-panels-acts">
          {key === 'measure' ? (
            <Button variant="primary" size="md" onClick={moves.measureRoof}>
              {panel.measureRoof}
            </Button>
          ) : (
            <Button variant="primary" size="md" onClick={moves.place}>
              {panel.place(count)}
            </Button>
          )}
        </span>
      </div>
    </>
  );
}
