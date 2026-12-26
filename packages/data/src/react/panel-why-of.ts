import {
  type EmptyPlace,
  type GroundShape,
  isWaterTank,
  kwhShown,
  OBJECT_KIND_FACTS,
  objectKindOf,
  objectsOf,
  type PanelKind,
  type PanelLayout,
  panelSizeOf,
  panelsInRows,
  type RoofName,
  type RowDraft,
  roofNameOf,
  rowCorners,
  rowIsOwn,
  rowLayOf,
  type StudioDocument,
} from '@raylinea/domain';
import { meetsShape, type RoofAsk, thingRing } from '@raylinea/domain/studio-kernel';
import { groundsOf } from './panel-card-tiles';
import type { WhyAct, WhyView } from './panel-place-view';
import type { PlaceAsked } from './use-empty-place';
import { type LayoutRead, type LayoutWanted, layoutWanted } from './use-panel-layouts';

/**
 * What the one button beside a reason does: worked out for real before it is
 * said, so *Lift a row over it, +3* puts exactly three panels there. The rows that stand, stay.
 */

/** The layouts a reason's button is worked out from: what it would place, and what to measure it by. */
export interface WhyWants {
  readonly place: LayoutWanted | null;
  readonly normal: LayoutWanted | null;
}

const NONE_WANTED: WhyWants = { place: null, normal: null };

export function whyWantsOf(
  place: EmptyPlace | null,
  asked: PlaceAsked | null,
  /** How a stair room's top would be laid, with nothing on it yet; `null` for any other roof. */
  topOf: (roof: string) => RoofAsk | null,
): WhyWants {
  if (place === null || asked === null) return NONE_WANTED;
  const { ask, kind, rows, lays } = asked;
  const stays = rows.filter((row) => row.on === place.on);
  const one = (more: Partial<RoofAsk>) => layoutWanted(kind, [{ ...ask, stays, ...more }]);
  switch (place.reason.kind) {
    case 'thing':
      return place.reason.overM === null
        ? NONE_WANTED
        : { place: one({ over: true }), normal: null };
    case 'none':
      return place.reason.why === 'no_wall'
        ? { place: one({ railed: true }), normal: null }
        : NONE_WANTED;
    case 'wall': {
      const top = topOf(place.reason.roof);
      return top === null
        ? NONE_WANTED
        : { place: layoutWanted(kind, [{ ...top, railed: true }]), normal: null };
    }
    case 'shade':
      return { place: one({ shady: true }), normal: null };
    case 'open': {
      // As the card lays the roof again: round the rows a person changed, which it keeps.
      const own = stays.filter(rowIsOwn);
      const again = own.length === 0 ? ask : { ...ask, stays: own };
      return { place: one({}), normal: layoutWanted(lays, [again]) };
    }
    case 'winter':
      // Rows a person changed are theirs: the roof is not laid again over them.
      return stays.some(rowIsOwn)
        ? NONE_WANTED
        : {
            place: layoutWanted(kind, [{ ...ask, closer: true }]),
            normal: layoutWanted(kind, [ask]),
          };
    default:
      return NONE_WANTED;
  }
}

/** What a reason's button puts on the roof; none for one that only leads somewhere. */
export interface WhyNow {
  readonly view: WhyView;
  /** Glass rows to look at before the yes. */
  readonly adds: readonly RowDraft[];
  /** The roof laid again, whole. */
  readonly instead: PanelLayout | null;
}

/** The rows of a layout that stand on some ground. */
function rowsMeeting(
  layout: PanelLayout,
  kind: PanelKind,
  ground: readonly GroundShape[],
): readonly RowDraft[] {
  const under = groundsOf(layout);
  return layout.rows.filter((row) => {
    const size = panelSizeOf(kind.spec, row.way);
    if (size === null) return false;
    const corners = rowCorners(row, rowLayOf(row, size, under(row)));
    return ground.some(({ outer }) => meetsShape(corners, outer));
  });
}

export function whyNowOf(input: {
  readonly place: EmptyPlace;
  readonly asked: PlaceAsked;
  readonly document: StudioDocument;
  readonly wants: WhyWants;
  readonly layoutOf: (wanted: LayoutWanted) => LayoutRead;
  /** What a panel in full sun makes in a year; `null` where it is not known. */
  readonly perPanel: number | null;
}): WhyNow {
  const { place, document } = input;
  const { reason } = place;
  const nameOf = (id: string): RoofName | null =>
    roofNameOf(
      document,
      document.roofs.findIndex((roof) => roof.id === id),
    );
  const thingId = 'thing' in reason ? reason.thing : null;
  const object = objectsOf(document).find(({ id }) => id === thingId);
  const thing = object === undefined ? null : objectKindOf(object.kind);
  const base = {
    reason,
    thing,
    tank: thing !== null && isWaterTank(thing),
    roof: nameOf('roof' in reason ? reason.roof : place.on),
    more: null,
  };
  return actOf(input, base);
}

/** What a thing's reason leads to where no row goes over it. */
const thingAct = (kind: WhyView['thing']): WhyAct => ({
  kind: kind !== null && OBJECT_KIND_FACTS[kind].canMove ? 'move_thing' : 'change_thing',
});

type Base = Omit<WhyView, 'act' | 'working'>;
type Input = Parameters<typeof whyNowOf>[0];

const said = (base: Base, act: WhyAct | null, more: Partial<WhyNow> = {}): WhyNow => ({
  view: { ...base, act, working: false },
  adds: [],
  instead: null,
  ...more,
});

