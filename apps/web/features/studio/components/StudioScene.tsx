'use client';
import {
  type PlanShown,
  type SceneLightView,
  type StudioPicture,
  type StudioScreen,
  useSceneDetail,
} from '@raylinea/data/react';
import type { StudioPointing } from '@raylinea/data/react/studio';
import type { GroundPoint, RoofScene, SceneMotion, StudioView, ZoomEnds } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Canvas } from '@react-three/fiber';
import { type ReactNode, type RefObject, useRef, useState } from 'react';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { deviceHintsNow } from '../hooks/use-device-hints';
import type { OwnView } from '../hooks/use-own-view';
import type { SunSkyShown } from '../hooks/use-sun-sky';
import type { SceneFit } from './camera-poses';
import type { CameraFrame } from './camera-reveal';
import { GroundTint } from './ground-tint';
import type { MeasureInScene } from './measure-in-scene';
import type { ObjectsInScene } from './objects-bar-note';
import { ObjectsFollower } from './objects-follower';
import type { PanelsInScene } from './panels-in-scene';
import { StudioCameraRig, type StudioDrive, StudioSteelCameraSwap } from './StudioCameraRig';
import { drawnSide } from './StudioLidarCompare';
import { type LidarLayerShown, StudioLidarLayer } from './StudioLidarLayer';
import { type MatchCorner, StudioLineUpMarks } from './StudioLineUpMarks';
import { MeasureMark } from './StudioMeasureMark';
import { StudioObjects } from './StudioObjects';
import { StudioObjectsFlat } from './StudioObjectsFlat';
import { StudioPanels } from './StudioPanels';
import { StudioPlanLines } from './StudioPlanLines';
import { type RoadMarkShown, StudioRoadMark } from './StudioRoadMark';
import { type RoofMarksHandle, type RoofRise, StudioRoofs } from './StudioRoofs';
import { StudioScaleTween } from './StudioScaleTween';
import { type GroundTold, StudioGround } from './StudioSceneGround';
import { StudioSunLight, useShadowBox } from './StudioSceneLight';
import { SceneSun } from './StudioSceneSun';
import { StageColour, StudioSceneSky } from './StudioSkyDome';
import { useSunPath } from './StudioSunSky';
import { SceneCannotStart } from './scene-cannot-start';
import { ContextKept } from './scene-context-kept';
import { FrameClock, PinFollower } from './scene-followers';
import { useSceneGround } from './scene-ground-room';
import { type GroundShift, groundScaleOf } from './scene-pictures';
import { useRoofTops } from './scene-roof-tops';
import type { SceneScreen } from './scene-screen';
import { useSceneSky } from './scene-sky-hour';
import { softenSunShadows } from './sun-shadow-filter';

/** The camera before its first view is set: the rig flies it from here. */
const CAMERA_START = { near: 0.5, far: 3_000, position: [0, 60, 60] as [number, number, number] };

