'use client';
import type { HouseCamera, HouseShots, StudioPicture } from '@raylinea/data/react';
import { HOUSE_PICTURES, type HousePicture } from '@raylinea/domain';
import { theme } from '@raylinea/theme';
import { type RootState, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Fog, type Group, Light, PerspectiveCamera, Vector2 } from 'three';
import { type ClearGround, hazeOf } from './camera-limits';
import {
  aimAt,
  type HouseStood,
  houseAimsOf,
  houseShadeOf,
  houseSunOf,
  shotSizeOf,
} from './house-shots';
import { modelsRead } from './object-models';
import type { RoofRise } from './StudioRoofs';
import { StudioSunLight, type useSunLamp } from './StudioSceneLight';
import { stageColourOf } from './StudioSkyDome';
import { keepPlanes, nearPlaneOf, type SceneRoom } from './scene-room';

interface Stood extends HouseStood {
  /** What lies under the house is not all there yet, or marks still stand over it. */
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
const QUALITY = 0.8;

const pause = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));

/** Waits for the scene to stand; `false`: it did not in time, or is gone. */
async function stands(waits: () => boolean): Promise<boolean> {
  const until = performance.now() + READY_MS;
  let since: number | null = null;
  while (performance.now() < until) {
    if (waits()) since = null;
    else since ??= performance.now();
    if (since !== null && performance.now() - since >= STOOD_MS) return true;
    await pause(LOOK_AGAIN_MS);
  }
  return false;
}

async function jpegOf(canvas: HTMLCanvasElement): Promise<Uint8Array<ArrayBuffer>> {
  const blob = await new Promise<Blob | null>((made) => canvas.toBlob(made, 'image/jpeg', QUALITY));
  if (blob === null) throw new Error('A picture of the house could not be made.');
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Draws the scene once for each picture from a camera of its own, and then again as the person sees it: all in one go,
 * so no frame of it is ever on the screen. The pictures have a sun of their own, `day`, in place of the scene's.
 */
function shoot(
  { gl, scene, camera }: RootState,
  aims: NonNullable<ReturnType<typeof houseAimsOf>>,
  { clear, room }: Stood,
  day: Group,
): Promise<readonly (readonly [HousePicture, Uint8Array<ArrayBuffer>])[]> {
  const size = gl.getSize(new Vector2());
  const ratio = gl.getPixelRatio();
  const fog = scene.fog instanceof Fog ? scene.fog : null;
  const haze = fog && { near: fog.near, far: fog.far };
  const own = new PerspectiveCamera();
  const lights = scene.children.filter((one) => one instanceof Light);
  // A proposal is light whatever the person's own scheme: the far ground fades into the light one's air.
  const air = [scene.background, fog?.color].filter((one) => one instanceof Color);
  const seen = air.map((colour) => colour.clone());
  const lit = (pictured: boolean) => {
    day.visible = pictured;
    for (const one of lights) one.visible = !pictured;
  };
  try {
    lit(true);
    for (const colour of air) colour.set(stageColourOf(theme.palettes.light, false, false, null));
    gl.setPixelRatio(1);
    return Promise.all(
      HOUSE_PICTURES.map((picture) => {
        const { widthPx, heightPx } = shotSizeOf(picture);
        const { distance, tilt, looked } = aimAt(own, picture, aims[picture]);
        keepPlanes(own, room, distance, nearPlaneOf(distance));
        if (fog !== null) Object.assign(fog, hazeOf(own.position, looked, tilt, distance, clear));
        gl.setSize(widthPx, heightPx, false);
        gl.render(scene, own);
        return jpegOf(gl.domElement).then((bytes) => [picture, bytes] as const);
      }),
    );
  } finally {
    lit(false);
    for (const [i, colour] of air.entries()) colour.copy(seen[i] ?? colour);
    if (fog !== null) Object.assign(fog, haze);
    gl.setPixelRatio(ratio);
    gl.setSize(size.x, size.y, false);
    gl.render(scene, camera);
  }
}

/** The camera that takes the pictures of the house for its proposal, from the scene that is drawn. */
export function StudioHouseCamera({
  house: { shutter, on },
  lamp,
  ...stood
}: Stood & { readonly house: HouseCamera; readonly lamp: ReturnType<typeof useSunLamp> }) {
  const { tops, rows, things } = stood;
  const { room } = lamp;
  const day = useRef<Group>(null);
  const sun = useMemo(() => {
    if (!on) return null;
    const house = { tops, rows, things };
    return { light: houseSunOf(house), room: houseShadeOf(house, room) };
  }, [on, tops, rows, things, room]);
  const get = useThree((three) => three.get);
  const now = useRef(stood);
  useLayoutEffect(() => {
    now.current = stood;
  });
  useEffect(() => {
    let gone = false;
    const press = async (): Promise<HouseShots> => {
      if (!(await modelsRead(now.current.things))) throw new Error('A model could not be read.');
      const waits = () => gone || now.current.waits || now.current.rise.current < 1;
      if (!(await stands(waits))) throw new Error('The scene did not stand in time.');
      const state = get();
      const aims = houseAimsOf(now.current);
      if (aims === null || day.current === null) throw new Error('No house stands in the scene.');
      const shots = Object.fromEntries(await shoot(state, aims, now.current, day.current));
      // A context that was lost on the way draws nothing, and says nothing: the pictures are empty.
      if (state.gl.getContext().isContextLost()) throw new Error('The graphics were lost.');
      return {
        shots: shots as HouseShots['shots'],
        googleMap: now.current.picture === 'sky',
      };
    };
    shutter.current = press;
    return () => {
      gone = true;
      shutter.current = null;
    };
  }, [shutter, get]);
  if (sun === null) return null;
  return (
    <group ref={day} visible={false}>
      <StudioSunLight {...lamp} {...sun} sunOpen lidar={false} whole />
    </group>
  );
}
