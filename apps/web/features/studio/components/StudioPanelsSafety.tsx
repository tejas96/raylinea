'use client';
import type {
  LengthOnSlider,
  PanelsMoves,
  SafetyDrawView,
  SafetyItemView,
  SafetyMoves,
  SafetyView,
} from '@raylinea/data/react';
import { sliderLengthTyped } from '@raylinea/data/react';
import { type MeasurementSystem, SAFETY_KINDS, type SafetyKind } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import {
  Button,
  IconButton,
  Pressable,
  ShellGlyph,
  type ShellGlyphName,
  useFormat,
} from '@raylinea/ui';
import { type ReactNode, type Ref, useId } from 'react';
import { StudioArtTile } from './StudioArtTile';
import { type NumberEntryPick, StudioNumberLine } from './StudioNumberLine';
import { StudioPanelHead } from './StudioPanelHead';
import { StudioPanelsNote } from './StudioPanelsNote';

interface SafetyFacts {
  readonly safetyMoves: SafetyMoves;
  readonly moves: PanelsMoves;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
  readonly entry: NumberEntryPick;
  readonly phone: boolean;
  readonly footRef: Ref<HTMLElement> | null;
}

/** Each as a small drawing of itself, in the text's own colour. */
const ART: Readonly<Record<SafetyKind | 'walkway' | 'edge', ReactNode>> = {
  walkway: (
    <>
      <path d="M10 30 54 18" strokeWidth="8" opacity=".35" />
      <path d="M10 34 54 22M10 26l44-12" />
    </>
  ),
  rail: <path d="M8 12h48M8 22h48M12 10v22M26 10v22M40 10v22M54 10v22" />,
  lifeline: (
    <>
      <path d="M10 14q22 12 44 0" />
      <path d="M10 10v22M54 10v22" />
    </>
  ),
  rod: (
    <>
      <path d="M32 34V14M26 34h12" />
      <path d="m34 4-4 6h5l-4 6" />
    </>
  ),
  area: (
    <>
      <path d="M12 8h40v24H12z" strokeDasharray="4 3" />
      <path d="m26 14 12 12M38 14 26 26" />
    </>
  ),
  edge: (
    <>
      <path d="M8 5h48v30H8z" />
      <path d="M14 11h36v18H14z" strokeDasharray="4 3" className="hg-panels-safety-gap" />
    </>
  ),
};

/** A length on its slider, in metres or feet. */
function LengthLine({
  name,
  length,
  facts: { units, entry, words },
  onSlide,
  onKeep,
  onSet,
}: {
  name: StudioCanvasWords['panel']['safetyHeight'];
  length: LengthOnSlider;
  facts: Pick<SafetyFacts, 'units' | 'entry' | 'words'>;
  onSlide: (metres: number) => void;
  onKeep: () => void;
  onSet: (metres: number) => void;
}) {
  const format = useFormat();
  return (
    <StudioNumberLine
      name={name}
      text={(metres) => format.roofLength(metres, units, false)}
      slide={length}
      typed={sliderLengthTyped(length, units)}
      {...{ entry, words, onSlide, onKeep, onSet }}
    />
  );
}

/**
 * Safety and free space: the walkway with its width, its green floor on the roof,
 * and a picture for each thing a person puts on. The edge gap is the Roof step's: its picture leads there.
 */
