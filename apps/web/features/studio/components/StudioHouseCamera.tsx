'use client';
import type {
  House3dMade,
  House3dOf,
  HouseCamera,
  HouseShots,
  PanelRowShown,
  SafetyDrawn,
  SceneLightView,
  StudioPicture,
  ViewShots,
} from '@raylinea/data/react';
import { type SunShot, sunShotsOf } from '@raylinea/data/react/studio';
import type { HouseSun, HouseView, RoofScene, SunPicture } from '@raylinea/domain';
import { theme } from '@raylinea/theme';
import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Group } from 'three';
import { SceneSunLight } from '../../../lib/scene/SceneSunLight';
import type { ClearGround } from './camera-limits';
import { house3dFilesOf } from './house-3d-file';
import { type ShotLook, shoot } from './house-shoot';
import {
  type Aim,
  type HouseStood,
  houseAimsOf,
  houseFactsOf,
  houseShadeOf,
  houseSunOf,
  sunAimOf,
} from './house-shots';
import { viewAimOf, viewLookOf, viewSunOf } from './house-views';
import { modelsRead } from './object-models';
import { StudioHouseSunShot } from './StudioHouseSunShot';
import { StudioHouseViewSet } from './StudioHouseViewSet';
import type { RoofRise } from './StudioRoofs';
import type { SceneRoom } from './scene-room';
import type { useSunLamp } from './sun-lamp';

interface Stood extends HouseStood {
  readonly rows: readonly PanelRowShown[];
  readonly roofs: RoofScene;
  readonly rods: SafetyDrawn['rods'];
  /** What lies under the house is not all there yet. */
  readonly waits: boolean;
  readonly rise: RoofRise;
  readonly picture: StudioPicture['kind'];
  readonly clear: ClearGround | null;
  readonly room: SceneRoom;
}

/** The scene is given this long to stand as the pictures want it: past it none are taken. */
const READY_MS = 8_000;
const LOOK_AGAIN_MS = 60;
/** The scene stood ready for this long: the steel and the roofs drew themselves in it. */
const STOOD_MS = 300;

const pause = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));

/** Waits for the scene to stand; `false`: it did not in time, or is gone. */
async function stands(waits: () => boolean, gone: () => boolean): Promise<boolean> {
  const until = performance.now() + READY_MS;
  let since: number | null = null;
  while (performance.now() < until && !gone()) {
    if (waits()) since = null;
    else since ??= performance.now();
    if (since !== null && performance.now() - since >= STOOD_MS) return true;
    await pause(LOOK_AGAIN_MS);
  }
  return false;
}

/** What the scene holds for one picture that has a light of its own. */
interface Laid {
  /** `null`: that of the house's other pictures. */
  readonly light: SceneLightView | null;
  /** The panels in the colours of their sun; `null`: as they are. */
  readonly sun: SunShot | null;
}

/**
 * One picture's light after the other is laid in the scene; the one that waits is told once its shot stands in it, or
 * when the scene goes. None may be laid after that.
 */
function useShotLaid() {
  const [shot, setShot] = useState<Laid | null>(null);
  const laid = useRef<(() => void) | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: it answers for the shot that is laid now
  useLayoutEffect(() => {
    laid.current?.();
  }, [shot]);
  useEffect(() => () => laid.current?.(), []);
  const lay = useMemo(
    () => ({
      next: (next: Laid) =>
        new Promise<void>((done) => {
          laid.current = done;
          setShot(next);
        }),
      none: () => setShot(null),
    }),
    [],
  );
  return { shot, lay };
}

/**
 * The camera that takes the pictures of the house for its proposal, its energy report and its drawings, from the scene
 * that is drawn. It has a shutter only while it is on: switched off, what is being taken ends at once.
 */
