import {
  type RoadCamera,
  type RoadPanel,
  type RoadPhoto,
  roadAcrossDeg,
  roadCameraOf,
  roadEdgeOnPhoto,
  roadFacingEdges,
  roadLineUpDragged,
  roadLineUpEdge,
  roadPanelsOnPhoto,
  roadScreenOf,
  roadSkyOf,
  roadSkyRuns,
  type SiteLineUp,
} from '@raylinea/domain';
import {
  NO_SKY,
  type RoadDraw,
  type RoadLook,
  type RoadRoofEdge,
  type RoadSky,
} from './road-screen-view';
import type { SunSkyDay, SunSkyNow } from './sun-sky-view';

const NOTHING = { lines: [], panels: [], lineUp: null } as const;
/** The same function for every photo: a part that takes it draws nothing again for a new line-up. */
const coneHalfDeg = (zoom: number) => roadAcrossDeg(zoom) / 2;

/**
 * What the road view draws on a street photo, for a look of the provider's viewer
 * (`use-road-view.ts`): the screen hears the viewer turn on every frame and asks here where the
 * design lands, so the camera's sums stay in one place.
 */
export function roadDrawOf(input: {
  readonly photo: RoadPhoto | null;
  readonly streetM: number;
  readonly lineUp: SiteLineUp;
  readonly edges: readonly RoadRoofEdge[];
  readonly panels: readonly RoadPanel[];
}): RoadDraw {
  const { photo, streetM } = input;
  const cameraOf = (look: RoadLook, lineUp: SiteLineUp): RoadCamera | null =>
    photo === null ? null : roadCameraOf({ photo, streetM, lineUp, ...look });
  return {
    edges: (look, room, lining) => {
      const camera = cameraOf(look, input.lineUp);
      if (camera === null) return NOTHING;
      const facing = roadFacingEdges(camera, input.edges);
      return {
        lines: facing.flatMap((edge) => roadEdgeOnPhoto(camera, edge) ?? []),
        panels: roadPanelsOnPhoto(camera, input.panels, input.edges),
        lineUp: lining ? roadLineUpEdge(camera, facing, room) : null,
      };
    },
    held: (look, grips) => {
      const camera = cameraOf(look, input.lineUp);
      if (camera === null) return [];
      return grips.flatMap((grip) => roadScreenOf(camera, grip.holds) ?? []);
    },
    dragged: (from, grip, to) => {
      const camera = cameraOf(from.look, from.lineUp);
      if (camera === null) return from.lineUp;
      return roadLineUpDragged(from.lineUp, camera, grip.holds, to);
    },
    coneHalfDeg,
    sky: (look, day, now) => {
      const camera = cameraOf(look, input.lineUp);
      return camera === null ? NO_SKY : roadSkyOn(camera, day, now);
    },
  };
}

/** The sky stands far out: the lens's place, and so the line-up, never moves it. */
function roadSkyOn(camera: RoadCamera, day: SunSkyDay, now: SunSkyNow): RoadSky {
  return {
    path: roadSkyRuns(camera, day.path),
    ghosts: day.ghosts.map((ghost) => roadSkyRuns(camera, ghost.path)),
    dots: day.dots.flatMap((dot) => roadSkyOf(camera, dot) ?? []),
    sun: now.sun === null ? null : roadSkyOf(camera, now.sun.toward),
  };
}
