'use client';
import type {
  SkyGround,
  SkyGroundWire,
  SkyPicturePiece,
  SkyPictureWire,
} from '@raylinea/contracts';
import {
  boxHolds,
  boxShared,
  boxWithoutStrip,
  creditAt,
  creditStripOf,
  type GroundBox,
  type GroundPoint,
  type LaidTile,
  metresPerPixelAt,
  type Read,
  ringBox,
  roofPatchOf,
  type TileView,
  tileAddressOf,
  tileKeyOf,
  tilesCovering,
  tilesRound,
  viewTilesOf,
  viewZoomOf,
} from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useRepositories } from './context';
import { useRead } from './read';

/** The ground plan is asked again this long before its tile session ends. */
const RENEW_BEFORE_MS = 60_000;
/** A browser's longest timer, about 24.8 days: a later renewal waits for the next opening. */
const LONGEST_WAIT_MS = 2_147_483_647;
/**
 * The line-up reads Google's zoom 18 — the picture today's roofs were lined up on — over the
 * height map's ground, which reaches at most 100 m from the pin: this half-side covers it.
 */
const LINE_UP_ZOOM = 18;
const LINE_UP_HALF_M = 110;

/** How the studio's ground is drawn this opening: still asked, the plan, or the fallback. */
export type SkyGroundChoice = 'waiting' | 'ground' | 'fallback';

/**
 * The ground plan or the fallback: the plan while it is asked, the fallback when the
 * route failed (an api older than it answers 404), answered none, or its wide picture did not load
 * in the browser (`refused`) — then today's sky picture route draws the ground.
 */
export function groundChoiceOf(read: Read<SkyGroundWire>, refused: boolean): SkyGroundChoice {
  if (refused || read.kind === 'failed') return 'fallback';
  if (read.kind !== 'ready') return 'waiting';
  return read.value.kind === 'ground' ? 'ground' : 'fallback';
}

/** The wait until the plan is asked again: a minute before its tile session ends. */
export function renewalOf(plan: SkyGroundWire | undefined, now: number): number | false {
  if (plan?.kind !== 'ground') return false;
  const wait = Date.parse(plan.tiles.endsAt) - RENEW_BEFORE_MS - now;
  return Math.min(Math.max(wait, RENEW_BEFORE_MS), LONGEST_WAIT_MS);
}

/**
 * The site's ground plan (the owner's plan of 11 Dec 2026), asked once per opening
 * and again before its tile session ends. The browser loads its pictures and tiles from Google.
 */
export function useSkyGround(
  designId: string,
  enabled: boolean,
  designKey: readonly unknown[],
): Read<SkyGroundWire> {
  const repositories = useRepositories();
  const query = useQuery({
    queryKey: [...designKey, 'sky-ground'],
    queryFn: ({ signal }) => repositories.studio.skyGround(designId, signal),
    enabled,
    staleTime: Number.POSITIVE_INFINITY,
    refetchInterval: (query) => renewalOf(query.state.data, Date.now()),
    gcTime: 0,
  });
  return useRead(query);
}

/** A picture of the plan as a piece of the sky picture: its address and its ground. */
const pieceOf = ({ address, west, south, east, north }: SkyGround['wide']): SkyPicturePiece => ({
  image: address,
  west,
  south,
  east,
  north,
});

/**
 * The plan in the sky picture's own shape, so every reader of the sky picture reads it unchanged:
 * the wide picture is its piece and sets the opening view, Google's sharpest at the pin its
 * sharpness and how close the camera comes, and Google's line its credit. The wider picture and
 * the tiles ride beside it (`SkyGroundShown`).
 */
export function skyPictureOfGround(plan: SkyGround): Extract<SkyPictureWire, { kind: 'picture' }> {
  return {
    kind: 'picture',
    source: plan.source,
    credit: creditAt(plan.credits, plan.wide.zoom),
    metresPerPixel: metresPerPixelAt(plan.pin.latitude, plan.sharpestZoom),
    takenOn: null,
    pieces: [pieceOf(plan.wide)],
    around: [],
    aroundMetresPerPixel: plan.wide.metresPerPixel,
  };
}

/** A tile as a piece the page loads: its address and the ground it covers. */
export const tilePieceOf = (plan: SkyGround, tile: LaidTile): SkyPicturePiece => ({
  image: tileAddressOf(plan.tiles.address, tile),
  ...tile.box,
});

/**
 * What the automatic line-up reads from the plan: always Google's zoom 18 over the height map, so
 * a saved roof's heights stay where they were read — the wide picture itself on a roof design
 * (the same picture as the sky picture route's surround, credit strip and all, in its pixels and
 * its box alike), else the zoom 18 tiles round the pin (at most 9).
 */
export function lineUpPiecesOfGround(plan: SkyGround): readonly SkyPicturePiece[] {
  if (plan.wide.zoom === LINE_UP_ZOOM) return [pieceOf(plan.wide)];
  const half = LINE_UP_HALF_M;
  const box = { west: -half, south: -half, east: half, north: half };
  return tilesCovering(plan.pin, box, LINE_UP_ZOOM).map((tile) => tilePieceOf(plan, tile));
}

/**
 * The ground plan as the ground lays it: the wide and wider pictures as pieces whose
 * boxes leave out the credit strip Google burns into a Static picture's foot. The strip is cut by
 * layer: the Static pictures carry it, the tiles none.
 */
export interface SkyGroundLaid {
  readonly plan: SkyGround;
  readonly creditStrip: number;
  readonly wide: SkyPicturePiece;
  readonly wider: SkyPicturePiece;
}

export function skyGroundLaidOf(plan: SkyGround): SkyGroundLaid {
  const creditStrip = creditStripOf(plan.source);
  const laid = (picture: SkyGround['wide']) => boxWithoutStrip(pieceOf(picture), creditStrip);
  return { plan, creditStrip, wide: laid(plan.wide), wider: laid(plan.wider) };
}

