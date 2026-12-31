/**
 * What the roof certificate says of one building: what each of its roofs is, and what stands on it, with the words and
 * the sums of the loads sheet. The app never says that a roof carries them: the engineer does, in their own words.
 */

export interface HouseFact {
  readonly name: string;
  readonly says: string;
  /** Nobody checked it, or it lacks a part: it stands in the colour of a warning, and says so itself. */
  readonly warns: boolean;
}

/** `title`: whose facts they are; `null`: of the building. */
export interface HouseFacts {
  readonly title: string | null;
  readonly facts: readonly HouseFact[];
}

export interface HouseSaid {
  readonly groups: readonly HouseFacts[];
  /** What the kilos count, and what they leave out. */
  readonly notes: readonly string[];
  /**
   * What its roofs are and carry, with no words: two that differ say that the design changed between them. Who said a
   * value is not in it, so to confirm one changes nothing; only a slab has no thickness before a person says one.
   */
  readonly mark: string;
}
