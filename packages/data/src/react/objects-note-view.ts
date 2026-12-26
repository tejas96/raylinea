import type { ObjectFoundGroup, ObjectKind } from '@raylinea/domain';

/** `flat`: old solar panels lie too flat to be found and none is on the design, so the person is asked. */
interface FlatAsked {
  readonly flat: boolean;
}

/** What the foot's one note says in this step. */
export type ObjectsNote =
  /** Found things wait as glass: Add all, Check one by one. */
  | ({ readonly kind: 'found'; readonly counts: FoundCounts } & FlatAsked)
  /** Check one by one: which, of how many, how tall, and why it needs a look. */
  | {
      readonly kind: 'checking';
      readonly at: number;
      readonly of: number;
      readonly what: ObjectKind;
      readonly heightM: number;
      readonly check: boolean;
    }
  /** A found stair room: it is the Roof step's. */
  | { readonly kind: 'roof_part'; readonly what: ObjectKind }
  /** Tap a bump: what the scan shows raised where the tap landed, and its true size. */
  | {
      readonly kind: 'bump';
      readonly what: ObjectKind;
      readonly widthM: number;
      readonly heightM: number;
    }
  | ({ readonly kind: 'nothing_found' } & FlatAsked)
  | ({ readonly kind: 'no_height_data' } & FlatAsked)
  /** A kind is picked: the next tap places it. */
  | { readonly kind: 'placing'; readonly what: ObjectKind }
  /** The thing dragged is locked: it stayed. */
  | { readonly kind: 'locked' }
  /** Copy: no place beside the thing has room for one. */
  | { readonly kind: 'no_copy' }
  /** The design holds all it can: the add was refused. */
  | { readonly kind: 'full' };

/** What the Found note counts, by its groups (domain's `objectFoundGroup`). */
export type FoundCounts = Readonly<Record<ObjectFoundGroup, number>>;
