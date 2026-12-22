import type { StudioDocument } from './document';
import { type GroundPoint, toCentimetre } from './ground';
import type { History } from './history';
import { leanedBack, pictureLeanOf } from './picture-lean';
import { NO_SHIFT, placesShownOf, roofShiftOn } from './picture-places';
import { PICTURE_PLACES, type PicturePlace } from './pictures';
import { type RoofFacts, roofTopsM } from './roof-levels';
import type { SiteObject } from './site-objects';
import { wiringAtPlaces, wiringSwitched } from './wiring-ride';

/**
 * Each thing a person put on the ground keeps its own place on each picture, as a roof does
 * (`T-M05-003`): `objects` hold its place on the picture on screen; `objectShiftBy` holds, for each
 * other picture the person opened, its shift from there. A switch moves it to its place on the
 * picture picked — the one it had, else where the roofs say that picture lies — and the picture left
 * keeps where it stood. A thing on a roof rides with its roof, and a found thing stands at the scan's
 * place: neither has a shift of its own. A person's move moves it on every picture, as the shift is
 * kept from its place (the owner's ruling).
 */

type Shifts = NonNullable<StudioDocument['objectShiftBy']>;

const minus = (a: GroundPoint, b: GroundPoint): GroundPoint => ({
  east: a.east - b.east,
  north: a.north - b.north,
});

/** A thing a person put on the ground: on no roof of the design, and not found by the scan. */
export function ownGroundThing(document: StudioDocument, object: SiteObject): boolean {
  if (object.found !== undefined) return false;
  return object.on === undefined || !document.roofs.some((roof) => roof.id === object.on);
}

/**
 * How a thing of a height on `place` shows off its straight-down place, as the main roofs say: on
 * the sky picture the lean at its top, fitted through the ground on the roofs' own moves; on the
 * company's own picture the roofs' mean move; none on Straight-down. A picture whose roofs stand as
 * on Straight-down says nothing, so a thing on it stays.
 */
function offStraightDownOf(
  document: StudioDocument,
  place: PicturePlace,
  facts: RoofFacts,
): (heightM: number) => GroundPoint {
  const shown = placesShownOf(document);
  // A picture never opened shows the roofs as on screen: it reads as the picture on screen.
  const seen = place === shown || document.shiftBy?.[place] !== undefined ? place : shown;
  if (seen === 'straight_down') return () => NO_SHIFT;
  const tops = roofTopsM(document, facts);
  const moves = document.roofs.flatMap((roof, index) => {
    if (roof.on !== undefined || roof.partOf !== undefined) return [];
    const shift = minus(
      roofShiftOn(document, roof, 'straight_down'),
      roofShiftOn(document, roof, seen),
    );
    return [{ shift, topM: tops[index] ?? 0 }];
  });
  if (seen === 'sky') {
    const lean = pictureLeanOf(moves);
    return (heightM) => leanedBack(lean, heightM);
  }
  if (moves.length === 0) return () => NO_SHIFT;
  const east = moves.reduce((sum, move) => sum + move.shift.east, 0) / moves.length;
  const north = moves.reduce((sum, move) => sum + move.shift.north, 0) / moves.length;
  return () => ({ east, north });
}

/**
 * Each ground thing's shift, by id, from its place on screen to its place on `place`: the one kept,
 * else where the roofs say `place` lies. Read through Straight-down, so a thing never kept anywhere
 * keeps one straight-down place whichever picture shows, and its shade never changes by a switch.
 */
export function groundShiftsOn(
  document: StudioDocument,
  place: PicturePlace,
  facts: RoofFacts,
): ReadonlyMap<string, GroundPoint> {
  const shown = placesShownOf(document);
  const shifts = new Map<string, GroundPoint>();
  const things = (document.objects ?? []).filter((object) => ownGroundThing(document, object));
  if (things.length === 0) return shifts;
  if (place === shown) {
    for (const object of things) shifts.set(object.id, NO_SHIFT);
    return shifts;
  }
  const kept = document.objectShiftBy?.[place];
  let guessOf: ((heightM: number) => GroundPoint) | undefined;
  for (const object of things) {
    const own = kept?.[object.id];
    if (own !== undefined) {
      shifts.set(object.id, own);
      continue;
    }
    guessOf ??= groundGuessOn(document, place, facts);
    shifts.set(object.id, guessOf(object.height.metres));
  }
  return shifts;
}

/**
 * Where the roofs say a ground thing of a height stands on `place`, from its place on screen: read
 * through Straight-down, the shift of the picture on screen from there less that of `place`.
 */
export function groundGuessOn(
  document: StudioDocument,
  place: PicturePlace,
  facts: RoofFacts,
): (heightM: number) => GroundPoint {
  const shown = placesShownOf(document);
  if (place === shown) return () => NO_SHIFT;
  const fromShown = offStraightDownOf(document, shown, facts);
  const fromThere = offStraightDownOf(document, place, facts);
  return (heightM) => minus(fromShown(heightM), fromThere(heightM));
}