export function StudioPanelsSafety({ safety, ...facts }: SafetyFacts & { safety: SafetyView }) {
  const { safetyMoves, moves, words, units, footRef } = facts;
  const format = useFormat();
  const { panel } = words;
  const { edgeGap, counts } = safety;
  const title = useId();
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="safety"
      data-side-room={footRef === null ? '' : undefined}
      aria-labelledby={title}
    >
      <StudioPanelHead
        id={title}
        title={panel.safety}
        closeLabel={words.closeCard}
        onClose={moves.close}
      />
      <div className="hg-studio-object-grid">
        <StudioArtTile name={panel.walkway} on onPress={moves.openWay}>
          {ART.walkway}
        </StudioArtTile>
        {SAFETY_KINDS.map((kind) => (
          <StudioArtTile
            key={kind}
            name={panel.safetyName(kind)}
            count={counts[kind]}
            onPress={() => safetyMoves.drawSafety(kind)}
          >
            {ART[kind]}
          </StudioArtTile>
        ))}
        {edgeGap === null ? null : (
          <StudioArtTile
            name={panel.edgeGap(format.roofLength(edgeGap.metres, units, false))}
            onPress={() => moves.changeAt({ roof: edgeGap.roof, number: 'setback' })}
          >
            {ART.edge}
          </StudioArtTile>
        )}
      </div>
      <LengthLine
        name={panel.walkwayWidth}
        length={safety.way}
        facts={facts}
        onSlide={safetyMoves.slideWay}
        onKeep={safetyMoves.keepWay}
        onSet={safetyMoves.setWay}
      />
      <span className="hg-panels-line">{panel.walkwayGreen}</span>
      {/* It keeps its room while it has nothing to say: the slider stays under the finger. */}
      <span className="hg-panels-said-line" data-says={safety.newRowsOnly} aria-live="polite">
        <span className="hg-panels-line">{panel.walkwayNewRows}</span>
        <Pressable className="hg-panels-link" onPress={moves.changeLayout}>
          {panel.walkwayLayout}
        </Pressable>
      </span>
    </section>
  );
}

const GLYPH: Readonly<Record<SafetyKind, ShellGlyphName>> = {
  rail: 'shield',
  lifeline: 'link',
  rod: 'bolt',
  area: 'minus-circle',
};

/** The roof waits for one of them: one line, so the whole roof is there to draw on. */
export function StudioPanelsDraw({ draw, ...facts }: SafetyFacts & { draw: SafetyDrawView }) {
  const { safetyMoves, moves, words, phone, footRef } = facts;
  const { panel } = words;
  const { what, open, onWall, count } = draw;
  const rail = what === 'rail';
  const asks = rail && open === 0 ? panel.railNone : panel.safetyAsk(what, phone);
  return (
    <StudioPanelsNote
      title={panel.safetyName(what)}
      glyph={GLYPH[what]}
      line={onWall ? panel.railWall : asks}
      under={count === 0 ? null : panel.safetyStanding(count)}
      act={
        <>
          {rail && open > 0 ? (
            <Button variant="secondary" size="md" onClick={() => safetyMoves.railAll()}>
              {panel.railAll}
            </Button>
          ) : null}
          <Button variant="primary" size="md" onClick={moves.close}>
            {panel.safetyDone}
          </Button>
        </>
      }
      close={words.closeCard}
      onClose={moves.close}
      footRef={footRef}
    />
  );
}

/** One of them picked: what it is, how high it stands on its slider, and Delete. */
export function StudioPanelsItem({ item, ...facts }: SafetyFacts & { item: SafetyItemView }) {
  const { safetyMoves, moves, words, units, footRef } = facts;
  const format = useFormat();
  const { panel } = words;
  const { height, metres, areaM2, overM } = item;
  const lower = overM !== null && overM < 0;
  const said =
    metres !== null
      ? panel.safetyLong(format.roofLength(metres, units, false))
      : areaM2 !== null
        ? format.area(areaM2, units)
        : overM !== null
          ? words.steel.rows.act.rodOver(format.steelLength(Math.abs(overM), units), lower)
          : null;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="item"
      aria-label={panel.safetyName(item.item.kind)}
    >
      <div className="hg-panels-head">
        <span className="hg-panels-names">
          <span className="hg-panels-title">{panel.safetyName(item.item.kind)}</span>
          {said === null ? null : (
            <span className="hg-panels-line" data-warn={lower}>
              {said}
            </span>
          )}
        </span>
        <IconButton label={panel.safetyDelete} variant="ghost" onClick={safetyMoves.removeItem}>
          <ShellGlyph name="trash" size="md" />
        </IconButton>
        <IconButton label={words.closeCard} variant="ghost" onClick={moves.close}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      {height === null ? null : (
        <LengthLine
          name={panel.safetyHeight}
          length={height}
          facts={facts}
          onSlide={safetyMoves.slideHeight}
          onKeep={safetyMoves.keepHeight}
          onSet={safetyMoves.setHeight}
        />
      )}
    </section>
  );
}
