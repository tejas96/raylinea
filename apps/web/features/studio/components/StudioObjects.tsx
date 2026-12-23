'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ObjectShown } from '@raylinea/data/react';
import type { GuideSpan } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';

import { memo, useEffect, useMemo } from 'react';
import { type Material, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { type ObjectsLook, PartInstances } from './ObjectPartInstances';
import { modelGroupsOf, shownFileOf, useModelParts } from './object-models';
import { useObjectSky } from './object-motion-drive';
import type { ObjectLengthInScene } from './objects-bar-note';
import { Ring, ThingMarks } from './StudioObjectMarks';
import { PlainShapes } from './StudioObjectsPlain';

/**
 * What stands on and round the roof, in 3D: each kind's real model, one instanced
 * mesh per model, level and look, so many things cost few draw calls; found things and the copy
 * waiting for a tap as glass; a ring under each found or picked thing; the keep-clear band round
 * the picked one. Scene space: x east, y up, z south.
 */

/** Glass lets the model and the picture through. */
const GLASS_OPACITY = 0.38;

function useGlass(palette: ThemePalette): Material {
  const glass = useMemo(
    () =>
      new MeshStandardMaterial({
        color: palette['scene-roof-glass'],
        transparent: true,
        opacity: GLASS_OPACITY,
        roughness: 0.15,
        metalness: 0,
        depthWrite: false,
      }),
    [palette],
  );
  useEffect(() => () => glass.dispose(), [glass]);
  return glass;
}

/** The things of the Objects step, drawn inside the scene's scale tween. */
export const StudioObjects = memo(function StudioObjects({
  things,
  palette,
  sunLabel,
  lengths,
  openLength,
  guides,
  guidesUpM,
  moving,
  skyShare,
}: {
  things: readonly ObjectShown[];
  palette: ThemePalette;
  /** With the Sun on, the picked thing's share of its roof's yearly sun (frame 14). */
  sunLabel: TranslatedText | null;
  /** The lengths to the two nearest sides of the thing in hand (frames 7, 10). */
  lengths: readonly ObjectLengthInScene[];
  /** A tap on a length opens its box; `null` for a reader. */
  openLength: ((side: number) => void) | null;
  /** The walls and edges the thing in hand is pulled flush to, drawn at its foot. */
  guides: readonly GuideSpan[];
  guidesUpM: number;
  /** The models' own motion plays: the 3D view at full detail, no reduced motion. */
  moving: boolean;
  /** The sky's share of the light now, which the models' sky reflection follows. */
  skyShare: number;
}) {
  const glass = useGlass(palette);
  const plain = useMemo(
    () => new MeshStandardMaterial({ color: palette['scene-wall'], roughness: 0.9 }),
    [palette],
  );
  useEffect(() => () => plain.dispose(), [plain]);
  const sky = useObjectSky(palette);
  const look = useMemo<ObjectsLook>(() => ({ sky, skyShare, moving }), [sky, skyShare, moving]);
  const groups = useMemo(() => modelGroupsOf(things), [things]);
  const shadowOnly = useMemo(
    () => new MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    [],
  );
  useEffect(() => () => shadowOnly.dispose(), [shadowOnly]);
  const files = useMemo(
    () => [...new Set([...groups.keys()].map((key) => key.split('#')[0] ?? ''))],
    [groups],
  );
  const { come: parts, failed } = useModelParts(files);
  // A thing whose model could not be read is still drawn: as its plain box.
  const plainThings = things.filter((thing) => {
    const file = shownFileOf(thing);
    return thing.model === null || thing.drawn === 'box' || (file !== null && failed.has(file));
  });
  return (
    <group>
      {[...groups].map(([key, group]) => {
        const [file = '', kind] = key.split('#');
        const model = parts.get(file);
        return model?.map((part, i) => (
          <PartInstances
            // biome-ignore lint/suspicious/noArrayIndexKey: a model's parts keep their order
            key={`${key}:${i}`}
            part={part}
            things={group}
            glass={kind === 'glass' ? glass : null}
            shadowOnly={kind === 'shade' ? shadowOnly : null}
            look={look}
          />
        ));
      })}
      <PlainShapes things={plainThings} glass={glass} plain={plain} />
      {things.map((thing) =>
        thing.ring === null ? null : (
          <Ring key={`ring:${thing.id}`} thing={thing} palette={palette} />
        ),
      )}
      <ThingMarks {...{ things, palette, sunLabel, lengths, openLength, guides, guidesUpM }} />
    </group>
  );
});
