import {
  STEEL_KEPT_JOINTS,
  type SteelBoltStart,
  type SteelHeightBand,
  type SteelKeptJoint,
  type SteelMarketFacts,
  type SteelSectionFact,
} from '../format/steel-facts';
import type { PanelHold } from './panels';
import type { ValueSource } from './roof-parts';
import type {
  SteelBolt,
  SteelFoot,
  SteelFrame,
  SteelFramePart,
  SteelReady,
  SteelSize,
} from './steel';
import { steelSectionMark } from './steel-section-name';

/**
 * The ready frames a card offers: each made from the market's own facts — its
 * sections with their printed weight, its start sizes by the free height under the panels, its feet,
 * bolts and rules — and copied whole into the frame, so a pack revised later moves no saved design.
 * The rows of one hold and one height band share a frame (`steel-picked.ts` writes the steel a yes
 * takes).
 */

/** The flat roof's frames on legs, in the card's order; a frame held by weight alone has its own. */
export const LEG_FRAMES = ['channel', 'strut', 'tube'] as const;
export type LegFrame = (typeof LEG_FRAMES)[number];

/** The frame on legs a leg's section shape names; `null`: none. */
function legFrameOfShape(shape: string): LegFrame | null {
  if (shape === 'c') return 'channel';
  if (shape === 'strut') return 'strut';
  return shape === 'square' ? 'tube' : null;
}

/**
 * The kind a frame of the design is named by in a list: a frame on legs by its real legs, as a hand
 * may have changed them (a C section frame given square tubes is a square tube frame); else its own.
 */
export function frameNamedBy(frame: Pick<SteelFrame, 'ready' | 'parts'>): SteelReady {
  const onLegs = LEG_FRAMES.find((kind) => kind === frame.ready);
  const legs = frame.parts.leg;
  return (
    (onLegs === undefined || legs === null ? null : legFrameOfShape(legs.shape)) ?? frame.ready
  );
}

/**
 * A frame's rafters by their section mark where a hand made its legs another kind than its own (a square
 * tube frame given strut legs is "Slotted strut legs, RHS rafters"), so it never shares the name of the
 * ready frame of its legs; `null` where its legs are its own. Every place that names a frame says both.
 */
export function frameRaftersNamed(frame: Pick<SteelFrame, 'ready' | 'parts'>): string | null {
  const rafter = frame.parts.rafter;
  return rafter !== null && frameNamedBy(frame) !== frame.ready
    ? steelSectionMark(rafter.shape)
    : null;
}
/** The frames of a row that lies on its roof, and the pergola (`steel-ready-roofs.ts` offers them). */
export const ROOF_FRAMES = [
  'long_rail',
  'short_rail',
  'hook',
  'clamp',
  'flashed',
  'railless',
  'cable',
  'in_roof',
  'pergola',
] as const;
export type RoofFrame = (typeof ROOF_FRAMES)[number];
export const CARD_FRAMES = [...LEG_FRAMES, 'weights', ...ROOF_FRAMES] as const;
/** A ready frame the card offers, on any roof. */
export type CardFrame = (typeof CARD_FRAMES)[number];

/**
 * The sections of the strut and tube frames, by the pack's keys: the product's own start, no rule is
 * cited for them (ours, confirm). A market whose pack lacks one is not offered that frame.
 */
const STRUT = 'strut41';
const TUBE_LEG = 'sq50';
const TUBE_LEG_TALL = 'sq60';
const TUBE_BAR = 'box60x40';
const WEIGHTS_RAIL = 'rail36x48';
/** Over this free height a tube frame's legs take the larger tube. */
const TUBE_TALL_M = 2;
/** The name a frame's source carries when the market's pack names no rule for its sizes. */
export const OWN_SIZES_SOURCE = 'Raylinea';
/** What frames saved before the product's rename carry; read, never written. */
const OWN_SIZES_SOURCE_BEFORE_RENAME = 'HelioGrid';