export interface StudioSceneProps {
  picture: StudioPicture;
  view: StudioView;
  /** The scene's light (`SceneLightView`): where it comes from, how strong, how warm. */
  light: SceneLightView;
  palette: ThemePalette;
  /** What stands on and round the roof, and the picked thing's Sun label. */
  objects: ObjectsInScene;
  /** The design's panels, placed and offered, and the steel under them. */
  panels: PanelsInScene;
  /** Measure's marks, in every step and view; `null` while Measure is off. */
  measure: MeasureInScene | null;
  /** The room the bars take at the top and the foot, in CSS pixels: the view frames the rest. */
  free: ChromeRoom;
  still: boolean;
  /** The view stays still as the bars change (drawing, Roofs, the picker) while `clear` is in sight. */
  heldView: StudioScreen['heldView'];
  /** The page's pin marker, which the scene keeps on the pin as the camera moves. */
  pinLabel: RefObject<HTMLElement | null>;
  /** What shows where the device cannot draw 3D. */
  fallback: ReactNode;
  /** Filled with what the page's own controls ask of the camera. */
  drive: RefObject<StudioDrive | null>;
  /** Told the view's turn from north up, in radians, each time it changes. */
  onTurn: (turn: number) => void;
  /** Told when the camera reaches or leaves a zoom limit. */
  onZoomEnds: (ends: ZoomEnds) => void;
  /** The 3D model of the roofs: the design's, or the preview of what is in hand. */
  roofScene: RoofScene;
  /** How the model moves into the last change. */
  roofMotion: (SceneMotion & { readonly id: number }) | null;
  /** How much the picture is stretched about the pin to its true size. */
  /** `null` until the design is read: its stored stretch then lands, never grown into. */
  pictureScale: number | null;
  /** The roofs' ground, which the view frames; `null` before a roof. */
  fit: SceneFit | null;
  /** What the camera frames: the roofs' `fit`, or the road view's frame of the house with its camera. */
  rigFit: SceneFit | null;
  /** The ask the camera answers now (`camera-reveal.ts`). */
  asked: CameraFrame;
  /** Whether the view is the person's own (`use-own-view.ts`). */
  ownView: OwnView;
  pointing: StudioPointing;
  /** The height the roofs stand at now, shared with the page's marks. */
  rise: RoofRise;
  /** The page's marks on the roofs, told each frame where the model lands. */
  roofMarks: RefObject<RoofMarksHandle | null>;
  /** The plan over the ground, drawn in the top view alone; `null` with none. */
  plan: PlanShown | null;
  /** The street photo's camera on the design (part i), in the top view; `null` with no photo. */
  road: RoadMarkShown | null;
  /** Where a scene point lands on the screen: every mark on the model is placed through it. */
  screen: SceneScreen;
  /**
   * LiDAR: on, its scan (`null` until built) and the roofs' sunlight; the stage
   * goes dark and the flat picture steps aside for the scan.
   */
  lidar: LidarLayerShown;
  /** The time strip's sky and the day's path (part g); `null` while the bar is closed. */
  sunSky: SunSkyShown | null;
  /**
   * Line up the picture: the straight-down picture's move, laid at its true size (`null`: the
   * picture lies at its own place), and Compare's sky picture under it with the photo's share.
   */
  /** What the ground plan's layers tell the page (`GroundTold`). */
  groundTold: GroundTold;
  lineUp: {
    readonly shift: GroundShift | null;
    readonly under: StudioPicture | null;
    readonly see: number;
    /** A move made at once glides the photo; a drag, or reduced motion, lands at once. */
    readonly glide: boolean;
    /** Match a corner's marks: the photo's corner tapped, and the lines' corners to aim at. */
    readonly marks: {
      readonly photo: GroundPoint | null;
      readonly corners: readonly MatchCorner[];
    };
  };
}

/**
 * The studio's one canvas: the site's ground with its picture, the pin, the real sun
 * for the place and the hour, and a camera that flies between the top view and the 3D view. It
 * draws only when something changes, and as much detail as the device keeps smooth.
 */
