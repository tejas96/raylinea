'use client';
import type { RoadScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Pressable, ShellGlyph } from '@raylinea/ui';
import { type Ref, useEffect, useRef, useState } from 'react';
import { useRoadFocus } from '../hooks/use-road-focus';
import type { StreetViewer } from '../hooks/use-street-viewer';
import { RoadSides, StudioRoadBox } from './StudioRoadBox';
import { StudioRoadNote } from './StudioRoadNote';
import { StudioRoadResize } from './StudioRoadResize';
import { StudioRoadSheet } from './StudioRoadSheet';
import { type RoadSun, RoadSunTool } from './StudioRoadSun';

/** The big view's own head, where the studio's stands: ×, the sides, Line up, and on a desktop the Sun tool. */
function RoadTop({
  road,
  sun,
  words,
  phone,
  topRef,
  onOff,
}: {
  road: RoadScreen;
  sun: RoadSun;
  words: StudioCanvasWords;
  phone: boolean;
  topRef: Ref<HTMLDivElement>;
  onOff: (off: boolean) => void;
}) {
  const { view, moves } = road;
  // On its own picture the design never stands beside the photo: × closes the road view.
  const close = road.bigOnly
    ? { label: words.roadClose, onPress: moves.close }
    : { label: words.roadBack, onPress: moves.back };
  // The note offers Line up itself while it says the design is not on the roof yet; while the time
  // strip holds the foot the note waits, so the head offers it.
  const found = view.photos.kind === 'found';
  const noted = road.note === 'not_lined_up' && sun.sky === null;
  const lineUp = found && road.editor && !view.lining && !noted;
  // On a phone the Sun tool stands at the foot, a thumb away.
  const sunTool = found && !phone && !view.lining && sun.tool !== 'hidden';
  return (
    <div ref={topRef} className="hg-road-top" data-road-part="top">
      <span className="hg-road-top-close">
        <IconButton label={close.label} variant="surface" onClick={close.onPress}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </span>
      <RoadSides road={road} words={words} short={phone} onOff={onOff} />
      {lineUp || sunTool ? (
        <span className="hg-road-top-act">
          {lineUp ? (
            <Button variant="secondary" size="sm" onClick={moves.lineUp}>
              {words.roadLineUp}
            </Button>
          ) : null}
          {sunTool ? <RoadSunTool sun={sun} words={words} at="head" /> : null}
        </span>
      ) : null}
    </div>
  );
}

/**
 * The big view's foot: the design small at its start — a press brings it back — and on a phone the
 * Sun tool at its end, a thumb away. Both step aside while the strip has a phone's foot.
 */
function BigFoot({
  road,
  sun,
  words,
  phone,
}: {
  road: RoadScreen;
  sun: RoadSun;
  words: StudioCanvasWords;
  phone: boolean;
}) {
  return (
    <>
      {phone && road.view.photos.kind === 'found' ? (
        <RoadSunTool sun={sun} words={words} at="foot" />
      ) : null}
      {!road.bigOnly && sun.design === 'shown' ? (
        <>
          <Pressable
            className="hg-road-design"
            accessibilityLabel={words.roadDesignBig}
            ripple="none"
            onPress={road.moves.beside}
          >
            <span className="hg-road-design-swap" aria-hidden="true">
              <ShellGlyph name="expand" size="sm" tone="current" />
            </span>
          </Pressable>
          <StudioRoadResize box="small" phone={phone} words={words} />
        </>
      ) : null}
    </>
  );
}

/**
 * The road view (part i; board frames 1 to 19): the map provider's street photo of
 * the house with the design drawn on it. Beside the design it is a panel in a desktop's top corner
 * and a box across a phone's foot, which it holds alone; big, it fills the screen with its own
 * head — ×, the sides, Line up, the Sun tool — and the design stands small in the corner. The time
 * strip opened there holds the foot, so its note waits until it closes. It holds how the road view
 * is laid out; every rule is the studio hook's.
 */
export function StudioRoad({
  road,
  sun,
  viewer,
  words,
  units,
  phone,
  boxRef,
  sheetRef,
}: {
  road: RoadScreen;
  /** The studio's one sun, which the street photo big shows (board frame 11). */
  sun: RoadSun;
  viewer: StreetViewer;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  /** An upright phone: the box holds the foot, and a side is its letter. */
  phone: boolean;
  /** The foot the camera measures, where the box holds it; `null` elsewhere. */
  boxRef: Ref<HTMLDivElement> | null;
  /** The same, for the line-up sheet. */
  sheetRef: Ref<HTMLDivElement> | null;
}) {
  const [sideOff, setSideOff] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  useRoadFocus(road.view, top, head);
  const { view } = road;
  const closed = view.open === 'closed';
  // What a press on an off side said goes with the road view.
  useEffect(() => {
    if (closed) setSideOff(false);
  }, [closed]);
  if (closed) return null;
  const big = view.open === 'big';
  const lining = view.lining && road.editor;
  const box = big ? 'big' : phone ? 'pip' : 'panel';
  // A phone's box shows nothing where the provider holds no photo, or it did not load: the note says it.
  const boxless = box === 'pip' && (view.photos.kind === 'none' || view.photos.kind === 'failed');
  return (
    <>
      {boxless ? null : (
        <StudioRoadBox
          road={road}
          viewer={viewer}
          words={words}
          box={box}
          lining={lining}
          sky={sun.sky}
          boxRef={boxRef}
          headRef={head}
          onOff={setSideOff}
        />
      )}
      {boxless || box === 'big' ? null : <StudioRoadResize box={box} phone={phone} words={words} />}
      {big ? (
        <RoadTop
          road={road}
          sun={sun}
          words={words}
          phone={phone}
          topRef={top}
          onOff={setSideOff}
        />
      ) : null}
      {big && !lining ? <BigFoot road={road} sun={sun} words={words} phone={phone} /> : null}
      {lining ? (
        <StudioRoadSheet
          footRef={sheetRef}
          road={road}
          look={viewer.look}
          words={words}
          units={units}
          phone={phone}
        />
      ) : (
        <StudioRoadNote
          road={road}
          words={words}
          phone={phone}
          sideOff={sideOff && view.photos.kind === 'found'}
          onSideSeen={() => setSideOff(false)}
          strip={sun.sky !== null}
        />
      )}
    </>
  );
}
