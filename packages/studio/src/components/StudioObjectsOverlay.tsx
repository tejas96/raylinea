'use client';
import {
  type ObjectShown,
  type ObjectsScreen,
  objectSizeHandles,
  type SteadyStudio,
} from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { ShellGlyph } from '@raylinea/ui';
import { useCallback, useEffect, useRef } from 'react';
import { OBJECT_KIND_GLYPH } from './object-kind-glyph';
import type { ObjectsInScene } from './objects-bar-note';
import type { ObjectsOverlayNodes } from './objects-overlay-nodes';

import { lidarShown } from './StudioLidar';
import { StudioObjectBar } from './StudioObjectBar';
import { objectBarBeside } from './StudioObjectPill';

/**
 * The Objects step's layer over the map (owner 2026-12-05: "a 2D view like Reslink's"
 * and "all the controls open near the object"): in the top view each thing's tag — its kind's
 * picture on a small chip, as Reslink tags each obstruction — the picked thing's turn knob, and the
 * picked thing's bar beside it, in the top view and in 3D. The scene moves each of them every
 * frame (`ObjectsFollower`), so they ride the map as it pans, zooms and turns; nothing here is
 * drawn again for it.
 */

/** Tags show while the design has at most this many things: past it they would cover the plan. */
const TAGS_MAX = 60;

/** The things that carry a tag: in the top view, every one but the picked one and the copy in hand. */
export function taggedOf(objects: ObjectsInScene): readonly ObjectShown[] {
  if (!objects.flat || objects.shown.length > TAGS_MAX) return [];
  return objects.shown.filter((thing) => thing.ring !== 'picked' && thing.id !== 'ghost');
}

const PERCENT = 100;

/** A share as a whole percent, a figure and its sign; a share under half a percent says so. */
const percentOf = (share: number) =>
  share > 0 && share * PERCENT < 1 / 2 ? '<1%' : `${Math.round(share * PERCENT)}%`;

/**
 * With the Sun on, what the picked thing takes of its roof's yearly sun, under its bar's acts; turned to
 * cast no shadow, what the roof gains (frames 14 and 15). `null` with nothing to say.
 */
function sunLineOf({ sunShare, picked }: ObjectsScreen, words: StudioCanvasWords) {
  if (sunShare === null || picked === null) return null;
  const share = percentOf(sunShare);
  return picked.castsShadow ? words.objectSunShare(share) : words.objectSunGained(share);
}

export function StudioObjectsOverlay({
  studio,
  scene,
  words,
  onAway,
}: {
  studio: SteadyStudio;
  /** The things as the scene draws them (`useObjectsInScene`). */
  scene: ObjectsInScene;
  words: StudioCanvasWords;
  /** The focus to the map: Delete, Keep or Remove takes the bar away with the focus in it. */
  onAway: () => void;
}) {
  const { objects } = studio;
  const { nodes } = scene;
  const beside = objects.here && objectBarBeside(studio);
  const barRef = useBarSize(nodes);
  const wasBeside = useRef(beside);
  useEffect(() => {
    const gone = wasBeside.current && !beside;
    wasBeside.current = beside;
    if (!gone) return;
    // After the foot's own parts: a pill that replaced the bar (Rows, Mirror) takes the focus first.
    const wait = window.setTimeout(() => {
      if (document.activeElement === null || document.activeElement === document.body) onAway();
    }, 0);
    return () => window.clearTimeout(wait);
  }, [beside, onAway]);
  // The Roof step's plan stays clear; from the Objects step on each thing shows what it is.
  if (studio.step === 'roof') return null;
  const sun = objects.here ? sunLineOf(objects, words) : null;
  const tagged = taggedOf(scene);
  const knob = scene.turns && objects.picked?.turnable === true;
  // The size handles share the knob's room: the top view, a person who may change the design.
  const sizes =
    scene.turns && objects.picked?.found === false
      ? (objectSizeHandles(scene.shown)?.handles.length ?? 0)
      : 0;
  return (
    <div className="hg-studio-objects-layer">
      {tagged.map((thing) => (
        <span
          key={thing.id}
          ref={(node) => {
            if (node === null) nodes.tags.delete(thing.id);
            else nodes.tags.set(thing.id, node);
          }}
          className="hg-studio-object-tag"
          data-hidden="true"
          aria-hidden="true"
        >
          <ShellGlyph name={OBJECT_KIND_GLYPH[thing.kind]} size="sm" tone="current" />
        </span>
      ))}
      {knob ? (
        // A pointer's part: a drag on it turns the thing; a key turns it from the bar or the sheet.
        <span
          ref={(node) => {
            nodes.knob = node;
          }}
          className="hg-studio-object-knob"
          data-hidden="true"
          aria-hidden="true"
        >
          <ShellGlyph name="turn" size="sm" tone="current" />
        </span>
      ) : null}
      {Array.from({ length: sizes }, (_, index) => (
        // A pointer's part: a drag on it resizes the thing; the sheet sets each size by key.
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a handle is its place in the thing's corners
          key={index}
          ref={(node) => {
            nodes.sizes[index] = node;
          }}
          className="hg-studio-object-size"
          data-hidden="true"
          aria-hidden="true"
        />
      ))}
      {beside || sun !== null ? (
        <div ref={barRef} className="hg-studio-glass hg-studio-object-float" data-hidden="true">
          {beside ? (
            <StudioObjectBar
              objects={objects}
              units={studio.units}
              editable={studio.editing.kind === 'editor'}
              lidar={lidarShown(studio)}
              words={words}
            />
          ) : null}
          {sun === null ? null : <span className="hg-studio-object-sun">{sun}</span>}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The bar's node for the scene, and its size kept as it is drawn and as it changes (its name, its
 * acts): the scene places it every frame without reading the page's layout.
 */
function useBarSize(nodes: ObjectsOverlayNodes) {
  const watch = useRef<ResizeObserver | null>(null);
  return useCallback(
    (node: HTMLDivElement | null) => {
      watch.current?.disconnect();
      watch.current = null;
      nodes.bar = node;
      nodes.barSize = null;
      if (node === null) return;
      const observer = new ResizeObserver(() => {
        nodes.barSize = { width: node.offsetWidth, height: node.offsetHeight };
        nodes.redraw?.();
      });
      observer.observe(node);
      watch.current = observer;
    },
    [nodes],
  );
}
