'use client';
import type { DesignDetail, VersionDrawing } from '@raylinea/contracts';
import {
  type FormatPack,
  type RoofFacts,
  type StudioDocument,
  weatherTold,
  wiringRulesOf,
} from '@raylinea/domain';
import { type DrawingAsk, drawingAskOf, stepsWorkedOf } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { ResultReads } from './result-notes-of';
import { useSameData } from './same-data';
import { mountOf, siteOf } from './use-site-form';
import { useSiteWeather } from './use-site-weather';

export interface DrawnFrom extends ResultReads {
  readonly designId: string;
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly formats: FormatPack;
  readonly opened: DesignDetail | null;
}

/** What the drawings of another version of the design are made of, with its steps worked out here as a server does. */
export type AskOfVersion = (version: Pick<VersionDrawing, 'document' | 'site'>) => DrawingAsk;

/**
 * What the papers of a design are drawn from (`ask`); `null` until the steps before are worked out, and while none is
 * open.
 */
export function useDrawingAsk(
  { designId, document, facts, formats, opened, structure, wiring }: DrawnFrom,
  {
    isOpen,
    yearKwh,
    installer,
  }: Pick<DrawingAsk, 'yearKwh'> & {
    readonly isOpen: boolean;
    readonly installer: string | null;
  },
) {
  const weather = useSiteWeather(designId, isOpen, opened?.site ?? null);
  const said = weather.read.kind === 'ready' ? weather.read.value : null;
  const told = useSameData({
    wind: weatherTold(said, 'code_wind'),
    quake: weatherTold(said, 'quake_zone'),
    heat: weatherTold(said, 'heat'),
    sea: weatherTold(said, 'sea_km'),
  });
  /** The place, the market and the people. The year is of the design as it stands: no two versions are told apart by it. */
  const round = useMemo(() => {
    if (!isOpen || opened === null) return null;
    const { design, subject } = opened;
    return {
      ...{ facts, formats, weather: told, yearKwh, installer },
      mount: mountOf(design.mount),
      site: siteOf(opened.site),
      customer: subject.customerName,
      designer: design.createdBy?.name ?? null,
    };
  }, [isOpen, facts, formats, yearKwh, told, opened, installer]);
  const ask = useMemo((): DrawingAsk | null => {
    const waits = structure.kind === 'making' || wiring.kind === 'making';
    if (document === null || round === null || waits) return null;
    return drawingAskOf({
      ...{ ...round, document },
      wired: wiring.kind === 'made' ? wiring.value.wired : null,
      steel: structure.kind === 'made' ? structure.value.steel.answer : null,
    });
  }, [document, round, structure, wiring]);
  const askOf = useMemo(
    () =>
      round &&
      ((({ document: other, site: then }): DrawingAsk => {
        const { name, address } = round.site;
        // Its name and its address are no part of what is built. An older api does not say the site of a version.
        const site = then === undefined ? round.site : { ...siteOf(then), name, address };
        const mount = then === undefined ? round.mount : mountOf(then.mount);
        return drawingAskOf({
          ...{ ...round, document: other, site, mount },
          ...stepsWorkedOf({
            ...{ document: other, facts, latitude: site.pin?.latitude ?? 0 },
            ...{ steel: formats.steel, rules: wiringRulesOf(formats) },
            supplyPhase: site.supplyPhase,
          }),
        });
      }) satisfies AskOfVersion),
    [round, facts, formats],
  );
  return { ask, askOf, weather };
}