/** Whether a saved frame's sizes are the product's own, so no rule is named for them. */
export function isOwnSizesSource(source: string): boolean {
  return source === OWN_SIZES_SOURCE || source === OWN_SIZES_SOURCE_BEFORE_RENAME;
}

const SYSTEM: ValueSource = { setBy: 'system' };

/** A section of the pack as a frame part; `null` where the pack carries no such key. */
export function steelSizeOf(facts: SteelMarketFacts, key: string): SteelSize | null {
  const fact = facts.sections.find((section: SteelSectionFact) => section.key === key);
  if (fact === undefined) return null;
  const { shape, h, b, t, lip, kgM, mat, grade } = fact;
  return { shape, h, b, t, ...(lip === undefined ? {} : { lip }), kgM, mat, grade, ...SYSTEM };
}

/** The start sizes for a free height: the band it falls in, the last for any height over them. */
export function heightBandOf(facts: SteelMarketFacts, lowM: number): number {
  const at = facts.bands.findIndex((band) => band.upToM === null || lowM <= band.upToM);
  return at < 0 ? facts.bands.length - 1 : at;
}

type Parts = Readonly<Record<SteelFramePart, SteelSize | null>>;

/** The ready frames made from the market's own height bands: those on legs, and on weights. */
type BandFrame = LegFrame | 'weights';

/** Each frame's parts, from its band. */
function partsOf(ready: BandFrame, facts: SteelMarketFacts, band: SteelHeightBand, lowM: number) {
  const size = (key: string) => steelSizeOf(facts, key);
  const parts: Parts =
    ready === 'channel'
      ? {
          leg: size(band.leg),
          rafter: size(band.rafter),
          purlin: size(band.purlin),
          brace: size(band.brace),
          rail: null,
        }
      : ready === 'strut'
        ? {
            leg: size(STRUT),
            rafter: size(STRUT),
            purlin: size(STRUT),
            brace: size(STRUT),
            rail: null,
          }
        : ready === 'tube'
          ? {
              leg: size(lowM > TUBE_TALL_M ? TUBE_LEG_TALL : TUBE_LEG),
              rafter: size(TUBE_BAR),
              purlin: size(TUBE_BAR),
              brace: size(band.brace),
              rail: null,
            }
          : {
              leg: size(WEIGHTS_RAIL),
              rafter: size(WEIGHTS_RAIL),
              purlin: null,
              brace: null,
              rail: size(WEIGHTS_RAIL),
            };
  const needs: readonly SteelFramePart[] =
    ready === 'weights' ? ['rail'] : ['leg', 'rafter', 'purlin', 'brace'];
  return needs.every((part) => parts[part] !== null) ? parts : null;
}

/** A bolt as the frame copies it: its torque from the market's table; an anchor's is its maker's. */
export function steelBoltOf(
  facts: SteelMarketFacts,
  joint: SteelKeptJoint,
  start: SteelBoltStart & Pick<SteelBolt, 'rafterLong'>,
): SteelBolt {
  const row = facts.torque.rows.find((each) => each.d === start.d && each.finish === start.finish);
  const torqueNm = joint === 'anchor' ? null : (row?.nm ?? null);
  return { ...start, torqueNm };
}

/**
 * What a frame's feet stand on, as far as it changes them: a roof garden, a slab nothing is drilled into
 * (`slabUndrilled`), or any other floor.
 */
export type SteelGround = 'garden' | 'undrilled' | 'any';

/** Whether a hold's feet are cast with their J-bolts in them: blocks, and any foot of a frame on legs that may not be drilled. */
const castFeet = (hold: PanelHold, ground: SteelGround): boolean =>
  hold === 'blocks' || ground === 'garden' || (ground === 'undrilled' && hold !== 'weights');

