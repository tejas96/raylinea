'use client';
import {
  type GroundTile,
  groundRoomOf,
  loupeTilesOfGround,
  patchHolds,
  roofPatchOfGround,
  type SkyGroundLaid,
  viewTilesOfGround,
  viewZoomOfGround,
  widerWantedFor,
} from '@raylinea/data/react';
import { type GroundBox, type GroundPoint, TILE_ZOOM_MAX } from '@raylinea/domain';
import { memo, useEffect, useMemo, useState } from 'react';
import { useGroundView, useSeenPast } from '../hooks/use-ground-view';
import { groundPictureOf } from './ground-picture-build';
import { GroundLayer, type GroundPicture } from './StudioGroundLayer';
import { StudioGroundTiles } from './StudioGroundTiles';
import { StudioPictureGround, sharpOrderOf } from './StudioPictureGround';

const NO_TILES: readonly GroundTile[] = [];
/** The roof patch draws over every view tile. */
const PATCH_ORDER_STEP = 0.5;

/**
 * The 3D view's sharp patch round the standing roofs (Reslink's rule, `roofPatchOfGround`): at
 * most 16 tiles drawn onto one canvas, laid over the wide picture with a faded edge, and the
 * picture the roof tops wear. Built once, and again only when a roof stands outside it, so roof
 * colours never change as the view zooms. No view tiles are asked in 3D: its cost stays flat.
 */
function RoofPatch({
  laid,
  roofs,
  page,
  order,
  light,
  onPatch,
}: {
  laid: SkyGroundLaid;
  /** The standing roofs' ground, in the picture's own metres; `null` before a roof. */
  roofs: GroundBox | null;
  page: string;
  order: number;
  light: number;
  onPatch: (picture: GroundPicture | null) => void;
}) {
  const [tiles, setTiles] = useState<readonly GroundTile[]>(NO_TILES);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the roofs' edges are what moves it
  useEffect(() => {
    setTiles((now) => (patchHolds(now, roofs) ? now : roofPatchOfGround(laid, roofs)));
  }, [laid, roofs?.west, roofs?.east, roofs?.south, roofs?.north]);
  const [patch, setPatch] = useState<GroundPicture | null>(null);
  useEffect(() => {
    if (tiles.length === 0) return;
    let live = true;
    let made: GroundPicture | null = null;
    void groundPictureOf(tiles, page, true, 0).then((built) => {
      made = built;
      if (live) setPatch(built);
      else built?.texture.dispose();
    });
    return () => {
      live = false;
      made?.texture.dispose();
    };
  }, [tiles, page]);
  useEffect(() => {
    onPatch(patch);
    return () => onPatch(null);
  }, [patch, onPatch]);
  return patch === null ? null : (
    <GroundLayer ground={patch} order={order} opacity={1} light={light} />
  );
}

/**
 * The site's ground from its ground plan (the owner's plan of 11 Dec 2026): Google's
 * wide picture, the wider one round it once the view shows ground past the wide one — in the top
 * view its edge sharp on the page round it, in 3D faded into the plain ground — and Google's sharp
 * tiles where the top view stretches the picture under them. It lies at the sky picture's place, stretched about the pin by
 * the design's own scale (`scale`); laid `under` another picture (the straight-down one, or your
 * own in Compare) it is drawn first.
 */
