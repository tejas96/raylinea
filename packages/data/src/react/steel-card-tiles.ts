import {
  type CardFrame,
  type CardLine,
  type CardOffer,
  type CodeSizes,
  floorOn,
  lineBlocked,
  offerAgainstRules,
  offerWaits,
  type RoofLineKey,
  type SteelMarketFacts,
  type StudioDocument,
  type StudioSteel,
  soilKgM2Of,
  steelCodeSizesOf,
} from '@raylinea/domain';
import {
  FEWER,
  leadKeyOf,
  linePickOf,
  NOW,
  type SteelKey,
  type SteelLightest,
  tileKey,
} from './steel-card-keys';
import { steelOnLine } from './steel-card-leads';
import { type CardOwnShown, ownKey } from './steel-card-owns';
import type { SteelTile } from './steel-card-view';
import {
  STEEL_LEADS,
  type SteelChangeMade,
  type SteelChangeView,
  type SteelLead,
} from './steel-change-view';
import { holdsShownOf, type SteelTileFigures } from './steel-figures-view';
import { type SteelFigures, shownOf } from './steel-shown';

/**
 * The open line's frames on the card: each ready frame and company frame a
 * tile with its section, its figures, whether they are still worked out or could not be made, and the
 * lightest marked once every weight is in — only among frames known to meet the market's sizes for
 * their height and its subsidy rules. Pure: the card hands it the maker's figures, and the lightest
 * chosen before.
 */

/** What the card's tiles are worked out from. */
export interface CardTilesInput {
  readonly picks: Readonly<Record<RoofLineKey, CardFrame>>;
  readonly offers: ReadonlyMap<SteelKey, StudioSteel>;
  readonly figures: ReadonlyMap<SteelKey, SteelFigures | null>;
  /** The steels the maker could not make, by key: said as such, never as still coming. */
  readonly failed: ReadonlySet<SteelKey>;
  /** The steels whose own answer is not in yet, by key: their figures are still worked out. */
  readonly coming: ReadonlySet<SteelKey>;
  /** `StepSteels.before`: what a tile whose steel changed showed, said until its own figures come. */
  readonly before: ReadonlyMap<SteelKey, SteelFigures>;
  /** Over steel that stands: what the card changes. */
  readonly change: SteelChangeMade | null;
  /** The steels of tiles that are *As now* or *Fewer legs* again: each shows once, as that lead. */
  readonly repeats: ReadonlySet<SteelKey>;
  /** The company frames that suit a line, each a tile after the line's ready frames. */
  readonly owns: readonly CardOwnShown[];
  /** The company frame picked on a line, by the line's key; `picks` holds its kind there. */
  readonly ownPicked: Readonly<Record<string, string>>;
  /** The lightest the card showed last (`SteelCardView.lightest`): it stays while weights are made. */
  readonly lightestWas: SteelLightest | null;
  /**
   * Each steel against the market's table of sizes for its rows' height (`steelCodeSizesOf`), by key:
   * *Lightest* goes only to one that meets it. `code`: the table's name, `null` where the market has none.
   */
  readonly sized: ReadonlyMap<SteelKey, CodeSizes>;
  readonly code: string | null;
}

/**
 * Each steel the card asks for against the market's sizes for its rows' height — *As now* (`NOW`) among
 * them — and the table's name. On a line open among several, *As now* and *Fewer legs* are read on that
 * line's rows alone, as they are weighed.
 */
export function cardSizedOf(
  offers: ReadonlyMap<SteelKey, StudioSteel>,
  document: StudioDocument,
  facts: SteelMarketFacts,
  line: CardLine | null,
): Pick<CardTilesInput, 'sized' | 'code'> {
  const read = (key: SteelKey, steel: StudioSteel) =>
    key === NOW || key === FEWER ? steelOnLine(steel, line) : steel;
  const sized = new Map(
    [...offers].map(([key, steel]) => [
      key,
      steelCodeSizesOf(read(key, steel), document, facts).sizes,
    ]),
  );
  return { sized, code: facts.bandsSource };
}

/**
 * A roof garden line's wet soil: its depth as its floor says, else the start (`startMm`), and its kilos
 * on a square metre at the pack's kilos for each 10 cm (`soilKgM2Of`, the engineer's list's own figure).
 */
export function lineSoilOf(
  document: StudioDocument,
  line: CardLine,
  startMm: number,
  facts: SteelMarketFacts,
): { readonly mm: number; readonly kgM2: number } | null {
  if (line.material !== 'roof_garden') return null;
  const mm = floorOn(document, line.roofIds[0] ?? '')?.soilMm?.value ?? startMm;
  return { mm, kgM2: soilKgM2Of(mm, facts.soilKgM2Per10Cm) };
}