/**
 * A tile as the ground lays it: its key, its zoom, its address, the ground it covers, and the part
 * of it drawn — inside the ground the camera keeps to (`groundRoomOf`), so a tile across the edge
 * never shows past it; `null` for a tile wholly outside.
 */
export interface GroundTile extends SkyPicturePiece {
  readonly key: string;
  readonly zoom: number;
  readonly shown: GroundBox | null;
}

const groundTileOf = (laid: SkyGroundLaid, tile: LaidTile): GroundTile => ({
  key: tileKeyOf(tile),
  zoom: tile.zoom,
  shown: boxShared(tile.box, groundRoomOf(laid)),
  ...tilePieceOf(laid.plan, tile),
});

/**
 * Whether the view shows ground past the wide picture, inside the reach: only then is the wider
 * picture loaded (a Google picture of its own, bought only when zoomed out).
 */
export function widerWantedFor(laid: SkyGroundLaid, view: TileView): boolean {
  if (view.corners.length < 3) return false;
  const inReach = boxShared(ringBox(view.corners), laid.plan.reach);
  return inReach !== null && !boxHolds(laid.wide, inReach);
}

/**
 * The ground the camera keeps to on the plan, and the only ground tiles are asked for: the site's
 * reach — a square 730 m across for a roof design, 3 km for ground (the owner's rulings) — and
 * never past the wider picture, where a thin strip of plain ground would cost tiles.
 * Where the wider picture is narrower than the reach — a roof design north of about 17° N, and at
 * its foot, where Google's credit is cut off — the square is the picture.
 */
export const groundRoomOf = (laid: SkyGroundLaid): GroundBox =>
  boxShared(laid.plan.reach, laid.wider) ?? laid.plan.reach;

/**
 * The tiles a view loads (domain's `viewTilesOf`), over the wide and wider pictures as laid; none
 * under a picture lying over the ground (`over`, the straight-down one), and none past the ground
 * the camera keeps to (`groundRoomOf`), which the top view's farthest shows whole with room round.
 */
export function viewTilesOfGround(
  laid: SkyGroundLaid,
  view: TileView,
  over: GroundBox | null,
): readonly GroundTile[] {
  const { plan } = laid;
  const under = [laid.wider, laid.wide].map(({ west, south, east, north }, i) => ({
    zoom: i === 0 ? plan.wider.zoom : plan.wide.zoom,
    box: { west, south, east, north },
  }));
  const ground = {
    pin: plan.pin,
    reach: groundRoomOf(laid),
    areas: plan.zoomAreas,
    under,
    over: over === null ? [] : [over],
  };
  return viewTilesOf(ground, view).map((tile) => groundTileOf(laid, tile));
}

/**
 * The 3D view's sharp patch round the standing roofs (domain's `roofPatchOf`), no coarser than one
 * zoom sharper than the wide picture; with no roof, round the pin.
 */
export function roofPatchOfGround(
  laid: SkyGroundLaid,
  roofs: GroundBox | null,
): readonly GroundTile[] {
  const { plan } = laid;
  return roofPatchOf(plan.pin, plan.zoomAreas, roofs, plan.wide.zoom + 1).map((tile) =>
    groundTileOf(laid, tile),
  );
}

/**
 * The loupe's 2 × 2 tiles round a spot at a zoom (it magnifies, so one zoom sharper is asked); none
 * past the ground the camera keeps to.
 */
export function loupeTilesOfGround(
  laid: SkyGroundLaid,
  spot: GroundPoint,
  zoom: number,
): readonly GroundTile[] {
  return tilesRound(laid.plan.pin, spot, zoom, 2)
    .map((tile) => groundTileOf(laid, tile))
    .filter((tile) => tile.shown !== null);
}

/**
 * Google's credit for what shows, in full (Google's rule): the line of each zoom on screen — the
 * wide picture's, the wider one's where it shows, the sharpest tiles' — once each.
 */
export function groundCreditOf(laid: SkyGroundLaid, zooms: readonly number[]): string {
  const lines = [laid.plan.wide.zoom, ...zooms].map((zoom) => creditAt(laid.plan.credits, zoom));
  // Lines that open alike ("Imagery ©2026") name their owners once, in one line.
  const opened = new Map<string, string[]>();
  for (const line of lines) {
    const [, opening = line, owners = ''] = CREDIT_LINE.exec(line) ?? [];
    const known = opened.get(opening) ?? [];
    for (const owner of owners.split(', '))
      if (owner !== '' && !known.includes(owner)) known.push(owner);
    opened.set(opening, known);
  }
  return [...opened]
    .filter(([opening]) => opening !== '')
    .map(([opening, owners]) =>
      [opening, owners.join(', ')].filter((part) => part !== '').join(' '),
    )
    .join(' · ');
}

/** Google's line: its opening ("Imagery ©2026"), then its owners, comma separated. */
const CREDIT_LINE = /^(.*?©\s*\d{4})\s+(.*)$/;

/** Whether a roof patch's tiles still cover the standing roofs: else it is built again. */
export function patchHolds(tiles: readonly GroundTile[], roofs: GroundBox | null): boolean {
  if (tiles.length === 0 || roofs === null) return false;
  const corners = tiles.flatMap((tile) => [
    { east: tile.west, north: tile.south },
    { east: tile.east, north: tile.north },
  ]);
  return boxHolds(ringBox(corners), roofs);
}

/** The zoom the view draws tiles at: a kept tile much sharper than it is not drawn. */
export const viewZoomOfGround = (laid: SkyGroundLaid, view: TileView): number =>
  viewZoomOf(laid.plan.pin, view);
