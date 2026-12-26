'use client';
import { type ObjectShown, objectSizeHandles } from '@raylinea/data/react';
import { useFrame, useThree } from '@react-three/fiber';
import { type RefObject, useEffect, useRef } from 'react';
import { type Group, Vector3 } from 'three';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { clearOfKnob, figureOf, outFrom } from './object-gap-figures';
import type { ObjectsInScene } from './objects-bar-note';
import { flatFootprintOf, footprintOf } from './objects-flat-shapes';
import { turnHandleOf } from './objects-turn-handle';
import { barsOver, type MarkBox, overlaps } from './row-handle-place';
import { type SceneScreen, screenOfFrame } from './scene-screen';

/**
 * The scene's half of the Objects layer (`StudioObjectsOverlay`): each frame it puts the things'
 * tags on their things, the turn knob where the turn handle stands (`turnHandleOf`, the same point
 * a press is tried at), and the picked thing's bar just over the thing — under it where the room
 * at the top runs out — kept inside the map, clear of the bars at its top and foot. Laid through
 * the group's own place, so the picture's stretch (`StudioScaleTween`) moves them with the things.
 */

/** The bar stands this far from the thing, and this far inside the map's edges, in CSS pixels. */
const BAR_GAP_PX = 12;
const EDGE_PX = 8;
/** The knob's half width on the page, and a gap figure's half size, which the bar keeps clear of. */
const KNOB_HALF_PX = 16;
const FIGURE_HALF_PX = { across: 32, down: 12 } as const;
/** Half of a tag's picture on the page: one that would cover a gap figure, the knob or a tag steps aside. */
const TAG_HALF_PX = 7;
/** A tag stands just over its thing, as Reslink's does, so the thing's shape stays in sight. */
const TAG_GAP_PX = 2;

type Point = { readonly x: number; readonly y: number };
type At = (east: number, up: number, north: number) => Point | null;

const scratch = new Vector3();

/** The element stood with its middle on a point, or hidden where the point is behind the camera. */
function standAt(node: HTMLElement, at: Point | null) {
  node.dataset.hidden = String(at === null);
  if (at !== null) node.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
}

/** Whether every point lies past one edge of the map: the thing is out of sight. */
const outside = (
  points: readonly Point[],
  map: { readonly width: number; readonly height: number },
) =>
  points.every((point) => point.x < 0) ||
  points.every((point) => point.x > map.width) ||
  points.every((point) => point.y < 0) ||
  points.every((point) => point.y > map.height);

/** Where the bar's top-left corner stands: over the box, else under it, inside the map and beside an open list. */
function barCorner(
  box: { readonly top: number; readonly bottom: number; readonly middle: number },
  bar: { readonly width: number; readonly height: number },
  map: { readonly width: number; readonly height: number },
  free: { readonly top: number; readonly bottom: number; readonly start: number },
): Point {
  const top = free.top + EDGE_PX;
  const bottom = map.height - free.bottom - EDGE_PX - bar.height;
  const over = box.top - BAR_GAP_PX - bar.height;
  const y = over >= top ? over : box.bottom + BAR_GAP_PX;
  const right = map.width - EDGE_PX - bar.width;
  return {
    x: Math.max(free.start + EDGE_PX, Math.min(right, box.middle - bar.width / 2)),
    y: Math.max(top, Math.min(bottom, y)),
  };
}

