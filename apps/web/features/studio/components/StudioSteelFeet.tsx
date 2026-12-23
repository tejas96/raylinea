'use client';
import type { FeetThingNamed, SteelRoofMoves, SteelThingsView } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioPanelsNote } from './StudioPanelsNote';
import { StudioPanelsNotice } from './StudioPanelsNotice';

/**
 * The legs that met a thing on the floor, once the steel stands: legs with
 * no free place first — each thing they stand on named, the first as the 3D names it, those legs and
 * their feet orange on the 3D while the note shows, the camera there, and
 * its two ways on, a beam over it from the legs beside it, or the row moved in Panels — else one line
 * for the legs that moved off a thing, with *Show*. × lets it be until the next yes; the engineer's
 * list keeps every place.
 */
export function StudioSteelFeet({
  feet,
  moves,
  words,
  units,
  footRef,
}: {
  feet: SteelThingsView;
  moves: SteelRoofMoves;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const said = words.steel.roofs.sheets.feet;
  const { stuck, moved } = feet;
  if (stuck !== null) {
    const thingOf = (one: FeetThingNamed) =>
      one.named === null ? said.thing(one.thing) : said.named(words.objectKind(one.named));
    const things = [stuck, ...stuck.also].map(thingOf);
    return (
      <StudioPanelsNotice
        title={said.stuck(stuck.legs, things)}
        lines={[stuck.beam ? said.stuckWhy(stuck.legs) : said.stuckEnd(stuck.legs)]}
        words={words}
        footRef={footRef}
        onClose={moves.feetSeen}
        wide
        act={
          <>
            <Button variant={stuck.beam ? 'ghost' : 'primary'} size="md" onClick={moves.toPanels}>
              {said.moveRow}
            </Button>
            {stuck.beam ? (
              <Button variant="primary" size="md" onClick={moves.beamOver}>
                {said.beam}
              </Button>
            ) : null}
          </>
        }
      />
    );
  }
  if (moved === null) return null;
  const by = format.steelLength(moved.byM, units);
  return (
    <StudioPanelsNote
      title={said.show}
      glyph="info"
      line={said.moved(moved.lines, by, said.thing(moved.thing))}
      act={
        <Button variant="ghost" size="md" onClick={moves.lookFeet}>
          {said.show}
        </Button>
      }
      close={words.closeCard}
      onClose={moves.feetSeen}
      footRef={footRef}
    />
  );
}
