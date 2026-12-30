'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  darkPanelsOf,
  type FormatPack,
  type GroundUnderRow,
  type OverRod,
  type PanelKind,
  type PanelRow,
  type RoofScene,
  type StudioDocument,
  type StudioWiring,
  type SunKept,
  WIRING_MAKER,
  type WiringAir,
  type WiringRules,
  type WiringStepState,
  type WiringSupply,
  wiringRulesOf,
} from '@raylinea/domain';
import {
  type CableSurfaces,
  cableSurfacesOf,
  overRodOf,
  type WiringOn,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { type InverterOffered, inverterFilledIn } from './inverter-kind-of';
import { useGroundUnder } from './use-ground-under';
import type { PanelSuns } from './use-panel-suns';
import { useSiteWeather } from './use-site-weather';
import { seaKmOf } from './use-steel-rows';
import { sitePhasesOf } from './use-supply-save';
import { useWiringInverters } from './use-wiring-catalog';
import { useWiringFewer } from './use-wiring-fewer';
import { airTyped, type WiringAirRead, wiringAirRead } from './wiring-air-read';

const NO_ROWS: readonly PanelRow[] = [];
const NO_KINDS: readonly PanelKind[] = [];
const NO_DARK: readonly string[] = [];
const NO_SHADES: ReadonlyMap<string, number> = new Map();

/** What the Wiring step stands on: the site's air and supply, the company's inverters, and what each ask reads. */
export interface WiringFacts {
  readonly rules: WiringRules;
  readonly air: WiringAirRead;
  /** The station's own air, whatever a person typed. */
  readonly airOurs: WiringAir | null;
  readonly weatherAgain: (() => void) | null;
  readonly supply: WiringSupply;
  readonly models: readonly InverterOffered[] | null;
  /** The list of inverters could not be read; a call asks for it again. */
  readonly modelsAgain: (() => void) | null;
  /** The offer is for a house that no line comes to. */
  readonly offGrid: boolean;
  /** What a new offer is made on; `null` while its air is not known. */
  readonly offerOn: WiringOn | null;
  /** What the cables, the walls and the places are worked out on: none of them reads the shade. */
  readonly on: WiringOn | null;
  /** What a new share over the inverters is worked out on, with the panels in the shade. */
  readonly shareOn: WiringOn | null;
  /** The design an offer for fewer panels leaves; `null`: all of them stay. */
  readonly fewer: StudioDocument | null;
  /** The sun each panel gets, as a share of the best; 1 while it is not read yet. */
  readonly sunOf: SunKept;
  /** The panels in shade for much of the day, by key, each with the share of its sun it keeps. */
  readonly shades: ReadonlyMap<string, number>;
  readonly surfaces: CableSurfaces | null;
  readonly groundUnder: GroundUnderRow;
  /** How far the sea is, where it is near enough to eat metal. */
  readonly saltKm: number | null;
  /** What stands highest over the LAs of its building. */
  readonly overRod: OverRod | null;
}

/** The wiring a first offer is laid with: only what a person told before it. */
const toldBefore = (
  wiring: StudioWiring | undefined,
  meter: WiringStepState['meter'],
  air: WiringAir,
): StudioWiring | null => {
  if (meter === null) return wiring ?? null;
  const none: StudioWiring = {
    ...{ maker: WIRING_MAKER, grid: 'meter', models: [], boxes: [], strings: [] },
    ...{ lastString: 0, lastBox: 0, air },
  };
  return { ...(wiring ?? none), meter };
};

/** What the lead says of the site's supply. */
function useSupply(opened: DesignDetail | null): WiringFacts['supply'] {
  const phases = sitePhasesOf(opened?.site ?? null);
  const loadKw = opened?.site.sanctionedLoadKw ?? null;
  return useMemo(() => ({ phases, loadKw }), [phases, loadKw]);
}

/**
 * A wiring that stands keeps its own air: the station's newer one waits for a yes. A whole new offer is
 * made on the newest, except where a person typed it, in the wiring or in the step before there is one.
 */
function airOf(
  { own, offering }: { readonly own: WiringAir | undefined; readonly offering: boolean },
  read: WiringAirRead,
  typed: WiringStepState['air'],
): WiringAirRead {
  if (own !== undefined) {
    const newest = offering && own.from !== 'typed' && read.kind === 'known';
    return newest ? read : { kind: 'known', air: own };
  }
  return typed === null ? read : { kind: 'known', air: airTyped(typed) };
}

export function useWiringFacts(input: {
  readonly designId: string;
  readonly formats: FormatPack;
  readonly opened: DesignDetail | null;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly here: boolean;
  /** Another step reads the wiring that stands: it is worked out as in this step, and nothing is asked of the server. */
  readonly counts: boolean;
  /** An offer stands. */
  readonly offering: boolean;
  /** The sun of the rows as they stand, asked once for the whole studio. */
  readonly suns: PanelSuns;
  readonly state: WiringStepState;
  /** Another step shows the inverters and batteries that stand; the Result step the other cases too. */
  readonly plain: boolean;
}): WiringFacts {
  const { designId, formats, opened, document, scene, here, offering, suns, state } = input;
  const seen = here || input.plain;
  const reads = here || input.counts;
  const rules = useMemo(() => wiringRulesOf(formats), [formats]);
  const site = useSiteWeather(designId, here, opened?.site ?? null);
  const wire = site.read.kind === 'ready' ? site.read.value : null;
  const read = useMemo(
    () => wiringAirRead(wire, site.failed !== null, rules.facts.height),
    [wire, site.failed, rules],
  );
  const inverters = useWiringInverters(here);

  const kinds = document?.panels?.kinds ?? NO_KINDS;
  const groundUnder = useGroundUnder(document, scene);
  const sunOf = useMemo(
    (): SunKept =>
      ({ row, cell }) =>
        suns.byRow?.get(row)?.worths[cell] ?? 1,
    [suns.byRow],
  );
  const fewer = useWiringFewer({ document, keep: state.fewer, sunOf, groundUnder, rules });
  const rows = (fewer ?? document)?.panels?.rows ?? NO_ROWS;
  const shades = useMemo(
    () => (suns.byRow === null ? NO_SHADES : darkPanelsOf([...suns.byRow.values()])),
    [suns.byRow],
  );
  const dark = useMemo(() => [...shades.keys()], [shades]);

  const supply = useSupply(opened);
  const { phases } = supply;

  const wiring = document?.wiring;
  const catalog = inverters.kind === 'ready' ? inverters.value : null;
  const standing = wiring?.models;
  const models = useMemo(
    () =>
      catalog === null || standing === undefined ? catalog : inverterFilledIn(catalog, standing),
    [catalog, standing],
  );
  const airOurs = read.kind === 'known' ? read.air : null;
  const own = wiring?.air;
  const air = useMemo(
    () => airOf({ own, offering }, read, state.air),
    [own, offering, read, state.air],
  );
  const { meter } = state;
  const alone = wiring?.grid === 'none';
  const offGrid = state.offGrid ?? alone;
  const known = air.kind === 'known' ? air.air : null;
  const offerOn = useMemo(
    (): WiringOn | null =>
      known === null || !offering || rows.length === 0
        ? null
        : {
            rows,
            kinds,
            wiring: toldBefore(wiring, meter, known),
            air: known,
            phases,
            dark,
            rules,
            offGrid,
          },
    [known, offering, rows, kinds, wiring, meter, phases, dark, rules, offGrid],
  );
  const on = useMemo(
    (): WiringOn | null =>
      known === null || !reads
        ? null
        : {
            ...{ rows, kinds, wiring: null, air: known, phases, dark: NO_DARK, rules },
            offGrid: offering ? offGrid : alone,
          },
    [known, reads, rows, kinds, phases, rules, offering, offGrid, alone],
  );
  const shareOn = useMemo(() => (on === null ? null : { ...on, dark }), [on, dark]);
  const surfaces = useMemo(
    () => (seen && document !== null ? cableSurfacesOf(document, scene) : null),
    [seen, document, scene],
  );
  const overRod = useMemo(
    () => (reads && document !== null ? overRodOf(document, scene) : null),
    [reads, document, scene],
  );
  const sea = seaKmOf(wire);
  return {
    ...{
      rules,
      air,
      airOurs,
      weatherAgain: site.failed,
      supply,
      models,
      offGrid,
      offerOn,
      on,
      shareOn,
      fewer,
      sunOf,
      shades,
    },
    ...{
      surfaces,
      overRod,
      groundUnder,
      modelsAgain: inverters.kind === 'failed' ? inverters.retry : null,
    },
    saltKm: sea !== null && sea <= formats.steel.fixingSizes.seaWasherKm ? sea : null,
  };
}