export function StudioHouseCamera({
  house: { shutter, on: forHouse, aside },
  lamp,
  ...stood
}: Stood & { readonly house: HouseCamera; readonly lamp: ReturnType<typeof useSunLamp> }) {
  const { tops, rows, things, rods } = stood;
  const { room, way } = lamp;
  const own = useRef<Group>(null);
  const { shot, lay } = useShotLaid();
  const on = forHouse || aside;
  const day = useMemo(() => {
    if (!on) return null;
    const house = { tops, rows, things };
    return { light: houseSunOf(house), room: houseShadeOf(house, room) };
  }, [on, tops, rows, things, room]);
  const get = useThree((three) => three.get);
  const now = useRef({ ...stood, way });
  useLayoutEffect(() => {
    now.current = { ...stood, way };
  });
  useEffect(() => {
    if (!on) return;
    let gone = false;
    const ready = async () => {
      if (!(await modelsRead(now.current.things))) throw new Error('A model could not be read.');
      const waits = () => now.current.waits || now.current.rise.current < 1;
      if (await stands(waits, () => gone)) return;
      throw new Error(gone ? 'The scene is gone.' : 'The scene did not stand in time.');
    };
    const take = <Picture extends string>(
      aims: Readonly<Record<Picture, Aim>> | null,
      look: ShotLook | null = null,
    ) => {
      if (aims === null) throw new Error('No house stands in the scene.');
      if (own.current === null) throw new Error('The scene is gone.');
      return shoot(get(), aims, now.current, own.current, look);
    };
    /**
     * Drawn one after the other: each has a light and a look of its own. Their JPEGs are made side by side, as a
     * browser that is busy, or whose tab is hidden, may leave each one waiting a second.
     */
    const inTurn = async <Shot, Made>(
      shots: readonly Shot[],
      laidOf: (shot: Shot) => Laid,
      takeOne: (shot: Shot) => Promise<Made>,
    ): Promise<readonly Made[]> => {
      const taken: Promise<Made>[] = [];
      try {
        for (const next of shots) {
          if (gone) throw new Error('The scene is gone.');
          await lay.next(laidOf(next));
          const one = takeOne(next);
          // Its fault is thrown below; it may come while the next one is still laid.
          one.catch(() => undefined);
          taken.push(one);
        }
      } finally {
        lay.none();
      }
      return Promise.all(taken);
    };
    const onMap = () => now.current.picture === 'sky';
    const house = async (): Promise<HouseShots> => {
      await ready();
      return { shots: await take(houseAimsOf(now.current)), googleMap: onMap() };
    };
    const sun = async (of: HouseSun): Promise<HouseShots<SunPicture>> => {
      await ready();
      const taken = await inTurn(
        sunShotsOf(of),
        (sun) => ({ light: sun.light, sun }),
        ({ picture }) => take(sunAimOf(now.current, picture)),
      );
      const shots: HouseShots<SunPicture>['shots'] = Object.assign({}, ...taken);
      return { shots, googleMap: onMap() };
    };
    const views = async (of: readonly HouseView[]): Promise<ViewShots> => {
      await ready();
      const taken = await inTurn(
        of,
        (view) => ({ light: viewSunOf(view), sun: null }),
        (view) => {
          if (own.current === null) throw new Error('The scene is gone.');
          const look = viewLookOf(view, get(), own.current, now.current, theme.palettes.light);
          return take({ [view.key]: viewAimOf(view, now.current) }, look);
        },
      );
      return new Map(taken.flatMap((shots) => Object.entries(shots)));
    };
    const house3d = async ({ scan, place, timeZone }: House3dOf): Promise<House3dMade> => {
      await ready();
      const { things: standing, way: longest } = now.current;
      const facts = houseFactsOf(now.current);
      if (facts === null) throw new Error('No house stands in the scene.');
      const of = { things: standing, scan };
      const shots = await house3dFilesOf(get(), { ...facts, way: longest, place, timeZone }, of);
      return { shots, googleMap: onMap() };
    };
    shutter.current = { house, sun, house3d, views };
    return () => {
      gone = true;
      shutter.current = null;
    };
  }, [on, shutter, get, lay]);
  if (day === null) return null;
  return (
    <group ref={own} visible={false}>
      <SceneSunLight {...lamp} room={day.room} light={shot?.light ?? day.light} shows seen={null} />
      {shot === null || shot.sun === null ? null : (
        <StudioHouseSunShot shot={shot.sun} rows={rows} palette={theme.palettes.light} />
      )}
      {aside ? (
        <StudioHouseViewSet {...{ things, rods, room: day.room }} palette={theme.palettes.light} />
      ) : null}
    </group>
  );
}