export function ObjectsFollower({
  objects,
  screen,
  free,
  wordsAt,
}: {
  objects: ObjectsInScene;
  screen: SceneScreen;
  /** The room the bars and an open list take at the map's edges, in CSS pixels. */
  free: Pick<ChromeRoom, 'top' | 'bottom' | 'start' | 'foot' | 'tools'>;
  /** The words about the rows: beside the knob of the one in hand, and of those that stay. */
  wordsAt: RefObject<readonly MarkBox[]>;
}) {
  const { nodes } = objects;
  const anchor = useRef<Group>(null);
  const latest = useRef({ objects, free, byId: new Map<string, ObjectShown>() });
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    latest.current = {
      objects,
      free,
      byId: new Map(objects.shown.map((thing) => [thing.id, thing])),
    };
    // The scene draws only on a change: the page's parts, new or moved, are placed on the next frame.
    invalidate();
  }, [objects, free, invalidate]);
  useEffect(() => {
    nodes.redraw = invalidate;
    return () => {
      nodes.redraw = null;
    };
  }, [nodes, invalidate]);
  useFrame(({ camera, size }) => {
    const group = anchor.current;
    if (group === null) return;
    const project = screenOfFrame(screen, camera, size);
    const at = (east: number, up: number, north: number) => {
      scratch.set(east, up, -north).applyMatrix4(group.matrixWorld);
      return project(scratch.x, scratch.y, scratch.z);
    };
    const { objects: now, byId, free: room } = latest.current;
    const picked = now.shown.find((thing) => thing.ring === 'picked');
    const knob = picked === undefined || nodes.knob === null ? null : knobAt(now, picked, at);
    if (nodes.knob !== null) standAt(nodes.knob, knob);
    // The gap figures read it to keep clear of it (`SideLengths`).
    nodes.knobAt = knob;
    placeSizes(nodes.sizes, now, at);
    const figures = figuresOf(now, at, knob);
    const taken = takenBy({ figures, knob, room, words: wordsAt.current }, size.height);
    placeTags(nodes.tags, { byId, flat: now.flat, at }, taken);
    if (picked === undefined || nodes.bar === null) return;
    // The bar's size, read once as it comes and kept by the page as it changes (`useBarSize`).
    nodes.barSize ??= { width: nodes.bar.offsetWidth, height: nodes.bar.offsetHeight };
    const facts = { picked, flat: now.flat, knob, figures, at };
    placeBar(nodes.bar, nodes.barSize, facts, size, room);
  });
  return <group ref={anchor} />;
}

/** What stands on the page already, which no tag may cover. */
function takenBy(
  {
    figures,
    knob,
    room,
    words,
  }: {
    readonly figures: readonly Point[];
    readonly knob: Point | null;
    readonly room: Pick<ChromeRoom, 'foot' | 'tools'>;
    readonly words: readonly MarkBox[];
  },
  height: number,
): MarkBox[] {
  const { across, down } = FIGURE_HALF_PX;
  return [
    ...figures.map(({ x, y }) => ({ x, y, halfX: across, halfY: down })),
    ...(knob === null ? [] : [{ ...knob, halfX: KNOB_HALF_PX, halfY: KNOB_HALF_PX }]),
    ...barsOver(room, height),
    ...words,
  ];
}

/** The picked thing's bar over its box on the page — the model's top and foot, and the knob. */
function placeBar(
  bar: HTMLElement,
  barSize: { readonly width: number; readonly height: number },
  facts: {
    picked: ObjectShown;
    flat: boolean;
    knob: Point | null;
    /** The gap figures round it, on the page: the bar keeps clear of those under its width. */
    figures: readonly Point[];
    at: At;
  },
  size: { readonly width: number; readonly height: number },
  free: { readonly top: number; readonly bottom: number; readonly start: number },
) {
  const { picked, flat, knob } = facts;
  const ups = flat ? [0] : [picked.footM, picked.footM + picked.height];
  // Flat, a pole's bar stands over its base, never its wires' span.
  const points = (flat ? flatFootprintOf(picked) : footprintOf(picked)).flatMap((corner) =>
    ups.map((up) => facts.at(corner.east, up, corner.north)),
  );
  const seen = points.filter((point): point is Point => point !== null);
  // A thing panned or turned out of the map takes its bar with it: no bar points at nothing.
  if (seen.length === 0 || outside(seen, size)) {
    bar.dataset.hidden = 'true';
    return;
  }
  bar.dataset.hidden = 'false';
  if (knob !== null) {
    seen.push({ x: knob.x, y: knob.y - KNOB_HALF_PX }, { x: knob.x, y: knob.y + KNOB_HALF_PX });
  }
  const xs = seen.map((point) => point.x);
  const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
  const reach = barSize.width / 2 + FIGURE_HALF_PX.across;
  for (const figure of facts.figures) {
    if (Math.abs(figure.x - middle) > reach) continue;
    seen.push(
      { x: figure.x, y: figure.y - FIGURE_HALF_PX.down },
      { x: figure.x, y: figure.y + FIGURE_HALF_PX.down },
    );
  }
  const ys = seen.map((point) => point.y);
  const box = { top: Math.min(...ys), bottom: Math.max(...ys), middle };
  const corner = barCorner(box, barSize, size, free);
  bar.style.transform = `translate(${corner.x}px, ${corner.y}px)`;
}

