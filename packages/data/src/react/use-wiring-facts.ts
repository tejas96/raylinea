'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  type Coordinate,
  darkPanelsOf,
  type FormatPack,
  type GroundUnderRow,
  type PanelKind,
  type PanelRow,
  PHASE_COUNT,
  type RoofScene,
  type StudioDocument,
  type StudioWiring,
  WIRING_MAKER,
  type WiringAir,
  type WiringRules,
  type WiringStepState,
  type WiringSupply,
  wiringRulesOf,
} from '@raylinea/domain';
import { type CableSurfaces, cableSurfacesOf, type WiringOn } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { InverterOffered } from './inverter-kind-of';
import { useGroundUnder } from './use-ground-under';
import type { PanelGround } from './use-panel-design';
import { usePanelSuns } from './use-panel-suns';
import { useSiteWeather } from './use-site-weather';
import { seaKmOf } from './use-steel-rows';
import { supplyPhaseOf } from './use-supply-save';
import { useWiringFewer } from './use-wiring-fewer';
import { useWiringInverters } from './use-wiring-inverters';
import { airTyped, type WiringAirRead, wiringAirRead } from './wiring-air-read';

const NO_ROWS: readonly PanelRow[] = [];
const NO_KINDS: readonly PanelKind[] = [];
const NO_DARK: readonly string[] = [];

/** What the Wiring step stands on: the site's air and supply, the company's inverters, and what each ask reads. */
export interface WiringFacts {
  readonly rules: WiringRules;
  readonly air: WiringAirRead;
  /** The station's own air, whatever a person typed. */
  readonly airOurs: WiringAir | null;
  readonly weatherAgain: (() => void) | null;
  readonly supply: WiringSupply;
  readonly models: readonly InverterOffered[] | null;
  readonly modelsFailed: boolean;
  /** What a new offer is made on; `null` while its air is not known. */
  readonly offerOn: WiringOn | null;
  /** What everything else is worked out on. */
  readonly on: WiringOn | null;
  /** The design an offer for fewer panels leaves; `null`: all of them stay. */
  readonly fewer: StudioDocument | null;
  readonly surfaces: CableSurfaces | null;
  readonly groundUnder: GroundUnderRow;
  /** How far the sea is, where it is near enough to eat metal. */
  readonly saltKm: number | null;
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

export function useWiringFacts(input: {
  readonly designId: string;
  readonly formats: FormatPack;
  readonly opened: DesignDetail | null;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly pin: Coordinate | null;
  readonly here: boolean;
  /** An offer stands. */
  readonly offering: boolean;
  readonly ground: PanelGround | null;
  readonly state: WiringStepState;
  /** Another step shows the inverters that stand, and nothing more of the wiring. */
  readonly plain: boolean;
}): WiringFacts {
  const { designId, formats, opened, document, scene, pin, here, offering, ground, state } = input;
  const seen = here || input.plain;
  const rules = useMemo(() => wiringRulesOf(formats), [formats]);
  const site = useSiteWeather(designId, here, pin);
  const wire = site.read.kind === 'ready' ? site.read.value : null;
  const read = useMemo(
    () => wiringAirRead(wire, site.failed !== null, rules.facts.height),
    [wire, site.failed, rules],
  );
  const inverters = useWiringInverters(here);
  const models = inverters.kind === 'ready' ? inverters.value : null;

  const kinds = document?.panels?.kinds ?? NO_KINDS;
  const suns = usePanelSuns(here ? ground : null, document?.panels?.rows ?? NO_ROWS, kinds);
  const groundUnder = useGroundUnder(document, scene);
  const fewer = useWiringFewer({ document, keep: state.fewer, suns, groundUnder, rules });
  const rows = (fewer ?? document)?.panels?.rows ?? NO_ROWS;
  const dark = useMemo(
    () => (suns.byRow === null ? NO_DARK : darkPanelsOf([...suns.byRow.values()])),
    [suns.byRow],
  );

  const phase = supplyPhaseOf(opened?.site ?? null);
  const phases = phase === null ? null : PHASE_COUNT[phase];
  const loadKw = opened?.site.sanctionedLoadKw ?? null;
  const supply = useMemo(() => ({ phases, loadKw }), [phases, loadKw]);

  const wiring = document?.wiring;
  const airOurs = read.kind === 'known' ? read.air : null;
  // What a person typed counts before the station's: it is kept with the wiring once there is one.
  const air = useMemo((): WiringAirRead => {
    if (wiring !== undefined && (wiring.air.from === 'typed' || read.kind !== 'known')) {
      return { kind: 'known', air: wiring.air };
    }
    return state.air === null ? read : { kind: 'known', air: airTyped(state.air) };
  }, [wiring, read, state.air]);
  const { meter } = state;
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
          },
    [known, offering, rows, kinds, wiring, meter, phases, dark, rules],
  );
  const on = useMemo(
    (): WiringOn | null =>
      known === null || !here
        ? null
        : { rows, kinds, wiring: null, air: known, phases, dark: NO_DARK, rules },
    [known, here, rows, kinds, phases, rules],
  );
  const surfaces = useMemo(
    () => (seen && document !== null ? cableSurfacesOf(document, scene) : null),
    [seen, document, scene],
  );
  const sea = seaKmOf(wire);
  return {
    ...{ rules, air, airOurs, weatherAgain: site.failed, supply, models, offerOn, on, fewer },
    ...{ surfaces, groundUnder, modelsFailed: inverters.kind === 'failed' },
    saltKm: sea !== null && sea <= formats.steel.fixingSizes.seaWasherKm ? sea : null,
  };
}
