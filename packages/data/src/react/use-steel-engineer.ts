'use client';
import type { SiteWeatherWire } from '@raylinea/contracts';
import {
  codeWindOf,
  engineerListOf,
  engineerNoteKeyOf,
  type FormatPack,
  type RoofFacts,
  type RoofScene,
  rodNumbersOf,
  rodOverOf,
  type SteelCardNote,
  type StudioDocument,
  steelFaultListed,
  steelMarksGrouped,
} from '@raylinea/domain';
import { rodsOverPanels, type SteelAnswer, walkKgAt } from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import { useSameData } from './same-data';
import { capLegsOf, cleatsOf } from './steel-engineer-made';
import type {
  EngineerFault,
  EngineerLookAt,
  EngineerLooked,
  EngineerPlace,
  EngineerScreen,
} from './steel-follow-view';
import { steelTiedOf } from './steel-tied';
import { walkNumberOf } from './steel-walks-shown';
import type { WalkCounted } from './steel-walks-view';
import type { SiteWeatherRead } from './use-site-weather';
import { roofsWithPanels, weatherEdgesOf } from './weather-roofs';
import { weatherFactsOf } from './weather-shown';
import type { WeatherSaid } from './weather-view';

/**
 * The engineer's list, in the Structure step and before a sign: the design's frames, their sources and
 * limits, the start values nobody changed, every note the maker raised, the facts of the place from the
 * weather route, and the weight on the feet with no wind counted. It only shows: nothing is
 * signed, printed or sent here.
 */

const COMING = { kind: 'coming', value: null, said: null } as const;

/** A fact the route did not give: not known, with who would hold it where it names one. */
const unknownOf = (fact: { readonly kind: string; readonly said: WeatherSaid | null }) =>
  fact.kind === 'coming' ? COMING : ({ kind: 'unknown', value: null, said: fact.said } as const);

/** What a person said of the place: a factory near, and the land round the house where the pack asks it. */
interface PlaceSaid {
  readonly factory: boolean | null;
  readonly land: EngineerPlace['land'];
  /** From this code wind the place is a high wind district (the pack's `tieFromWindMs`); a cyclone near makes it storm country. */
  readonly stormWindMs: number;
}

/** The place's facts the list names, from the weather route's answer. */
function placeOf(wire: SiteWeatherWire | null, said: PlaceSaid): EngineerPlace {
  const facts = weatherFactsOf(wire);
  const { code_wind: wind, cyclones, sea_km: sea, quake_zone: quake } = facts;
  const known =
    wind.kind === 'known' && 'bands' in wind.value ? { ...wind, value: wind.value } : null;
  const range = known === null ? null : codeWindOf(known.value.bands);
  return {
    land: said.land,
    storms: steelTiedOf(wire, said.stormWindMs),
    codeWind:
      known === null || range === null
        ? unknownOf(wind)
        : {
            kind: 'known',
            value: {
              lowKmh: range.lowKmh,
              highKmh: range.highKmh,
              code: known.value.code,
            },
            said: known.said,
          },
    cyclones:
      cyclones.kind === 'known'
        ? {
            kind: 'known',
            value: { count: cyclones.value.length, nearest: cyclones.value[0] ?? null },
            said: cyclones.said,
          }
        : cyclones,
    sea:
      sea.kind === 'known'
        ? {
            kind: 'known',
            value:
              'km' in sea.value
                ? { km: sea.value.km, far: false }
                : { km: sea.value.moreThanKm, far: true },
            said: sea.said,
          }
        : sea,
    quake:
      quake.kind === 'known' && 'zones' in quake.value
        ? {
            kind: 'known',
            value: { zones: quake.value.zones, code: quake.value.code },
            said: quake.said,
          }
        : unknownOf(quake),
    factory: said.factory,
  };
}

/**
 * The most on one foot — a leg's, or a hook's, roof foot's or hanger's on a roof with rails — and on a
 * square metre, from the maker's answer of every row, a raised walkway's kilos on the legs that carry it.
 */
function weightOf(
  answer: SteelAnswer | null,
  loads: ReadonlyMap<number, number>,
): EngineerScreen['weight'] {
  if (answer === null || answer.feet.length === 0) return null;
  const mostKg = Math.max(...answer.feet.map((foot) => foot.blockKg));
  return {
    footKg: Math.max(...answer.feet.map((foot) => foot.kg + walkKgAt(loads, foot.bar))),
    feet: answer.feet.length,
    kgM2: Math.max(0, ...answer.tables.map((table) => table.kgM2)),
    panelKg: answer.tables.every((table) => table.panelKgKnown),
    blocks:
      mostKg === 0
        ? null
        : { kg: answer.tables.reduce((sum, table) => sum + table.blockKg, 0), mostKg },
  };
}

/** The checker's marks the list names, row by row, those that read alike once; a mark with a note of its own is left to it. */
function faultsOf(answer: SteelAnswer | null): readonly EngineerFault[] {
  if (answer === null) return [];
  const listed = answer.faults.filter(steelFaultListed);
  return steelMarksGrouped(listed).map((marks) => ({
    marks,
    rows: answer.made.rows[marks.fault.row]?.rows ?? [],
  }));
}

/** The place a line flies to, read from the design as it is now. */
function lookedOf(document: StudioDocument, at: EngineerLookAt, ask: object): EngineerLooked {
  const steel = document.steel;
  if (at.kind === 'rows') return { ask, rows: at.rows, walk: null };
  if (at.kind === 'frame') {
    const rows = (steel?.rows ?? []).filter((row) => row.frame === at.id).map((row) => row.row);
    return { ask, rows, walk: null };
  }
  if (at.kind === 'walk') {
    const walk = steel?.walks?.find((one) => walkNumberOf(one.id) === at.number) ?? null;
    return { ask, rows: null, walk };
  }
  return { ask, rows: null, walk: null };
}

