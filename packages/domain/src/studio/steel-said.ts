import type { RoofMaterial } from './roof-material';
import type { FaceEdgeKind } from './roof-scene';
import type { PartId, SteelFramePart } from './steel';
import type { FootReach } from './steel-floor-asks';

/**
 * What the steel maker says of a table besides its parts: why a foot cannot stand where
 * its line puts it, what the sloped roofs' frames say, and each note a card, More, a mark or the
 * engineer's list names. Types only, on the index, so a screen reads what the maker says without
 * reaching the maker (`steel-notes-said.ts` turns them into the lines a person reads).
 */

/** Why a foot cannot stand where its line puts it: what it meets. */
export type SteelClash =
  | 'thing'
  | 'opening'
  | 'edge'
  | 'drain'
  | 'joint'
  | 'house_end'
  | 'keep_free'
  | 'safety'
  | 'walk';

/** A foot that meets something, by its end of its line: what it meets, and the thing's id where it is one. */
export interface SteelFootStuck {
  readonly end: number;
  readonly why: SteelClash;
  readonly thing?: string;
}

/** What the maker says of a row besides its parts: each one a fact a screen or a list names. */
export type SteelNote =
  /** A line moved off a thing, by `by` metres along the row. */
  | { readonly kind: 'moved'; readonly line: number; readonly why: SteelClash; readonly by: number }
  /**
   * The feet of a line that meet something and found no free place within the rule, or stand where a
   * person put the line: each leg is marked, and the person is asked what to do.
   */
  | {
      readonly kind: 'stuck';
      readonly line: number;
      readonly feet: readonly [SteelFootStuck, ...SteelFootStuck[]];
      /** The side of a tent the legs stand on (`tentSide`); absent: side 0. */
      readonly side?: number;
    }
  /** A run of bars past `runM`: offered as shorter rows split at `cuts`, metres along the row. */
  | { readonly kind: 'run_long'; readonly cuts: readonly number[] }
  /** A column stub under a foot: a cap is cast on it and the foot stands on it (the engineer's caps line). */
  | { readonly kind: 'stub'; readonly line: number; readonly end: number; readonly thing: string }
  /**
   * A column stub near a foot that its line could not move onto along the row: the foot keeps its own
   * beside the stub, and no cap is cast.
   */
  | {
      readonly kind: 'stub_off';
      readonly line: number;
      readonly end: number;
      readonly thing: string;
    }
  /** Beams below: along the row or wider than the span, a spreader beam an engineer draws. */
  | { readonly kind: 'beams_along' }
  | { readonly kind: 'beams_apart' }
  | { readonly kind: 'beams_unknown' }
  /** One beam alone was tapped: they are taken to stand `m` apart, our start, until a person says it. */
  | { readonly kind: 'beams_taken'; readonly m: number }
  /** The frame names no section for a part the row needs: `leg`, `rafter`, `purlin`, `rail`… */
  | { readonly kind: 'no_size'; readonly part: SteelFramePart }
  /** A part made in another part's section, the frame naming none of its own (a weights frame's posts). */
  | { readonly kind: 'size_from'; readonly part: SteelFramePart; readonly from: SteelFramePart }
  /** Held by bolts, but the panel names no hole spacing: purlins stand at the clamp share. */
  | { readonly kind: 'no_holes' }
  /** A row no maker of this build makes: a hold this release does not know. */
  | { readonly kind: 'not_made' }
  /** A hand line that no longer stands under the panels, by its id. */
  | { readonly kind: 'line_off'; readonly id: PartId }
  /** A typed end length that leaves no room between the ends: the ends hang the frame's share instead. */
  | { readonly kind: 'end_no_room'; readonly endM: number }
  /** A tier of a band with fewer than two purlins under it: fewer clamps or bolts hold its panels. */
  | {
      readonly kind: 'purlins_short';
      readonly band: number;
      readonly tier: number;
      readonly n: number;
    }
  /** Purlins a hand put past every panel of the table: they hold nothing. */
  | { readonly kind: 'purlin_off'; readonly n: number }
  /** Two purlins a hand put with next to no room between them. */
  | { readonly kind: 'purlins_touch'; readonly mm: number }
  /** The next frame's panels stand `mm` past this one's: too near for an end clamp on each. */
  | { readonly kind: 'ends_near'; readonly mm: number }
  /** A hand placed the purlins for a row of `was` tiers; the row now has `tiers`. */
  | { readonly kind: 'purlins_old'; readonly was: number; readonly tiers: number }
  /** A hand's join of a purlin too near the bar's end, or off it: the bar is joined where it may be. */
  | { readonly kind: 'join_off'; readonly purlin: PartId; readonly at: number }
  /** A row joined to a table's first one has a frame or a hand of its own, which this table does not use. */
  | { readonly kind: 'joined_own'; readonly row: string; readonly what: 'frame' | 'hand' }
  /** The longest piece people can carry up is shorter than the shortest piece: bars are cut at that. */
  | { readonly kind: 'carry_short'; readonly m: number }
  /** The maker failed on this table: it has no steel, and the other tables stand; `why`, its error's words. */
  | { readonly kind: 'failed'; readonly why: string }
  /** What the sloped roofs' frames say: below. */
  | SteelRoofNote;

