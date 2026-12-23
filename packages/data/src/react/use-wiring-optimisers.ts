'use client';
import {
  type CatalogOptimiser,
  type PanelAt,
  type PartJob,
  partFor,
  type StudioDocument,
  type WiringFoot,
  type WiringRules,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { useWiringOptimisers } from './use-wiring-catalog';
import type { WiringWorks } from './use-wiring-works';

/** The part of the catalog for the panels that the card at the foot is about, and where it goes. */
export interface WiringPartRead {
  readonly found: { readonly part: CatalogOptimiser; readonly panels: readonly PanelAt[] } | null;
  readonly working: boolean;
  /** The catalog could not be read. */
  readonly failed: boolean;
  /** Reads it once more; `null` while nothing failed. */
  readonly again: (() => void) | null;
}

/** Shade wins power back under the panels in shade; a roof that must shut off needs one under each. */
const jobOf = (foot: WiringFoot | null): PartJob | null => {
  if (foot?.kind === 'shade') return 'optimise';
  return foot?.kind === 'shut_off' ? 'shut_off' : null;
};

/** What a part under the panels would do here (`T-M05-006`, `E04`): read only while a card asks for it. */
export function useWiringPart(input: {
  readonly foot: WiringFoot | null;
  readonly works: WiringWorks | null;
  readonly document: StudioDocument | null;
  readonly shades: ReadonlyMap<string, number>;
  readonly rules: WiringRules;
}): WiringPartRead {
  const { foot, works, document, shades, rules } = input;
  const job = jobOf(foot);
  const string = foot?.kind === 'shade' ? foot.string : null;
  const catalog = useWiringOptimisers(job !== null);
  const parts = catalog.kind === 'ready' ? catalog.value : null;
  const wiring = works?.wiring ?? null;
  const panels = document?.panels;
  const found = useMemo(() => {
    if (job === null || parts === null || wiring === null) return null;
    const strings = wiring.strings.filter(({ id }) => string === null || id === string);
    const ask = { job, strings, parts, dark: new Set(shades.keys()) };
    return partFor({ ...(panels === undefined ? {} : { panels }), wiring }, ask, rules);
  }, [job, parts, wiring, string, panels, shades, rules]);
  const failed = job !== null && catalog.kind === 'failed';
  return {
    ...{ found, working: job !== null && catalog.kind === 'loading', failed },
    again: failed ? catalog.retry : null,
  };
}
