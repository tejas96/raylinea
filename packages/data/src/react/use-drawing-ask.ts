'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  type FormatPack,
  type RoofFacts,
  type StudioDocument,
  weatherTold,
} from '@raylinea/domain';
import { type DrawingAsk, drawingAskOf } from '@raylinea/domain/studio-kernel';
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

/** What the papers of a design are drawn from; `null` until the steps before are worked out, and while none is open. */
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
  const ask = useMemo((): DrawingAsk | null => {
    const waits = structure.kind === 'making' || wiring.kind === 'making';
    if (!isOpen || document === null || opened === null || waits) return null;
    const { design, subject } = opened;
    return drawingAskOf({
      ...{ document, facts, formats, weather: told, yearKwh, installer },
      mount: mountOf(design.mount),
      site: siteOf(opened.site),
      customer: subject.customerName,
      designer: design.createdBy?.name ?? null,
      wired: wiring.kind === 'made' ? wiring.value.wired : null,
      steel: structure.kind === 'made' ? structure.value.steel.answer : null,
    });
  }, [isOpen, document, facts, formats, yearKwh, told, opened, structure, wiring, installer]);
  return { ask, weather };
}