/** A fact a person gives once before the feet can stand true: each is asked on the card. */
export type RoofAsked =
  /** "How far apart are the rafters?" — hooks and flashed feet stand at the rail spacing until then. */
  | 'rafters'
  /** "How far apart are the ribs?" — the paper says "slide each to the nearest crest" until then. */
  | 'ribs'
  /** "Tap one rib" (or seam) — nothing snaps to a rib, and the paper says "slide each to the nearest crest". */
  | 'rib_at'
  /** "Tap one line of screws" — rail feet stand at the rule's spacing until then. */
  | 'purlins'
  /** "Purlin kind not known: the fixing is the installer's". */
  | 'purlin_kind'
  /** "Never on a lap rib: move the bracket one rib" — the laps were not tapped. */
  | 'laps'
  /** "Where may a clamp hold this panel?" — rail-less and cable frames wait for it. */
  | 'clamp_range'
  /** A rib's width at its crown: rail-less waits for it. */
  | 'rib_wide'
  /** "Is the sheet 0.5 mm or thicker?" — rail-less and short rails wait for it. */
  | 'sheet_mm'
  /** "Where do the cables pull?" — the cable frame waits for it. */
  | 'cable_anchor'
  /** "Add your maker first": a cable frame, an in-roof kit, a rail-less bracket or a pergola with no table typed. */
  | 'maker'
  /** "Prove there is no asbestos": a fibre cement sheet gets no steel until then. */
  | 'asbestos'
  /** "A solid board below?" — a country tile gets no hanger bolt until a person says yes. */
  | 'solid_board'
  /** "How thick is the slab?" and, under tiles, "How thick are the tiles?" — the hanger bolt waits for them. */
  | 'slab_mm'
  | 'tile_mm'
  /** "Ask the rail maker": a side steeper than 60°. */
  | 'rail_maker'
  /** "How tall is the panel's frame?" — end clamps and their bolts are listed for it until it is said. */
  | 'frame_mm';

/** Why a table gets no steel on its roof: the roof's word, or the frame's limit. */
export type RoofNone =
  /** Glass, a skylight, thatch, a dome: no panel lies here. */
  | 'no_panels'
  /** The frame does not stand on this roof's material (an in-roof kit on a sheet, rail-less on tiles). */
  | 'not_here'
  /** Asbestos: never drilled. */
  | 'asbestos'
  /** A rib wider than the bracket takes, or a sheet thinner than it takes. */
  | 'rib_wide'
  | 'sheet_thin'
  /** Past the maker's slope (cable); under the kit's least slope (in-roof), or a membrane's 5°. */
  | 'too_steep'
  | 'too_flat'
  /** A country tile with no solid board below: no hanger bolt holds. */
  | 'no_board'
  /** A brick parapet takes no pull. */
  | 'brick'
  /** A panel outside the in-roof kit's sizes. */
  | 'kit_size'
  /** A roof of `other` whose likeness is not said yet: "What is it like?". */
  | 'what_like';

