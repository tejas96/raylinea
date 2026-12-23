import type { TranslatedText } from '@raylinea/contracts';
import type { WalkSide, WalkSplitRefusal } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * A walkway's faults, and its path pulled by hand: a corner added, split where a
 * person points with a piece between, joined at a T. Never a word that says safe, strong or enough.
 */

const SIDE: Readonly<Record<WalkSide, { id: string }>> = {
  left: /*i18n*/ { id: 'left side' },
  right: /*i18n*/ { id: 'right side' },
  start: /*i18n*/ { id: 'first end' },
  end: /*i18n*/ { id: 'last end' },
};

const FAULT = {
  railRoof: /*i18n*/ {
    id: 'No rail on the {side}. A fall of {fall} to the roof here. {clause} asks a rail from {from}.',
  },
  railGround: /*i18n*/ {
    id: 'No rail on the {side}. A fall of {fall} to the ground here. {clause} asks a rail from {from}.',
  },
  railEdge: /*i18n*/ {
    id: 'No rail on the {side}, near an edge with a fall of {fall}. {clause} asks one there.',
  },
  noRule: /*i18n*/ { id: "A fall of {fall} here. Check your country's rule." },
  fragile: /*i18n*/ {
    id: 'Within {keep} of a fragile sheet: only a staging over the purlins stands here.',
  },
  underGlass: /*i18n*/ {
    id: 'Under the panels of row {row}: a raised walkway stands outside their edge.',
  },
  headRoom: /*i18n*/ { id: 'Only {head} head room: {least} asked.' },
  span: /*i18n*/ { id: 'The stringers span {span}: {most} at most. Give it its own posts.' },
  noWayUp: /*i18n*/ { id: 'No way up reaches it.' },
  loose: /*i18n*/ {
    id: 'Loose pads in the windy edge strip: only welded, taped or bonded pads stand there.',
  },
} as const;

const SHAPE = {
  corners: /*i18n*/ { id: '{count, plural, one {# point} other {# points}}, {length}' },
  joins: /*i18n*/ { id: 'Joins walkway {n} at T' },
  add: /*i18n*/ { id: 'Add corner' },
  split: /*i18n*/ { id: 'Split here' },
  splitWhere: /*i18n*/ { id: 'Tap the walkway where it splits' },
  nearEnd: /*i18n*/ { id: 'Too near the end: each piece is at least {least}.' },
  splitMost: /*i18n*/ { id: 'No room to split it: a design keeps at most {most} walkways.' },
  joinedBy: /*i18n*/ { id: 'Joined by' },
  step: /*i18n*/ { id: 'A step' },
  stairs: /*i18n*/ { id: 'Stairs' },
  ladder: /*i18n*/ { id: 'A ladder' },
  bridge: /*i18n*/ { id: 'A bridge' },
  point: /*i18n*/ { id: 'Point {n}: pull it' },
  join: /*i18n*/ { id: 'Joins another walkway here' },
} as const;

/** A walkway's faults and its path's words, joined into one walkway's own. */
export function studioSteelWalkShapeWords(t: T) {
  return {
    fault: {
      rail: (
        side: WalkSide,
        fall: string,
        toGround: boolean,
        clause: string,
        from: string | null,
      ): TranslatedText => {
        const at = t(SIDE[side]);
        if (from === null) return t(FAULT.railEdge, { side: at, fall, clause });
        return t(toGround ? FAULT.railGround : FAULT.railRoof, { side: at, fall, clause, from });
      },
      noRule: (fall: string) => t(FAULT.noRule, { fall }),
      fragile: (keep: string) => t(FAULT.fragile, { keep }),
      underGlass: (row: number) => t(FAULT.underGlass, { row }),
      headRoom: (head: string, least: string) => t(FAULT.headRoom, { head, least }),
      span: (span: string, most: string) => t(FAULT.span, { span, most }),
      noWayUp: t(FAULT.noWayUp),
      loose: t(FAULT.loose),
    },
    shape: {
      corners: (count: number, length: string) => t(SHAPE.corners, { count, length }),
      joins: (n: number) => t(SHAPE.joins, { n }),
      add: t(SHAPE.add),
      split: t(SHAPE.split),
      splitWhere: t(SHAPE.splitWhere),
      /** Why the walkway is not cut where the person pointed. */
      refused: (why: WalkSplitRefusal, least: string, most: number): TranslatedText =>
        why === 'near_end' ? t(SHAPE.nearEnd, { least }) : t(SHAPE.splitMost, { most }),
      joinedBy: t(SHAPE.joinedBy),
      pieces: {
        step: t(SHAPE.step),
        stairs: t(SHAPE.stairs),
        ladder: t(SHAPE.ladder),
        bridge: t(SHAPE.bridge),
      },
      point: (n: number) => t(SHAPE.point, { n }),
      join: t(SHAPE.join),
    },
  };
}
