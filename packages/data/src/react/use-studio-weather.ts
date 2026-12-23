'use client';
import {
  type EdgeStripRule,
  mapRead,
  type RoofFacts,
  type RoofScene,
  type SightAt,
  type SteelLand,
  type SteelMarketFacts,
  type SteelTapRefusal,
  type StudioDocument,
  steelLandSaid,
} from '@raylinea/domain';
import { useEffect, useMemo, useState } from 'react';
import type { PanelsCommit } from './panels-commit';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { SteelPartsDrawn } from './steel-drawn';
import type { SiteWeatherRead } from './use-site-weather';
import { drainsMost, drainsTaken, drainTapped } from './weather-drain-tap';
import {
  longestBarOf,
  roofsWithPanels,
  weatherEdgesOf,
  weatherMiddleOf,
  weatherRainOf,
} from './weather-roofs';
import {
  codeVersionOf,
  codeWindShownOf,
  heatShownOf,
  rainLitresShownOf,
  restingChipsOf,
  snowCmOf,
  stormsShownOf,
  weatherFactsOf,
  windShownOf,
} from './weather-shown';
import {
  NO_WEATHER_DRAWN,
  type WeatherChip,
  type WeatherDrawn,
  type WeatherScreen,
} from './weather-view';

/** How long the wind stays on each side while it plays round the compass, ms. */
const PLAY_STEP_MS = 450;

/**
 * The weather view of the Structure step: the facts of the place, one chip
 * at a time, and their play on the customer's own roofs. It opens from the step's bar and closes with ×;
 * the steel never waits for it. The one thing it saves is the answer about a factory near the house,
 * one change, one Undo step, kept for the engineer's list.
 */