/** What the list gives each walkway beside its count: the market's rule and loads, the grating, the anchor, the use. */
function walkFactsOf(facts: FormatPack['steel'], document: StudioDocument | null) {
  const { rule, build } = facts.walkway;
  return {
    rule:
      rule === null ? null : { topRailKg: rule.topRailKg, loads: rule.loads, source: rule.source },
    gratingMm: build.gratingMm,
    anchor: build.anchor,
    use: document?.steel?.use ?? null,
  };
}

/** What a person said of the place, and the pack's storm wind. */
function placeSaidOf(facts: FormatPack['steel'], document: StudioDocument | null): PlaceSaid {
  const land = document?.steel?.land;
  return {
    factory: land?.factory ?? null,
    land:
      facts.land === null
        ? null
        : { code: facts.land.code, terrain: land?.terrain ?? null, hill: land?.hill ?? null },
    stormWindMs: facts.tieFromWindMs,
  };
}

export function useSteelEngineer(input: {
  readonly open: boolean;
  readonly document: StudioDocument | null;
  readonly formats: FormatPack;
  /** The roofs as drawn and their facts: the edge strip reads each roof's true size. */
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
  /**
   * The weather of the site: failed — the first ask, or an ask again — and still asking each read as
   * such, never not known.
   */
  readonly weather: SiteWeatherRead;
  readonly answer: SteelAnswer | null;
  /** The card's notes of the design's own steel. */
  readonly notes: readonly SteelCardNote[];
  /** Each walkway's count, and the kilos raised walkways put on their legs' feet. */
  readonly walks: readonly WalkCounted[];
  readonly loads: ReadonlyMap<number, number>;
  readonly close: () => void;
}): EngineerScreen | null {
  const { open, document, formats, weather, answer, notes } = input;
  const facts = formats.steel;
  const rods = useMemo(() => {
    const own = open && document !== null ? (document.panels?.safety.rods ?? []) : [];
    if (document === null || own.length === 0) return [];
    const over = rodsOverPanels(document, input.scene, own);
    const numbers = rodNumbersOf(document);
    return own.map(({ id, height }, i) => ({
      ...{ n: numbers.get(id) ?? 1, heightM: height.metres },
      over: rodOverOf(over[i]),
    }));
  }, [open, document, input.scene]);
  const tables = useMemo(
    () => (open ? (answer?.made.rows.map(({ rows }) => rows) ?? []) : []),
    [open, answer],
  );
  // A big site's list and its edge strip take long to count: only what they read counts them again.
  const counted = useMemo(
    () =>
      open && document !== null
        ? engineerListOf(document, {
            market: facts,
            notes,
            shieldAsked: facts.shield,
            walkUnderFreeM: facts.rules.walkUnderFreeM ?? null,
            caps: capLegsOf(answer),
            cleats: cleatsOf(answer),
            rods,
            soilKgM2Per10Cm: facts.soilKgM2Per10Cm,
            tables,
          })
        : null,
    [open, document, facts, notes, answer, rods, tables],
  );
  const list = useSameData(counted);
  const faults = useMemo(() => (open ? faultsOf(answer) : []), [open, answer]);
  const noteKeys = useMemo(() => list?.notes.map(engineerNoteKeyOf) ?? [], [list]);
  const walkFacts = useSameData(walkFactsOf(facts, document));
  const sagRodM = facts.rules.sagRodM;
  const said = useSameData(placeSaidOf(facts, document));
  const wire = weather.read.kind === 'ready' ? weather.read.value : null;
  const place = useMemo(() => placeOf(wire, said), [wire, said]);
  const weatherRetry = weather.failed;
  const made = answer !== null;
  const { loads, walks } = input;
  const weight = useSameData(open ? weightOf(answer, loads) : null);
  const frames = document?.steel?.frames ?? [];
  const zincUm = frames.find((frame) => frame.zincUm !== null)?.zincUm ?? null;
  const weights = frames.some((frame) => frame.ready === 'weights');
  const { close, scene } = input;
  const rule = facts.edgeStrip;
  const roofFacts = input.facts;
  const edges = useMemo(
    () =>
      open && document !== null
        ? weatherEdgesOf(document, scene, roofFacts, rule, roofsWithPanels(document)).shown
        : null,
    [open, document, scene, roofFacts, rule],
  );
  const strip = useSameData(
    edges === null ? null : { inStrip: edges.inStrip, panels: edges.panels, source: edges.source },
  );
  const [lookAt, setLookAt] = useState<{
    readonly at: EngineerLookAt;
    readonly ask: object;
  } | null>(null);
  // Each tap is its own ask, so a second tap on the same line flies there again.
  const look = useMemo(() => (at: EngineerLookAt) => setLookAt({ at, ask: {} }), []);
  const looked = useMemo(
    () => (lookAt === null || document === null ? null : lookedOf(document, lookAt.at, lookAt.ask)),
    [lookAt, document],
  );
  return useMemo(
    () =>
      list === null
        ? null
        : {
            ...{ list, place, zincUm, weights, weight, made, weatherRetry, walks, close },
            ...{ faults, tables, noteKeys, sagRodM, walkFacts, strip, looked, look },
          },
    [
      list,
      place,
      zincUm,
      weights,
      weight,
      made,
      weatherRetry,
      walks,
      close,
      faults,
      tables,
      noteKeys,
      sagRodM,
      walkFacts,
      strip,
      looked,
      look,
    ],
  );
}