/**
 * A steel the card may call *Lightest*: one that meets the market's sizes for its height, or that the
 * market names none for. One under them, or whose shape they do not name, is not.
 */
const mayBeLightest = ({ sized }: CardTilesInput, key: SteelKey): boolean =>
  sized.get(key) === 'meets' || sized.get(key) === 'none';

/** Where a steel's figures stand: it could not be made, is still worked out, or is in. */
export const madeOf = (failed: boolean, coming: boolean): SteelTileFigures['made'] =>
  failed ? 'failed' : coming ? 'coming' : 'in';

/**
 * A steel's figures as its tile or line says them, by its key: while a changed steel is made again, the
 * ones it showed before, marked as coming and as before, so a tile never goes blank and never passes
 * them for the new ones.
 */
export function figuresOn(input: CardTilesInput, key: SteelKey | null): SteelTileFigures {
  const own = key === null ? null : (input.figures.get(key) ?? null);
  const was = key === null || own !== null ? null : (input.before.get(key) ?? null);
  const figures = own ?? was;
  const made = key === null ? 'in' : madeOf(input.failed.has(key), input.coming.has(key));
  return {
    size: key === null ? null : shownOf(input.offers.get(key)?.frames[0]),
    kg: figures?.kg ?? null,
    ...holdsShownOf(figures),
    unweighed: figures?.unweighed ?? null,
    made,
    before: made === 'coming' && was !== null,
  };
}

/** The open rows stand on *As now* or *Fewer legs* over steel that stands: no frame's own tile is picked. */
const leadPicked = ({ change }: CardTilesInput): boolean =>
  change !== null && change.shown !== null;

/** The company frames on show on a line: one that is a lead again shows once, as that lead. */
const shownOwns = (input: CardTilesInput, line: CardLine): readonly CardOwnShown[] =>
  input.owns.filter(
    (each) => each.line === line.key && !input.repeats.has(ownKey(line.key, each.id)),
  );

/** The company frames that suit a line, after its ready frames: *Saved*, and the limits it goes past. */
function ownTilesOf(
  input: CardTilesInput,
  line: CardLine,
  lightest: SteelLightest | null,
): SteelTile[] {
  return shownOwns(input, line).map((each): SteelTile => {
    const key = ownKey(line.key, each.id);
    return {
      ...figuresOn(input, key),
      kind: 'own',
      ready: each.ready,
      picked: !leadPicked(input) && input.ownPicked[line.key] === each.id,
      lightest: key === lightest,
      sizes: input.sized.get(key) ?? null,
      id: each.id,
      name: each.name,
      past: each.past,
    };
  });
}

/** A weight the lightest is chosen among: a frame's tile by its key, or a lead (`now`, `fewer`). */
interface Weighed {
  readonly key: SteelLightest;
  readonly kg: number | null;
  readonly coming: boolean;
}

/** A weight as the tile shows it: two that read alike are not one lighter than the other. */
const shownKg = ({ kg }: Weighed): number => Math.round(kg ?? 0);

/**
 * The lightest of the weights, by its key, chosen only once every one is in: while one is still worked
 * out (a figure shown is then the one before) the tag stays where it was, `lightestWas`. A weight that
 * could not be made leaves no tag; a frame that weighs nothing (none of its steel was made) is no weight
 * to compare; and where none of them is heavier the tag says nothing.
 */
function lightestOf(weights: readonly Weighed[], was: SteelLightest | null): SteelLightest | null {
  if (weights.some((one) => one.coming)) return was;
  if (weights.some((one) => one.kg === null)) return null;
  const real = weights.filter((one) => (one.kg ?? 0) > 0);
  const [first, ...rest] = [...real].sort((a, b) => (a.kg ?? 0) - (b.kg ?? 0));
  if (first === undefined || rest.every((one) => shownKg(one) === shownKg(first))) return null;
  return first.key;
}

/** A lead of the card over steel that stands, with its weight. */
export interface LeadWeight {
  readonly lead: SteelLead;
  readonly kg: number | null;
  /** Its own answer is not in yet: the weight shown is the one before. */
  readonly coming: boolean;
}

/**
 * Over steel that stands, the leads weighed with the frames: *As now*, and *Fewer legs* unless it stands
 * grey; one that could not be made is no weight. On a line among several both weigh that line's own
 * rows, as its frames do (`changeOf`).
 */