export const StudioSkyGround = memo(function StudioSkyGround({
  laid,
  scale,
  page,
  side,
  under,
  top,
  small,
  still,
  light = 1,
  onSharp,
  onAround,
  onFailed,
  onShownZooms,
  onPatch,
  roofs,
  loupe,
  over,
}: {
  laid: SkyGroundLaid;
  scale: number;
  page: string;
  /** The plain ground's side (`sceneRoomOf`). */
  side: number;
  under: boolean;
  /** The top view: only it loads tiles for the view. */
  top: boolean;
  small: boolean;
  still: boolean;
  light?: number;
  onSharp: (picture: GroundPicture | null) => void;
  onAround: (picture: GroundPicture | null) => void;
  /** Google refused the wide picture: the studio falls back for this opening. */
  onFailed: () => void;
  /** Told the zooms on screen past the wide picture's (the wider one's, the sharpest tiles'). */
  onShownZooms: (zooms: readonly number[]) => void;
  /** Told the 3D roof patch once built (`RoofPatch`); `null` outside 3D. */
  onPatch: (picture: GroundPicture | null) => void;
  /** The standing roofs' ground, in the scene's metres (`scale` applied). */
  roofs: GroundBox | null;
  /** The loupe's spot, in the scene's metres: the 4 tiles round it load one zoom sharper. */
  loupe: GroundPoint | null;
  /** The solid part of a picture over this ground (the straight-down one), in its own metres. */
  over: GroundBox | null;
}) {
  const view = useGroundView(top, scale);
  // The wider picture is one more Google picture: asked only once ground past the wide one shows,
  // then kept for the opening.
  const [widerShown, setWiderShown] = useState(false);
  const seenPast = useSeenPast(!top, scale, laid.wide);
  const wanted = (view !== null && widerWantedFor(laid, view)) || seenPast;
  useEffect(() => {
    if (wanted) setWiderShown(true);
  }, [wanted]);
  const wide = useMemo(() => [laid.wide], [laid]);
  // The square the camera keeps to: in the top view the wider picture is cut to it, and the tiles
  // are laid afresh should it change (a design's mount changed), so none keeps an old cut.
  const { west, south, east, north } = groundRoomOf(laid);
  const square = useMemo(() => ({ west, south, east, north }), [west, south, east, north]);
  const squareKey = `${west} ${south} ${east} ${north}`;
  const around = useMemo(() => (widerShown ? [laid.wider] : []), [laid, widerShown]);
  const tiles = useMemo(() => {
    if (view === null) return NO_TILES;
    const seen = viewTilesOfGround(laid, view, over);
    if (loupe === null) return seen;
    // The loupe magnifies the view: the 4 tiles round its spot one zoom sharper than the view's.
    const viewZoom = Math.max(laid.plan.wide.zoom, ...seen.map((tile) => tile.zoom));
    const spot = { east: loupe.east / scale, north: loupe.north / scale };
    return [...seen, ...loupeTilesOfGround(laid, spot, Math.min(viewZoom + 1, TILE_ZOOM_MAX))];
  }, [laid, view, loupe, scale, over]);
  const [sharpest, setSharpest] = useState<number | null>(null);
  const widerZoom = wanted && widerShown ? laid.plan.wider.zoom : null;
  useEffect(() => {
    onShownZooms([widerZoom, sharpest].filter((zoom): zoom is number => zoom !== null));
  }, [widerZoom, sharpest, onShownZooms]);
  return (
    <>
      <StudioPictureGround
        pieces={wide}
        around={around}
        strip={laid.creditStrip}
        page={page}
        side={side}
        seeThrough
        pageRound={top ? square : null}
        under={under}
        light={light}
        onSharp={onSharp}
        onAround={onAround}
        onFailed={onFailed}
      />
      {top ? null : (
        <RoofPatch
          laid={laid}
          roofs={
            roofs === null
              ? null
              : {
                  west: roofs.west / scale,
                  east: roofs.east / scale,
                  south: roofs.south / scale,
                  north: roofs.north / scale,
                }
          }
          page={page}
          order={sharpOrderOf(under) + PATCH_ORDER_STEP}
          light={light}
          onPatch={onPatch}
        />
      )}
      <StudioGroundTiles
        key={squareKey}
        tiles={tiles}
        session={laid.plan.tiles.address}
        wideZoom={laid.plan.wide.zoom}
        sharpOrder={sharpOrderOf(under)}
        viewZoom={view === null ? null : viewZoomOfGround(laid, view)}
        light={light}
        small={small}
        still={still}
        onSharpest={setSharpest}
      />
    </>
  );
});