/**
 * A ground thing set on `place` where a person put it while `place` shows (LiDAR shows
 * Straight-down): its shift there is kept, so the roofs' guess never moves it after. Nothing on the
 * picture on screen, or on one never opened.
 */
export function objectShiftKept(
  document: StudioDocument,
  id: string,
  place: PicturePlace,
  shift: GroundPoint,
): StudioDocument {
  if (place === placesShownOf(document) || document.shiftBy?.[place] === undefined) return document;
  const kept = document.objectShiftBy?.[place];
  return {
    ...document,
    objectShiftBy: { ...document.objectShiftBy, [place]: { ...kept, [id]: toCentimetre(shift) } },
  };
}

/** A thing moved whole by a step, kept to the centimetre where it is stored. */
function thingStepped(object: SiteObject, step: GroundPoint, stored = true): SiteObject {
  if (step.east === 0 && step.north === 0) return object;
  const by = (p: GroundPoint) => {
    const to = { east: p.east + step.east, north: p.north + step.north };
    return stored ? toCentimetre(to) : to;
  };
  return {
    ...object,
    at: by(object.at),
    ...(object.outline === undefined ? {} : { outline: object.outline.map(by) }),
  };
}

/** The design with its shifts as given, the field left out when none is kept. */
function withShifts(document: StudioDocument, shifts: Shifts): StudioDocument {
  const kept = Object.fromEntries(
    Object.entries(shifts).filter(([, each]) => each !== undefined && Object.keys(each).length > 0),
  ) as Shifts;
  if (Object.keys(kept).length > 0) return { ...document, objectShiftBy: kept };
  if (document.objectShiftBy === undefined) return document;
  const { objectShiftBy: _none, ...rest } = document;
  return rest;
}

/**
 * The design after a switch from the picture `before` showed: each ground thing moves to its place
 * on the picture now on screen, read from `before` (its roofs on the picture left), and every other
 * opened picture keeps the place it had, the one left included.
 */
function objectsSwitched(
  before: StudioDocument,
  after: StudioDocument,
  facts: RoofFacts,
): StudioDocument {
  const from = placesShownOf(before);
  const to = placesShownOf(after);
  const steps = groundShiftsOn(before, to, facts);
  const moved = new Map<string, GroundPoint>();
  const objects = (after.objects ?? []).map((object) => {
    const step = steps.get(object.id);
    if (step === undefined) return object;
    const now = thingStepped(object, step);
    moved.set(object.id, minus(now.at, object.at));
    return now;
  });
  const shifts: Shifts = {};
  for (const place of PICTURE_PLACES) {
    if (place === to) continue;
    const kept = before.objectShiftBy?.[place];
    const entries: Record<string, GroundPoint> = {};
    for (const [id, step] of moved) {
      const own = place === from ? NO_SHIFT : kept?.[id];
      if (own !== undefined) entries[id] = toCentimetre(minus(own, step));
    }
    shifts[place] = entries;
  }
  return objectPlacesTidied(withShifts({ ...after, objects }, shifts));
}

/**
 * The places a design kept on the company's own picture belong to the file laid: another file laid
 * (`ownPictureLaid`) leaves none, so the things read it as the roofs do.
 */
function ownPlacesOf(before: StudioDocument, after: StudioDocument): StudioDocument {
  const laid = after.ownPicture?.pictureId;
  if (laid === undefined || before.ownPicture?.pictureId === laid) return before;
  const { own: _roofs, ...shiftBy } = before.shiftBy ?? {};
  const { own: _things, ...objectShiftBy } = before.objectShiftBy ?? {};
  return { ...before, shiftBy, objectShiftBy };
}

/**
 * The shifts kept only where they mean something: for a thing a person put on the ground, on a
 * picture opened and not on screen. A thing deleted, put on a roof, or a picture taken off loses
 * its own.
 */
export function objectPlacesTidied(document: StudioDocument): StudioDocument {
  const kept = document.objectShiftBy;
  if (kept === undefined) return document;
  const shown = placesShownOf(document);
  const ground = new Set(
    (document.objects ?? []).filter((o) => ownGroundThing(document, o)).map((o) => o.id),
  );
  let changed = false;
  const shifts: Shifts = {};
  for (const place of PICTURE_PLACES) {
    const each = kept[place];
    if (each === undefined) continue;
    if (place === shown || document.shiftBy?.[place] === undefined) {
      changed = true;
      continue;
    }
    const entries = Object.fromEntries(Object.entries(each).filter(([id]) => ground.has(id)));
    if (Object.keys(entries).length !== Object.keys(each).length) changed = true;
    shifts[place] = entries;
  }
  return changed ? withShifts(document, shifts) : document;
}