export function leadWeightsOf(change: SteelChangeMade | null): readonly LeadWeight[] {
  if (change === null) return [];
  const { now, fewer } = change;
  const weighs = fewer !== null && fewer.off === null && fewer.made !== 'failed';
  return [
    ...(now.made === 'failed'
      ? []
      : [{ lead: 'now' as const, kg: now.kg, coming: now.made === 'coming' }]),
    ...(weighs ? [{ lead: 'fewer' as const, kg: fewer.kg, coming: fewer.made === 'coming' }] : []),
  ];
}

/** The open line's frames on show: a frame whose steel is a lead again shows once, as that lead. */
function shownOffers(input: CardTilesInput, line: CardLine): readonly CardOffer[] {
  return line.offers.filter((offer) => !input.repeats.has(tileKey(line.key, offer.ready)));
}

/**
 * The lightest of the open line's frames that may be picked, the company's own among them, and of the
 * leads, by its key (a tile's key, or the lead), once all are in; till then the one before. A company
 * frame the roof goes past is never it: its tile says why.
 */
export function lightestKeyOf(
  input: CardTilesInput,
  line: CardLine,
  leads: readonly LeadWeight[],
): SteelLightest | null {
  const open = shownOffers(input, line).filter(
    (offer) =>
      offer.off === null &&
      !offerWaits(offer) &&
      !offerAgainstRules(offer) &&
      mayBeLightest(input, tileKey(line.key, offer.ready)),
  );
  const owns = shownOwns(input, line).filter(
    ({ id, past }) => past === 0 && mayBeLightest(input, ownKey(line.key, id)),
  );
  const keys = [
    ...open.map((offer) => tileKey(line.key, offer.ready)),
    ...owns.map(({ id }) => ownKey(line.key, id)),
  ];
  const frames = keys.map((key): Weighed => {
    const { kg, made } = figuresOn(input, key);
    return { key, kg, coming: made === 'coming' };
  });
  // The steel as it stands is the frame it stands on: one against the rules is never the lightest.
  const nowOffer = line.offers.find((offer) => offer.ready === input.change?.now.frame);
  const nowMeets =
    mayBeLightest(input, NOW) && !(nowOffer !== undefined && offerAgainstRules(nowOffer));
  const weights = [
    ...frames,
    ...leads
      .filter(({ lead }) => (lead === 'now' ? nowMeets : mayBeLightest(input, FEWER)))
      .map(({ lead, kg, coming }) => ({ key: leadKeyOf(line.key, lead), kg, coming })),
  ];
  return lightestOf(weights, input.lightestWas);
}

/**
 * Over steel that stands, the change with the lead that weighs least among the open line's tiles, and
 * how each lead stands against the market's sizes.
 */
export function changeWeighed(
  input: Pick<CardTilesInput, 'change' | 'sized'>,
  line: RoofLineKey | undefined,
  lightest: SteelLightest | null,
): SteelChangeView | null {
  const { change, sized } = input;
  if (change === null) return null;
  const weighed = (lead: SteelLead) => line !== undefined && leadKeyOf(line, lead) === lightest;
  return {
    ...change,
    lightest: STEEL_LEADS.find(weighed) ?? null,
    sizes: { now: sized.get(NOW) ?? null, fewer: sized.get(FEWER) ?? null },
  };
}

/** The open line's frames, ready ones first, then the company's own that suit it. */
export function tilesOf(
  input: CardTilesInput,
  line: CardLine,
  /** `lightestKeyOf` the line. */
  lightest: SteelLightest | null,
): SteelTile[] {
  const picked = linePickOf(line, input.picks);
  const blocked = lineBlocked(line);
  const keyOf = (offer: CardOffer) => tileKey(line.key, offer.ready);
  const shown = shownOffers(input, line);
  const lead = leadPicked(input);
  const ready = shown.map((offer): SteelTile => {
    const figures = figuresOn(input, keyOf(offer));
    return {
      ...figures,
      kind: 'ready',
      ready: offer.ready,
      lightest: keyOf(offer) === lightest && offer.off === null && !offerWaits(offer),
      picked: !lead && offer.ready === picked && input.ownPicked[line.key] === undefined,
      off: offer.off,
      // A line that blocks all steel makes none for its tiles: each waits on the answer.
      waits: offerWaits(offer) || blocked,
      says: offer.says,
      sizes: input.sized.get(keyOf(offer)) ?? null,
    };
  });
  return [...ready, ...ownTilesOf(input, line, lightest)];
}
