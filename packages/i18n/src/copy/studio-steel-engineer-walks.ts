import type { WalkEdgeSide } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * The walkways in the engineer's list: the loads the codes give, the
 * rule, how often people come, what the rule asks of a lifeline anchor and the earth question once; then
 * each walkway's kilos, the legs it stands on, the fall at each edge and its grating. A person stands
 * there: the app does not check that weight.
 */

const WALKS = {
  group: /*i18n*/ { id: 'Walkways' },
  walk: /*i18n*/ { id: 'Walkway {number}: {kg}' },
  legs: /*i18n*/ {
    id: '{count, plural, one {On # leg, {kg} on it} other {On # legs, {kg} on each}}',
  },
  noLegs: /*i18n*/ { id: 'On the roof: it stands on no leg' },
  person: /*i18n*/ { id: 'A person stands on it: the app does not check that weight' },
  loads: /*i18n*/ { id: 'Loads for the engineer: {area} on the floor, {point} at a point' },
  rail: /*i18n*/ {
    id: 'The rule asks a rail to take {kg} at any point: its rating, from the rail maker’s table',
  },
  loadsNone: /*i18n*/ { id: 'Loads for the engineer: the code’s, not in this market’s pack' },
  rule: /*i18n*/ { id: 'Rule: {source}' },
  ruleNone: /*i18n*/ { id: 'Check your country’s rule' },
  use: /*i18n*/ {
    id: 'People come {days, plural, one {# day a year} other {# days a year}}, {hours, plural, one {# hour a day} other {# hours a day}}',
  },
  useNone: /*i18n*/ { id: 'How often people come: not said' },
  useFrom: /*i18n*/ { id: 'Asked once on the walkways: it sets the width and the way up' },
  anchor: /*i18n*/ {
    id: 'The rule asks each lifeline anchor to take {kn} a person: its rating, from its maker',
  },
  anchorMore: /*i18n*/ {
    id: 'How many people use it, and how a hurt person is brought down: your engineer’s',
  },
  earth: /*i18n*/ { id: 'Bond the metal walkway to earth?' },
  earthFrom: /*i18n*/ { id: 'No rule names it: your engineer says' },
  edge: /*i18n*/ {
    id: '{side, select, left {Left} right {Right} start {Start} other {End}}: a fall of {fall}{ground, select, yes { to the ground} other {}}',
  },
  edgeWall: /*i18n*/ { id: '{edge} from the roof’s edge, a wall {wall} high' },
  edgeOpen: /*i18n*/ { id: '{edge} from the roof’s edge, no wall' },
  edgeNone: /*i18n*/ { id: 'No open edge on this roof' },
  grating: /*i18n*/ { id: 'Grating {depth} deep' },
  gratingMore: /*i18n*/ { id: 'Its mesh and slip resistance: the grating maker’s sheet' },
} as const;

export function studioSteelEngineerWalksWords(t: T) {
  return {
    group: t(WALKS.group),
    /** "Walkway 2: 84 kg": `kg` already in the reader's format. */
    walk: (number: number, kg: string) => t(WALKS.walk, { number, kg }),
    /** The legs it stands on and the kilos on each; none, it stands on the roof. */
    legs: (count: number, kg: string | null) =>
      count === 0 || kg === null ? t(WALKS.noLegs) : t(WALKS.legs, { count, kg }),
    person: t(WALKS.person),
    /** The codes' loads, already in the reader's units; and what the rule asks of a rail, where it names it. */
    loads: (area: string, point: string) => t(WALKS.loads, { area, point }),
    rail: (kg: string) => t(WALKS.rail, { kg }),
    loadsNone: t(WALKS.loadsNone),
    rule: (source: string | null) =>
      source === null ? t(WALKS.ruleNone) : t(WALKS.rule, { source }),
    use: (use: { readonly days: number; readonly hours: number } | null) =>
      use === null ? t(WALKS.useNone) : t(WALKS.use, use),
    useFrom: t(WALKS.useFrom),
    anchor: (kn: string) => t(WALKS.anchor, { kn }),
    anchorMore: t(WALKS.anchorMore),
    earth: t(WALKS.earth),
    earthFrom: t(WALKS.earthFrom),
    /** An edge's fall and how far the roof's edge and its wall stand, no edge where none is open; figures already in the reader's units. */
    edge: (side: WalkEdgeSide, fall: string, ground: boolean) =>
      t(WALKS.edge, { side, fall, ground: ground ? 'yes' : 'no' }),
    edgeWhere: (edge: string | null, wall: string | null) => {
      if (edge === null) return t(WALKS.edgeNone);
      return wall === null ? t(WALKS.edgeOpen, { edge }) : t(WALKS.edgeWall, { edge, wall });
    },
    grating: (depth: string) => t(WALKS.grating, { depth }),
    gratingMore: t(WALKS.gratingMore),
  };
}