export function useStudioWeather(input: {
  readonly site: SiteWeatherRead;
  /** The weather stands at the step's foot. */
  readonly open: boolean;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
  /** The market's edge strip; `null`: its code names none. */
  readonly rule: EdgeStripRule | null;
  /** The steel the scene draws: its longest bar grows with heat. */
  readonly made: SteelPartsDrawn | null;
  readonly editable: boolean;
  /** The design as it stands at the moment of a tap, never a render behind. */
  readonly latest: () => StudioDocument | null;
  /** The steel's market facts: a drain tapped is kept as *The floor*'s are. */
  readonly steel: SteelMarketFacts;
  readonly commit: PanelsCommit;
  readonly close: () => void;
  /** *Engineer's list* on All facts: the list the facts of the place stand in. */
  readonly engineer: () => void;
}): {
  readonly screen: WeatherScreen | null;
  readonly drawn: WeatherDrawn;
  /** The weather's own way back (`WeatherMoves.back`), stable. */
  readonly back: () => boolean;
} {
  const { site, open, document, scene } = input;
  const [on, setOn] = useOpenChip(open);
  const [side, setSide] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  // A drain tap refused, on the design it was refused on: any change of the design takes it away.
  const [refused, setRefused] = useState<{
    readonly refusal: SteelTapRefusal;
    readonly on: StudioDocument;
  } | null>(null);
  const wire = site.read.kind === 'ready' ? site.read.value : null;
  const facts = useMemo(() => weatherFactsOf(wire), [wire]);
  const read = useMemo(() => mapRead(site.read, (value) => value.asOf), [site.read]);
  const roofs = useMemo(
    () => (open && document !== null ? roofsWithPanels(document) : []),
    [open, document],
  );
  const places = useMemo(() => {
    if (!open || document === null) return null;
    return {
      ...weatherMiddleOf(document, scene, roofs),
      edges: weatherEdgesOf(document, scene, input.facts, input.rule, roofs),
      rain: weatherRainOf(document, scene, roofs),
    };
  }, [open, document, scene, input.facts, input.rule, roofs]);
  const bar = useMemo(() => (open ? longestBarOf(input.made) : null), [open, input.made]);

  const wind = useMemo(() => windShownOf(facts.wind_rose, side), [facts.wind_rose, side]);
  const sides = wind?.sides.length ?? 0;
  const turning = playing && open && on === 'wind' && sides > 0 && wind?.loose === false;
  const from = wind?.side ?? 0;
  // Play turns the wind one side on at each beat, round and round, until pressed again.
  useEffect(() => {
    if (!turning) return;
    const timer = setTimeout(() => setSide((from + 1) % sides), PLAY_STEP_MS);
    return () => clearTimeout(timer);
  }, [turning, from, sides]);
  const storms = useMemo(() => stormsShownOf(facts), [facts]);
  const longestM = bar?.lengthM ?? null;
  const heat = useMemo(() => heatShownOf(facts.heat, longestM), [facts.heat, longestM]);
  const codeWind = useMemo(
    () => codeWindShownOf(facts.code_wind, codeVersionOf(wire, 'code_wind')),
    [facts.code_wind, wire],
  );
  const litres = rainLitresShownOf(facts.rain_day, places?.rain.areaM2 ?? 0);
  const edges = places?.edges.shown ?? null;
  /** All facts back to the chips: `true` where it stood there. */
  const toChips = (): boolean => {
    if (on !== 'all') return false;
    setOn('wind');
    return true;
  };
  const moves = useStableMoves({
    pick: (chip: WeatherChip) => {
      setPlaying(false);
      setOn(chip);
    },
    side: (at: number) => {
      setPlaying(false);
      setSide(at);
    },
    play: () => setPlaying((was) => !was),
    // On All facts × and Esc go back to the chips; on a chip × closes the weather.
    close: () => {
      if (!toChips()) input.close();
    },
    back: (): boolean => open && toChips(),
    engineer: input.engineer,
    tapAt: (sight: SightAt): boolean => {
      const now = input.latest();
      if (on !== 'rain' || !input.editable || now === null) return false;
      const { scene: at, steel: facts, commit } = input;
      const told = drainTapped({ now, scene: at, sight, roofs, facts, commit });
      if (told === null) return false;
      setRefused(told.refused === null ? null : { refusal: told.refused, on: now });
      return true;
    },
    // Kept with or without steel chosen: an Undo of the yes never loses the answer.
    factory: (yes: boolean) => void input.commit((now) => steelLandSaid(now, { factory: yes })),
    land: (said: Pick<SteelLand, 'terrain' | 'hill'>) =>
      void input.commit((now) => steelLandSaid(now, said)),
  });
  const tapDrains = input.editable && document !== null && drainsTaken(document, roofs);
  const most = tapDrains && document !== null ? drainsMost(document, roofs) : null;
  const refusal = refused !== null && refused.on === document ? refused.refusal : null;
  const rain = useMemo(
    () => ({
      ...{ roofs: roofs.length, litres, drains: places?.rain.drains.length ?? 0, tapDrains, most },
      refused: refusal,
    }),
    [roofs.length, litres, places, tapDrains, most, refusal],
  );
  const resting = useMemo(() => restingChipsOf(facts, edges !== null), [facts, edges]);
  const screen = useSameFields<WeatherScreen>({
    read,
    failed: read.kind === 'ready' ? site.failed : null,
    on,
    facts,
    wind,
    playing: turning,
    codeWind,
    storms,
    edges,
    rain,
    heat,
    resting,
    factory: document?.steel?.land?.factory ?? null,
    land: landOf(input.steel.land, document?.steel?.land),
    editable: input.editable,
    moves,
  });

  const snowCm = snowCmOf(facts.snow);
  const drawn = useMemo((): WeatherDrawn => {
    if (!open || places === null) return NO_WEATHER_DRAWN;
    return {
      on,
      middle: places.middle,
      reachM: places.reachM,
      rose: wind === null || wind.loose ? null : { sides: wind.sides, side: wind.side },
      strips: places.edges.strips,
      drains: places.rain.drains,
      flows: places.rain.flows,
      bar: bar === null || heat.growthMm === null ? null : { ...bar, growthMm: heat.growthMm },
      snowCm,
    };
  }, [open, places, on, wind, bar, heat.growthMm, snowCm]);
  return { screen: open ? screen : null, drawn, back: moves.back };
}

/** The chip shown: Wind each time the weather opens, so a view left on All facts never stands there again. */
function useOpenChip(open: boolean) {
  const [on, setOn] = useState<WeatherChip>('wind');
  const [opened, setOpened] = useState(open);
  if (opened !== open) {
    setOpened(open);
    if (open) setOn('wind');
  }
  return [on, setOn] as const;
}

/** The land question and its answer; `null` where the market names no classes. */
function landOf(
  classes: SteelMarketFacts['land'],
  said: SteelLand | undefined,
): WeatherScreen['land'] {
  if (classes === null) return null;
  return { ...classes, terrain: said?.terrain ?? null, hill: said?.hill ?? null };
}