/**
 * The design after a change, its ground things at their places: moved to the picture switched to,
 * and their shifts kept only where they mean something. What the wiring has on the ground goes with them,
 * each to its own place there. The same design when neither applies.
 */
export function objectPlacesAfter(
  before: StudioDocument,
  after: StudioDocument,
  facts: RoofFacts,
): StudioDocument {
  if (placesShownOf(before) === placesShownOf(after)) return objectPlacesTidied(after);
  const read = ownPlacesOf(before, after);
  const switched = objectsSwitched(read, after, facts);
  if (after.wiring === undefined) return switched;
  const to = placesShownOf(after);
  return wiringSwitched(switched, {
    from: placesShownOf(read),
    to,
    opened: (place) => read.shiftBy?.[place] !== undefined,
    guess: groundGuessOn(read, to, facts)(0),
  });
}

/**
 * A new step of the history with its ground things at their places, counted from the state shown
 * when the change was made. An Undo or a Redo hands back a state as it was saved, and is left as it
 * is.
 */
export function historyWithObjectPlaces(
  before: History<StudioDocument> | null,
  next: History<StudioDocument>,
  facts: RoofFacts,
): History<StudioDocument> {
  if (before === null) return next;
  if (next.present === before.past.at(-1) || next.present === before.future[0]) return next;
  const present = objectPlacesAfter(before.present, next.present, facts);
  return present === next.present ? next : { ...next, present };
}

/**
 * The design's things where the shade model reads them, with each roof moved to `moved`'s place of
 * it (its straight-down place): a thing on a roof moves with its roof; a thing a person put on the
 * ground stands at its straight-down place (`groundShiftsOn`); a found thing stays at the scan's. The
 * inverters go the same way.
 */
export function objectsAtPlaces(
  document: StudioDocument,
  moved: StudioDocument,
  facts: RoofFacts,
): StudioDocument {
  const roofShifts = new Map(
    document.roofs.flatMap(({ id, corners: [from] }) => {
      const to = moved.roofs.find((each) => each.id === id)?.corners[0];
      return from === undefined || to === undefined ? [] : [[id, minus(to, from)] as const];
    }),
  );
  const ground = groundShiftsOn(document, 'straight_down', facts);
  const objects = (document.objects ?? []).map((object) => {
    const shift =
      ground.get(object.id) ?? (object.on === undefined ? undefined : roofShifts.get(object.on));
    // Read, never stored: the thing at its place, not kept to the centimetre.
    return shift === undefined ? object : thingStepped(object, shift, false);
  });
  const guess = () => groundGuessOn(document, 'straight_down', facts)(0);
  return { ...moved, objects, ...wiringAtPlaces(document, 'straight_down', roofShifts, guess) };
}

/**
 * The shifts once every ground thing moved on screen by `stepOf` of each picture: each takes the
 * opposite step, so the place it points at stays (a pin fixed moves each picture by its own step).
 */
export function objectShiftsStepped(
  document: StudioDocument,
  stepOf: (place: PicturePlace, id: string) => GroundPoint | undefined,
): StudioDocument {
  const kept = document.objectShiftBy;
  if (kept === undefined) return document;
  const shifts: Shifts = {};
  for (const place of PICTURE_PLACES) {
    const each = kept[place];
    if (each === undefined) continue;
    shifts[place] = Object.fromEntries(
      Object.entries(each).map(([id, shift]) => {
        const step = stepOf(place, id);
        return [id, step === undefined ? shift : toCentimetre(minus(shift, step))];
      }),
    );
  }
  return withShifts(document, shifts);
}

/**
 * The things stretched with a first true length: each on a roof it sizes, by id, and — where the
 * picture itself is sized about the pin (`lengthSet`), not a plan laid over it — each a person put
 * on the ground. A found thing stands at the scan's place, in true metres. A ground thing keeps its
 * place on every other picture.
 */
export function objectsSizedWith(
  document: StudioDocument,
  roofs: ReadonlySet<string>,
  scaled: (point: GroundPoint) => GroundPoint,
  withGround: boolean,
): StudioDocument {
  const things = document.objects;
  if (things === undefined || things.length === 0) return document;
  const steps = new Map<string, GroundPoint>();
  const objects = things.map((object) => {
    const ground = withGround && ownGroundThing(document, object);
    const riding = object.on !== undefined && roofs.has(object.on);
    if (!ground && !riding) return object;
    const at = toCentimetre(scaled(object.at));
    if (ground) steps.set(object.id, minus(at, object.at));
    return {
      ...object,
      at,
      ...(object.outline === undefined
        ? {}
        : { outline: object.outline.map((p) => toCentimetre(scaled(p))) }),
    };
  });
  return objectShiftsStepped({ ...document, objects }, (_, id) => steps.get(id));
}
