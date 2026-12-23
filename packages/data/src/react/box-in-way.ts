import {
  type BoxId,
  type ObjectKind,
  objectKindOf,
  objectsOf,
  onBoxesOf,
  type StepInHand,
  type StudioDocument,
} from '@raylinea/domain';

/** What a person put over an inverter in the step in hand (`T-M05-006`, `E61`): said there, in red. */
export interface BoxInWay {
  readonly box: BoxId;
  readonly what: ObjectKind | 'walkway';
}

/** The first one that the step in hand makes: a thing in Objects, a walkway in Structure; `null` with none. */
export function boxInWayOf(document: StudioDocument | null, step: StepInHand): BoxInWay | null {
  if (document === null || (step !== 'objects' && step !== 'structure')) return null;
  const made = step === 'objects' ? 'thing' : 'walkway';
  const on = onBoxesOf(document).find(({ what }) => what === made);
  if (on === undefined) return null;
  if (on.what === 'walkway') return { box: on.box, what: 'walkway' };
  const thing = objectsOf(document).find(({ id }) => id === on.id);
  return thing === undefined ? null : { box: on.box, what: objectKindOf(thing.kind) };
}