/** The gap figures on the page, where `SideLengths` stands them. */
function figuresOf(objects: ObjectsInScene, at: At, knob: Point | null): Point[] {
  return objects.lengths.flatMap((length) => {
    const [east, up, south] = figureOf(length, length.upM);
    const middle = at(east, up, -south);
    const edge = at(length.from.east, length.upM, length.from.north);
    if (middle === null || edge === null) return [];
    const out = outFrom([edge.x, edge.y], [middle.x, middle.y]);
    // As `SideLengths` stands it: out from under the turn knob.
    const [x, y] = knob === null ? out : clearOfKnob(knob, out);
    return [{ x, y }];
  });
}

/**
 * Each tag just over its thing, in the order the things are drawn; a tag that would cover a gap
 * figure, the knob or a tag already placed steps aside, so a zoomed-out plan stays readable.
 */
function placeTags(
  tags: ReadonlyMap<string, HTMLElement>,
  facts: { byId: ReadonlyMap<string, ObjectShown>; flat: boolean; at: At },
  taken: MarkBox[],
) {
  for (const [id, node] of tags) {
    const thing = facts.byId.get(id);
    const point = thing === undefined ? null : tagPointOf(thing, facts);
    const box = point === null ? null : { ...point, halfX: TAG_HALF_PX, halfY: TAG_HALF_PX };
    if (box === null || taken.some((each) => overlaps(each, box))) {
      node.dataset.hidden = 'true';
      continue;
    }
    taken.push(box);
    standAt(node, point);
  }
}

/**
 * Where a thing's tag stands: in the top view, in the middle of its flat shape (owner 2026-12-09);
 * in 3D, over the middle of its top on the page.
 */
function tagPointOf(thing: ObjectShown, facts: { flat: boolean; at: At }): Point | null {
  const up = facts.flat ? 0 : thing.footM + thing.height;
  const corners = footprintOf(thing).map((corner) => facts.at(corner.east, up, corner.north));
  const seen = corners.filter((point): point is Point => point !== null);
  if (seen.length === 0) return null;
  const xs = seen.map((point) => point.x);
  const ys = seen.map((point) => point.y);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  if (facts.flat) return { x, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  return { x, y: Math.min(...ys) - TAG_HALF_PX - TAG_GAP_PX };
}

/** The picked thing's size handles on the page: where `sizeHandlesOf` puts them on the ground. */
function placeSizes(nodes: readonly (HTMLElement | null)[], objects: ObjectsInScene, at: At) {
  const handles = objects.turns ? (objectSizeHandles(objects.shown)?.handles ?? []) : [];
  nodes.forEach((node, index) => {
    if (node === null) return;
    const handle = handles[index];
    standAt(node, handle === undefined ? null : at(handle.at.east, 0, handle.at.north));
  });
}

/** The turn knob's place on the page: the handle `turnHandleOf` gives at this view's scale. */
function knobAt(objects: ObjectsInScene, picked: ObjectShown, at: At): Point | null {
  if (!objects.turns) return null;
  const here = at(picked.at.east, 0, picked.at.north);
  const east = at(picked.at.east + 1, 0, picked.at.north);
  if (here === null || east === null) return null;
  const pixelsPerMetre = Math.hypot(east.x - here.x, east.y - here.y);
  if (pixelsPerMetre === 0) return null;
  const turn = turnHandleOf(objects.shown, 1 / pixelsPerMetre);
  return turn === null ? null : at(turn.handle.east, 0, turn.handle.north);
}
