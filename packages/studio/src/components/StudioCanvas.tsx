'use client';
import { type StudioScreen, sceneLightViewOf } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { ShellGlyph, useDesktopShell, usePalette, useReducedMotion } from '@raylinea/ui';
import { useMemo, useRef, useState } from 'react';
import { useCanvasFrame } from '../hooks/use-canvas-frame';
import { useCanvasLidar } from '../hooks/use-canvas-lidar';
import { useChromeRoom } from '../hooks/use-chrome-room';
import { useClearOfBack } from '../hooks/use-clear-of-back';
import { useDrawPress } from '../hooks/use-draw-press';
import { useFootSlot } from '../hooks/use-foot-slot';
import { useKeyboardRoom } from '../hooks/use-keyboard-room';
import { useLidarPress, withLidarPress } from '../hooks/use-lidar-press';
import { useLineUpPress } from '../hooks/use-line-up-press';
import { useMapKeys } from '../hooks/use-map-keys';
import { useMapTap } from '../hooks/use-map-tap';
import { useOwnView } from '../hooks/use-own-view';
import { useRoadMark } from '../hooks/use-road-mark';
import { useSceneTold } from '../hooks/use-scene-told';
import { useStreetViewer } from '../hooks/use-street-viewer';
import { useStudioHaptics } from '../hooks/use-studio-haptics';
import { useStudioSlices } from '../hooks/use-studio-slices';
import { useSunSky } from '../hooks/use-sun-sky';
import { useUpright } from '../hooks/use-upright';
import { useStudioHost } from '../host/studio-host';
import { footHolderNow, footRefsOf, footRoomKey } from './canvas-foot';
import { useMeasureInScene } from './measure-in-scene';
import { useObjectsInScene } from './objects-bar-note';
import { usePanelsInScene } from './panels-in-scene';
import { StudioBottomBar } from './StudioBottomBar';
import type { StudioDrive } from './StudioCameraRig';
import { StudioCanvasFoot } from './StudioCanvasFoot';
import { StudioCanvasHead } from './StudioCanvasHead';
import { StudioFilePick } from './StudioFilePick';
import { StudioFootSheet } from './StudioFootSheet';
import { useGoogleCredit } from './StudioGoogleCredit';
import { lidarShown, StudioLidarParts } from './StudioLidar';
import { StudioLidarPins } from './StudioLidarPins';
import { LidarRowsButton } from './StudioLidarRows';
import { StudioLidarWipe } from './StudioLidarWipe';
import { StudioLineUpSheet } from './StudioLineUpSheet';
import { StudioLoupe } from './StudioLoupe';
import { StudioMeasurePill } from './StudioMeasurePill';
import { StudioObjectsOverlay } from './StudioObjectsOverlay';
import { StudioRoad } from './StudioRoad';
import { roadSunOf } from './StudioRoadSun';
import { StudioRoofMarks } from './StudioRoofMarks';
import type { RoofMarksHandle } from './StudioRoofs';
import { StudioSteelMarks } from './StudioSteelMarks';
import { StudioSteelWalkHandles, walkTaps } from './StudioSteelWalkHandles';
import { StudioToolName } from './StudioToolName';
import { StudioToolRail } from './StudioToolRail';
import { StudioWiringMarks } from './StudioWiringMarks';
import { StudioScene } from './studio-scene-loading';

/** The sun the scene is lit by before the site's own is known: high, so nothing waits on it. */
const NOON_OVERHEAD = sceneLightViewOf({ azimuthDegrees: 180, elevationDegrees: 60 });

/**
 * The studio's canvas: the scene on the whole screen and the thin
 * glass parts over it — the steps with the save mark, the compass, the picture chip, the two
 * tool columns and the one bottom bar, there only with a message — and the marks on the roofs. While a roof is drawn, a tap on
 * the map places a corner and a drag still moves it; on a phone a finger held still aims with the
 * loupe. Focus mode sets aside every part the job in hand does not use. It holds only how the model
 * is seen and touched; every fact and every rule is the studio hook's.
 */