export function StudioScene({
  picture,
  view,
  light,
  palette,
  objects,
  panels,
  measure,
  free,
  still,
  heldView,
  pinLabel,
  fallback,
  drive,
  onTurn,
  onZoomEnds,
  roofScene,
  roofMotion,
  pictureScale: readScale,
  fit,
  rigFit,
  asked,
  ownView,
  pointing,
  rise,
  roofMarks,
  plan,
  road,
  screen,
  lidar,
  sunSky,
  lineUp,
  groundTold,
}: StudioSceneProps) {
  const designScale = readScale ?? 1;
  const { shift } = lineUp;
  const pictureScale = groundScaleOf(shift, designScale);
  const tops = useRoofTops(picture, view, fit, pictureScale, shift);
  // The share of its new size the model stands at while the first length grows it: 1 at rest.
  const sizing = useRef(1);
  // A weak device draws less detail and the same numbers (G034).
  const detail = useSceneDetail(deviceHintsNow());
  const { look } = detail;
  // LiDAR's dark stage, in every mode (owner ruling 2026-11-26): the scan reads against it. While
  // the picture comes the stage is dark too, so the head's white marks read over it; out of the top
  // view the calm sky stands over the ground, and the far ground fades into its horizon.
  const waiting = tops.stageWaits;
  const sky = useSceneSky({ palette, view, lidar: lidar.on, waiting, sunSky, light });
  const { stage } = sky;
  // The colour the stage is made with; from then on it is set in place.
  const [stageStart] = useState(stage);
  const sunPath = useSunPath(fit, sunSky, rigFit);
  // The same room while the picture, its stretch and the scan's ground stay.
  const { sharpness, clear, room } = useSceneGround(picture, pictureScale, designScale, lidar);
  const shadowRoom = useShadowBox(roofScene, designScale, lidar.ground);
  // The words for a 3D that cannot start are in the page only until it starts: a screen reader
  // never reads them over a running map.
  const [started, setStarted] = useState(false);
  return (
    <SceneCannotStart fallback={fallback}>
      <Canvas
        onCreated={() => {
          softenSunShadows();
          setStarted(true);
        }}
        frameloop="demand"
        // The plain depth map, read soft by `sun-shadow-filter`: three.js's own soft shadows read
        // every point shaded in the iOS web view, and its variance shadows turn leaves to specks.
        shadows="basic"
        dpr={[1, look.maxPixelRatio]}
        camera={CAMERA_START}
        fallback={started ? null : fallback}
        data-scene-detail={detail.detail}
      >
        <ContextKept />
        <FrameClock onFrame={detail.frameDrawn} judging={lidar.compare === null} />
        {/* The stage's colour is set in place on these two (`StageColour`), never by a new one. */}
        <color attach="background" args={[stageStart]} />
        {/* The far ground fades into the page; the camera rig sets how far, from its own distance. */}
        <fog attach="fog" args={[stageStart, CAMERA_START.far, CAMERA_START.far]} />
        <StageColour colour={stage} />
        <StudioSunLight
          key={look.shadowMapPx}
          light={light}
          palette={palette}
          shadowMapPx={look.shadowMapPx}
          room={shadowRoom}
          roofs={roofScene}
          sunOpen={sunSky !== null}
          lidar={lidar.on}
          skyColour={sky.skyLight}
        />
        <StudioSceneSky
          {...{ shown: sky.shown, sky: sky.day, side: sky.side, palette, radius: room.skyRadius }}
        />
        <SceneSun
          sunSky={sunSky}
          path={sunPath}
          free={free}
          clear={clear}
          palette={palette}
          scanShown={lidar.scan !== null}
        />
        <GroundTint tint={sky.groundTint}>
          <StudioScaleTween scale={readScale} still={still} factor={sizing}>
            <StudioGround
              picture={picture}
              pictureScale={pictureScale}
              palette={palette}
              hidden={lidar.ground !== null}
              dim={lidar.on}
              {...tops.told}
              shift={shift}
              under={lineUp.under}
              see={lineUp.see}
              underScale={designScale}
              glide={lineUp.glide}
              plan={{
                room,
                // No view tiles while LiDAR's scan hides the ground: none would be seen.
                top: view === 'top' && lidar.ground === null,
                small: look.fewerTiles,
                still,
                roofs: fit,
              }}
              told={groundTold}
            />
            {plan !== null && view === 'top' ? (
              <StudioPlanLines
                plan={plan}
                ink={picture.kind === 'none' ? palette['text-primary'] : palette['scene-mark']}
                halo={picture.kind === 'none' ? null : palette['scene-shade']}
                glow={palette['scene-line']}
              />
            ) : null}
            <PinFollower label={pinLabel} screen={screen} />
            <StudioRoofs
              scene={roofScene}
              view={view}
              still={still}
              palette={palette}
              top={tops.roofTop}
              pictureComing={tops.roofsComing}
              rise={rise}
              sizing={sizing}
              marks={roofMarks}
              screen={screen}
              motion={roofMotion}
              steel={panels.steel.here ? panels.steel.made : null}
            />
            {objects.flat ? (
              <StudioObjectsFlat objects={objects} palette={palette} />
            ) : (
              // The drawn side of LiDAR's Compare: on the scan side the scan shows each thing itself.
              <group userData={drawnSide}>
                <StudioObjects
                  things={objects.shown}
                  palette={palette}
                  sunLabel={objects.sunLabel}
                  lengths={objects.lengths}
                  openLength={objects.openLength}
                  guides={objects.guides}
                  guidesUpM={objects.guidesUpM}
                  moving={look.motion && detail.rested && !still}
                  skyShare={light.sky}
                />
              </group>
            )}
            <group userData={objects.flat ? undefined : drawnSide}>
              <StudioPanels {...panels} {...{ flat: objects.flat, still, palette, free }} />
            </group>
            <ObjectsFollower {...{ objects, screen, free }} wordsAt={panels.marks.wordsAt} />
            <MeasureMark measure={measure} palette={palette} />
            <StudioLineUpMarks {...lineUp.marks} />
            {/* In the top view and the 3D view alike (board frames 2 and 21): the road view lives in both. */}
            {road === null ? null : <StudioRoadMark road={road} screen={screen} />}
          </StudioScaleTween>
        </GroundTint>
        <StudioLidarLayer
          {...lidar}
          screen={screen}
          palette={palette}
          seeThrough={look.seeThroughScan}
        />
        <StudioSteelCameraSwap views={panels.views} {...{ free, still, drive, onTurn }}>
          <StudioCameraRig
            view={view}
            free={free}
            still={still}
            heldView={heldView}
            clear={clear}
            sharpness={sharpness}
            room={room}
            drive={drive}
            onTurn={onTurn}
            onZoomEnds={onZoomEnds}
            fit={rigFit}
            {...{ asked, ownView, pointing }}
            lidar={lidar.on}
            sun={sunPath.frame}
          />
        </StudioSteelCameraSwap>
      </Canvas>
    </SceneCannotStart>
  );
}
