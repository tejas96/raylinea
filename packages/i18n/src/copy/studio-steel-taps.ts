import type { SteelTap, SteelTapRefusal } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * Taps on the 3D that mark a thing of a roof's floor: the button on a sheet that starts
 * them, the line at the top that says where to tap, and what the foot says is marked. Never strong,
 * safe, enough or passed.
 */
const START: Readonly<Record<SteelTap, { id: string }>> = {
  screws: /*i18n*/ { id: 'Tap a line of screws' },
  beams: /*i18n*/ { id: 'Tap the beams' },
  ribs: /*i18n*/ { id: 'Tap two ribs' },
  lap: /*i18n*/ { id: 'Tap one lap' },
  rib: /*i18n*/ { id: 'Tap one rib' },
  drains: /*i18n*/ { id: 'Mark the drains' },
  joints: /*i18n*/ { id: 'Mark the slab joints' },
  ends: /*i18n*/ { id: 'Mark where the house ends' },
};

/** The line at the top: the first tap, then the one that pairs with it. */
const HINT: Readonly<Record<SteelTap, { id: string }>> = {
  screws: /*i18n*/ { id: 'Tap one line of screws on the sheet: a purlin runs under it' },
  beams: /*i18n*/ { id: 'Where are the beams below? Tap one beam' },
  ribs: /*i18n*/ { id: 'Tap two ribs side by side, one after the other' },
  lap: /*i18n*/ { id: 'Tap one lap, where two sheets overlap' },
  rib: /*i18n*/ { id: 'Tap one rib or seam' },
  drains: /*i18n*/ { id: 'Tap each drain on the roof' },
  joints: /*i18n*/ { id: 'Tap where a slab joint starts' },
  ends: /*i18n*/ { id: 'Tap one end of the line where the house below stops' },
};
const HINT_NEXT = {
  beams: /*i18n*/ { id: 'Now tap the beam beside it' },
  ribs: /*i18n*/ { id: 'Now tap the rib or seam beside it' },
  line: /*i18n*/ { id: 'Now tap where it ends' },
} as const;

const SAID = {
  marked: /*i18n*/ {
    id: '{count, plural, =0 {Nothing marked yet} one {# marked} other {# marked}}',
  },
  tapped: /*i18n*/ { id: 'Tapped on the roof' },
  notTapped: /*i18n*/ { id: 'Not tapped yet' },
  /** On the roof, at the line or the rib the finger gave. */
  here: /*i18n*/ { id: 'You tapped here' },
  /** On the floor, beside the slab joint a split is asked about. */
  joint: /*i18n*/ { id: 'Slab joint' },
  /** The screws are not seen on the picture: the purlins' spacing is set by its slider instead. */
  unseen: /*i18n*/ { id: 'I cannot see them' },
} as const;

/** Why a tap kept nothing: said on the foot until the next tap. */
const REFUSED = {
  beams: /*i18n*/ { id: 'Not kept: too near or too far from the first beam.' },
  ribs: /*i18n*/ { id: 'Not kept: too near or too far from the first rib.' },
  most: /*i18n*/ {
    id: '{count, plural, one {Not kept: a roof keeps at most # of these.} other {Not kept: a roof keeps at most # of these.}}',
  },
} as const;

/** Why a tap kept nothing, in words: the floor's taps and Rain's drains say it alike. */
export function tapRefusedOf(t: T, tap: SteelTap, refusal: SteelTapRefusal) {
  if (refusal.why === 'most') return t(REFUSED.most, { count: refusal.most });
  return tap === 'ribs' ? t(REFUSED.ribs) : t(REFUSED.beams);
}

/** The words of the taps on the 3D, a group of the Structure step's words. */
export function studioSteelTapsWords(t: T) {
  return {
    start: (tap: SteelTap) => t(START[tap]),
    /** Where to tap now; `second` once the next tap pairs with the last (`SteelTapView.second`). */
    hint: (tap: SteelTap, second: boolean) => {
      if (!second) return t(HINT[tap]);
      if (tap === 'beams') return t(HINT_NEXT.beams);
      return tap === 'ribs' ? t(HINT_NEXT.ribs) : t(HINT_NEXT.line);
    },
    marked: (count: number) => t(SAID.marked, { count }),
    /** Why the last tap kept nothing (`SteelTapView.refused`). */
    refused: (tap: SteelTap, refusal: SteelTapRefusal) => tapRefusedOf(t, tap, refusal),
    /** Whether a fact a tap sets is set: a line of screws, a lap, a rib. */
    tapped: (yes: boolean) => t(yes ? SAID.tapped : SAID.notTapped),
    here: t(SAID.here),
    joint: t(SAID.joint),
    unseen: t(SAID.unseen),
  };
}