export type SteelRoofNote =
  | { readonly kind: 'no_frame'; readonly why: RoofNone; readonly material: RoofMaterial }
  | { readonly kind: 'asks'; readonly fact: RoofAsked }
  /**
   * "An engineer draws it": a curved roof's short rails on crest brackets, a vault, a pergola's long
   * overhang, a pergola's beams with no size, a join of two tubes no sleeve of the pack slides into
   * (`join`), a bar on a rafter no angle of the pack holds by its middle line (`cleat`), a leg under a
   * long bar tilted with the panels (`tilted`); or rows a person marked so, which no frame holds
   * (`drawn`: said of a cable frame's rows it cannot hold once each is marked, `steelSaidOf`).
   */
  | {
      readonly kind: 'engineer';
      readonly why:
        | 'curved'
        | 'vault'
        | 'overhang'
        | 'beams'
        | 'drawn'
        | 'join'
        | 'cleat'
        | 'tilted';
    }
  /** Rails on a membrane past 5°: each post sealed by a roofer. */
  | { readonly kind: 'roofer' }
  /** The hanger bolt reaches past the slab's share (60 %): a shorter bolt, the engineer decides; mm. */
  | { readonly kind: 'bolt_deep'; readonly mm: number; readonly mostMm: number }
  /** A bolted foot's anchors, or a tied block's bars, reach past the slab's share: the engineer decides; mm. */
  | {
      readonly kind: 'anchor_deep';
      readonly of: FootReach;
      readonly mm: number;
      readonly mostMm: number;
    }
  /** A bolted foot's anchor nearer the slab's edge than the anchor's edge distance: the nearest, mm. */
  | { readonly kind: 'anchor_edge'; readonly mm: number; readonly leastMm: number }
  /** A rail up the slope that crosses one purlin alone. */
  | { readonly kind: 'few_supports' }
  /** A rail that crosses no rafter, seam or purlin at all: it is not made, nor what it would hold. */
  | { readonly kind: 'no_support' }
  /** A bar would cross a ridge, a valley or a hip: it stops at its side's edge. */
  | { readonly kind: 'crosses'; readonly edge: FaceEdgeKind }
  /** A mansard's or a gambrel's steep part too short for a panel on its side: no rails there. */
  | { readonly kind: 'steep_short'; readonly m: number }
  /** Rafters, seams or purlins wider apart than the rail maker's spacing: the widest gap, m. */
  | { readonly kind: 'grid_wide'; readonly m: number }
  /** A rail's end hangs past its last support on a rafter, seam or purlin more than a third of the spacing, m. */
  | { readonly kind: 'hang_long'; readonly m: number }
  /** How wide the edge strip is and how many of the table's panels stand in it: once a table. */
  | { readonly kind: 'edge_strip'; readonly widthM: number; readonly panels: number }
  /** Rail-less: the clamped edge must cross the ribs, so the panels are turned first. */
  | { readonly kind: 'turn' }
  /**
   * Rail-less: clamp points with no rib in their range, so the row has no steel yet; the slide under one
   * rib pitch that lands the most (*Fit to the ribs*), and how many would still have none after it.
   */
  | {
      readonly kind: 'no_rib';
      readonly points: number;
      readonly slideM: number;
      readonly after: number;
    }
  /** The low edge the frame asks of its row: the screen writes it with `rowLowSet` on the yes. */
  | { readonly kind: 'low_set'; readonly m: number }
  /** Cable: the maker's table holds fewer anchors than line ends; the frame waits. */
  | { readonly kind: 'cable_anchors'; readonly anchors: number; readonly ends: number }
  /** Cable: the row cannot keep both the anchor spacing and its clamp range, or is sideways with no short-side clamps. */
  | { readonly kind: 'cable_cannot'; readonly why: 'spacing' | 'short_side' }
  /** Cable: a line would cross a hatch, a skylight or a drain (`thing`, where it has an id): the row splits there. */
  | { readonly kind: 'cable_crosses'; readonly why: 'opening' | 'drain'; readonly thing?: string }
  /** "The cables pull on the roof's edge: an engineer checks it". */
  | { readonly kind: 'pull_unknown' }
  /** In-roof: not one closed block, or nearer an edge than the kit's margin (m). */
  | { readonly kind: 'block_open' }
  | { readonly kind: 'block_margin'; readonly m: number }
  /** A pergola's free height under its lowest steel, and the raise up to the next 5 cm. */
  | { readonly kind: 'head_room'; readonly m: number; readonly raiseM: number }
  /** A pergola whose beams have no size yet: its head room is not final until an engineer sizes them. */
  | { readonly kind: 'head_room_open' }
  /** A pergola over a stair room or a tank keeps the free height over it, or steps up there. */
  | { readonly kind: 'over_thing'; readonly m: number; readonly thing?: string }
  /** A side of a table this frame lays nothing on (a pergola's back side): an engineer draws it. */
  | { readonly kind: 'side_off'; readonly side: number };