export function StudioCanvas({
  studio,
  words,
  onBack,
  onSite,
}: {
  studio: StudioScreen;
  words: StudioCanvasWords;
  onBack: () => void;
  /** Back to Site details; `null` for a reader who cannot change the design. */
  onSite: (() => void) | null;
}) {
  const palette = usePalette();
  const drive = useRef<StudioDrive | null>(null);
  const lidarPress = useLidarPress(studio, drive);
  const pins = useRef<HTMLDivElement>(null);
  const lidar = useCanvasLidar(studio, palette, pins);
  const still = useReducedMotion();
  const desktop = useDesktopShell();
  const frame = useRef<HTMLDivElement>(null);
  // An upright phone opens its panels at the foot; held sideways it is laid out as a desktop is.
  const phoneFoot = useUpright(frame) && desktop === false;
  const footHolder = footHolderNow(studio, phoneFoot);
  const { top, bottom, room } = useChromeRoom(footRoomKey(studio, footHolder), frame);
  useKeyboardRoom(frame);
  useClearOfBack(frame, studio.panels.leadsBack);
  const { picture, editing, moves, view, light, roofStep, road } = studio;
  // An upright phone's street photo holds the foot: the map is framed above it.
  const boxed = phoneFoot && road.view.open === 'beside';
  const foot = useMemo(() => footRefsOf(footHolder, bottom, boxed), [footHolder, bottom, boxed]);
  const { mapsKey } = useStudioHost();
  const street = useStreetViewer(road, mapsKey);
  const roadMark = useRoadMark(road, street, words, drive);
  const pin = useRef<HTMLSpanElement>(null);
  const roofMarks = useRef<RoofMarksHandle>(null);
  const scene = useRef<HTMLDivElement>(null);
  const told = useSceneTold(lidar.noteTurn, words.noScene, scene);
  const [crowded, setCrowded] = useState(false);
  const rise = useRef(0);
  const onKeyDown = useMapKeys(drive, studio, lidar.turnOf);
  const marks = useRef<HTMLDivElement>(null);
  const panelsScene = usePanelsInScene(studio, words, marks);
  const lineUp = useLineUpPress(studio, drive, lidar.turnOf);
  const editable = editing.kind === 'editor';
  const drawing = roofStep.kind === 'drawing';
  const roofs = studio.shown?.roofs ?? [];
  const { parts, tools, steady, sunless, noWall, zoomIn, zoomOut, whole, fingerAt, besideAt } =
    useStudioSlices(studio, phoneFoot, drive);
  // One node while the steady studio stays: the memoised rail re-renders only for it.
  const lidarRows = useMemo(
    () => <LidarRowsButton studio={steady} words={words} phone={desktop === false} />,
    [steady, words, desktop],
  );
  const sunSky = useSunSky(studio, phoneFoot);
  const figures = useRef<HTMLDivElement>(null);
  const objectsScene = useObjectsInScene(studio, words, figures);
  const measureScene = useMeasureInScene(studio, figures);
  useStudioHaptics(studio);
  const { aim, aimAt, handlers } = useDrawPress(
    studio,
    drive,
    walkTaps(studio, drive, panelsScene.sizes, useMapTap(studio, drive, besideAt, roofMarks)),
    panelsScene.wiring.handle,
  );
  const ownView = useOwnView();
  const framed = useCanvasFrame(studio, footHolder, room, frame, drive, ownView);
  const { fit, rigFit, asked, free, heldView } = framed;
  const google = useGoogleCredit(studio, words, aim, drive);
  const footSlot = useFootSlot(phoneFoot);

  const press = withLidarPress(lidarPress, lineUp.press(handlers));

  return (
    <StudioFilePick studio={studio} words={words}>
      <div
        ref={frame}
        className="hg-studio"
        data-view={view}
        data-drawing={drawing}
        data-step={studio.step}
        data-panel={footHolder !== 'bar'}
        data-lidar={lidarShown(studio)}
        data-road={road.view.open}
        data-road-alone={road.bigOnly || road.view.lining || parts.roadDesign === 'hidden'}
      >
        <div
          ref={scene}
          className="hg-studio-scene"
          role="application"
          aria-label={words.mapKeys}
          // The map takes the focus to answer its keys; small in the road view's corner, it is no stop.
          tabIndex={road.view.open === 'big' ? -1 : 0}
          onKeyDown={onKeyDown}
          {...press}
        >
          <StudioScene
            {...{ picture, view, palette, still }}
            light={light ?? NOON_OVERHEAD}
            objects={objectsScene}
            panels={panelsScene}
            measure={measureScene}
            free={free}
            heldView={heldView}
            pinLabel={pin}
            fallback={told.noScene}
            drive={drive}
            onTurn={told.onTurn}
            onZoomEnds={told.onZoomEnds}
            roofScene={studio.scene}
            roofMotion={studio.motion}
            pictureScale={studio.shown?.pictureScale ?? null}
            fit={fit}
            rigFit={rigFit}
            asked={asked}
            ownView={ownView}
            pointing={studio.pointing}
            rise={rise}
            roofMarks={roofMarks}
            screen={studio.screenProjector}
            lidar={lidar.layer}
            sunSky={parts.sceneSun === 'shown' ? sunSky : null}
            lineUp={lineUp.scene}
            plan={studio.own.plan}
            road={roadMark}
            groundTold={google.told}
          />
        </div>
        <StudioRoofMarks
          handle={roofMarks}
          studio={sunless}
          view={view}
          units={studio.units}
          words={words}
          aiming={aim !== null}
          lengths={parts.lengthLabels}
          handles={parts.roofHandles}
          drive={drive}
          fingerAt={fingerAt}
          onAim={aimAt}
          onCrowded={setCrowded}
          map={scene}
        />
        {/* The gaps of the thing in hand and Measure's figures: over the roof's lines, under the thing's bar. */}
        <div ref={figures} className="hg-studio-marks" />
        <StudioObjectsOverlay
          studio={steady}
          scene={objectsScene}
          words={words}
          onAway={told.toMap}
        />
        {/* The marks round a row of panels, over the roof's lines: a press on one is the map's. */}
        <div ref={marks} className="hg-studio-marks" {...press} />
        <StudioSteelMarks sizes={panelsScene.sizes} {...{ studio, words, free, desktop }} />
        <StudioWiringMarks
          handle={panelsScene.wiring.handle}
          {...{ studio, words, free, desktop }}
        />
        <StudioSteelWalkHandles studio={studio} feed={panelsScene.walks} {...{ drive, words }} />
        {aim !== null ? (
          <StudioLoupe at={aim} studio={studio} units={studio.units} drive={drive} />
        ) : null}
        {/* The marker says what it is: a word beside it only repeats the glyph, so it is spoken alone. */}
        <span
          ref={pin}
          role="img"
          aria-label={words.pin}
          className="hg-studio-pin"
          data-hidden="true"
          data-gone={roofs.length > 0 || drawing}
        >
          <ShellGlyph name="pin" tone="current" />
        </span>
        <StudioCanvasHead
          headRef={top}
          compass={told.compass}
          onWhole={panelsScene.views.view?.camera == null ? whole : null}
          studio={steady}
          parts={parts}
          words={words}
          onBack={onBack}
          onSite={onSite}
          phone={desktop === false}
          foot={footSlot.node}
        />
        <StudioToolRail
          studio={tools}
          roofCount={studio.roofList.count}
          roofsWaiting={studio.roofList.waiting}
          view={view}
          editable={editable}
          canUndo={studio.canUndo}
          canRedo={studio.canRedo}
          newView={studio.offer3d}
          parts={parts}
          canWipe={studio.bar?.kind === 'drawing' && studio.bar.canWipe}
          foot={footSlot.node}
          phone={desktop === false}
          lidarRows={lidarRows}
          roadOpen={road.view.open !== 'closed'}
          onRoad={mapsKey === undefined ? null : road.moves.toggle}
          onWipe={moves.wipe}
          words={words}
          onView={moves.see}
          onUndo={moves.undo}
          onRedo={moves.redo}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          zoomEnds={told.zoomEnds}
          // Google's logo and line are hidden on the owner's word until their review of Google's
          // terms, which ask for both wherever Google's imagery shows: `google.credit` draws them.
          credit={null}
        />
        <StudioLidarPins studio={sunless} words={words} page={lidar.pinsPage} drive={drive} />
        <StudioLidarWipe studio={steady} words={words} room={room} />
        <StudioLidarParts studio={steady} words={words} holder={footHolder} foot={foot} />
        <StudioLineUpSheet
          lineUp={studio.lineUp}
          words={words}
          units={studio.units}
          phone={phoneFoot}
          turnOf={lidar.turnOf}
          footRef={foot.lineup}
        />
        <StudioRoad
          road={road}
          sun={roadSunOf(sunSky, parts, moves)}
          viewer={street}
          words={words}
          units={studio.units}
          phone={phoneFoot}
          boxRef={foot.road}
          sheetRef={foot.roadlineup}
        />
        <StudioFootSheet
          footRef={foot.sheet}
          panelsRef={foot.panels}
          covered={footHolder === 'picker'}
          studio={studio}
          steady={steady}
          words={words}
          map={scene}
          phone={desktop === false}
          upright={phoneFoot}
          turnOf={lidar.turnOf}
          onSite={onSite}
        />
        <StudioMeasurePill studio={studio} words={words} footRef={foot.measure} />
        <StudioBottomBar
          barRef={foot.bar}
          studio={steady}
          view={view}
          units={studio.units}
          editing={editing}
          words={words}
          part={parts.bottomBar}
          crowded={crowded}
          noWall={noWall}
          road={studio.road.hintShows}
          phone={desktop === false}
          holder={footHolder}
          onAway={told.toMap}
        />
        <StudioCanvasFoot
          {...{ studio, words, foot, bottom }}
          holder={footHolder}
          upright={phoneFoot}
          slot={footSlot.ref}
        />
        <StudioToolName within={frame} />
      </div>
    </StudioFilePick>
  );
}