/**
 * The foot of a hold: a block, a plate bolted to the slab (larger when tall), or a mat under weight; a
 * slab nothing is drilled into takes a block where another takes a bolted plate. On a roof garden every foot is a raised block standing on the slab, its top `raisedAboveSoilMm` over the
 * soil with the plate on it in the dry, its J-bolts cast in it: nothing goes through the garden's
 * waterproofing. Its height here is the block's start; the maker sets its height to the soil's depth
 * plus `raisedAboveSoilMm`.
 */
export function steelFootOf(
  facts: SteelMarketFacts,
  hold: PanelHold,
  band: SteelHeightBand,
  ground: SteelGround = 'any',
): SteelFoot {
  const { block, bolt } = facts.foot;
  const plate = hold === 'walk_under' ? bolt.tallPlateMm : bolt.plateMm;
  const plateMm = [plate[0], plate[1], band.plateMm] as const;
  const anchorMm = facts.bolts.anchor.long;
  if (ground === 'garden') {
    const aboveSoilMm = facts.foot.raisedAboveSoilMm;
    return { kind: 'raised', sizeMm: block.sizeMm, anchorMm, plateMm, aboveSoilMm };
  }
  if (castFeet(hold, ground)) return { kind: 'block', sizeMm: block.sizeMm, anchorMm, plateMm };
  if (hold === 'weights') return { kind: 'mat', sizeMm: plate, anchorMm: 0, plateMm };
  return { kind: 'bolt', sizeMm: plate, anchorMm: bolt.anchor.long, plateMm };
}

/**
 * A frame of a ready kind for rows of one hold and one band; `null` where the pack lacks a size.
 * `ground`: what its rows' feet stand on (`steelFootOf`).
 */
export function readyFrameOf(
  ready: BandFrame,
  facts: SteelMarketFacts,
  hold: PanelHold,
  band: number,
  id: SteelFrame['id'],
  ground: SteelGround = 'any',
): SteelFrame | null {
  const heights = facts.bands[band];
  if (heights === undefined) return null;
  const lowM = heights.upToM ?? Number.POSITIVE_INFINITY;
  const parts = partsOf(ready, facts, heights, lowM);
  if (parts === null) return null;
  const metres = (value: number) => ({ metres: value, ...SYSTEM });
  // J-bolts cast in a block, or anchors set in the slab under a bolted plate.
  const anchor = castFeet(hold, ground) ? facts.bolts.anchor : facts.foot.bolt.anchor;
  const aluminium = parts.rail?.mat === 'aluminium';
  // An aluminium frame's posts take an SS-304 bolt as a panel's own do (MNRE: SS-304 on aluminium), one a joint.
  const post = aluminium ? { ...facts.bolts.panel_bolt, n: 1 } : facts.bolts.leg_rafter;
  const startOf = (joint: SteelKeptJoint) =>
    joint === 'anchor' ? anchor : joint === 'leg_rafter' ? post : facts.bolts[joint];
  const bolts = Object.fromEntries(
    STEEL_KEPT_JOINTS.map((joint) => [joint, steelBoltOf(facts, joint, startOf(joint))]),
  ) as Record<SteelKeptJoint, SteelBolt>;
  return {
    id,
    ready,
    limits: {
      source: ready === 'channel' ? (facts.bandsSource ?? OWN_SIZES_SOURCE) : OWN_SIZES_SOURCE,
      windMs: null,
    },
    hold: 'clamps',
    parts,
    spanM: metres(hold === 'walk_under' ? facts.spanM.walkUnder : facts.spanM.low),
    endShare: { share: facts.endShare.start, ...SYSTEM },
    purlins: 2,
    clampShare: { share: facts.clamp.share, ...SYSTEM },
    shield: facts.shield,
    foot: steelFootOf(facts, hold, heights, ground),
    ballast: null,
    rail: null,
    slots: facts.slots,
    bolts,
    rules: facts.rules,
    coat: facts.coat,
    zincUm: facts.zinc.um,
    barM: metres(facts.bar.m),
    sawMm: facts.bar.sawMm,
    runM: metres(aluminium ? facts.heatGap.aluminiumM : facts.heatGap.steelM),
  };
}
