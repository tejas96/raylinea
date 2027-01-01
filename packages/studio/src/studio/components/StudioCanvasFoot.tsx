'use client';
import type { FootHolder, StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { RefObject } from 'react';
import type { footRefsOf } from './canvas-foot';
import { StudioMaterialPicker } from './StudioMaterialPicker';
import { StudioRoofsList } from './StudioRoofsList';
import { StudioSunFoot } from './StudioSunChart';

/**
 * The parts the canvas opens at its foot in the bar's place: the sun's chart, the roofs' list, the
 * slot a phone's picture and Objects panels open in, and the roof's material picker. Each takes the
 * foot's measure only while it holds the foot.
 */
export function StudioCanvasFoot({
  studio,
  words,
  holder,
  upright,
  foot,
  slot,
  bottom,
}: {
  studio: StudioScreen;
  words: StudioCanvasWords;
  holder: FootHolder;
  /** An upright phone: the sun's chart opens at the foot. */
  upright: boolean;
  foot: ReturnType<typeof footRefsOf>;
  /** The node a phone's picture and Objects panels open in. */
  slot: (node: HTMLDivElement | null) => void;
  /** The foot's measure, for the material picker that stands over every other part. */
  bottom: RefObject<HTMLDivElement | null>;
}) {
  return (
    <>
      {holder === 'sun' ? (
        <StudioSunFoot studio={studio} words={words} phone={upright} footRef={foot.sun} />
      ) : null}
      {studio.panel.open === 'roofs' ? (
        <StudioRoofsList footRef={foot.roofs} studio={studio} units={studio.units} words={words} />
      ) : null}
      <div ref={slot} className="hg-studio-foot-slot" />
      {studio.materialPicker === null ? null : (
        <StudioMaterialPicker
          footRef={bottom}
          picker={studio.materialPicker}
          studio={studio}
          words={words}
        />
      )}
    </>
  );
}
