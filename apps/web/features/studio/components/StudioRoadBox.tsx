'use client';
import type { RoadScreen } from '@raylinea/data/react';
import { ROAD_SIDES, type RoadSide } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import {
  Button,
  IconButton,
  LoadingBars,
  Pressable,
  SegmentedControl,
  ShellGlyph,
} from '@raylinea/ui';
import type { Ref } from 'react';
import type { StreetViewer } from '../hooks/use-street-viewer';
import type { SunSkyShown } from '../hooks/use-sun-sky';
import { StudioRoadEdges } from './StudioRoadEdges';
import { StudioRoadSun } from './StudioRoadSun';

/**
 * N · E · S · W: the sides a street photo sees the house from. A side with none carries the off
 * mark and stays in reach: a press on it says why nothing changed (`onOff`).
 */
export function RoadSides({
  road,
  words,
  short,
  onOff,
}: {
  road: RoadScreen;
  words: StudioCanvasWords;
  /** A phone: a side is its letter. */
  short: boolean;
  /** A side was pressed: `true` when no photo sees it. */
  onOff: (off: boolean) => void;
}) {
  const { photos, side } = road.view;
  if (photos.kind !== 'found' || side === null) return null;
  const pick = (picked: RoadSide) => {
    const off = photos.sides[picked] === null;
    onOff(off);
    if (!off) road.moves.side(picked);
  };
  return (
    <span className="hg-road-sides">
      <SegmentedControl
        ariaLabel={words.roadSeeFrom}
        value={side}
        onChange={(picked) => pick(picked as RoadSide)}
        options={ROAD_SIDES.map((one) => ({
          value: one,
          label: words.roadSide(one, short),
          ...(photos.sides[one] === null ? { glyph: 'minus-circle' as const } : {}),
        }))}
      />
    </span>
  );
}

/** Where the photo would stand, before one does: waiting, none, or failed. */
function Card({
  road,
  words,
  box,
}: {
  road: RoadScreen;
  words: StudioCanvasWords;
  box: 'big' | 'pip' | 'panel';
}) {
  const { kind } = road.view.photos;
  const className = box === 'big' ? 'hg-studio-glass hg-road-card' : 'hg-road-card';
  if (kind === 'finding') {
    // A phone's small box only waits: the note over the map says the words.
    return box === 'pip' ? (
      <div className={className}>
        <LoadingBars label={words.roadFinding} bars={['text', 'text', 'text']} />
      </div>
    ) : (
      <div className={className} role="status">
        <strong className="hg-road-card-title">{words.roadFinding}</strong>
        <LoadingBars inBusyRegion bars={['text', 'text']} />
      </div>
    );
  }
  const failed = kind === 'failed';
  return (
    <div className={className} role={failed ? 'alert' : 'status'}>
      <strong className="hg-road-card-title">
        {failed ? words.roadFailedTitle : words.roadNoneTitle}
      </strong>
      <p className="hg-road-card-hint">{failed ? words.roadFailedHint : words.roadNoneHint}</p>
      {failed ? (
        <Button
          variant="primary"
          size="sm"
          icon={<ShellGlyph name="retry" size="sm" tone="current" />}
          onClick={road.moves.retry}
        >
          {words.tryAgain}
        </Button>
      ) : null}
    </div>
  );
}

/** The box's own acts on its top edge: ×, the sides and big. A phone's × stands at the start. */
function BoxHead({
  road,
  words,
  phone,
  headRef,
  onOff,
}: {
  road: RoadScreen;
  words: StudioCanvasWords;
  phone: boolean;
  headRef: Ref<HTMLDivElement>;
  onOff: (off: boolean) => void;
}) {
  const close = (
    <IconButton label={words.roadClose} variant="surface" onClick={road.moves.close}>
      <ShellGlyph name="close" size="sm" />
    </IconButton>
  );
  return (
    <div ref={headRef} className="hg-road-head">
      {phone ? close : null}
      <RoadSides road={road} words={words} short={phone} onOff={onOff} />
      <span className="hg-road-acts">
        {road.view.photos.kind === 'found' ? (
          <IconButton label={words.roadBig} variant="surface" onClick={road.moves.big}>
            <ShellGlyph name="expand" size="sm" />
          </IconButton>
        ) : null}
        {phone ? null : close}
      </span>
    </div>
  );
}

/**
 * The street photo's box: the provider's viewer with the design drawn on it,
 * or what stands there before a photo does. The same box in every view — a desktop's panel, a
 * phone's foot, the whole screen — so the ONE viewer in it lives through them all.
 */
export function StudioRoadBox({
  road,
  viewer,
  words,
  box,
  lining,
  sky,
  boxRef,
  headRef,
  onOff,
}: {
  road: RoadScreen;
  viewer: StreetViewer;
  words: StudioCanvasWords;
  box: 'big' | 'pip' | 'panel';
  /** The line-up sheet is open, for a person who may line the house up. */
  lining: boolean;
  /** The time strip's sun, drawn on the street photo big; `null` while the strip is closed. */
  sky: SunSkyShown | null;
  /** The foot the camera measures, where the box holds it; `null` elsewhere. */
  boxRef: Ref<HTMLDivElement> | null;
  /** The box's own acts, where the focus goes when the box takes the big view's place. */
  headRef: Ref<HTMLDivElement>;
  onOff: (off: boolean) => void;
}) {
  const found = road.view.photos.kind === 'found';
  return (
    <div
      ref={boxRef}
      className="hg-studio-glass hg-road"
      data-road-part="box"
      data-box={box}
      data-lining={lining}
    >
      {found ? (
        <>
          {/* biome-ignore lint/a11y/useSemanticElements: the provider's viewer draws its own controls in this box; it is one named group of them */}
          <div
            ref={viewer.holder}
            className="hg-road-photo"
            role="group"
            aria-label={words.roadPhotoLabel}
          />
          <StudioRoadEdges road={road} look={viewer.look} lining={lining} words={words} />
          {box === 'big' && !lining && sky !== null ? (
            <StudioRoadSun draw={road.draw} look={viewer.look} sky={sky} />
          ) : null}
          {box === 'pip' ? (
            <Pressable
              className="hg-road-hit"
              accessibilityLabel={words.roadBig}
              ripple="none"
              onPress={road.moves.big}
            />
          ) : null}
        </>
      ) : (
        <Card road={road} words={words} box={box} />
      )}
      {box === 'big' ? null : (
        <BoxHead road={road} words={words} phone={box === 'pip'} headRef={headRef} onOff={onOff} />
      )}
    </div>
  );
}
