import type { StudioScreen } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { type RefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import { rampOf, SUN_KEY } from '../components/lidar-scan-look';
import type { ClearGround } from '../components/StudioCameraRig';
import type { LidarLayerShown } from '../components/StudioLidarLayer';
import { pinAnchorsOf, useJoinedPins } from '../components/StudioLidarPins';
import type { LidarScanShown } from '../components/StudioLidarScan';
import type { SunlightRoof } from '../components/StudioSunlight';
import { useStreetTexture } from './use-street-texture';

/** No picked roof and no pin: one empty list, so a height that slides leaves LiDAR's layer be. */
const NONE: readonly never[] = [];

/**
 * The canvas's part in LiDAR: the scan as the scene shows it — `null` until its mesh
 * is built, or while LiDAR is off — the roofs' sunlight while Sunlight shows, and the view's turn
 * as the scene last told it, which LiDAR's arrows read so they move the way they point on the screen.
 */
export function useCanvasLidar(
  studio: StudioScreen,
  palette: ThemePalette,
  /** The page's holder of LiDAR's pins, which the scene places each frame. */
  pinsHolder: RefObject<HTMLDivElement | null>,
) {
  // The joined marks the page draws, told by the scene's follower when the joining changes.
  const { joined, onJoined } = useJoinedPins();
  const pinsPage = useMemo(() => ({ holder: pinsHolder, joined }), [pinsHolder, joined]);
  const { lidar, site } = studio;
  const { view, mesh } = lidar;
  const roofs = studio.shown?.roofs;
  const levels = studio.scene.levels;
  const cut = studio.lidarCuts.roofs;
  const shown = view.on && studio.view !== 'top';
  // The scan shows in LiDAR alone: the plain 3D view keeps the picture (the owner's audit, C1).
  const street = shown && mesh !== null;
  const { photo, lineUp } = lidar;
  const { look } = view;
  const key = site.key;
  // The site data's building outlines, on the scan's own ground: Sunlight's roofs (L4).
  const outlines = useMemo(
    () => (site.read.kind === 'ready' ? site.read.value.buildings.map((b) => b.outline) : NONE),
    [site.read],
  );
  // Sunlight on the street, as one texture the scan and the roofs both read (S2.6).
  const streetSun = useStreetTexture(site.street);
  const scan = useMemo(
    (): LidarScanShown | null =>
      !street || mesh === null
        ? null
        : {
            mesh,
            photo: photo?.[0] ?? null,
            look,
            lineUp,
            cut,
            key: key ?? { lowM: 0, highM: 1 },
            street: streetSun,
            sunKey: site.sunlightKey,
            outlines,
          },
    [street, mesh, photo, look, lineUp, cut, key, streetSun, site.sunlightKey, outlines],
  );
  const ramp = useMemo(() => rampOf(SUN_KEY.map((name) => palette[name])), [palette]);
  useEffect(() => () => ramp.dispose(), [ramp]);
  const sunRoofs = useMemo(
    (): SunlightRoof[] =>
      (roofs ?? []).map((roof, index) => ({
        topM: levels[index]?.topM ?? 0,
        corners: roof.corners,
      })),
    [roofs, levels],
  );
  const ground = useScanGround(mesh, lidar.lineUp);
  const turn = useRef(0);
  const turnOf = useCallback(() => turn.current, []);
  const noteTurn = useCallback((now: number) => {
    turn.current = now;
  }, []);
  const picked = useMemo(
    () =>
      lidar.picked.length === 0
        ? NONE
        : lidar.picked.flatMap((index) => {
            const corners = roofs?.[index]?.corners;
            const topM = levels[index]?.topM;
            return corners === undefined || topM === undefined ? [] : [{ corners, topM }];
          }),
    [lidar.picked, roofs, levels],
  );
  const { sunlightKey } = site;
  const lit = view.on && look === 'sunlight' && streetSun !== null && sunlightKey !== null;
  const shade = useMemo(
    () =>
      lit && streetSun !== null && sunlightKey !== null
        ? { roofs: sunRoofs, street: streetSun, ramp, sunKey: sunlightKey }
        : null,
    [lit, sunRoofs, streetSun, ramp, sunlightKey],
  );
  // Compare's scan side (L7, L8): each drawn roof's outline at its top, and its gap to the scan.
  const share = view.compare;
  const compareRoofs = useMemo(
    () =>
      lidar.pins.flatMap((pin) => {
        const corners = roofs?.[pin.index]?.corners;
        const topM = levels[pin.index]?.topM;
        if (corners === undefined || topM === undefined) return [];
        const gapM = pin.gap?.kind === 'gap' ? pin.gap.metres : null;
        return [{ corners, topM, spot: pin.spot, gapM }];
      }),
    [lidar.pins, roofs, levels],
  );
  const compare = useMemo(
    () => (shown && share < 1 ? { share, roofs: compareRoofs } : null),
    [shown, share, compareRoofs],
  );
  const anchors = useMemo(
    () => (lidar.pins.length === 0 ? NONE : pinAnchorsOf(lidar.pins, levels)),
    [lidar.pins, levels],
  );
  // Under a found thing a person turned to cast none, the scan casts no shadow.
  const shadeCuts = studio.lidarCuts.shade;
  // What the scene draws of LiDAR: the same object while nothing in it changes.
  const layer = useMemo(
    (): LidarLayerShown => ({
      on: shown,
      picked,
      scan,
      sunlight: shade,
      // The scan's ground while the scan shows: the camera's room, and the picture steps aside.
      ground: street ? ground : null,
      pins: { holder: pinsHolder, anchors, layPins: lidar.layPins, onJoined },
      compare,
      shadeCuts,
    }),
    [
      shadeCuts,
      shown,
      picked,
      scan,
      shade,
      street,
      ground,
      pinsHolder,
      anchors,
      lidar.layPins,
      onJoined,
      compare,
    ],
  );
  return {
    layer,
    /** Where the page draws the pins: their holder, and the marks that join. */
    pinsPage,
    turnOf,
    /** Notes the view's turn as the scene tells it, for LiDAR's arrows. */
    noteTurn,
  };
}

const XYZ = 3;

/**
 * The ground the scan's mesh covers, moved by the map's line-up: the mesh is in scene space, x east
 * and z south, and lies where the line-up puts it.
 */
function useScanGround(
  mesh: StudioScreen['lidar']['mesh'],
  lineUp: { readonly east: number; readonly north: number },
): ClearGround | null {
  const box = useMemo(() => {
    if (mesh === null || mesh.positions.length < XYZ) return null;
    let west = Number.POSITIVE_INFINITY;
    let east = Number.NEGATIVE_INFINITY;
    let south = Number.POSITIVE_INFINITY;
    let north = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < mesh.positions.length; i += XYZ) {
      const x = mesh.positions[i] ?? 0;
      const z = mesh.positions[i + 2] ?? 0;
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, -z);
      north = Math.max(north, -z);
    }
    return { west, east, south, north };
  }, [mesh]);
  return useMemo(
    () =>
      box === null
        ? null
        : {
            west: box.west + lineUp.east,
            east: box.east + lineUp.east,
            south: box.south + lineUp.north,
            north: box.north + lineUp.north,
          },
    [box, lineUp.east, lineUp.north],
  );
}