const working = (base: Base): WhyNow => ({
  view: { ...base, act: null, working: true },
  adds: [],
  instead: null,
});

/** The layout its button needs is still worked out, or could not be: the button then asks for it again. */
const notRead = (base: Base, read: 'coming' | 'failed'): WhyNow =>
  read === 'coming' ? working(base) : said(base, { kind: 'try_again' });

function actOf(input: Input, base: Base): WhyNow {
  const { reason } = base;
  switch (reason.kind) {
    case 'none':
      return reason.why === 'no_wall' ? onTop(input, base) : said(base, { kind: 'change_type' });
    case 'wall':
      return onTop(input, base);
    case 'side_off':
      return said(base, { kind: 'turn_on' });
    case 'edge':
      return said(base, reason.fixed ? null : { kind: 'change_gap' });
    case 'photo':
      return said(base, { kind: 'measure' });
    case 'way_up':
      return said(base, { kind: 'way_up' });
    case 'walk':
      return said(base, { kind: 'show_way' });
    case 'free':
      return said(base, { kind: 'free_area', area: reason.area });
    case 'thing':
      return liftOver(input, base);
    case 'box':
    case 'battery':
      return said(base, { kind: 'move_stood', of: reason.kind });
    case 'shade':
      return shadeToo(input, base);
    case 'winter':
      return closer(input, base);
    case 'open':
      return roomLeft(input, base, reason.row);
    default:
      return said(base, null);
  }
}

/** The layout that answers a button, while it is worked out, and where it cannot be. */
const readOf = (input: Input, wanted: LayoutWanted | null): LayoutRead | null =>
  wanted === null ? null : input.layoutOf(wanted);

function liftOver(input: Input, base: Base): WhyNow {
  const { asked, wants, document } = input;
  const read = readOf(input, wants.place);
  if (typeof read === 'string') return notRead(base, read);
  const id = 'thing' in base.reason ? base.reason.thing : null;
  const object = objectsOf(document).find((each) => each.id === id);
  // A row beside the thing is no row over it.
  const itself = object === undefined ? [] : [{ outer: thingRing(object, 0), holes: [] }];
  const adds = read === null ? [] : rowsMeeting(read, asked.kind, itself);
  const count = panelsInRows(adds);
  return count === 0
    ? said(base, thingAct(base.thing))
    : said(base, { kind: 'lift', count }, { adds });
}

/** A stair room's top: the panels it takes once a rail stops a fall from it. */
function onTop(input: Input, base: Base): WhyNow {
  const read = readOf(input, input.wants.place);
  if (typeof read === 'string') return notRead(base, read);
  const adds = read?.rows ?? [];
  const count = panelsInRows(adds);
  return said(base, count === 0 ? null : { kind: 'rail_top', count }, { adds });
}

function shadeToo(input: Input, base: Base): WhyNow {
  const { asked, place, wants } = input;
  const read = readOf(input, wants.place);
  if (typeof read === 'string') return notRead(base, read);
  const laid = read === null ? [] : rowsMeeting(read, asked.kind, place.ground);
  // A layout has no row of one panel: where only one fits, it is the one found at the place itself.
  const one = base.reason.kind === 'shade' ? base.reason.row : null;
  const adds = laid.length > 0 || one === null ? laid : [one];
  const count = panelsInRows(adds);
  return said(base, count === 0 ? null : { kind: 'use_shady', count }, { adds });
}

/** Closer rows help only a roof that is full: else the room is still there. */
function closer(input: Input, base: Base): WhyNow {
  const { asked, place, wants, perPanel } = input;
  const read = readOf(input, wants.place);
  const normal = readOf(input, wants.normal);
  if (typeof read === 'string') return notRead(base, read);
  if (typeof normal === 'string') return notRead(base, normal);
  if (read === null || normal === null) return said(base, null);
  const stands = panelsInRows(asked.rows.filter((row) => row.on === place.on));
  const count = read.order.length - normal.order.length;
  if (count < 1 || stands < normal.order.length) return said(base, null);
  const made = (read.worthAfter.at(-1) ?? 0) - (normal.worthAfter.at(-1) ?? 0);
  const kwh = perPanel === null ? null : kwhShown(made * perPanel);
  return said(base, { kind: 'closer', count, kwh: kwh === 0 ? null : kwh }, { instead: read });
}

function roomLeft(input: Input, base: Base, there: RowDraft | null): WhyNow {
  const { asked, place, wants } = input;
  const read = readOf(input, wants.place);
  const fresh = readOf(input, wants.normal);
  if (typeof read === 'string') return notRead(base, read);
  if (typeof fresh === 'string') return notRead(base, fresh);
  const count = read?.order.length ?? 0;
  // Room elsewhere on the roof says nothing of this place: a row must stand on it.
  if (read !== null && rowsMeeting(read, asked.kind, place.ground).length > 0) {
    const onIt = asked.rows.filter((row) => row.on === place.on);
    const stands = panelsInRows(onIt);
    const kept = panelsInRows(onIt.filter(rowIsOwn));
    const whole = fresh === null ? 0 : fresh.order.length + kept;
    // Laid again whole the roof may hold no more than it does beside its own rows: they go in at once.
    return whole >= stands + count
      ? said({ ...base, more: whole - stands }, { kind: 'place_more' })
      : said({ ...base, more: count }, { kind: 'add_more', count }, { adds: read.rows });
  }
  const now = { ...base, more: 0 };
  if (there === null) return said(now, null);
  const fits = panelsInRows([there]);
  return said(now, fits === 1 ? { kind: 'add_one' } : { kind: 'add_more', count: fits }, {
    adds: [there],
  });
}
